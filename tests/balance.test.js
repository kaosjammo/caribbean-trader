const test = require('node:test')
const assert = require('node:assert/strict')
const G = require('../engine')
const { seeds, raid, automate } = require('./balance')
const load = (s) => G.restore(JSON.stringify(s))

test('the silver convoy rewards bringing an escort without closing the first ordinary raid', () => {
  for (const [mode, count] of [
    ['relaxed', 1],
    ['captain', 2],
    ['cutthroat', 3],
  ]) {
    const s = G.start(32)
    s.difficulty = mode
    const to = G.W.state(s.day).convoy
    const plan = G.plan(s, to, 'raid')
    assert.ok(G.sail(s, to, 'raid'))
    assert.equal(s.battle.trip.watch, plan.watch)
    assert.equal(s.battle.foes.length, count)
    assert.deepEqual(load(s), s)
    s.battle.trip.watch = 50
    assert.throws(() => load(s))
    const wins = (types) => seeds.filter((seed) => raid(G, mode, seed, types).capture).length
    const solo = wins([])
    if (mode === 'relaxed') assert.equal(solo, seeds.length)
    else {
      assert.ok(solo < seeds.length / 2)
      assert.ok(wins([1]) > seeds.length * 0.8)
    }
    assert.ok(raid(G, mode, 45, [], false).won)
  }
})

test('heat at departure determines the escort even if the crossing reduces it', () => {
  const s = G.start(31)
  s.heat = 3
  s.day = 4
  const to = 1
  const t = G.plan(s, to, 'raid')
  assert.equal(t.convoy, false)
  assert.equal(t.watch, 1)
  assert.ok(G.sail(s, to, 'raid'))
  assert.equal(s.battle.foes.length, 2)
  assert.equal(s.heat, 6)
  assert.ok(G.turn(s, 'brace'))
  assert.deepEqual(load(s), s)
})

test('prize discount applies only to the captured hull, and leaves fittings at full resale rate', () => {
  const s = G.start(21)
  s.gold = 10000
  G.purchase(s, 1)
  G.F.upgrade(s, 1)
  const full = G.yard(s, 1).price
  s.ships[1].prize = true
  const revised = G.yard(s, 1).price
  assert.equal(revised, full - 0.3 * G.hulls[1].price)
  s.difficulty = 'relaxed'
  assert.equal(G.yard(s, 1).price, full)
  s.difficulty = 'cutthroat'
  const before = s.gold
  assert.ok(G.manage(s, 1, 'sell'))
  assert.equal(s.gold - before, revised)
})

test('competing routes share demand in both directions and release it immediately on recall', () => {
  const s = G.start(91)
  s.gold = 25000
  G.purchase(s, 0)
  G.purchase(s, 1)
  G.assign(s, 1, 6, 1)
  assert.equal(G.C.routeRate(s, 0, 6, s.ships[1]), 100)
  assert.equal(G.C.routeRate(s, 0, 6), 74)
  G.assign(s, 2, 6)
  G.advance(s, 1)
  assert.equal(s.ships[1].route.from, 6)
  assert.equal(s.ships[2].route.from, 0)
  assert.equal(G.C.routeRate(s, 6, 0, s.ships[2]), 74)
  assert.equal(G.C.routeRate(s, 0, 3), 100)
  s.difficulty = 'cutthroat'
  assert.equal(G.C.routeRate(s, 0, 6, s.ships[1]), 65)
  assert.ok(G.recall(s, 2))
  assert.equal(G.C.routeRate(s, 0, 6, s.ships[1]), 100)
  assert.deepEqual(load(s), s)
})

test('reinvesting every payout on one route grows a fleet without reaching the cap by day 100', () => {
  for (const seed of seeds.slice(0, 6)) {
    const captain = automate(G, 'captain', seed)
    const hard = automate(G, 'cutthroat', seed)
    assert.ok(captain.ships >= 6 && captain.ships < 30)
    assert.ok(hard.ships >= 4 && hard.ships < 25)
    assert.ok(automate(G, 'relaxed', seed).ships > captain.ships)
  }
})
