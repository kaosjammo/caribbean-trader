const { test } = require('node:test')
const assert = require('node:assert/strict')
const G = require('../engine')
const { C, E, L, W } = G
function captain() {
  const s = G.start(52)
  s.gold = 25000
  assert.ok(G.purchase(s, 2))
  s.day = 11
  return s
}
test('reviewed lots use actual stepped bids, customs and rounded cost basis without moving the market', () => {
  const s = captain()
  s.port = 1
  s.visited.push(1)
  s.cargo[2] = 86
  s.cost[2] = 687
  s.cargo[3] = 14
  s.cost[3] = 19
  s.cargo[5] = 6
  s.cost[5] = 9999
  s.job = { i: 2, to: 1, end: 18, qty: 2, reward: 180 }
  const before = JSON.stringify(s)
  const m = C.manifest(s, null, [3])
  const sale = E.lot(s, 2, 80, false)
  assert.equal(JSON.stringify(s), before)
  assert.equal(m.kept, 6)
  assert.equal(m.count, 80)
  assert.ok(m.value < G.quote(s, 2).sell * 80)
  assert.equal(m.value, sale.value)
  assert.equal(m.fees, sale.fees)
  assert.equal(m.cost, 687 - Math.round((687 * 6) / 86))
  const cash = s.gold
  const receipt = C.sellSurplus(s, [3])
  assert.deepEqual(receipt, { count: 80, value: m.value, fees: m.fees, profit: m.profit })
  assert.equal(s.gold, cash + receipt.value)
  assert.equal(s.cost[2], 687 - m.cost)
  assert.deepEqual(s.cargo, [0, 0, 6, 14, 0, 6])
  assert.equal(C.sellSurplus(s, [3]).count, 0)
  assert.ok(G.ready(s) && G.claim(s) && G.complete(s))
  assert.deepEqual(G.restore(JSON.stringify(s)), s)
})
test('forecast honours market intelligence, fare and sales volume without revealing hidden prices', () => {
  const s = captain()
  s.world.mode = 'free'
  s.cargo[2] = 56
  s.cost[2] = 231
  s.food = 0
  const trip = G.plan(s, 1, 'safe')
  const early = C.manifest(s, trip)
  assert.equal(early.lines[0].source, '')
  assert.equal(early.value, E.estimate(s, 1, 2, trip, G.limit).resale)
  s.world.branches[1].assets.push(3)
  const confirmed = C.manifest(s, trip)
  assert.equal(confirmed.lines[0].source, 'Informant')
  assert.notEqual(confirmed.value, early.value)
  assert.equal(confirmed.profit, confirmed.value - 231 - trip.bill)
  assert.ok(trip.wages && trip.provisions)
  G.advance(s, trip.days, true)
  s.port = 1
  assert.equal(E.lot(s, 2, 56, false).value, confirmed.value)
})
test('surplus respects embargoes and keeps unpriced cargo and refined goods', () => {
  const s = captain()
  s.day = 15
  const w = W.state(s.day)
  s.port = w.blocked
  assert.ok(w.war)
  s.cargo[w.ban] = 2
  s.cost[w.ban] = 2
  s.cargo[0] = 2
  G.D.init(s).known.push(6)
  s.cargo[6] = 1
  s.cost[6] = 1
  const before = JSON.stringify(s)
  const m = C.manifest(s)
  assert.equal(m.blocked, 2)
  assert.equal(m.count, 0)
  assert.equal(C.sellSurplus(s).value, 0)
  assert.equal(before, JSON.stringify(s))
})
test('a purser keeps overlapping siege, story and race cargo as well as captains’ favours', () => {
  const s = captain()
  L.init(s)
  L.create(s, 'Clara', 2, 0)
  L.treaty(s, 0, 'pact')
  G.advance(s, 4)
  assert.equal(C.reserved(s, 1), 6)
  s.seas.xp = 4
  L.learn(s, 0)
  assert.equal(C.reserved(s, 1), 3)
  assert.equal(C.reserved(s, 2), 16)
  s.world.job = { kind: 'race', i: 2, end: 20, to: 3, pay: 340 }
  s.cargo[1] = 8
  s.cost[1] = 8
  s.cargo[2] = 21
  s.cost[2] = 21
  assert.ok(C.duty(s, 3))
  C.duty(s, 3)
  s.report = { detail: '' }
  C.arrive(s)
  assert.equal(s.cargo[2], 19)
  assert.equal(s.cargo[1], 3)
  assert.ok(s.company.sales)
  L.treaty(s, 0, 'break')
  assert.equal(C.reserved(s, 1), 0)
  G.advance(s, 12)
  assert.equal(C.reserved(s, 2), 4)
})
test('cargo sale cannot interrupt battle, a prize choice, a wager or the Stronghold', () => {
  for (const lock of [{ battle: {} }, { prize: {} }, { club: { game: {} } }, { home: { away: true } }]) {
    const s = Object.assign(captain(), lock)
    s.cargo[1] = 2
    s.cost[1] = 5
    assert.equal(C.sellSurplus(s), null)
    assert.equal(s.cargo[1], 2)
  }
})
