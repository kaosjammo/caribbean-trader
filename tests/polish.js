const G = require('../engine')
const { touch, run, engine, assert } = require('./touch')
run(async (browser) => {
  const { p, context, read, load, fit, tap, resize, snap, errors } = await touch(browser)
  p.on('pageerror', console.error)
  const rotate = async (label, selector = '') => {
    for (const size of [
      [320, 480],
      [568, 320],
      [768, 1024],
      [1366, 768],
      [360, 640],
      [390, 844],
    ]) {
      await resize(...size)
      await fit(label, selector)
      if ([360, 390, 568, 1366].includes(size[0])) await snap(label + size[0])
    }
  }
  await tap('dismiss')
  const s = G.start(6)
  s.dismissedLesson = true
  s.gold = 80000
  for (let k = 0; k < 6; k++) G.purchase(s, 1)
  G.assign(s, 1, 1)
  G.assign(s, 2, 3)
  G.manage(s, 3, 'layup')
  G.trade(s, 2, 23, true)
  G.trade(s, 0, 12, true)
  G.trade(s, 5, 3, true)
  s.job = { i: 2, to: 1, qty: 2, end: 2, reward: 160 }
  await load(s)
  await tap('chart')
  await tap('mode safe')
  await rotate('preflight', '.controls button')
  assert.match(await p.locator('.plan').innerText(), /late/)
  await p.locator('.crossing-ledger summary').tap()
  await snap('forecast')
  await tap('close')
  await tap('fleet')
  await rotate('roll', '.controls button')
  await tap('fleetgroup traders')
  assert.equal(await p.locator('.ship-entry').count(), 2)
  await snap('traders')
  await tap('fleetgroup stored')
  assert.equal(await p.locator('.ship-entry').count(), 1)
  await tap('mooring 3')
  await tap('launch 3')
  assert.equal(await p.locator('.ship-entry').count(), 7)
  await tap('close')
  s.port = 1
  s.visited.push(1)
  s.cost[0] = 12
  await load(s)
  await tap('market')
  await tap('manifest')
  await rotate('holdbook', '.controls button')
  await tap('picklot 0')
  assert.equal((await read()).cargo[0], 12)
  const preview = G.C.manifest(s, null, [0])
  await tap('unload')
  const sold = await read()
  assert.equal(sold.gold, s.gold + preview.value)
  assert.equal(sold.cargo[0], 12)
  assert.equal(sold.cargo[2], 6)
  assert.equal(await p.locator('[data-do="picklot 0"]').getAttribute('aria-pressed'), 'false')
  assert.ok(await p.locator('[data-do="unload"]').isDisabled())
  await snap('receipt')
  await p.reload()
  assert.deepEqual((await read()).cargo, sold.cargo)
  const x = G.L.init(s)
  G.L.create(s, 'Ann', 0, 3)
  x.parts = 3
  G.L.map(s)
  await load(s)
  await tap('fleet')
  await tap('cabin')
  await tap('treasure')
  await rotate('surveying')
  await tap('dig ' + (x.chart.seen[0] - 4))
  await snap('field')
  assert.equal((await read()).seas.chart.seen.length, 2)
  const armada = G.start(12)
  armada.dismissedLesson = true
  armada.gold = 500000
  for (let id = 1; id <= 59; id++) {
    assert.ok(G.purchase(armada, 0))
    assert.ok(G.assign(armada, id, 1 + (id % 6)))
  }
  await load(armada)
  await tap('fleet')
  await tap('fleetgroup traders')
  const entries = p.locator('.ship-entry')
  assert.equal(await entries.count(), 59)
  const days = (await entries.allInnerTexts()).map((text) => Number(text.match(/(\d+) days? left/)[1]))
  assert.deepEqual(
    days,
    [...days].sort((a, b) => a - b)
  )
  await entries.last().locator('[data-do^="recall "]').tap()
  assert.equal(await entries.count(), 58)
  await fit('large fleet', '.controls button,.fleet-groups button')
  await tap('fleetgroup convoy')
  assert.equal(await entries.count(), 2)
  assert.deepEqual(errors, [])
  await context.close()
  console.log('PASS ' + engine.name() + ' · cargo, deadlines, fleet filters and compass')
})
