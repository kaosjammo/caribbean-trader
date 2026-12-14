const { launch } = require('./launch')
const { pathToFileURL } = require('node:url')
const { resolve } = require('node:path')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const dir = 'test-results'
fs.mkdirSync(dir, { recursive: true })
const steps = [
  'market',
  'maxbuy',
  'buy',
  'chart',
  'dest 1',
  'mode safe',
  'sail',
  'quests',
  'complete',
  'close',
  'market',
  'maxsell',
  'sell',
  'close',
  'crew',
  'hire 0',
  'finish',
]

async function run(browser, name, width, height) {
  const ctx = await browser.newContext({
    offline: true,
    viewport: { width, height },
    reducedMotion: width < 600 ? 'reduce' : 'no-preference',
  })
  const p = await ctx.newPage()
  p.setDefaultTimeout(5000)
  const errors = []
  p.on('pageerror', (err) => errors.push(err.message))
  p.on('request', (r) => {
    if (/^https?:/.test(r.url())) errors.push(r.url())
  })
  const read = () => p.evaluate(() => JSON.parse(localStorage.getItem('caribbean-trader-v1')))
  const click = (command) =>
    p
      .locator(
        'dialog[open] button[data-do="' +
          command +
          '"],body:not(:has(dialog[open])) #game button[data-do="' +
          command +
          '"]'
      )
      .last()
      .click()
  const shot = (tag) =>
    p.screenshot({ path: dir + '/lesson-' + width + '-' + tag + '.jpg', quality: 90 })
  const playing = (track, level) =>
    p.waitForFunction(
      ([id, level]) => {
        const audio = document.getElementById(id + '-track')
        return (
          !audio.paused &&
          audio.currentTime > 0.1 &&
          audio.loop &&
          Math.abs(audio.volume - level) < 0.001
        )
      },
      [track, level]
    )
  const silent = () =>
    p.waitForFunction(() => [...document.querySelectorAll('audio')].every((t) => t.paused))
  const follow = async (i) => {
    const goal = p.locator('.guided:visible')
    assert.equal(await goal.getAttribute('data-do'), steps[i])
    assert.ok(
      await goal.evaluate((el) => {
        const rect = el.getBoundingClientRect()
        return el.contains(document.elementFromPoint(rect.x + rect.width / 2, rect.y + rect.height / 2))
      }),
      'Next action obscured at ' + width + ' step ' + i
    )
    if ([0, 1, 5, 6, 11, 16].includes(i)) await shot(i)
    if (i === 0) {
      await p.waitForFunction(() => document.activeElement?.classList.contains('guided'))
      await p.keyboard.press('Enter')
    } else await goal.click()
  }
  await p.goto(pathToFileURL(resolve(name)).href)
  await p.evaluate(() => document.fonts.ready)
  await silent()
  await shot('invite')
  await click('tutorial')
  await click('endlesson')
  assert.equal((await read()).lesson, undefined)
  await click('settings')
  await click('reset')
  await click('replace')
  await click('dismiss')
  await click('settings')
  await playing('harbour', 0.32)
  await click('audio')
  await silent()
  await click('audio')
  await click('effects')
  await p.locator('#volume').fill('14')
  await playing('harbour', 0.14)
  await shot('settings')
  await click('tutorial')
  for (let i = 0; i < steps.length; i++) {
    if ([2, 6, 7, 12].includes(i)) {
      await p.reload()
      await p.evaluate(() => document.fonts.ready)
    }
    await follow(i)
  }
  const earned = await read()
  assert.equal(earned.gold, 1494)
  assert.equal(earned.lesson, undefined)
  assert.equal(earned.stage, 1)
  assert.deepEqual(earned.staff, [0])
  await click('settings')
  assert.equal(await p.locator('#volume').inputValue(), '14')
  assert.equal(await p.locator('[data-do=effects]').textContent(), 'Effects off')
  await click('tutorial')
  await follow(0)
  await click('endlesson')
  assert.deepEqual(await read(), earned)
  await click('settings')
  await click('tutorial')
  for (let i = 0; i < steps.length; i++) await follow(i)
  assert.deepEqual(await read(), earned)
  await click('chart')
  await click('mode raid')
  await click('sail')
  await playing('battle', 0.14)
  const destination = (await read()).battle.trip.to
  await click('turn yield')
  await playing(
    ['harbour', 'havana', 'nassau', 'santo', 'sanjuan', 'willemstad', 'cartagena'][destination],
    0.14
  )
  await click('audio')
  await silent()
  await p.reload()
  await click('close')
  await silent()
  await click('settings')
  await click('audio')
  await p.locator('#volume').fill('0')
  await silent()
  await p.reload()
  await click('settings')
  assert.equal(await p.locator('#volume').inputValue(), '0')
  await silent()
  assert.deepEqual(errors, [])
  console.log('PASS tutorial, practice, music and preferences', width, name)
  await ctx.close()
}

;(async () => {
  const browser = await launch()
  try {
    await run(browser, process.argv[2] || 'index.html', 1280, 740)
    await run(browser, process.argv[2] || 'dist/Caribbean Trader.html', 390, 844)
  } finally {
    await browser.close()
  }
})().catch((err) => {
  console.error(err)
  process.exitCode = 1
})
