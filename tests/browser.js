const { chromium, firefox } = require('playwright')
const assert = require('node:assert/strict')
const path = require('node:path')
const { pathToFileURL } = require('node:url')
const fs = require('node:fs')
const G = require('../engine.js')
const out = 'test-results'
fs.mkdirSync(out, { recursive: true })

async function test(browser, name) {
  const context = await browser.newContext({
    offline: true,
    viewport: { width: 1366, height: 768 },
    reducedMotion: name === 'index.html' ? 'reduce' : 'no-preference',
  })
  const p = await context.newPage()
  p.setDefaultTimeout(3500)
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  p.on('request', (r) => {
    if (/^https?:/.test(r.url())) errors.push(r.url())
  })
  p.on('requestfailed', (r) => errors.push(r.url().slice(0, 120)))
  const click = async (what) =>
    p
      .locator(
        'dialog[open] button[data-do="' +
          what +
          '"], body:not(:has(dialog[open])) #game button[data-do="' +
          what +
          '"]'
      )
      .last()
      .click()
  const read = () => p.evaluate(() => JSON.parse(localStorage.getItem('caribbean-trader-v1')))
  const shot = async (tag) => {
    await p.evaluate(() => document.fonts.ready)
    await p.screenshot({ path: out + '/' + tag + '.jpg', quality: 93 })
  }
  const esc = () => p.keyboard.press('Escape')
  const open = () => p.locator('dialog').isVisible()
  await p.goto(pathToFileURL(path.resolve(name)).href)
  await shot('title')
  await click('dismiss')
  await shot('harbour')
  await click('market')
  await p.getByLabel('Quantity', { exact: true }).fill('24')
  await click('buy')
  assert.equal((await read()).cargo[2], 24)
  await click('chart')
  await click('mode safe')
  await shot('chart')
  await click('sail')
  assert.equal((await read()).port, 1)
  await click('quests')
  await click('complete')
  assert.equal((await read()).stage, 1)
  await esc()
  await p.reload()
  assert.equal(await open(), false)
  assert.equal(await p.locator('h1').textContent(), 'Havana')
  await click('market')
  await click('maxsell')
  await click('sell')
  assert.equal((await read()).cargo[2], 0)
  await esc()
  await click('crew')
  await click('hire 0')
  assert.deepEqual((await read()).staff, [0])
  await esc()
  await click('settings')
  const download = p.waitForEvent('download')
  await click('export')
  const exported = await download
  const backup = G.restore(fs.readFileSync(await exported.path(), 'utf8'))
  await click('reset')
  await click('replace')
  assert.equal((await read()).stage, 0)
  await click('settings')
  await p.locator('#import').setInputFiles({
    name: 'broken.json',
    mimeType: 'application/json',
    buffer: Buffer.from('{"version":1}'),
  })
  await p.getByText(/Invalid save file/).waitFor()
  assert.equal((await read()).stage, 0)
  await p.locator('#import').setInputFiles(await exported.path())
  await click('replace')
  assert.deepEqual(await read(), backup)
  await click('chart')
  await click('mode raid')
  await click('sail')
  if (name !== 'index.html') await click('skip')
  await esc()
  assert.equal(await open(), true)
  await click('turn press')
  await p.reload()
  assert.equal((await read()).battle.round, 2)
  await shot('battle')
  await click('turn brace')
  await click('turn yield')
  await esc()
  assert.ok((await read()).heat > 0)
  await click('governor')
  await click('pardon')
  assert.equal((await read()).heat, 0)
  await esc()
  const rich = G.start(52)
  rich.gold = 100000
  await p.evaluate((data) => localStorage.setItem('caribbean-trader-v1', data), JSON.stringify(rich))
  await p.reload()
  await click('yard')
  await click('ship 1')
  await click('fleet')
  await click('lead 1')
  await click('route 0')
  await click('assign 1')
  for (let i = 0; i < 3; i++) await click('wait')
  assert.ok((await read()).stats.profit > 0)
  await shot('fleet')
  await click('recall 0')
  await esc()
  await click('tavern')
  await click('work')
  await esc()
  await click('governor')
  await click('accept')
  await esc()
  await click('supply')
  await click('food')
  await esc()
  assert.ok((await read()).job)
  for (const [width, height] of [
    [1440, 900],
    [1024, 700],
    [820, 640],
    [390, 844],
  ]) {
    await p.setViewportSize({ width, height })
    await shot('port-' + width)
    for (const view of ['market', 'chart', 'crew', 'log', 'quests', 'fleet', 'yard', 'settings']) {
      await click(view)
      if (width === 390 || width === 1024) await shot(view + '-' + width)
      const over = await p.evaluate(() =>
        [document.body, document.querySelector('.body')].map((e) => e.scrollWidth - e.clientWidth)
      )
      assert.ok(Math.max(...over) < 3, view + ' overflow at ' + width + ' by ' + over)
      await esc()
    }
  }
  assert.deepEqual(errors, [])
  await context.close()
  console.log(
    'PASS offline UI, save round trip, battle reload, captain trading and viewport checks · ' + name
  )
}
;(async () => {
  const browser = await (process.env.BROWSER === 'firefox' ? firefox : chromium).launch()
  try {
    for (const name of ['index.html', 'dist/Caribbean Trader.html']) await test(browser, name)
  } finally {
    await browser.close()
  }
})().catch((err) => {
  console.error(err)
  process.exitCode = 1
})
