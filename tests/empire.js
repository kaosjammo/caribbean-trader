// Exercise the actual controls and reload from the autosave, including the offline build.
const { launch, engine } = require('./launch')
const G = require('../engine')
const { pathToFileURL } = require('node:url')
const assert = require('node:assert/strict')
const fs = require('node:fs')
fs.mkdirSync('test-results', { recursive: true })
const file = pathToFileURL(process.argv[2] || 'dist/Caribbean Trader.html').href
async function run(browser, width) {
  const phone = width < 500
  const page = await browser.newPage({
    offline: true,
    viewport: { width, height: phone ? 640 : 850 },
    hasTouch: phone,
    reducedMotion: 'reduce',
  })
  page.setDefaultTimeout(4000)
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.goto(file)
  const click = async (cmd) => {
    const button = page
      .locator(
        'dialog[open] [data-do="' +
          cmd +
          '"], body:not(:has(dialog[open])) #game [data-do="' +
          cmd +
          '"]'
      )
      .first()
    if (phone) await button.tap()
    else await button.click()
  }
  const read = async () =>
    G.restore(await page.evaluate(() => localStorage.getItem('caribbean-trader-v1')))
  const snap = async (label) => {
    await page.evaluate(async () => {
      await document.fonts.ready
      for (const item of document.querySelectorAll('.imperial .map, .empire-banner, .imperial .cameo')) {
        const src = getComputedStyle(item).backgroundImage.match(/url\("([^"]+)"\)/)?.[1]
        if (!src) throw Error('Missing background ' + item.className)
        const image = new Image()
        image.src = src
        await image.decode()
      }
    })
    const overflow = await page.locator('#panel .body').evaluate((el) => el.scrollWidth - el.clientWidth)
    if (overflow > 2) errors.push(label + ' overflows by ' + overflow)
    await page.screenshot({
      path: 'test-results/' + engine.name() + '-empire-' + width + '-' + label + '.png',
    })
  }
  await click('free')
  assert.ok((await read()).empirePending)
  const s = G.start(37)
  s.gold = 800000
  s.world.mode = 'story'
  s.dismissedLesson = true
  s.world.decisions = [0]
  G.purchase(s, 1)
  G.hire(s, 0)
  G.C.charter(s, 'Amber Sails')
  G.L.init(s)
  G.L.create(s, 'Kit Walker', 0, 0)
  s.world.standing[0] = 5
  const load = async (state) => {
    await page.evaluate(
      (data) => localStorage.setItem('caribbean-trader-v1', JSON.stringify(data)),
      state
    )
    await page.reload()
  }
  await load(s)
  await click('fleet')
  await click('empire')
  const start = page.locator('[data-do=beginempire]')
  await start.focus()
  await page.keyboard.press('Enter')
  assert.ok((await read()).empire)
  await snap('hub')
  for (const [section, actions] of Object.entries({
    xatlas: ['doatlas survey'],
    xcrew: ['docrew back 0'],
    xfleets: [
      'dofleets select 1',
      'dofleets role merchant',
      'dofleets to 1',
      'dofleets dispatch',
      'dofleets recall 1',
    ],
    xmarkets: [],
    xcourt: ['docourt civil', 'docourt import', 'docourt ally'],
    xlegacy: [],
    xfirms: ['dofirms inspect 0', 'dofirms open', 'dofirms move 0', 'dofirms move 5'],
    xestates: ['doestates buy 0', 'doestates buy 1'],
  })) {
    await click(section)
    await snap(section)
    for (const cmd of actions) {
      await click(cmd)
      if (cmd === 'dofleets dispatch') assert.equal((await read()).ships[1].duty.kind, 'merchant')
      if (cmd === 'dofirms open' || cmd === 'dofleets select 1') await snap(section + '-options')
    }
    if (section === 'xfirms') {
      await snap('offer')
      await page.locator('[data-do^="dofirms sign "]').click()
      assert.ok(G.X.firms.owns(await read(), 0))
    }
    if (section === 'xestates') {
      await page.locator('summary').filter({ hasText: 'commercial deeds together' }).click()
      await click('doestates buy 13')
      await click('doestates buy 12')
    }
    await click('back')
    assert.equal(await page.locator('#panel .frame').first().getAttribute('data-view'), 'empire')
  }
  const voyage = await read()
  assert.equal(G.X.estates.count(voyage), 8)
  assert.equal(voyage.ships[1].duty, undefined)
  assert.equal(voyage.empire.crew[0].opening, 'back')
  assert.equal(G.X.atlas.count(voyage), 1)
  assert.ok(G.X.court.allied(voyage, 0))
  await page.reload()
  assert.deepEqual(await read(), voyage)
  G.advance(voyage, 4)
  G.trade(voyage, 0, 8, true)
  await load(voyage)
  await click('log')
  await click('empire')
  await click('xmarkets')
  await click('domarkets sign')
  await click('domarkets ship')
  assert.equal((await read()).cargo[0], 0)
  assert.deepEqual(errors, [])
  await page.close()
  console.log(
    'PASS Empire · ' +
      width +
      'px · keyboard, orders, negotiations, politics, acquisitions, trade, reload'
  )
}
;(async () => {
  const browser = await launch()
  try {
    for (const width of [360, 1240, 320]) await run(browser, width)
  } finally {
    await browser.close()
  }
})().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
