const test = require('node:test')
const assert = require('node:assert/strict')
const G = require('../engine')
const { D, W, C, E } = G
const reload = (s) => G.restore(JSON.stringify(s))
function fleet() {
  const s = G.start(44)
  s.gold = 100000
  W.build(s, 0)
  return s
}
test('unchanged 2.4 raid imports, depth survives first workshop, no early luxury quotes', () => {
  const old = require('./fixtures/raid-2.4.json')
  const s = reload(old)
  assert.deepEqual(s, old)
  G.turn(s, 'yield')
  assert.equal(W.compare(s, 0).rows.length, 6)
  assert.equal(G.trade(s, 6, 1, true), false)
  assert.ok(D.build(s, 0, 0))
  assert.deepEqual(s.marketDepth.bought[0].slice(0, 6), old.marketDepth.bought[0])
  assert.equal(W.compare(s, 0).rows.length, 7)
  assert.deepEqual(reload(s), s)
})
test('daily manufacturing uses the correct warehouse, pauses and never spends missing inputs', () => {
  const s = fleet()
  D.build(s, 0, 0)
  assert.equal(D.build(s, 0, 0), false)
  const b = s.world.branches[0].store
  b[0] = 4
  b[2] = 4
  G.advance(s, 1)
  assert.equal(b[6], 1)
  assert.ok(D.produce(s, 0, 0, null))
  G.advance(s, 1)
  assert.equal(b[6], 1)
  D.produce(s, 0, 0, 6)
  G.advance(s, 3)
  assert.equal(b[6], 2)
  assert.equal(b[0] + b[2], 0)
  assert.ok(W.transfer(s, 6, false))
  assert.equal(G.free(s), 22)
  assert.ok(G.trade(s, 6, 2, false))
  assert.deepEqual(reload(s), s)
})
test('Dispatcher moves each crate only once, honours full destinations, pause and fees', () => {
  const s = fleet()
  for (const p of [1, 2]) s.world.branches[p].assets.push(0)
  const [a, b, c] = s.world.branches
  a.store[1] = 6
  assert.equal(D.link(s, 0, 1, 1), false)
  C.duty(s, 5)
  assert.ok(D.link(s, 0, 1, 1))
  assert.ok(D.link(s, 1, 2, 1))
  const before = s.gold
  D.daily(s)
  assert.deepEqual([a.store[1], b.store[1], c.store[1]], [4, 2, 0])
  assert.equal(s.gold, before - 8)
  c.store[0] = 120
  D.daily(s)
  assert.equal(c.store[1], 0)
  C.duty(s, 5)
  const saved = reload(s)
  D.daily(s)
  assert.deepEqual(s, saved)
})
test('all 16 products have working recipes, collectors, thin demand and saved resources', () => {
  const s = fleet()
  s.world.expeditions = 5
  s.admiralty.cleared = 4
  s.admiralty.krakens = 2
  s.admiralty.salvage = 40
  for (let i = 0; i < 8; i++) assert.ok(D.build(s, 0, i))
  assert.equal(D.build(s, 0, 8), false)
  const b = s.world.branches[0].store
  for (let i = 0; i < 6; i++) b[i] = 16
  D.daily(s)
  assert.equal(s.industry.made, 8)
  for (let i = 0; i < 8; i++) D.produce(s, 0, i, null)
  assert.ok(D.build(s, 0, 8))
  assert.equal(D.indices(s).length, 22)
  for (const [k, [, , p, needs]] of D.recipes.entries()) {
    const i = k + 6
    if (i >= 14) {
      for (const [j, n] of needs) if (j >= 0) b[j] = n
      D.produce(s, 0, 8, i)
      D.daily(s)
      assert.equal(b[i], 1)
    }
    assert.ok(G.quote(s, i, p).sell > G.quote(s, i, (p + 1) % 7).sell)
    assert.ok(E.lot(s, i, 15, false).average < G.quote(s, i).sell)
  }
  assert.deepEqual(reload(s), s)
  s.industry.works[0][0].product = 100
  assert.throws(() => reload(s))
})
test('Marlin concessions, five-day festival and harbour exemption are local', () => {
  const s = fleet()
  C.charter(s, 'Wild Seas')
  s.world.standing[0] = 3
  assert.ok(D.compete(s, 'charter'))
  assert.equal(E.tariff(s), 0)
  s.day = 15
  assert.equal(E.tariff(s, 1), 6)
  s.cargo[1] = 8
  assert.ok(D.compete(s, 'undercut'))
  assert.ok(D.blocked(s, 0))
  assert.equal(D.compete(s, 'raidbranch'), false)
  const price = G.quote(s, 1).sell
  assert.ok(D.compete(s, 'sponsor', 1))
  assert.ok(G.quote(s, 1).sell > price)
  G.advance(s, 10)
  assert.equal(D.festival(s, 0, 1), false)
  assert.ok(D.compete(s, 'raidbranch'))
  assert.equal(s.hp, 80)
  assert.ok(D.compete(s, 'buyout'))
  assert.deepEqual(reload(s), s)
})
