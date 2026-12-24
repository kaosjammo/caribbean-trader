const { launch } = require('./launch')
const assert = require('node:assert/strict')
const path = require('node:path')
const { pathToFileURL } = require('node:url')
const fs = require('node:fs')
const G = require('../engine.js')
const out = 'test-results'
fs.mkdirSync(out, { recursive: true })
async function run(browser, name) {
  const context = await browser.newContext({
    offline: true,
    reducedMotion: 'reduce',
    viewport: { width: 1366, height: 768 },
  })
  const p = await context.newPage()
  p.setDefaultTimeout(4000)
  const errors = []
  p.on('pageerror', (e) => {
    console.error(e)
    errors.push(e.message)
  })
  p.on('request', (r) => {
    if (/^https?:/.test(r.url())) errors.push(r.url())
  })
  const click = async (command) => {
    const loc = p
      .locator(
        'dialog[open] button[data-do="' +
          command +
          '"], body:not(:has(dialog[open])) #game button[data-do="' +
          command +
          '"]'
      )
      .last()
    await loc.click()
  }
  const read = () => p.evaluate(() => JSON.parse(localStorage.getItem('caribbean-trader-v1')))
  const shot = async (tag) => {
    await p.evaluate(() => document.fonts.ready)
    await p.screenshot({ path: out + '/new-' + tag + '.jpg', quality: 90 })
  }
  const esc = () => p.keyboard.press('Escape')
  const song = (id) =>
    p.waitForFunction((id) => {
      const a = document.getElementById(id + '-track')
      return !a.paused && a.currentTime > 0.1 && a.volume > 0.2
    }, id)
  const load = async (s) => {
    await p.evaluate((data) => localStorage.setItem('caribbean-trader-v1', data), JSON.stringify(s))
    await p.reload()
  }
  const layout = async (tag) => {
    const overflow = await p.evaluate(() => {
      const e = document.querySelector('.body')
      return e.scrollWidth - e.clientWidth
    })
    assert.ok(overflow <= 2, tag + ' overflow ' + overflow)
  }
  await p.goto(pathToFileURL(path.resolve(name)).href)
  await load(G.start(413))
  await click('story')
  await click('decide 0')
  await esc()
  await click('tavern')
  for (let i = 0; i < 7; i++) await click('work')
  assert.doesNotMatch(await p.locator('.mentor-tip').textContent(), /runs through day 6/)
  await click('compare 1')
  assert.match(await p.locator('.mentor-tip').textContent(), /still needs four rum/)
  await esc()
  await click('advice')
  await click('cargo 2')
  assert.equal(await p.getByLabel('Quantity', { exact: true }).inputValue(), '4')
  await load(G.start(413))
  await click('story')
  await shot('story')
  await click('length') // Keep exercising the original seven-chapter route.
  await click('decide 0')
  await esc()
  await click('tavern')
  await shot('tavern')
  await click('songbook')
  await click('song 1')
  await song('sailor')
  await click('song 2')
  await song('quay')
  await click('song 3')
  await song('sailor')
  await p.evaluate(() => {
    const t = document.getElementById('sailor-track')
    t.currentTime = t.duration - 0.25
  })
  await song('quay')
  await esc()
  await click('log')
  await click('record')
  assert.match(await p.locator('.body').textContent(), /Havana needs rum/)
  await esc()
  await click('tavern')
  await click('compare 1')
  await click('method safe')
  await shot('planner')
  await click('cargo 2')
  await click('buy')
  await click('chart')
  await click('sail')
  assert.equal((await read()).day, 6)
  await click('quests')
  await click('complete')
  await click('decide 1')
  await esc()
  await click('market')
  await click('maxsell')
  await click('sell')
  await esc()
  await click('crew')
  await click('hire 0')
  await esc()
  await shot('objective')
  assert.equal((await read()).world.training, 4)
  await click('tavern')
  await click('drink')
  await click('jobs')
  await click('job letter')
  assert.equal((await read()).world.job.kind, 'letter')
  await esc()
  await click('chart')
  await click('dest 2')
  await click('mode safe')
  await click('sail')
  if ((await read()).battle) await click('turn yield')
  if ((await read()).world.event !== null) {
    await p.reload()
    await shot('incident')
    await p.locator('button[data-do^="resolve"]:enabled').last().click()
  }
  await click('quests')
  await click('complete')
  await click('decide 0')
  await esc()
  assert.equal((await read()).stage, 2)
  await click('chart')
  await click('dest 3')
  await click('sail')
  await song('blockade')
  while ((await read()).battle)
    await click((await read()).battle.round % 3 === 2 ? 'turn brace' : 'turn press')
  await song('safe')
  assert.equal((await read()).bossWin, true)
  await click('quests')
  await click('complete')
  await click('decide 1')
  await esc()
  await song('sailor')
  await click('fleet')
  await click('outfit 0')
  await p.locator('#ship-name').fill('Blue Rook')
  await p.selectOption('#colour', '2')
  await click('rename 0')
  await click('fit 0')
  assert.ok((await read()).ships[0].gear.includes(0))
  await shot('ship')
  await esc()
  await click('crew')
  await click('hire 1')
  await esc()
  await click('yard')
  await click('ship 0')
  await click('fleet')
  await click('route 1')
  await p.locator('summary').click()
  await click('style 1')
  await click('order 3')
  await click('assign 5')
  assert.equal((await read()).ships[1].route.style, 1)
  for (let k = 0; k < 12 && !(await read()).stats.routes; k++) await click('wait')
  await esc()
  assert.equal((await read()).world.training, 10)
  await p.reload()
  assert.equal((await read()).ships[0].name, 'Blue Rook')
  await click('settings')
  await click('reset')
  await click('replace')
  await click('free')
  assert.equal((await read()).world.mode, 'free')
  await click('fleet')
  await click('company')
  await click('careers')
  await click('career 3')
  await esc()
  assert.equal((await read()).world.career, 3)
  const rich = G.start(42)
  rich.gold = 20000
  rich.world.mode = 'free'
  rich.dismissedLesson = true
  await load(rich)
  await p.setViewportSize({ width: 390, height: 844 })
  await click('fleet')
  await click('company')
  await layout('company')
  await click('branch')
  await click('build 0')
  await click('build 1')
  await click('build 2')
  await click('build 3')
  await layout('branch')
  await esc()
  await click('tavern')
  await layout('tavern')
  await click('work')
  await click('compare 1')
  await layout('planner')
  await shot('narrow')
  await esc()
  await click('fleet')
  await click('company')
  await click('storage')
  await layout('storage')
  await click('withdraw 2')
  assert.equal((await read()).cargo[2], 2)
  await click('deposit 2')
  await esc()
  assert.equal(await p.locator('.frame').getAttribute('data-view'), 'company')
  await click('close')
  await click('fleet')
  await click('outfit 0')
  await layout('ship')
  for (const [decisions, ending] of [
    ['0000000', 'The lantern coast'],
    ['1010101', 'The pilots’ bargain'],
    ['1111111', 'The eighth seal'],
  ]) {
    const done = G.start(20)
    done.world.mode = 'story'
    done.world.decisions = decisions.split('').map(Number)
    done.dismissedLesson = true
    done.stage = 6
    done.bossWin = true
    await load(done)
    await click('quests')
    await click('complete')
    assert.equal(await p.locator('.body h3').textContent(), ending)
    await layout('ending')
    await click('close')
    await click('log')
    await click('tale')
    assert.equal(await p.locator('.body h3').textContent(), ending)
    await esc()
  }
  assert.deepEqual(errors, [])
  await context.close()
  console.log('PASS story, ten lessons, shanties, free play, business, narrow views', name)
}
;(async () => {
  const browser = await launch()
  try {
    await run(browser, process.argv[2] || 'dist/Caribbean Trader.html')
  } finally {
    await browser.close()
  }
})().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
