const test = require('node:test')
const assert = require('node:assert/strict')
const G = require('../engine')
const { L, F, W } = G
const copy = (s) => G.restore(JSON.stringify(s))
function start(background = 3, seed = 42) {
  const s = G.start(seed)
  s.world.mode = 'free'
  s.gold = 120000
  L.init(s)
  assert.ok(L.create(s, 'Jane Reed', 0, background))
  return s
}
function fleet(s) {
  for (let i = 0; i < 6; i++) assert.ok(G.purchase(s, 4))
  F.lead(s, 1)
}
function fight(s, kind, i = 0) {
  assert.ok(L.order(s, kind, i))
  const to = s.seas.order.to
  assert.equal(G.plan(s, to).mission.kind, kind)
  assert.ok(G.sail(s, to, 'trade'))
  for (let round = 0; s.battle && round < 40; round++) {
    copy(s)
    const order = F.auto(s) || 'press'
    assert.ok(G.turn(s, order))
  }
  assert.equal(s.report?.title, 'Victory')
  copy(s)
}
test('legacy saves remain unchanged until signing, grades and equipment have real effects', () => {
  const legacy = G.start(12)
  assert.deepEqual(copy(legacy), legacy)
  const s = start(0)
  assert.equal(L.learn(s, 1), false)
  s.seas.xp = 8
  const power = F.power(s)
  assert.ok(L.learn(s, 1))
  assert.ok(L.learn(s, 1))
  assert.equal(F.power(s), power + 8)
  assert.equal(L.equip(s, 9), false)
  assert.equal(L.create(s, 'Other', 5, 2), false)
  for (const damage of [
    (x) => (x.name = '<script>'),
    (x) => (x.rivals[0].to = 7),
    (x) => (x.levels[2] = 3),
    (x) => x.unlocked.pop(),
    (x) => x.spent++,
    (x) => (x.bonds[0].ship = '<img>'),
    (x) => (x.order = { kind: 'ghost', to: 10, i: 0 }),
  ]) {
    const bad = structuredClone(s)
    damage(bad.seas)
    assert.throws(() => copy(bad))
  }
})
test('rivals upgrade and hunt, with story, bounty and cautious crossing priority', () => {
  const s = start()
  G.advance(s, 40)
  const r = s.seas.rivals[0]
  assert.ok(r.rank)
  assert.ok(L.treaty(s, 0, 'pact'))
  assert.ok(L.treaty(s, 0, 'break'))
  assert.equal(r.broken, 1)
  assert.equal(G.plan(s, 3).mission.kind, 'rival')
  assert.equal(G.plan(s, 3, 'safe').mission, undefined)
  s.admiralty.to = 3
  assert.ok(G.plan(s, 3).hunt)
  assert.equal(G.plan(s, 3).mission, undefined)
  s.world.mode = 'classic'
  s.stage = 2
  assert.ok(G.plan(s, 3).boss)
  assert.equal(G.plan(s, 3).mission, undefined)
  copy(s)
})
test('boarding a rival records the theft and preserves custody through prize settlement', () => {
  const s = start()
  fleet(s)
  L.order(s, 'rival', 0)
  G.sail(s, 2, 'trade')
  F.ammo(s, 'grape')
  G.turn(s, 'press')
  assert.ok(F.boarding(s) > 0)
  s.seed = 0
  G.turn(s, 'board')
  assert.ok(s.prize)
  assert.equal(s.seas.rivals[0].stolen, 1)
  const loaded = copy(s)
  assert.ok(G.settle(loaded, 'capture'))
  for (const choice of ['friend', 'recruit', 'ransom']) {
    const v = copy(loaded)
    const power = F.power(v),
      cash = v.gold
    assert.ok(L.treaty(v, 0, choice))
    assert.equal(L.treaty(v, 0, choice), false)
    if (choice === 'recruit') assert.equal(F.power(v), power + 5)
    if (choice === 'ransom') assert.ok(v.gold > cash && v.seas.rivals[0].hate >= 2)
    if (choice === 'friend') assert.ok(L.equip(v, 11))
    copy(v)
  }
})
test('a merchant can negotiate a smaller favour and earn an alliance', () => {
  const s = start(0)
  s.seas.xp = 4
  L.learn(s, 0)
  assert.ok(L.treaty(s, 0, 'pact'))
  s.port = 2
  s.visited.push(2)
  s.cargo[1] = 3
  assert.equal(L.treaty(s, 0, 'deliver'), false)
  assert.ok(L.treaty(s, 0, 'bargain'))
  assert.equal(s.cargo[1], 0)
  assert.equal(s.seas.rivals[0].status, 'friend')
  copy(s)
})
test('sieges change flags, reserve supplies and pay relief only on delivery', () => {
  const s = start()
  G.advance(s, 14)
  const w = s.seas.war
  assert.equal(w.blocked, 1)
  assert.ok(W.state(s.day, s).war)
  const lost = copy(s)
  G.advance(lost, 12)
  assert.equal(L.flag(lost, 1), w.attack)
  assert.equal(G.C.reserved(s, 2), 12)
  s.port = 1
  s.visited.push(1)
  s.cargo[2] = 12
  const cash = s.gold
  assert.ok(L.aid(s))
  assert.ok(L.aid(s))
  assert.equal(L.aid(s), false)
  assert.equal(s.gold - cash, 1080)
  G.advance(s, 12)
  assert.equal(L.flag(s, 1), w.defence)
  copy(s)
})
test('privateer victory settles a real siege, and an expired commission is never forced', () => {
  for (const side of ['attack', 'defence']) {
    const s = start()
    fleet(s)
    G.advance(s, 14)
    const w = s.seas.war
    L.commission(s, w[side])
    assert.ok(L.order(s, 'commission'))
    const late = copy(s)
    G.advance(late, 11)
    assert.equal(G.plan(late, 1).mission, undefined)
    fight(s, 'commission')
    G.advance(s, 1)
    assert.equal(L.flag(s, 1), w[side])
    copy(s)
  }
})
test('a conquered port waives duty and pays its appointed governor until it falls', () => {
  const s = start()
  fleet(s)
  assert.equal(L.order(s, 'siege', 1), false)
  s.stats.victories = 4
  fight(s, 'siege', 1)
  assert.equal(G.E.tariff(s), 0)
  assert.ok(L.equip(s, 9))
  assert.ok(L.appoint(s, 0))
  const total = s.world.officeGold
  G.advance(s, 1)
  assert.equal(s.world.officeGold - total, 24)
  G.advance(s, 27 - s.day)
  assert.notEqual(L.flag(s, 1), 3)
  assert.equal(s.seas.governors[1], -1)
  copy(s)
})
function search(s) {
  const x = s.seas
  x.parts += 3
  assert.ok(L.map(s))
  const c = x.chart
  assert.equal(L.survey(s, c.seen[0]), false)
  assert.equal(L.survey(s, 0), false)
  for (let j = 0; x.chart && j < 15; j++) {
    const choices = c.tiles.map((_, i) => i).filter((i) => L.reachable(c, i))
    const next = choices.find((i) => c.tiles[i] !== 4) ?? choices[0]
    assert.ok(L.survey(s, next))
    copy(s)
  }
  assert.ok(x.legend)
}
test('procedural charts survive reloads, give village supplies, cursed treasure and a legendary frigate', () => {
  const s = start()
  fleet(s)
  search(s)
  assert.ok(s.seas.curse)
  assert.ok(L.village(s))
  assert.equal(L.village(s), false)
  fight(s, 'serpent')
  assert.equal(s.admiralty.krakens, 0)
  assert.equal(s.seas.curse, false)
  F.restoreHull(s, 100)
  search(s)
  assert.ok(s.ships.at(-1).master)
  fight(s, 'ghost')
  assert.equal(s.seas.finds, 2)
  assert.equal(s.seas.legend, null)
})
test('chart generation varies, remains connected and never touches the weather seed', () => {
  const kinds = new Set()
  for (let seed = 1; seed <= 24; seed++) {
    const s = start(2, seed)
    s.seas.parts = 3
    s.food = 0
    L.map(s)
    const c = s.seas.chart
    assert.equal(s.seed, seed)
    kinds.add(c.site)
    assert.equal(L.survey(s, c.seen[0] - 4), false)
    s.food = 1
    assert.ok(L.survey(s, c.seen[0] - 4))
    assert.equal(s.food, 0)
  }
  assert.equal(kinds.size, 3)
})
test('officer gifts protect the flagship, cargo, active captains and stored hulls', () => {
  const s = start()
  G.hire(s, 0)
  G.hire(s, 1)
  assert.ok(L.mediate(s, 0))
  assert.ok(s.seas.rapport[0] > 0)
  assert.equal(L.gift(s, 0, 'ship', 0), false)
  G.purchase(s, 0)
  s.cargo[0] = 25
  assert.equal(L.gift(s, 0, 'ship', 1), false)
  s.cargo[0] = 0
  assert.ok(G.assign(s, 1, 1))
  assert.equal(L.gift(s, 0, 'ship', 1), false)
  G.recall(s, 1)
  assert.ok(G.manage(s, 1, 'layup'))
  assert.equal(L.gift(s, 0, 'ship', 1), false)
  G.manage(s, 1, 'launch')
  assert.ok(L.gift(s, 0, 'ship', 1))
  assert.ok(L.gift(s, 0, 'estate'))
  assert.equal(L.gift(s, 0, 'estate'), false)
  s.admiralty.salvage = 6
  assert.ok(L.gift(s, 1, 'dream'))
  assert.equal(L.gift(s, 1, 'dream'), false)
  assert.equal(s.ships.length, 1)
  copy(s)
})
test('romance takes three evenings and a later commitment, survives reloading and precludes a second partner', () => {
  const s = start()
  for (let i = 0; i < 3; i++) {
    assert.ok(L.date(s, 1))
    assert.equal(L.date(s, 1), false)
    G.advance(s, 3)
  }
  assert.ok(L.date(s, 1))
  G.advance(s, 1)
  assert.equal(L.date(s, 2), false)
  assert.equal(copy(s).seas.partner, 1)
})
test('neglect leads to mutiny, with a zero-gold resolution and a way to rehire', () => {
  const s = start()
  G.hire(s, 1)
  s.world.morale = 0
  for (const to of [1, 0]) {
    assert.ok(G.sail(s, to, 'safe'))
    if (s.battle) G.turn(s, 'yield')
    if (s.world.event !== null) W.resolve(s, false)
  }
  assert.ok(s.seas.unrest)
  assert.equal(G.sail(s, 1, 'trade'), false)
  s.gold = 0
  assert.ok(L.settle(s, 'stand'))
  assert.equal(s.staff.length, 0)
  s.gold = 500
  assert.ok(G.hire(s, 1))
  copy(s)
})

test('a year of changing flags, privateer letters and expeditions preserves every save', () => {
  let s = start(3, 103)
  // This is a save stress test. Fund a year of wages without requiring market trades.
  s.gold = 350000
  fleet(s)
  for (let i = 0; i < 4; i++) G.hire(s, i)
  const kinds = new Set()
  let sorties = 0
  while (s.day < 366) {
    if (s.world.event !== null) W.resolve(s, false) || W.resolve(s, true)
    s = copy(s)
    const x = s.seas
    if (x.unrest) L.settle(s, 'pay')
    F.restoreHull(s, 100)
    if (!x.legend && L.fragments(s) >= 3) {
      L.map(s)
      kinds.add(x.chart.site)
      while (x.chart) {
        const c = x.chart
        L.survey(
          s,
          c.tiles.findIndex((_, i) => L.reachable(c, i))
        )
      }
    }
    const w = x.war
    if (x.legend && x.legend.to !== s.port) L.order(s, x.legend.kind)
    else if (w && !w.sortie && w.blocked !== s.port) {
      L.commission(s, w.attack)
      L.order(s, 'commission')
    }
    const dest = x.order?.to ?? (s.port + 1) % 7
    const plan = G.plan(s, dest, 'trade')
    assert.ok(
      G.sail(s, dest, 'trade'),
      JSON.stringify({
        day: s.day,
        gold: s.gold,
        plan,
        event: s.world.event,
        port: s.port,
        unrest: x.unrest,
        hp: s.hp,
      })
    )
    if (plan.mission) {
      assert.equal(s.battle.name, L.enemy(plan.mission))
      sorties++
    }
    let rounds = 0
    while (s.battle) {
      assert.ok(++rounds < 40)
      s = copy(s)
      assert.ok(G.turn(s, F.auto(s) || 'press'))
    }
  }
  assert.ok(sorties > 10)
  assert.equal(kinds.size, 3)
  assert.ok(s.seas.season >= 15)
  assert.ok(s.seas.finds >= 10)
  copy(s)
})
