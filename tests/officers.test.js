const test = require('node:test')
const assert = require('node:assert/strict')
const G = require('../engine')
const { crew } = G.X
const load = (s) => G.restore(JSON.stringify(s))
const act = (s, command, i) => G.X.act(s, 'docrew ' + command + ' ' + i).msg
function start(...officers) {
  const s = G.start(42)
  s.world.mode = 'free'
  s.gold = 150000
  for (const i of officers) assert.ok(G.hire(s, i))
  assert.ok(G.X.start(s))
  return s
}
function sail(s, to) {
  G.supply(s, 'repair')
  assert.ok(G.sail(s, to, 'safe'))
  if (s.battle) assert.ok(G.turn(s, 'yield'))
  if (s.world.event !== null) assert.ok(G.W.resolve(s, false) || G.W.resolve(s, true))
  load(s)
}
test('the clerk, a return voyage, standing and rescue survive the same save', () => {
  let s = start(0)
  const before = s.gold
  act(s, 'back', 0)
  act(s, 'back', 0)
  act(s, 'fund', 0)
  assert.equal(s.gold, before - 180)
  sail(s, 2)
  s.world.standing[2] = 2
  s = load(s)
  const cash = s.gold
  const days = G.plan(s, 6, 'safe').days
  act(s, 'fund', 0)
  assert.equal(s.gold, cash - 720)
  assert.equal(G.plan(s, 6, 'safe').days, days - 1)
  assert.equal(crew.saving(s, 3, 4), 0)
  s = load(s)
  s.cargo[0] = 4
  assert.ok(G.sail(s, 1, 'raid'))
  s.hp = 1
  const money = s.gold
  s = load(s)
  assert.ok(G.turn(s, 'press'))
  assert.equal(s.report.title, 'Broke away')
  assert.equal(s.gold, money)
  assert.equal(s.cargo[0], 4)
  assert.equal(s.hp, 20)
  assert.match(s.report.detail, /Amara/)
  s = load(s)
  assert.ok(G.sail(s, 0, 'raid'))
  s.hp = 1
  assert.ok(G.turn(s, 'press'))
  assert.equal(s.report.title, 'Towed to shore')
  assert.equal(s.cargo[0], 2)
  load(s)
})
test('Kit’s apprentices build a working master brig without exceeding the charter', () => {
  const s = start(1)
  act(s, 'back', 1)
  act(s, 'fund', 1)
  act(s, 'build', 1)
  assert.equal(s.ships.length, 1)
  sail(s, 1)
  sail(s, 0)
  s.admiralty.salvage = 4
  const money = s.gold
  act(s, 'fund', 1)
  act(s, 'build', 1)
  assert.equal(s.gold, money - 1800 - 3600)
  const b = load(s).ships[1]
  assert.equal(b.master, true)
  assert.equal(G.F.strength(b), G.hulls[1].power + 8)
  assert.ok(G.W.gear(b, 2) && G.W.gear(b, 4))
  s.gold = 999999
  for (let j = 0; j < 62; j++) act(s, 'build', 1)
  assert.equal(load(s).ships.length, 60)
  assert.equal(s.gold, 999999 - 58 * 3600)
})
test('crossing Tomás twice helps a rival, costs his service and leaves a path back', () => {
  let s = start(2)
  act(s, 'sell', 2)
  sail(s, 5)
  const h = s.empire.firms.houses[0]
  const reserve = h.cash
  const before = s.gold
  act(s, 'betray', 2)
  act(s, 'betray', 2)
  assert.equal(s.gold, before + 600)
  assert.equal(h.cash, reserve + 800)
  assert.equal(s.world.service[2], 0)
  assert.equal(G.has(s, 2), false)
  s = load(s)
  assert.ok(G.hire(s, 2))
  act(s, 'amend', 2)
  assert.equal(crew.broker(s), false)
  sail(s, 0)
  sail(s, 5)
  const prior = G.X.firms.terms(s, 0)
  act(s, 'amend', 2)
  assert.ok(crew.broker(load(s)))
  assert.equal(G.X.firms.terms(s, 0).markup, prior.markup - 5)
  assert.equal(s.empire.crew[2].regard, 55)
  s.world.morale = 85
  G.advance(s, 28)
  assert.equal(load(s).empire.crew[2].regard, 75)
})
test('boarding an escort as the flagship falls preserves the rescue and the save', () => {
  for (const funded of [true, false]) {
    const s = start(0)
    act(s, 'back', 0)
    sail(s, 2)
    if (funded) act(s, 'fund', 0)
    const to = G.W.state(s.day, s).convoy
    assert.ok(G.sail(s, to, 'raid'))
    const b = s.battle
    b.hp -= b.foes[1].hp - 1
    b.foes[1].hp = 1
    b.mark = 1
    s.hp = 1
    s.seed = 2
    const fight = load(s)
    assert.ok(G.turn(fight, 'board'))
    assert.equal(fight.report.title, funded ? 'Broke away' : 'Towed to shore')
    assert.equal(load(fight).empire.crew[0].rescued, funded)
  }
})
test('taking sides affects cabin rapport and loyalty, and Elias brings his cutters to battle', () => {
  const s = start(1, 3)
  G.L.init(s)
  G.L.create(s, 'Mallory', 0, 2)
  act(s, 'back', 3)
  assert.equal(s.seas.bonds[3].trust, 70)
  assert.equal(s.seas.bonds[1].trust, 50)
  assert.equal(s.seas.rapport[4], 0)
  sail(s, 3)
  const power = G.F.power(s)
  act(s, 'fund', 3)
  assert.equal(G.F.power(s), power + 8)
  crew.trust(s, 3, -28)
  assert.equal(s.empire.crew[3].regard, 62)
  assert.ok(G.sail(s, 0, 'raid'))
  s.hp = 1
  assert.equal(crew.rescue(s), false)
  assert.ok(G.turn(s, 'press'))
  assert.equal(s.report.title, 'Towed to shore')
  assert.equal(load(s).empire.crew[3].rescued, false)
})
test('campaign posts, poor captains and forged officer records', () => {
  const s = start(0)
  s.world.mode = 'classic'
  s.stage = 1
  act(s, 'sell', 0)
  sail(s, 2)
  const before = structuredClone(s)
  act(s, 'betray', 0)
  assert.deepEqual(s, before)
  assert.ok(G.ready(s))
  s.gold = 0
  act(s, 'fund', 0)
  assert.equal(s.empire.crew[0].outcome, null)
  for (const patch of [
    { regard: 101 },
    { opening: '<img>' },
    { defectedTo: 5 },
    { rescued: true },
    { voyage: 100 },
    { outcome: 'crossed' },
  ]) {
    const bad = structuredClone(s)
    Object.assign(bad.empire.crew[0], patch)
    assert.throws(() => load(bad))
  }
  s.empire.crew.pop()
  assert.throws(() => load(s))
})
