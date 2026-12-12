const test = require('node:test')
const assert = require('node:assert/strict')
const G = require('../engine')
const { F, W } = G
const legacy = require('./fixtures/battle-2.2.json')
const reload = (s) => G.restore(JSON.stringify(s))
function fleet(...types) {
  const s = G.start(13)
  s.gold = 1000000
  s.food = 1000
  for (const type of types) assert.ok(G.purchase(s, type))
  return s
}

test('2.2 save keeps the battle, cargo, trading captain, order and default volley', () => {
  const s = reload(legacy)
  assert.deepEqual(s, legacy)
  assert.equal(F.volley(s), F.forecast(s).damage)
  assert.ok(F.ammo(s, 'chain'))
  assert.equal(s.battle.round, 2)
  assert.equal(F.forecast(s).target.id, 2)
  assert.equal(s.battle.mark, 2)
  assert.equal(G.turn(s, 'board'), false)
  assert.equal(F.ammo(s, 'fake'), false)
  F.select(s, 0)
  assert.equal(G.turn(s, 'press'), true)
  assert.ok(s.battle.foes[0].chain)
  assert.equal(G.escapeChance(s), 90)
  assert.deepEqual(reload(s), s)
})

test('status effects last through two more turns, grape allows a higher threshold, Auto returns to round', () => {
  const s = fleet()
  G.sail(s, 1, 'raid')
  const b = s.battle,
    v = b.foes[0]
  const basic = F.volley(s)
  F.ammo(s, 'chain')
  assert.ok(F.volley(s) < basic)
  G.turn(s, 'press')
  assert.equal(v.chain, 2)
  assert.equal(F.forecast(s).incoming, 12)
  G.turn(s, 'brace')
  assert.equal(v.chain, 1)
  G.turn(s, 'brace')
  assert.equal(v.chain, undefined)
  v.hp = b.hp = 32
  assert.equal(F.boarding(s), 0)
  F.ammo(s, 'grape')
  b.focus = 0
  G.turn(s, 'press')
  assert.ok(v.hp > v.max * 0.3)
  assert.ok(F.boarding(s) > 0)
  assert.equal(F.forecast(s).incoming, 15)
  assert.ok(F.auto(s))
  assert.equal(b.shot, 'round')
})

test('capture during battle is saved once, joins after landing and preserves the enemy hull class', () => {
  let s = reload(legacy)
  F.ammo(s, 'grape')
  G.turn(s, 'press')
  assert.ok(G.turn(s, 'board'))
  s = reload(s)
  assert.equal(s.prize.type, 1)
  assert.equal(s.battle.foes[2].hp, 0)
  assert.equal(G.turn(s, 'press'), false)
  assert.equal(F.auto(s), null)
  assert.equal(G.settle(s, 'capture'), true)
  assert.equal(G.settle(s, 'capture'), false)
  s = reload(s)
  const v = s.ships.at(-1)
  assert.equal(v.prize, true)
  assert.equal(v.type, 1)
  assert.equal(v.hull, 0)
  assert.equal(F.support(s), 0)
  G.turn(s, 'yield')
  assert.equal(v.hull, 15)
  assert.equal(reload(s).ships.length, 5)
})

test('final boarding, failed attempts, ransom and automatic conversion at the ship cap', () => {
  for (const n of [1, 60]) {
    let s = fleet(...Array(n - 1).fill(0))
    F.track(s)
    G.sail(s, s.admiralty.to, 'trade')
    const b = s.battle
    b.hp = b.foes[0].hp = 5
    s.seed = 1900
    const morale = s.world.morale
    assert.ok(G.turn(s, 'board'))
    assert.equal(s.world.morale, morale - 4)
    assert.ok(!s.prize)
    const gold = s.gold
    s.seed = 1
    assert.ok(G.turn(s, 'board'))
    s = reload(s)
    assert.equal(s.report.title, 'Victory')
    if (n === 1) {
      assert.equal(s.prize.type, 3)
      assert.equal(G.settle(s, 'ransom'), true)
    } else assert.match(s.report.detail, /Fleet full/)
    assert.equal(s.prize, undefined)
    assert.equal(s.gold, gold + 490 + F.ransom(3))
    assert.equal(s.admiralty.salvage, 4)
    assert.equal(s.ships.length, n)
  }
})

test('schooners pass embargoes independently and freight ships take longer on both kinds of voyage', () => {
  const s = fleet(3, 4, 5)
  G.advance(s, 14)
  s.port = 4
  s.visited.push(4)
  const { blocked, ban } = W.state(s.day)
  const base = G.plan(s, blocked)
  assert.ok(base.blockade)
  assert.ok(W.embargo(s, blocked, ban))
  assert.equal(W.embargo(s, blocked, ban, s.ships[1]), false)
  const slow = G.routeDays(s.ships[3], s.port, blocked, 0)
  F.lead(s, 1)
  assert.equal(W.embargo(s, blocked, ban), false)
  assert.equal(W.embargo(s, blocked, ban, s.ships[1]), true)
  assert.equal(G.plan(s, blocked).blockade, false)
  assert.equal(G.plan(s, blocked).days, base.days - 1)
  assert.equal(G.routeDays(s.ships[0], s.port, blocked, 0), slow - 2)
  F.lead(s, 3)
  assert.equal(G.plan(s, blocked).days, base.days + 1)
  F.lead(s, 2)
  G.sail(s, blocked, 'raid')
  assert.equal(F.forecast(s).armour, 8)
  assert.equal(W.capacity(s.ships[1]), 280)
  assert.deepEqual(reload(s), s)
})

test('selling and storing protect the cargo, last active ship, captains and condition of replacement', () => {
  const s = fleet(4, 3)
  assert.ok(G.assign(s, 2, 1))
  assert.equal(G.manage(s, 2, 'sell'), false)
  assert.equal(G.manage(s, 2, 'layup'), false)
  assert.ok(G.trade(s, 2, 30, true))
  assert.equal(G.manage(s, 1, 'layup'), false)
  assert.equal(G.manage(s, 1, 'sell'), false)
  s.hp = 60
  s.ships[1].hull = 83
  assert.equal(G.manage(s, 0, 'layup'), true)
  assert.equal(s.hp, 83)
  assert.equal(G.total(s, 'hands'), 36)
  assert.equal(G.manage(s, 1, 'sell'), false)
  assert.equal(G.manage(s, 1, 'layup'), false)
  assert.equal(G.assign(s, 0, 2), false)
  assert.equal(F.lead(s, 0), false)
  assert.equal(W.refit(s, 0, 1), false)
  assert.equal(F.upgrade(s, 0), false)
  G.supply(s, 'repair')
  assert.equal(s.ships[1].hull, 60)
  s.port = 1
  assert.equal(G.manage(s, 0, 'launch'), false)
  s.port = 0
  assert.ok(G.manage(s, 0, 'launch'))
  assert.ok(W.refit(s, 0, 0))
  assert.ok(F.upgrade(s, 0))
  const gold = s.gold
  assert.ok(G.manage(s, 0, 'sell'))
  assert.equal(s.gold, gold + Math.floor((1100 + 240 + 380) * 0.6))
  assert.deepEqual(reload(s), s)
  for (let i = 0; i < 65; i++) {
    G.purchase(s, 0)
    assert.ok(G.manage(s, s.ships.at(-1).id, 'sell'))
  }
  assert.deepEqual(reload(s), s)
})

test('Kraken is exempt from special volleys and boarding, honours go to the winning line', () => {
  const s = fleet(4, 4, 4)
  s.stats.voyages = 20
  s.admiralty.salvage = 6
  F.lure(s)
  G.sail(s, 1, 'trade')
  assert.equal(F.ammo(s, 'grape'), false)
  assert.equal(F.boarding(s), 0)
  assert.equal(G.turn(s, 'board'), false)
  s.battle.foes[0].hp = 1
  G.turn(s, 'press')
  assert.ok(s.ships.slice(0, 3).every((v) => v.krakenBane))
  assert.ok(!s.ships[3].krakenBane)
  assert.deepEqual(reload(s), s)
})

test('reject invalid dispositions, reserved slots and malformed status values', () => {
  for (const edit of [
    (s) => (s.ships[0].laidUp = 0),
    (s) => (s.ships[3].laidUp = 0),
    (s) => (s.ships[1].laidUp = 7),
    (s) => (s.ships[1].type = 6),
    (s) => (s.battle.shot = 'other'),
    (s) => (s.battle.foes[0].grape = 3),
    (s) => (s.battle.foes[0].chain = -1),
    (s) => (s.prize = { type: 1, name: '<pirate>' }),
  ]) {
    const s = structuredClone(legacy)
    edit(s)
    assert.throws(() => reload(s))
  }
})
