const test = require('node:test')
const assert = require('node:assert/strict')
const G = require('../engine')
const L = G.X.legacy
const roundTrip = (s) => G.restore(JSON.stringify(s))
function story(vote = 0, stage = 6) {
  const s = G.start(368)
  s.dismissedLesson = true
  s.world.mode = 'story'
  s.stage = stage
  s.world.decisions = Array(stage + 1).fill(vote)
  s.gold = 100000
  assert.ok(G.X.start(s))
  return s
}
function visit(s, p) {
  s.port = p
  if (!s.visited.includes(p)) s.visited.push(p)
}

test('existing decisions take effect only in Empire story mode', () => {
  const s = story()
  const old = structuredClone(s)
  delete old.empire
  assert.equal(L.saving(old, 0, 2), 0)
  assert.equal(L.risk(old, 2), 0)
  assert.equal(G.plan(old, 2).days - G.plan(s, 2).days, 1)
  assert.equal(L.saving(s, 2, 0), 1)
  assert.equal(L.risk(s, 1), 9 + 5 + 7)
  assert.equal(L.risk(s, 3), 6 + 5 + 7)
  assert.equal(L.route(s), 0.05)
  s.world.morale = 59
  assert.equal(L.power(s), 0)
  s.world.morale = 60
  assert.equal(L.power(s), 5)
  assert.equal(L.contract(s), 0)
  assert.equal(roundTrip(s).empire.legacy.income, 0)
  const free = G.start()
  free.world.mode = 'free'
  G.X.start(free)
  assert.equal(L.risk(free, 2), 0)
  assert.equal(L.saving(free, 0, 2), 0)
  assert.equal(L.power(free), 0)
  assert.equal(L.route(free), 0)
  assert.equal(L.contract(free), 0)
})

test('first passage, merchant lights, patents and company tolls pay both sides', () => {
  const s = story(1)
  s.heat = 1
  assert.equal(L.risk(s, 1), -10)
  assert.equal(G.contract(s).reward - G.contract(G.start()).reward, 190)
  assert.ok(G.purchase(s, 0))
  assert.ok(G.assign(s, 1, 1))
  const [marlin, crown] = s.empire.firms.houses
  const before = [s.gold, marlin.cash, crown.cash]
  L.daily(s)
  assert.equal(s.gold - before[0], 6 + 14 + 8 + 30)
  assert.equal(marlin.cash - before[1], 19)
  assert.equal(crown.cash - before[2], 4)
  assert.equal(roundTrip(s).empire.legacy.income, 58)
  s.report = { detail: '' }
  L.land(s, {}, 'Victory')
  assert.equal(s.admiralty.salvage, 1)
  assert.match(s.report.detail, /salvage/)
})

test('sealed alternatives recheck costs, survive reload and unlock the final mobilisation', () => {
  let s = story(0, 2)
  G.P.start(s, 17)
  visit(s, 2)
  assert.ok(G.hire(s, 0))
  assert.ok(G.hire(s, 1))
  s.world.morale = 80
  s.food = 14
  assert.equal(L.seal(s, 17), false)
  s.food = 30
  assert.equal(L.seal(s, 23), false)
  assert.equal(L.seal(s, 17), true)
  assert.equal(L.seal(s, 17), false)
  assert.equal(s.food, 15)
  s = roundTrip(s)
  assert.equal(G.P.progress(s).sealed, true)
  assert.ok(G.P.finish(s))
  assert.equal(G.P.progress(s).done, false)
  assert.equal(L.alternative(s), null)
  s.stage = 6
  s.world.decisions = Array(7).fill(0)
  visit(s, 0)
  G.P.start(s, 71)
  for (let n = 0; n < 4; n++) assert.ok(G.purchase(s, 0))
  const x = s.empire.legacy
  x.seals = [11, 17, 23, 29, 35]
  assert.equal(L.seal(s, 71), false)
  x.seals.push(47)
  assert.ok(L.seal(s, 71))
  assert.ok(G.P.finish(s))
  assert.equal(roundTrip(s).passage.step, 72)
  assert.equal(G.plan(s, 6).boss, true)
})

test('reject malformed seals and unearned finale state', () => {
  const s = story(0, 2)
  G.P.start(s, 17)
  for (const patch of [
    { seals: [17, 17] },
    { seals: [23] },
    { seals: [12] },
    { turncoat: true },
    { battle: 0 },
    { income: -1 },
  ]) {
    const other = structuredClone(s)
    Object.assign(other.empire.legacy, patch)
    assert.throws(() => roundTrip(other))
  }
})

for (const [name, vote, defect] of [
  ['pilots', 0, false],
  ['company', 1, false],
  ['witnesses', 0, true],
  ['bribe', 1, true],
]) {
  test('Voss · ' + name + ' survive reload, battle and ending', () => {
    let s = story(vote)
    for (let n = 0; n < 4; n++) assert.ok(G.purchase(s, 4))
    if (defect) {
      visit(s, 2)
      const cash = s.gold
      L.act(s, 'turn')
      L.act(s, 'turn')
      assert.equal(s.gold, cash - (vote ? 2500 : 0))
      assert.ok(s.empire.legacy.turncoat)
    }
    assert.ok(G.sail(s, 6, 'safe'))
    s = roundTrip(s)
    assert.equal(s.battle.foes.length, defect ? 2 : 3)
    assert.equal(s.battle.kits, !defect && !vote ? 2 : 1)
    assert.equal(s.battle.focus, !defect && vote ? 12 : 0)
    assert.ok(L.finale(s) > 0)
    let rounds = 0
    while (s.battle) {
      assert.ok(++rounds <= 20)
      assert.ok(G.turn(s, 'press'))
      s = roundTrip(s)
    }
    assert.equal(s.bossWin, true)
    assert.ok(G.complete(s))
    assert.equal(roundTrip(s).empire.legacy.battle, defect ? 2 : vote)
    assert.match(L.ending(s), defect ? /cutter/ : vote ? /merchantmen/ : /school boat/)
  })
}
