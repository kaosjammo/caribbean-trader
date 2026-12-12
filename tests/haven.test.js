const assert = require('node:assert/strict')
const test = require('node:test')
const G = require('../engine')
const { H, T, D, W, C, F } = G
const reload = (s) => G.restore(JSON.stringify(s))
function home() {
  const s = G.start(19)
  s.world.mode = 'free'
  s.gold = 60000
  s.world.expeditions = 1
  assert.ok(H.found(s, 'Coral Crown'))
  assert.ok(H.visit(s))
  return s
}
test('a new captain must discover the cove. The return fare is protected even with an empty purse', () => {
  const s = G.start(8)
  s.gold = 6000
  assert.equal(H.found(s, 'Lagoon'), false)
  s.stats.voyages = 8
  assert.equal(H.found(s, '<svg>'), false)
  assert.ok(H.found(s, 'Molly’s Bay'))
  s.day = 10
  s.food = 0
  const before = s.gold
  assert.ok(H.visit(s))
  assert.equal(s.gold, before - 13)
  assert.equal(G.sail(s, 1, 'safe'), false)
  assert.ok(D.build(s, 7, 0))
  s.cargo[2] = 2
  s.cost[2] = 50
  assert.ok(W.transfer(s, 2, true))
  assert.equal(s.home.store[2], 2)
  assert.equal(s.cost[2], 0)
  assert.ok(W.transfer(s, 2, false))
  assert.equal(s.home.store[2], 0)
  s.home.store[0] = s.home.store[2] = 6
  s.gold = 0
  assert.ok(H.leave(s))
  assert.equal(s.home.store[6], 1)
  assert.equal(s.gold, 0)
  assert.equal(s.day, 12)
  assert.equal(H.leave(s), false)
  assert.deepEqual(reload(s), s)
})
test('all pieces can be placed, mirrored, snapped, stored and retrieved without a second charge', () => {
  const s = home()
  s.staff = [0, 1, 2, 3]
  s.stage = 7
  s.admiralty.krakens = 1
  s.admiralty.cleared = 1
  s.admiralty.salvage = 80
  s.industry.made = 10
  s.industry.seals = 8
  s.industry.relics = 5
  H.club(s).wins = 2
  for (let i = 0; i < 9; i++) D.build(s, 7, i)
  for (let i = 6; i < 22; i++) s.home.store[i] = 6
  assert.ok(H.names.length >= 60)
  for (let id = 0; id < H.names.length; id++) {
    if (!H.installed(s, id)) assert.ok(H.place(s, id, 394, 400), H.names[id] + ' ' + H.gate(s, id))
  }
  assert.ok(H.style(s, 'biome', 3))
  assert.ok(H.style(s, 'style', 3))
  const n = s.home.store[14]
  H.style(s, 'biome', 0)
  H.style(s, 'biome', 3)
  assert.equal(s.home.store[14], n)
  const o = s.home.items.at(-1)
  o.flip = true
  o.room = -1
  s.home.snap = true
  const before = s.gold
  assert.ok(H.place(s, o.id, 334, 370, s.home.items.length - 1))
  assert.equal(o.x, 320)
  assert.equal(s.gold, before)
  assert.deepEqual(reload(s), s)
  o.angle = 24
  assert.throws(() => reload(s))
})
test('vault, careening, sea fort, masterwork and private fence use real holdings', () => {
  const s = home()
  for (const id of [1, 4, 5, 6]) assert.ok(H.place(s, id, 340, 340))
  const gold = s.gold
  assert.equal(H.bank(s, -200), false)
  assert.ok(H.bank(s, 500))
  assert.equal(s.gold, gold - 500)
  assert.equal(H.bank(s, -501), false)
  assert.ok(H.bank(s, -500))
  s.hp = 43
  H.service(s, 5)
  assert.equal(s.hp, 100)
  s.cargo[5] = 7
  H.service(s, 4)
  assert.equal(s.heat, 0)
  assert.equal(s.cargo[5], 2)
  const risk = G.plan(s, 2).risk
  s.home.items.find((o) => o.id === 1).room = -1
  assert.equal(G.plan(s, 2).risk, risk + 6)
  const power = F.power(s)
  s.cargo[19] = 1
  s.cargo[11] = 2
  assert.ok(D.refit(s))
  assert.equal(F.power(s), power + 8)
  assert.equal(D.refit(s), false)
})
test('gala takes supplies from store then hold and checks the guest invitation', () => {
  const s = home()
  s.home.store[6] = 2
  s.home.store[7] = 1
  s.cargo[7] = 1
  s.cargo[10] = 1
  s.cargo[16] = 1
  assert.equal(H.host(s, 2), false)
  s.world.branches[3].assets.push(5)
  assert.ok(H.host(s, 2))
  assert.equal(s.home.store[7] + s.cargo[7] + s.cargo[16], 0)
  assert.equal(H.host(s, 0), false)
  const before = s.gold
  assert.ok(H.converse(s, H.companions[H.companion(s)][2]))
  assert.equal(s.club.met, s.day)
  assert.equal(s.gold, before)
  assert.equal(H.converse(s, 3), false)
  assert.ok(s.club.charmed > s.day)
})
test('a brush-off permits paid company, with one speech check per day', () => {
  const s = home()
  H.leave(s)
  W.build(s, 5)
  s.seed = 1100
  s.cargo[6] = 1
  assert.ok(H.converse(s, 4))
  assert.equal(s.cargo[6], 0)
  assert.match(H.converse(s, (H.companions[H.companion(s)][2] + 1) % 3), /parrot/)
  assert.equal(H.converse(s, 0), false)
  const before = s.gold
  s.heat = 3
  H.converse(s, 3)
  assert.equal(s.heat, 1)
  assert.equal(s.gold, before - 85)
})
test('a lost ship is tracked and its exact deed, name and upgrades can be recovered', () => {
  let s = home()
  G.purchase(s, 1)
  const v = s.ships[1]
  v.colour = 1
  v.cannons = 2
  v.gear = [0, 2]
  v.name = 'Grey Gull'
  assert.equal(T.start(s, 0, 0, 's0'), false)
  assert.ok(T.start(s, 0, 0, 's1'))
  assert.equal(H.leave(s), false)
  assert.ok(T.forfeit(s))
  s = reload(s)
  assert.equal(s.ships.length, 1)
  assert.ok(H.leave(s))
  s.club.lost.track = true
  assert.ok(G.sail(s, s.club.lost.to, 'trade'))
  assert.ok(s.battle.trip.pursuit)
  assert.equal(s.battle.foes[0].type, v.type)
  s.battle.hp = s.battle.foes[0].hp = 10
  s.seed = 1
  G.turn(s, 'board')
  assert.equal(s.prize.deed, true)
  s = reload(s)
  assert.ok(G.settle(s, 'capture'))
  assert.equal(s.club.lost, null)
  assert.deepEqual(s.ships[1], { ...v, hull: 15 })
  assert.deepEqual(reload(s), s)
})
test('only expendable ships, property and actual resources can be wagered once', () => {
  const s = home()
  G.purchase(s, 0)
  s.cargo[2] = 30
  assert.equal(T.start(s, 0, 0, 's1'), false)
  s.cargo[2] = 0
  G.assign(s, 1, 2)
  assert.equal(T.start(s, 0, 0, 's1'), false)
  s.world.branches[0].assets.push(0, 4)
  assert.equal(T.start(s, 1, 1, 'p0-0'), false)
  D.build(s, 7, 0)
  s.home.store[6] = 8
  C.duty(s, 2)
  for (const key of ['w7-6', 'p0-4', 'c2']) {
    assert.ok(T.start(s, 1, 0, key))
    assert.equal(T.start(s, 1, 0, key), false)
    assert.deepEqual(reload(s), s)
    T.forfeit(s)
    assert.equal(T.forfeit(s), false)
  }
  assert.equal(s.home.store[6], 3)
  assert.deepEqual(s.world.branches[0].assets, [0])
  assert.equal(C.hired(s, 'cook'), false)
  assert.equal(T.start(s, 0, 1, 'g20'), false)
})
test('dice challenge, timing games and reload have a single settlement', () => {
  let s = home()
  const gold = s.gold
  T.start(s, 1, 0, 'g20')
  assert.equal(T.dice(s, 0), false)
  assert.equal(T.dice(s, 1, 1), false)
  for (let k = 0; k < 2; k++) {
    assert.ok(T.dice(s, 1, 2))
    s = reload(s)
    assert.equal(T.dice(s, 1, 2), false)
    if (s.club.game.bid) assert.ok(T.dice(s, 0))
    if (!s.club.game) break
  }
  if (s.club.game) T.forfeit(s)
  assert.notEqual(s.gold, gold)
  for (const game of [0, 2]) {
    const before = s.gold
    assert.ok(T.start(s, game, 0, 'g100'))
    for (let k = 0; k < 3; k++) assert.ok(T.play(s, 0))
    assert.equal(T.play(s, 0), false)
    assert.equal(s.gold, before + 70)
    assert.deepEqual(reload(s), s)
  }
})
test('losing a captain contract refunds the cargo bond and keeps the hull', () => {
  const s = home()
  G.purchase(s, 1)
  G.assign(s, 1, 3)
  const before = s.gold,
    bond = G.bond(s.ships[1])
  assert.ok(T.start(s, 0, 0, 'r1'))
  assert.ok(T.forfeit(s))
  assert.equal(s.gold, before + bond)
  assert.equal(s.ships[1].route, undefined)
  assert.deepEqual(reload(s), s)
})

test('3.0 stored game preserves an unfinished wager, ship, workshop and decorations', () => {
  const wager = require('./fixtures/wager-3.0.json')
  const restored = reload(wager)
  assert.deepEqual(restored, wager)
  assert.equal(restored.club.game.key, 's1')
  assert.ok(T.forfeit(restored))
  assert.equal(restored.club.lost.ship.id, 1)
  assert.ok(H.leave(restored))
  assert.equal(restored.home.store[6], 1)
})
test('the displayed speech odds follow the daily guest, charisma and shared drink', () => {
  const s = home()
  const i = H.companions[H.companion(s)][2]
  const before = H.chance(s, i)
  assert.equal(before, 58 + H.charisma(s) * 0.65)
  assert.equal(H.chance(s, (i + 1) % 3), 8 + H.charisma(s) * 0.65)
  s.home.party = 2
  s.cargo[6] = 1
  assert.ok(H.converse(s, 4))
  assert.ok(H.chance(s, i) > before)
})
