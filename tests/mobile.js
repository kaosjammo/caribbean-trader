// Use real touch input in offline browser contexts. These are not device tests.
const { chromium, webkit } = require('playwright')
const { resolve } = require('node:path')
const { pathToFileURL } = require('node:url')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const G = require('../engine.js')
const file = pathToFileURL(resolve(process.argv[2] || 'dist/Caribbean Trader.html')).href
const engine = process.env.BROWSER === 'webkit' ? webkit : chromium
const out = 'test-results/' + engine.name()
fs.mkdirSync(out, { recursive: true })

async function play(browser) {
  const context = await browser.newContext({
    hasTouch: true,
    isMobile: true,
    deviceScaleFactor: 2,
    offline: true,
    reducedMotion: 'reduce',
    viewport: { width: 390, height: 844 },
  })
  const p = await context.newPage()
  p.setDefaultTimeout(6000)
  const errors = []
  p.on('pageerror', (err) => errors.push(err.message))
  p.on('request', (r) => {
    if (/^https?:/.test(r.url())) errors.push(r.url())
  })
  const read = () => p.evaluate(() => JSON.parse(localStorage.getItem('caribbean-trader-v1')))
  const load = async (s) => {
    await p.evaluate((s) => localStorage.setItem('caribbean-trader-v1', JSON.stringify(s)), s)
    await p.reload()
  }
  const fit = async (label, check = '') => {
    await p.evaluate(() => document.fonts.ready)
    const issues = await p.evaluate((sel) => {
      const root = document.querySelector('dialog[open]') || document.querySelector('#game')
      const issues = []
      for (const el of [
        document.body,
        root,
        ...root.querySelectorAll('.body,.controls,.title,.stock,.price-table,button'),
      ]) {
        if (el.scrollWidth > el.clientWidth + 3 && !el.matches('.pin,.set-sail'))
          issues.push(el.className + ' overflow ' + (el.scrollWidth - el.clientWidth))
      }
      if (sel)
        for (const el of root.querySelectorAll(sel)) {
          const r = el.getBoundingClientRect()
          if (!r.width) continue
          const centre = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)
          if (
            !el.contains(centre) ||
            r.left < -1 ||
            r.right > innerWidth + 1 ||
            r.top < -1 ||
            r.bottom > innerHeight + 1
          )
            issues.push(
              el.dataset.do +
                ' obscured ' +
                [r.x, r.y, r.width, r.height].map(Math.round) +
                ' by ' +
                centre?.outerHTML.slice(0, 50)
            )
        }
      return issues
    }, check)
    if (issues.length) errors.push(label + ' ' + p.viewportSize().width + ' ' + issues.join(', '))
  }
  const tap = (act) =>
    p
      .locator(
        'dialog[open] [data-do="' +
          act +
          '"], body:not(:has(dialog[open])) #game [data-do="' +
          act +
          '"]'
      )
      .last()
      .tap()
  const resize = async (width, height) => {
    await p.setViewportSize({ width, height })
    await p.waitForFunction((w) => innerWidth === w, width)
  }
  const snap = async (tag) => p.screenshot({ path: out + '/' + tag + '.jpg', quality: 88, scale: 'css' })
  await p.goto(file)
  const sizes = [
    [320, 480],
    [320, 568],
    [360, 640],
    [412, 915],
    [568, 320],
    [667, 375],
    [844, 390],
    [768, 1024],
    [390, 844],
  ]
  for (const size of sizes) {
    await resize(...size)
    await fit('title', 'button')
  }
  await snap('start')
  await tap('difficulty')
  await fit('difficulty')
  await snap('difficulty')
  await tap('level cutthroat')
  await p.reload()
  assert.equal((await read()).difficulty, 'cutthroat')
  await tap('settings')
  await tap('difficulty')
  await tap('level captain')
  assert.equal((await read()).difficulty, 'captain')
  await tap('close')
  await tap('story')
  await fit('story')
  await snap('story')
  await tap('decide 0')
  await tap('advice')
  await tap('tavern')
  await fit('tavern')
  await tap('compare 1')
  await fit('planner')
  await tap('method safe')
  await tap('back')
  assert.equal(await p.locator('.frame').getAttribute('data-view'), 'tavern')
  await tap('compare 1')
  await tap('method safe')
  await tap('cargo 2')
  await p.getByLabel('Adjust cargo load').fill('8')
  assert.equal(await p.getByLabel('Quantity', { exact: true }).inputValue(), '8')
  await tap('less')
  await tap('more')
  assert.equal(await p.getByLabel('Adjust cargo load').inputValue(), '8')
  await tap('maxbuy')
  await fit('market', '.controls button,#prices button')
  await snap('market')
  await tap('buy')
  assert.equal((await read()).cargo[2], 24)
  await tap('chart')
  await fit('map', '.controls button,.marker,.modes button')
  await snap('map')
  await resize(844, 390)
  await fit('rotate', '.controls button,.marker')
  await tap('sail')
  assert.equal((await read()).port, 1)
  await resize(390, 844)
  await fit('arrival', '.controls button')
  await snap('arrival')
  await tap('close')
  await tap('market')
  await p.locator('.delivery').tap()
  await tap('complete')
  await tap('decide 0')
  await tap('close')
  await snap('port')
  await tap('market')
  await tap('maxsell')
  await tap('sell')
  await tap('close')
  await tap('crew')
  await tap('hire 0')
  await tap('close')
  const earned = await read()
  assert.deepEqual(earned.staff, [0])
  await p.reload()
  assert.deepEqual(await read(), earned)
  await tap('chart')
  await tap('mode raid')
  await tap('sail')
  await fit('battle', '.controls button')
  await snap('battle')
  await tap('turn brace')
  await resize(667, 375)
  await fit('battle', '.controls button')
  await tap('turn yield')
  const fleet = G.start(21)
  fleet.gold = 30000
  fleet.food = 50
  G.purchase(fleet, 1)
  G.purchase(fleet, 2)
  G.purchase(fleet, 0)
  fleet.admiralty.cleared = 5
  G.F.track(fleet)
  G.sail(fleet, fleet.admiralty.to, 'trade')
  await load(fleet)
  for (const size of sizes) {
    await resize(...size)
    await fit('squadron', '.vessel,.controls button,.tactics button')
  }
  await tap('mark 2')
  await tap('cover 1')
  await snap('squadron')
  await p.reload()
  assert.equal((await read()).battle.mark, 2)
  assert.equal((await read()).battle.cover, 1)
  await tap('turn brace')
  await tap('turn surge')
  assert.equal((await read()).battle.round, 3)
  await tap('turn patch')
  await tap('turn yield')
  // Actual saved 2.2 battle, with a marked cutter and cover order.
  await load(require('./fixtures/battle-2.2.json'))
  await tap('ammo chain')
  assert.equal((await read()).battle.round, 2)
  await tap('ammo grape')
  await tap('turn press')
  await p.reload()
  const softened = await read()
  assert.equal(softened.battle.shot, 'grape')
  assert.equal(softened.battle.foes[2].grape, 2)
  await snap('boarding')
  await tap('turn board')
  await p.reload()
  for (const size of sizes) {
    await resize(...size)
    await fit('prize', '.controls button')
  }
  await snap('prize')
  await tap('settle capture')
  assert.equal((await read()).ships.at(-1).prize, true)
  await tap('turn yield')
  await tap('close')
  await tap('fleet')
  await tap('mooring 4')
  await tap('layup 4')
  assert.equal((await read()).ships.at(-1).laidUp, 2)
  await tap('mooring 4')
  await tap('launch 4')
  await tap('mooring 4')
  await tap('sellship 4')
  assert.equal((await read()).ships.length, 4)
  await load(softened)
  await tap('turn board')
  await tap('settle ransom')
  assert.equal((await read()).admiralty.salvage, softened.admiralty.salvage + 2)
  const s = G.start(21)
  s.dismissedLesson = true
  s.gold = 12345678
  s.food = 1002
  s.world.found = [0, 1, 2]
  await load(s)
  for (const size of sizes) {
    await resize(...size)
    await fit('harbour', 'button')
  }
  for (const view of [
    'chart',
    'market',
    'tavern',
    'crew',
    'fleet',
    'quests',
    'settings',
    'log',
    'yard',
  ]) {
    await tap(view)
    for (const size of [
      [320, 568],
      [568, 320],
      [390, 844],
    ]) {
      await resize(...size)
      await fit(view, view === 'chart' ? '.controls button,.marker' : '.controls button')
    }
    await tap('close')
  }
  await tap('crew')
  await tap('specialists')
  await snap('staff')
  await tap('duty 7')
  await tap('duty 3')
  assert.equal((await read()).company.duties.sales, false)
  await tap('duty 3')
  assert.equal((await read()).company.duties.sales, true)
  await resize(320, 568)
  await fit('staff')
  await tap('company')
  await tap('charter')
  await p.locator('#company-name').fill('Southern Cross Trading Co.')
  await tap('register')
  assert.equal((await read()).company.home, 0)
  await fit('company')
  await tap('branch')
  for (let i = 4; i <= 7; i++) await tap('build ' + i)
  await fit('business')
  assert.deepEqual((await read()).world.branches[0].assets, [4, 5, 6, 7])
  await tap('close')
  await tap('yard')
  await tap('outfit')
  await tap('cannons 0')
  await fit('refit')
  await resize(390, 844)
  await snap('refit')
  await tap('close')
  await tap('quests')
  await tap('hunts')
  await fit('ledger')
  await tap('track')
  await snap('ledger')
  await tap('dest 1')
  await tap('sail')
  await tap('brief')
  await tap('brief')
  assert.equal(await p.locator('.sea-guide').count(), 0)
  await tap('auto')
  await p.waitForFunction(() => !!document.querySelector('[data-view=arrival]'))
  assert.equal((await read()).admiralty.cleared, 1)
  const deep = await read()
  deep.stats.voyages = 20
  deep.admiralty.salvage = 25
  for (let i = 0; i < 3; i++) {
    G.purchase(deep, 2)
    G.F.lead(deep, i + 1)
    for (let j = 0; j < 3; j++) G.F.upgrade(deep, i + 1)
  }
  deep.admiralty.salvage = 10
  await load(deep)
  await tap('hunts')
  await tap('lure')
  await tap('chart')
  await tap('sail')
  assert.equal((await read()).battle.trip.kraken, true)
  for (const size of sizes) {
    await resize(...size)
    await fit('kraken', '.vessel,.battle-keys button,.command')
  }
  assert.equal(await p.locator('.tactics').count(), 0)
  await snap('kraken')
  await tap('auto')
  await tap('auto')
  assert.equal(await p.locator('.command').textContent(), 'Auto')
  await tap('auto')
  await p.waitForFunction(() => !!document.querySelector('[data-view=arrival]'))
  assert.equal((await read()).admiralty.krakens, 1)
  assert.equal((await read()).ships[0].krakenBane, true)
  await load(s)
  await tap('yard')
  for (const i of [3, 4, 5]) await tap('ship ' + i)
  await tap('fleet')
  await tap('lead 1')
  await tap('escort 3')
  await tap('escort 2')
  await snap('specialist-hulls')
  await resize(320, 568)
  await fit('new hulls')
  await tap('close')
  await tap('chart')
  await tap('mode raid')
  await tap('sail')
  for (const size of sizes) {
    await resize(...size)
    await fit('specialist squadron', '.vessel,.controls button,.tactics button')
  }
  await snap('new-battle')
  await tap('ammo round')
  await tap('ammo chain')
  await tap('turn press')
  assert.equal((await read()).battle.foes[0].chain, 2)
  const bulk = G.start(3)
  bulk.gold = 50000
  bulk.dismissedLesson = true
  bulk.day = 12
  G.purchase(bulk, 2)
  bulk.stock[0][2] = 180
  await load(bulk)
  await tap('market')
  await p.getByLabel('Adjust cargo load').fill('80')
  const cost = G.E.lot(bulk, 2, 80, true)
  const buy = await p.locator('#prices [data-do=buy]').textContent()
  assert.ok(buy.includes(cost.value.toLocaleString('en-AU') + ' gold'))
  assert.ok(buy.includes('Avg ' + cost.average.toFixed(2)))
  await tap('buy')
  assert.equal((await read()).gold, bulk.gold - cost.value)
  await tap('maxsell')
  const sale = G.E.lot(await read(), 2, 80, false)
  assert.ok((await p.locator('#prices [data-do=sell]').textContent()).includes(sale.fees + ' tax'))
  await snap('bulk')
  await tap('sell')
  assert.equal((await read()).gold, bulk.gold - cost.value + sale.value)
  assert.match(await p.locator('.order .hint').textContent(), /Flooded/)
  await tap('planner')
  assert.match(await p.locator('.price-table').textContent(), /≈/)
  assert.match(await p.locator('.body').textContent(), /Wages .*6% arrival customs/)
  for (const size of [
    [320, 568],
    [568, 320],
    [390, 844],
  ]) {
    await resize(...size)
    await fit('estimates', '.controls button')
  }
  await snap('estimates')
  assert.deepEqual(errors, [])
  await context.close()
  console.log(
    'PASS touch voyage, screen rotation, offline save, battle and narrow views · ' + engine.name()
  )
}
;(async () => {
  const browser = await engine.launch({
    executablePath: engine === webkit ? process.env.WK_TEST_RUNNER : undefined,
  })
  try {
    await play(browser)
  } finally {
    await browser.close()
  }
})().catch((err) => {
  console.error(err)
  process.exitCode = 1
})
