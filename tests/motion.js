const { engine, launch } = require('./launch'),
  assert = require('node:assert/strict'),
  G = require('../engine'),
  { pathToFileURL } = require('node:url')
;(async () => {
  const browser = await launch()
  try {
    const p = await browser.newPage({
      viewport: { width: 390, height: 844 },
      isMobile: engine.name() !== 'firefox',
      hasTouch: true,
      reducedMotion: 'no-preference',
      offline: true,
    })
    p.setDefaultTimeout(7500)
    const errors = []
    p.on('pageerror', (e) => errors.push(e.message))
    p.on('request', (r) => {
      if (/^https?:/.test(r.url())) errors.push(r.url())
    })
    const read = () => p.evaluate(() => JSON.parse(localStorage.getItem('caribbean-trader-v1')))
    const tap = (cmd) =>
      p
        .locator('dialog[open] button[data-do="' + cmd + '"]')
        .last()
        .tap()
    await p.goto(
      pathToFileURL(require('node:path').resolve(process.argv[2] || 'dist/Caribbean Trader.html')).href
    )
    // The legacy format has one shared hull and no individual opponents.
    const legacy = G.start(32)
    G.sail(legacy, 1, 'raid')
    G.turn(legacy, 'press')
    G.turn(legacy, 'brace')
    delete legacy.company
    delete legacy.admiralty
    for (const key of ['foes', 'mark', 'kits']) delete legacy.battle[key]
    for (const key of ['deep', 'bait', 'hunt', 'kraken', 'propertyIncome'])
      delete legacy.battle.trip[key]
    await p.locator('#import').setInputFiles({
      name: 'old.json',
      mimeType: 'application/json',
      buffer: Buffer.from(JSON.stringify(legacy)),
    })
    await tap('replace')
    let s = await read()
    assert.equal(s.battle.foes[0].hp, legacy.battle.hp)
    assert.equal(s.battle.focus, 14)
    assert.equal(s.battle.round, 3)
    await tap('turn surge')
    await p.locator('.theatre.resolving').waitFor()
    assert.equal((await read()).battle.round, 4)
    await p.locator('.theatre.resolving').waitFor({ state: 'detached' })
    console.log('2.1 import, mid-fight state and animation OK')
    await tap('turn yield')
    await tap('close')
    await p.locator('#import').setInputFiles('tests/fixtures/battle-2.2.json')
    await tap('replace')
    assert.deepEqual(await read(), require('./fixtures/battle-2.2.json'))
    await tap('ammo grape')
    await tap('turn press')
    await tap('turn board')
    await p.locator('.theatre.resolving').waitFor()
    assert.equal((await read()).prize.type, 1)
    await p.reload()
    await tap('settle capture')
    assert.equal((await read()).ships.at(-1).prize, true)
    await tap('turn yield')
    assert.equal((await read()).ships.at(-1).hull, 15)
    console.log('2.2 import, boarding, prize reload and capture OK')
    await tap('close')
    // Captured with the unmodified 2.3 engine at the prize decision.
    await p.locator('#import').setInputFiles('tests/fixtures/prize-2.3.json')
    await tap('replace')
    await p.reload()
    const prize = require('./fixtures/prize-2.3.json')
    assert.deepEqual(await read(), prize)
    await tap('settle ransom')
    assert.equal((await read()).admiralty.salvage, prize.admiralty.salvage + 2)
    await tap('turn yield')
    await tap('close')
    await p.locator('#game [data-do=settings]').last().tap()
    assert.match(await p.locator('dialog[open] [data-do=difficulty]').textContent(), /Captain/)
    await tap('close')
    console.log('2.3 prize import, reload, ransom and default difficulty OK')
    s = G.start(8)
    s.gold = 100000
    s.stats.voyages = 20
    s.admiralty.salvage = 30
    for (let i = 1; i <= 3; i++) {
      G.purchase(s, 2)
      G.F.lead(s, i)
      for (let j = 0; j < 3; j++) G.F.upgrade(s, i)
    }
    G.C.duty(s, 7)
    G.F.lure(s)
    G.sail(s, 6, 'trade')
    await p.evaluate((s) => localStorage.setItem('caribbean-trader-v1', JSON.stringify(s)), s)
    await p.reload()
    await tap('auto')
    await p.locator('.theatre.resolving').waitFor()
    await tap('auto')
    await p.locator('.theatre.resolving').waitFor({ state: 'detached' })
    await p.waitForTimeout(600)
    assert.equal((await read()).battle.round, 2)
    await tap('turn brace')
    await tap('turn surge')
    await p.locator('.theatre.resolving').waitFor()
    await p.waitForTimeout(270)
    assert.ok(
      await p
        .locator('.theatre canvas.salvo')
        .evaluate((canvas) => canvas.width > 0 && canvas.height > 0)
    )
    await p.locator('.theatre.resolving').waitFor({ state: 'detached' })
    await tap('auto')
    await p.locator('[data-view=arrival]').waitFor({ timeout: 15000 })
    assert.equal((await read()).admiralty.krakens, 1)
    assert.deepEqual(errors, [])
    console.log('Auto interrupted during effect playback, manual orders, automatic victory, offline OK')
  } finally {
    await browser.close()
  }
})().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
