const test = require('node:test')
const assert = require('node:assert/strict')
const G = require('../engine')
const { court } = G.X
const copy = (s) => G.restore(JSON.stringify(s))
function start(signed = true) {
  const s = G.start(42)
  s.world.mode = 'free'
  s.gold = 120000
  if (signed) {
    G.L.init(s)
    assert.ok(G.L.create(s, 'Fletcher', 0, 2))
  }
  G.X.start(s)
  G.C.charter(s, 'The Red Anchor')
  return s
}
function dock(s, p) {
  if (!s.visited.includes(p)) s.visited.push(p)
  s.port = p
}
function sign(s, cmd) {
  const before = s.gold
  const result = G.X.act(s, 'docourt ' + cmd)
  assert.equal(result.next, 'xcourt')
  assert.ok(s.gold < before, cmd + ' failed · ' + result.msg)
  copy(s)
}
function declined(s, cmd) {
  const before = structuredClone(s)
  court.act(s, cmd)
  assert.deepEqual(s, before)
}

test('port ballots and treaty terms are exclusive and affect actual bids and crossings', () => {
  const s = start(false)
  declined(s, 'import')
  declined(s, '__proto__')
  declined(s, 'declare')
  const cash = s.gold
  s.gold = 1799
  declined(s, 'navy')
  s.gold = cash
  const before = G.quote(s, 2).buy
  const risk = G.plan(s, 0).risk
  sign(s, 'navy')
  assert.equal(G.plan(s, 0).risk, risk - 6)
  declined(s, 'civil')
  sign(s, 'export')
  assert.ok(G.quote(s, 2).buy < before)
  assert.equal(court.factor(s, 0, 1), 1)
  declined(s, 'import')
  declined(s, 'sanction')
  sign(s, 'ally')
  assert.equal(court.risk(s, 0), 16)
  assert.ok(court.allied(copy(s), 0))
  declined(s, 'ally')
})

test('sanctions weaken a rival branch and enable a revolt, while expiring sanctions allow treaties', () => {
  const s = start()
  sign(s, 'civil')
  sign(s, 'import')
  dock(s, 1)
  const crown = s.empire.firms.houses[1]
  const cash = crown.cash
  sign(s, 'sanction')
  declined(s, 'revolt')
  assert.equal(court.factor(s, 1, 0), 0.8)
  assert.equal(court.factor(s, 1, 2), 1.15)
  assert.equal(court.risk(s, 1), -10)
  const control = copy(s)
  control.empire.court.ports[1].sanctions = 0
  G.advance(s, 1)
  G.advance(control, 1)
  assert.ok(crown.cash < cash)
  assert.equal(control.empire.firms.houses[1].cash - crown.cash, 80)
  assert.equal(G.X.markets.prosperity(control, 1) - G.X.markets.prosperity(s, 1), 2)
  const expired = copy(s)
  G.advance(expired, 8)
  assert.equal(court.factor(expired, 1, 0), 1)
  G.W.rep(expired, 12)
  sign(expired, 'export')
  sign(s, 'revolt')
  assert.equal(s.seas.owners[1], 3)
  assert.equal(G.E.tariff(s), 0)
  assert.equal(s.world.standing[3], -2)
  assert.equal(court.factor(s, 1, 0), 1)
  declined(s, 'revolt')
})

test('allies send relief once, preserve a live commission and cancel pending orders upon peace', () => {
  const s = start()
  dock(s, 1)
  sign(s, 'civil')
  sign(s, 'import')
  sign(s, 'ally')
  dock(s, 0)
  G.advance(s, 15)
  const war = s.seas.war
  assert.equal(war.blocked, 1)
  assert.equal(war.aid, 1)
  G.advance(s, 1)
  assert.equal(war.aid, 1)
  assert.ok(G.L.commission(s, war.defence))
  assert.ok(G.L.order(s, 'commission'))
  const fighting = copy(s)
  assert.ok(G.sail(fighting, 1, 'trade'))
  assert.equal(fighting.battle.trip.mission.kind, 'commission')
  declined(fighting, 'peace')
  assert.equal(copy(fighting).seas.war.blocked, 1)
  sign(s, 'peace')
  assert.equal(s.seas.order, null)
  assert.equal(s.seas.war, null)
  G.advance(s, 14)
  assert.equal(s.seas.war, null)
  G.advance(s, 1)
  assert.ok(s.seas.war)
})

test('a siege blocks local rebellion until a binding peace or a change of flag', () => {
  const s = start()
  dock(s, 1)
  G.advance(s, 20)
  assert.equal(s.seas.war.blocked, 1)
  assert.ok(s.empire.court.ports[1].stability <= 45)
  declined(s, 'revolt')
  declined(s, 'peace')
  copy(s)
  G.advance(s, 6)
  assert.equal(s.seas.war, null)
  sign(s, 'revolt')
  assert.equal(s.seas.owners[1], 3)
})

test('league, settlement and independence change income and draw a coalition that can be negotiated away', () => {
  const s = start()
  declined(s, 'settle')
  declined(s, 'league')
  s.stats.voyages = 8
  assert.ok(G.H.found(s, 'Wren’s Rest'))
  assert.ok(G.trade(s, 1, 8, true))
  sign(s, 'settle')
  assert.equal(s.cargo[1], 0)
  assert.equal(s.cost[1], 0)
  for (const p of [0, 1, 2]) {
    dock(s, p)
    sign(s, 'civil')
    sign(s, 'export')
  }
  sign(s, 'ally')
  sign(s, 'league')
  assert.equal(court.factor(s, 1, 2), 1.1)
  assert.equal(court.factor(s, 1, 0), 0.92)
  declined(s, 'declare')
  s.seas.owners[3] = 3
  s.seas.owners[4] = 3
  sign(s, 'declare')
  assert.equal(court.coalition(s), true)
  assert.equal(court.factor(s, 1, 2), 0.88)
  assert.equal(court.factor(s, 2, 4), 1.1)
  assert.equal(court.risk(s, 1), -15)
  assert.equal(court.risk(s, 4), 0)
  const before = s.gold
  court.daily(s)
  assert.equal(s.gold - before, 35 + 3 * 12 + 45 * 2)
  sign(s, 'summit')
  assert.equal(court.coalition(s), false)
  assert.equal(court.factor(s, 1, 2), 1.1)
  assert.equal(court.coalition({ ...s, day: s.day + 31 }), true)
  declined(s, 'summit')
})

test('political saves reject impossible state and invalid controls', () => {
  const s = start()
  for (const damage of [
    (c) => c.ports.pop(),
    (c) => (c.ports[0].ally = true),
    (c) => (c.ports[0].stability = 101),
    (c) => (c.ports[1].sanctions = 10),
    (c) => (c.town = true),
    (c) => (c.league = true),
    (c) => (c.sovereign = true),
    (c) => (c.section = 'constructor'),
    (c) => (c.relief = 12),
  ]) {
    const broken = structuredClone(s)
    damage(broken.empire.court)
    assert.throws(() => copy(broken))
  }
})
