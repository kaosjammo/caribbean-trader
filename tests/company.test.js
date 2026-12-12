const test = require('node:test')
const assert = require('node:assert/strict')
const G = require('../engine')
const { C, F, W } = G
const restore = (s) => G.restore(JSON.stringify(s))
function rich() {
  const s = G.start(21)
  s.gold = 100000
  return s
}
test('charter has a permanent home and dividends scale with ports, not buildings', () => {
  const s = rich()
  assert.equal(C.charter(s, '<i>'), false)
  assert.ok(C.charter(s, 'Grey Gull'))
  assert.equal(s.gold, 99400)
  assert.equal(C.rent(s, 0), 5)
  for (const p of [1, 2]) {
    s.port = p
    s.visited.push(p)
    for (const i of [4, 5, 6, 7]) assert.ok(W.build(s, i))
  }
  assert.ok(C.charter(s, 'Spice Line'))
  assert.equal(s.company.home, 0)
  assert.equal(C.territory(s).rate, 8)
  const start = s.gold
  G.advance(s, 4)
  assert.equal(s.gold - start, 4 * (8 * 3 + 2 * (10 + 22 + 32)))
  assert.equal(s.gold - start, s.world.officeGold)
  for (let i = 3; i < 7; i++) {
    s.port = i
    s.visited.push(i)
    W.build(s, 0)
  }
  assert.equal(C.territory(restore(s)).rate, 18)
  assert.equal(C.territory(s).next, null)
  assert.equal(C.rent(s, 0), 18)
  assert.equal(C.rent(s, 2), 82)
})
test('shore staff protect personal deposits and duties can be paused free of charge', () => {
  const s = rich()
  W.build(s, 0)
  W.build(s, 2)
  G.advance(s, 1)
  assert.equal(s.world.branches[0].store[2], 2)
  C.duty(s, 4)
  C.duty(s, 8)
  const gold = s.gold
  G.advance(s, 1)
  assert.equal(s.company.interest, 25)
  assert.equal(s.gold - gold, 25 + G.quote(s, 2, 0, true).sell * 2)
  assert.equal(s.world.branches[0].store[2], 2)
  const paid = s.gold
  C.duty(s, 4)
  C.duty(s, 8)
  G.advance(s, 1)
  assert.equal(s.gold, paid)
  assert.equal(s.world.branches[0].store[2], 4)
  assert.deepEqual(restore(s).company, s.company)
})
test('arrival specialists feed, mend, cook, gather news and protect quest loads', () => {
  const s = rich()
  for (const i of [0, 1, 2, 3, 6]) assert.ok(C.duty(s, i))
  assert.equal(C.active(s, 'sales'), false)
  G.trade(s, 2, 11, true)
  s.food = 0
  s.hp = 42
  s.world.morale = 40
  s.company.survey = 3
  C.duty(s, 3)
  s.job = { i: 2, qty: 3, to: 1, end: 25, reward: 100 }
  assert.ok(G.sail(s, 1, 'safe'))
  assert.equal(s.cargo[2], 7)
  assert.equal(s.company.sales, G.quote(s, 2).sell * 4)
  assert.equal(s.food, 2)
  assert.equal(s.hp, 54)
  assert.equal(s.world.morale, 48)
  assert.equal(s.world.fragments, 1)
  assert.ok(s.world.rumours.length)
  assert.ok(G.ready(s))
  assert.deepEqual(restore(s), s)
})
test('dispatcher reroutes an automatic captain, leaves fixed orders alone', () => {
  const s = rich()
  C.duty(s, 5)
  G.purchase(s, 1)
  G.purchase(s, 1)
  assert.ok(G.assign(s, 1, 1))
  assert.ok(G.assign(s, 2, 1, 0, 0))
  assert.equal(s.ships[1].route.to, 1)
  G.advance(s, 12)
  assert.ok(s.stats.profit > 0)
  assert.equal(s.ships[2].route.good, 0)
  assert.ok([0, 1].includes(s.ships[2].route.to))
  assert.ok([s.ships[1].route.from, s.ships[1].route.to].some((i) => i > 1))
  restore(s)
})
function late() {
  const s = rich()
  for (let i = 0; i < 3; i++) G.purchase(s, 2)
  s.stats.voyages = 20
  s.admiralty.salvage = 26
  return s
}
test('rare Kraken roll only applies on eligible direct crossings and preserves campaign priority', () => {
  const s = late()
  s.stats.voyages = 19
  assert.equal(F.lure(s), false)
  assert.equal(G.plan(s, 1).deep, false)
  s.stats.voyages++
  assert.equal(G.plan(s, 1, 'safe').deep, false)
  assert.equal(G.plan(s, 1, 'raid').deep, false)
  s.stage = 2
  assert.equal(G.plan(s, 3).deep, false)
  F.track(s)
  assert.equal(G.plan(s, 1).deep, false)
  F.track(s)
  let encounters = 0
  for (let i = 0; i < 1000; i++) {
    const a = structuredClone(s)
    a.seed = (i * 65537) >>> 0
    G.sail(a, 1, 'trade')
    if (a.battle?.trip.kraken) encounters++
  }
  assert.ok(encounters > 10 && encounters < 30)
})
test('Kraken arms and rage, automated battle, lure cost and prize, low hull handover', () => {
  let s = late()
  for (let i = 1; i <= 3; i++) {
    F.lead(s, i)
    for (let n = 0; n < 3; n++) F.upgrade(s, i)
  }
  C.duty(s, 7)
  assert.ok(F.lure(s))
  assert.equal(s.admiralty.salvage, 5)
  assert.ok(G.sail(s, 1, 'trade'))
  s = restore(s)
  assert.ok(s.battle.trip.kraken)
  assert.equal(s.admiralty.salvage, 0)
  assert.equal(s.admiralty.lure, false)
  assert.equal(F.forecast(s).guard, 24)
  const poor = structuredClone(s)
  poor.hp = 20
  for (const v of poor.ships.slice(1)) v.hull = 20
  assert.equal(F.auto(poor), null)
  const gold = s.gold
  let rage = false
  while (s.battle) {
    assert.ok(s.battle.round < 20)
    rage ||= F.forecast(s).rage
    assert.ok(G.turn(s, F.auto(s)))
    s = restore(s)
  }
  assert.ok(rage)
  assert.equal(s.admiralty.krakens, 1)
  assert.equal(s.gold - gold, 6000)
  assert.equal(s.admiralty.salvage, 12)
  assert.ok(!s.bossWin)
})
test('legacy company defaults and imported values are checked', () => {
  const s = rich()
  delete s.company
  const updated = restore(s)
  assert.deepEqual(updated.company, C.init())
  updated.company.duties.sales = 'yes'
  assert.throws(() => restore(updated))
  updated.company.duties = {}
  updated.company.name = 'Test"<'
  assert.throws(() => restore(updated))
})
