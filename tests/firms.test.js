const { test } = require('node:test')
const assert = require('node:assert/strict')
const G = require('../engine')
const F = G.X.firms
function prepare(seed = 4) {
  const s = G.start(seed)
  G.X.start(s)
  s.gold = 2_000_000
  G.C.charter(s, 'Blue Ribbon')
  return s
}
function negotiate(s, i, a = '0', b = '5') {
  F.act(s, 'inspect', String(i))
  F.act(s, 'open')
  F.act(s, 'move', a)
  F.act(s, 'move', b)
  return F.terms(s, i).price
}
const reload = (s) => G.restore(JSON.stringify(s))

test('houses compete for physical goods, lose fleets, reinvest profits and stay affordable in a long game', () => {
  let s = prepare()
  const value = F.value(s, 2)
  const before = s.stock[0][2]
  s.day += 4
  F.daily(s)
  assert.ok(s.stock[0][2] < before)
  assert.match(s.empire.firms.houses[0].report, /rum/)
  s.day += 10
  s.empire.firms.houses[0].cash = 8000
  F.daily(s)
  assert.equal(s.empire.firms.houses[0].ships, 2)
  assert.match(s.empire.firms.houses[2].report, /Marlin Line/)
  s = prepare()
  G.advance(s, 1200)
  s = reload(s)
  assert.ok(s.empire.firms.houses.some((h) => h.branches.length > 1))
  assert.ok(F.value(s, 2) > value)
  for (const [i, h] of s.empire.firms.houses.entries()) {
    assert.ok(h.cash <= 25000 && h.ships <= 12 && h.branches.length <= 7)
    assert.ok(F.value(s, i) < 500000)
  }
})

test('pressure, privateers, receivership, financing and dividends interact', () => {
  const s = prepare()
  const a = s.empire.firms.houses[0]
  const original = F.value(s, 0)
  assert.match(F.raid(s, 0, 10), /Marlin/)
  assert.equal(F.pressure(s, 0, 99999), 3020)
  assert.ok(F.value(s, 0) < original)
  G.advance(s, 5)
  assert.equal(a.cash, 0)
  assert.equal(F.grant(s, 0, 400), 0)
  F.act(s, 'inspect', '0')
  const gold = s.gold
  F.act(s, 'fund')
  F.act(s, 'fund')
  assert.equal(gold - s.gold, 2500)
  assert.equal(a.cash, 2500)
  assert.ok(F.allied(s, 0))
  assert.equal(F.raid(s, 0, 10), '')
  G.advance(s, 8)
  assert.ok(a.dividends > 0)
  assert.ok(!F.owns(s, 0))
})

test('a takeover requires two distinct tactics, their conditions at signing and the full live price', () => {
  let s = prepare()
  F.act(s, 'inspect', '0')
  F.act(s, 'open')
  F.act(s, 'move', '1')
  F.act(s, 'move', '2')
  F.act(s, 'move', '0')
  F.act(s, 'move', '0')
  s = reload(s)
  assert.deepEqual(F.terms(s, 0).moves, [0])
  assert.ok(F.terms(s, 0).price < F.value(s, 0))
  F.act(s, 'sign', String(F.terms(s, 0).price))
  assert.equal(F.count(s), 0)
  s.world.standing[0] = 2
  F.act(s, 'move', '1')
  const initial = F.terms(s, 0).price
  F.grant(s, 0, 200)
  const live = F.terms(s, 0).price
  assert.ok(live > initial)
  F.act(s, 'sign', String(initial))
  assert.equal(F.count(s), 0)
  s.gold = live - 1
  F.act(s, 'sign', String(live))
  assert.equal(s.gold, live - 1)
  assert.equal(F.count(s), 0)
  s.gold = live
  s.world.standing[0] = 0
  F.act(s, 'sign', String(live))
  assert.equal(F.count(s), 0)
  s.world.standing[0] = 2
  F.act(s, 'sign', String(live))
  assert.equal(s.gold, 0)
  assert.equal(s.world.standing[0], 0)
  assert.ok(F.owns(s, 0))
  assert.equal(F.pressure(s, 0, 2000), 0)
  G.advance(s, 60)
  assert.equal(s.empire.firms.houses[0].dividends, 0)
  G.advance(s, 40)
  assert.ok(reload(s).empire.firms.houses[0].dividends > 0)
})

test('counteroffers are binding, survive reload, and can close talks for eight days', () => {
  for (const accepted of [false, true]) {
    let s = prepare(accepted ? 4 : 85)
    const price = negotiate(s, 0)
    F.act(s, 'counter', String(price))
    s = reload(s)
    const h = s.empire.firms.houses[0]
    if (accepted) {
      assert.ok(h.talks.agreed)
      const lower = F.terms(s, 0).price
      assert.ok(lower < price)
      F.act(s, 'counter', String(lower))
      assert.equal(F.terms(s, 0).price, lower)
      G.advance(s, 8)
      assert.equal(h.talks, null)
    } else {
      assert.equal(h.talks, null)
      F.act(s, 'open')
      assert.equal(h.talks, null)
      G.advance(s, 8)
      F.act(s, 'open')
      assert.ok(h.talks)
    }
  }
})

test('even with little standing, all five houses can be purchased for substantial funds', () => {
  let s = prepare()
  const before = s.gold
  for (let i = 0; i < 5; i++) {
    const price = negotiate(s, i)
    assert.ok(price > 20000)
    F.act(s, 'sign', String(price))
    const balance = s.gold
    F.act(s, 'sign', String(price))
    assert.equal(s.gold, balance)
    assert.ok(F.allied(s, i))
    s = reload(s)
  }
  assert.equal(F.count(s), 5)
  assert.ok(before - s.gold > 200000)
  G.advance(s, 80)
  assert.ok(reload(s).empire.firms.houses.every((h) => h.dividends > 0))
})

test('malformed ledgers, invented negotiation terms and unsafe reports are rejected', () => {
  const s = prepare()
  negotiate(s, 0)
  for (const patch of [
    { cash: -1 },
    { ships: 42 },
    { branches: [0, 0] },
    { report: '<script>' },
    { owned: true },
    { talks: { end: 8, moves: [0, 0], agreed: false } },
    { talks: { end: 8, moves: [5], agreed: true } },
  ]) {
    const copy = structuredClone(s)
    Object.assign(copy.empire.firms.houses[0], patch)
    assert.throws(() => reload(copy))
  }
})
test('existing rival development carries over and a takeover settles open disputes', () => {
  const s = G.start(31)
  s.gold = 2_000_000
  G.C.charter(s, 'Blue Ribbon')
  G.L.init(s)
  assert.ok(G.L.create(s, 'Kit Walker', 0, 0))
  s.world.rivalGold = 30000
  s.seas.rivals[0].rank = 3
  s.seas.rivals[0].hate = 4
  s.seas.rivals[1].status = 'captive'
  s.seas.rivals[2].status = 'crew'
  assert.ok(G.L.order(s, 'rival', 0))
  G.X.start(s)
  assert.equal(s.empire.firms.houses[0].cash, 25000)
  assert.equal(s.empire.firms.houses[2].ships, 7)
  for (let i = 2; i < 5; i++) {
    const price = negotiate(s, i)
    F.act(s, 'sign', String(price))
    assert.equal(G.L.order(s, 'rival', i - 2), false)
  }
  assert.equal(s.seas.order, null)
  assert.equal(s.seas.rivals[0].hate, 0)
  assert.deepEqual(
    reload(s).seas.rivals.map((r) => r.status),
    ['free', 'free', 'crew']
  )
})
