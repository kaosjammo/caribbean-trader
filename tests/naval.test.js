const test = require('node:test')
const assert = require('node:assert/strict')
const G = require('../engine')
const { F, W } = G
const reload = (s) => G.restore(JSON.stringify(s))

function fleet(...types) {
  const s = G.start(42)
  s.gold = 100000
  s.food = 1000
  for (const t of types) assert.ok(G.purchase(s, t))
  return s
}

test('convoy order and hull follow the vessel when captains depart and flagships change', () => {
  const s = fleet(1, 2, 0, 1)
  s.hp = 51
  s.ships[3].hull = 74
  assert.equal(F.support(s), 3)
  assert.ok(G.assign(s, 2, 1))
  assert.equal(F.support(s), 2)
  assert.equal(F.lead(s, 2), false)
  assert.equal(F.upgrade(s, 2), false)
  assert.ok(F.lead(s, 4, true))
  assert.deepEqual(
    F.line(s).map((b) => b.id),
    [0, 4, 1]
  )
  assert.equal(F.support(s), 1)
  assert.ok(F.lead(s, 3))
  assert.equal(s.hp, 74)
  assert.equal(F.hp(s, s.ships[1]), 51)
  assert.equal(F.repairBill(s), 150)
  assert.equal(F.repairBill(reload(s)), 150)
  const before = s.gold
  assert.ok(G.supply(s, 'repair'))
  assert.equal(s.gold, before - 150)
  assert.equal(F.repairBill(s), 0)
})

test('escorts carry on and reserves fill a gap even if the flagship is disabled', () => {
  let s = fleet(0, 0, 1)
  assert.ok(G.sail(s, 1, 'raid'))
  s.hp = 1
  assert.ok(G.turn(s, 'press'))
  s = reload(s)
  assert.equal(s.hp, 0)
  assert.deepEqual(
    F.line(s).map((v) => v.id),
    [1, 2, 3]
  )
  assert.equal(F.support(s), 0)
  assert.equal(F.lead(s, 2), false)
  assert.equal(F.upgrade(s, 1), false)
  assert.ok(G.turn(s, 'yield'))
  assert.equal(s.hp, 15)
  assert.equal(F.repairBill(s), 170)
  assert.ok(G.supply(s, 'repair'))
  assert.equal(reload(s).hp, 100)
})

test('cover, enemy orders, armour, interruptions, Mend and Surge', () => {
  const s = fleet(1, 2)
  assert.ok(W.refit(s, 2, 1))
  assert.ok(W.refit(s, 0, 4))
  assert.ok(G.sail(s, 1, 'raid'))
  const b = s.battle
  assert.equal(b.kits, 2)
  assert.equal(F.forecast(s).guard, 8)
  assert.equal(G.turn(s, 'surge'), false)
  b.cover = 2
  assert.equal(F.forecast(s).armour, 7)
  assert.ok(G.turn(s, 'brace'))
  assert.equal(F.hp(s, s.ships[2]), 99)
  assert.equal(b.cover, undefined)
  assert.equal(F.forecast(s).attacker.role, 'Guard')
  assert.equal(F.forecast(s).incoming, 44)
  assert.ok(F.select(s, 1))
  assert.equal(F.forecast(s).guard, 0)
  assert.ok(G.turn(s, 'surge'))
  assert.equal(b.focus, 0)
  assert.equal(b.foes[1].hp, 0)
  assert.equal(F.select(s, 1), false)
  assert.ok(b.foes[0].hp < 65 && b.foes[2].hp < 38)
  assert.match(b.record, /interrupted/)
  s.hp = 30
  b.cover = 2
  assert.ok(G.turn(s, 'patch'))
  assert.equal(s.hp, 62)
  assert.equal(b.kits, 1)
  assert.equal(reload(s).battle.round, 4)
})

test('cannon tiers consume gold and salvage once and utility fittings work outside combat', () => {
  const s = fleet()
  const before = F.power(s)
  assert.ok(F.upgrade(s, 0))
  assert.equal(s.gold, 99620)
  assert.equal(F.power(s), before + 5)
  assert.equal(F.upgrade(s, 0), false)
  assert.equal(s.gold, 99620)
  s.world.found = [0]
  assert.ok(W.refit(s, 0, 7))
  assert.ok(W.explore(s, 0))
  assert.equal(s.admiralty.salvage, 2)
  assert.ok(F.upgrade(s, 0))
  assert.equal(s.admiralty.salvage, 0)
  assert.equal(F.power(s), before + 11)
  s.admiralty.salvage = 5
  assert.ok(F.upgrade(s, 0))
  assert.equal(F.upgrade(s, 0), false)
  assert.equal(F.power(reload(s)), before + 20)
  const risk = G.plan(s, 4).risk
  assert.ok(W.refit(s, 0, 6))
  assert.equal(G.plan(s, 4).risk, Math.max(0, risk - 10))
})

test('all six bounty fleets pay their advertised prizes, then return stronger', () => {
  let s = fleet(2, 2, 2)
  s.world.mode = 'free'
  s.world.career = 1
  s.admiralty.salvage = 21
  for (const id of [1, 2, 3]) {
    assert.ok(F.lead(s, id))
    for (let i = 0; i < 3; i++) assert.ok(F.upgrade(s, id))
  }
  const first = F.hunt(s)
  for (let n = 0; n < 6; n++) {
    const h = F.hunt(s)
    assert.equal(h.kind, n)
    assert.ok(F.track(s))
    assert.equal(G.plan(s, h.to, 'raid').hunt, false)
    assert.equal(G.plan(s, h.to, 'safe').risk, 100)
    assert.ok(G.sail(s, h.to, 'safe'))
    assert.equal(s.battle.name, h.name)
    const gold = s.gold,
      salvage = s.admiralty.salvage,
      ships = s.battle.foes.length
    while (s.battle) {
      s = reload(s)
      assert.ok(s.battle.round < 20)
      assert.ok(G.turn(s, F.intent(s.battle) === 1 ? 'brace' : s.battle.focus ? 'surge' : 'press'))
    }
    assert.equal(s.report.title, 'Victory')
    assert.equal(s.gold, gold + h.price)
    assert.equal(s.admiralty.salvage, salvage + ships + 1)
    assert.equal(s.admiralty.to, null)
    G.supply(s, 'repair')
  }
  assert.equal(s.admiralty.cleared, 6)
  assert.ok(F.hunt(s).hp > first.hp)
  assert.ok(F.hunt(s).price > first.price)
})

test('failed hunts can be retried and campaign battles have priority', () => {
  const s = fleet()
  s.admiralty.cleared = 4
  F.track(s)
  s.stage = 2
  assert.equal(G.plan(s, 3).boss, true)
  assert.equal(G.plan(s, 3).hunt, false)
  s.stage = 3
  assert.ok(G.sail(s, 3, 'trade'))
  assert.equal(s.battle.trip.hunt, true)
  assert.ok(G.turn(s, 'yield'))
  assert.equal(s.admiralty.to, 3)
  assert.equal(s.admiralty.cleared, 4)
  F.track(s)
  assert.notEqual(F.hunt(s).to, s.port)
})

test('old encounters resume as one opponent and invalid fleet saves are refused', () => {
  const s = fleet()
  G.sail(s, 1, 'raid')
  G.turn(s, 'brace')
  delete s.admiralty
  delete s.battle.foes
  delete s.battle.kits
  delete s.battle.mark
  delete s.battle.trip.hunt
  const modern = reload(s)
  assert.equal(modern.battle.foes[0].hp, s.battle.hp)
  assert.equal(modern.battle.focus, 14)
  assert.equal(modern.battle.round, 2)
  assert.ok(G.turn(modern, 'surge'))
  for (const damage of [
    (s) => (s.ships[0].cannons = 4),
    (s) => (s.admiralty.salvage = -1),
    (s) => s.battle.hp++,
    (s) => (s.battle.mark = 3),
    (s) => (s.battle.foes[0].role = 'Guard'),
    (s) => (s.battle.cover = 2),
    (s) => (s.battle.kits = 6),
    (s) => (s.hp = 0),
  ]) {
    const bad = structuredClone(modern)
    damage(bad)
    assert.throws(() => reload(bad))
  }
})
