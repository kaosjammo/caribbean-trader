const { test } = require('node:test')
const assert = require('node:assert/strict')
const G = require('../engine')
const W = G.W
const reload = (s) => G.restore(JSON.stringify(s))
test('a legacy save acquires a new world and rejects untrusted text', () => {
  const s = G.start(10)
  delete s.world
  const loaded = reload(s)
  assert.deepEqual(loaded.world, W.init())
  W.listen(loaded)
  loaded.world.rumours[0].source = '<img>'
  assert.throws(() => reload(loaded))
})
test('compare arrival, not departure, without advancing a clock or rolling dice', () => {
  const s = G.start(41)
  s.gold = 2000
  const line = (s) => W.compare(s, 1, 'safe').rows.find((r) => r.i === 2)
  assert.equal(line(s).exact, false)
  W.listen(s)
  const n = s.world.rumours.length
  W.listen(s)
  assert.equal(s.world.rumours.length, n)
  const saved = structuredClone(s)
  assert.equal(line(s).source, 'Rumour')
  assert.deepEqual(s, saved)
  G.hire(s, 2)
  const forecast = line(s)
  assert.ok(forecast.exact)
  assert.ok(G.sail(s, 1, 'safe'))
  assert.equal(forecast.bid, G.quote(s, 2).sell)
  assert.notEqual(forecast.bid, G.quote(saved, 2, 1).sell)
})
test('round, secret jobs, map fragments, expeditions and criminal trade', () => {
  const s = G.start(5)
  W.listen(s)
  assert.equal(W.job(s, 'letter'), false)
  assert.ok(W.listen(s, true))
  assert.equal(W.listen(s, true), false)
  assert.ok(W.job(s, 'letter'))
  const to = s.world.job.to
  assert.ok(G.sail(s, to, 'safe'))
  if (s.battle) G.turn(s, 'yield')
  assert.equal(s.world.fragments, 1)
  W.fragment(s)
  assert.ok(W.explore(s, 0))
  assert.equal(W.explore(s, 1), false)
  assert.ok(G.trade(s, 5, 1, true))
  assert.ok(W.offload(s))
  assert.equal(G.hold(s), 0)
  assert.equal(s.heat, 3)
  assert.ok(W.job(s, 'silks'))
  G.advance(s, 9)
  assert.equal(s.world.job, null)
  assert.deepEqual(reload(s), s)
})
test('war, embargo and blockades end at the advertised time', () => {
  const s = G.start()
  G.advance(s, 14)
  const { war, blocked, ban, end } = W.state(s.day)
  assert.ok(war)
  assert.ok(G.plan(s, blocked).blockade)
  s.port = blocked
  assert.equal(G.limit(s, ban, true), 0)
  G.advance(s, end - s.day + 1)
  assert.ok(G.limit(s, ban, true) > 0)
  assert.ok(s.world.rivalGold)
})
test('island business, capacity and captain bond accounting', () => {
  const s = G.start()
  s.gold = 30000
  assert.equal(W.build(s, 2), false)
  for (let i = 0; i < 4; i++) assert.ok(W.build(s, i))
  assert.equal(W.build(s, 1), false)
  const before = s.gold
  s.world.career = 5
  G.advance(s, 8)
  assert.equal(s.gold - before, 8 * 28)
  assert.ok(s.world.rumours.length)
  assert.ok(W.transfer(s, 2, false))
  assert.equal(s.cargo[2], 16)
  assert.ok(W.transfer(s, 2, true))
  assert.ok(G.purchase(s, 1))
  const b = s.ships[1]
  for (let i = 0; i < 4; i++) assert.ok(W.refit(s, b.id, i))
  assert.equal(W.capacity(b), 72)
  assert.ok(!W.customise(s, b.id, '<b>', 2))
  assert.ok(W.customise(s, b.id, 'Marigold', 3))
  const balance = s.gold
  assert.ok(G.assign(s, b.id, 1, 1, 2))
  assert.equal(W.refit(s, b.id, 1), false)
  assert.equal(b.route.days, 1)
  assert.equal(b.route.good, 2)
  assert.ok(G.recall(s, b.id))
  assert.equal(s.gold, balance - 180)
  assert.deepEqual(reload(s), s)
})
test('both outcomes for all eight sea events survive reload and resolve once', () => {
  for (let i = 0; i < W.events.length; i++)
    for (const choice of [true, false]) {
      const s = G.start()
      G.sail(s, 1, 'safe')
      s.world.event = i
      const copy = reload(s)
      assert.equal(G.sail(copy, 2, 'safe'), false)
      assert.ok(W.resolve(copy, choice))
      assert.equal(W.resolve(copy, choice), false)
      assert.deepEqual(reload(copy), copy)
    }
})
test('free play has no mandatory bosses and no story rewards', () => {
  const s = G.start()
  s.world.mode = 'free'
  s.stage = 2
  assert.equal(G.plan(s, 3).boss, false)
  assert.equal(G.complete(s), false)
  assert.equal(W.decide(s, 1), false)
})
test('morale and loyalty unlock crew and veteran benefits', () => {
  const s = G.start()
  s.gold = 5000
  for (let i = 0; i < 4; i++) G.hire(s, i)
  for (let i = 0; i < 10; i++) {
    if (s.hp < 100) G.supply(s, 'repair')
    assert.ok(G.sail(s, s.port ? 0 : 1, 'safe'))
    if (s.world.event !== null) W.resolve(s, false)
  }
  assert.ok(s.world.service.every((x) => x === 5))
  assert.ok(s.ships[0].miles >= 10)
  W.loyalty(s, 80)
  assert.equal(W.crewBonus(s), 6)
  assert.equal(G.F.strength(s.ships[0]), 7)
  assert.equal(G.F.power(s), 12 + 7 + 6 + 6)
})
