const test = require('node:test')
const assert = require('node:assert/strict')
const G = require('../engine')
const { W, D, L, C } = G
const { estates: E, firms: F } = G.X
const load = (s) => G.restore(JSON.stringify(s))
const buy = (s, i) => E.act(s, 'buy', String(i))
function start() {
  const s = G.start(190)
  s.world.mode = 'free'
  s.gold = 3_000_000
  assert.ok(C.charter(s, 'South Sea Company'))
  G.X.start(s)
  return s
}
function sign(s) {
  L.init(s)
  assert.ok(L.create(s, 'Kit Walker', 0, 0))
}
function acquire(s, i) {
  F.act(s, 'inspect', String(i))
  F.act(s, 'open')
  F.act(s, 'move', '0')
  F.act(s, 'move', '5')
  F.act(s, 'sign', String(F.terms(s, i).price))
  assert.ok(F.owns(s, i))
}
test('Port purchases deduct existing holdings, preserve inventories and enforce workshop, charter and branch rules', () => {
  const s = start()
  assert.match(buy(s, 1), /warehouse/)
  assert.ok(W.build(s, 0))
  assert.ok(D.build(s, 0, 0))
  s.world.branches[0].store[0] = 15
  const cash = s.gold
  buy(s, 0)
  buy(s, 1)
  assert.equal(
    s.gold,
    cash -
      W.offices.slice(1).reduce((n, v) => n + v[1], 0) -
      D.guilds.slice(1, 8).reduce((n, v, i) => n + D.guildCost(i + 1), 0)
  )
  assert.equal(s.world.branches[0].store[0], 15)
  assert.equal(E.titles(s, 0), 16)
  assert.match(buy(s, 2), /eight crates/)
  assert.match(buy(s, 3), /standing/)
  s.world.standing[0] = 3
  buy(s, 3)
  assert.ok(D.concession(s, 0).charter)
  buy(s, 4)
  assert.ok(D.concession(s, 0).bought)
  const after = load(s)
  for (const i of [0, 1, 3, 4]) buy(s, i)
  assert.deepEqual(s, after)
})
test('Deeds affect risk, prices, salvage, standing and dividends and a Crown grant protects its port', () => {
  const s = start()
  const bank = s.gold
  s.gold = 5399
  buy(s, 5)
  assert.equal(E.count(s), 0)
  s.gold = bank
  const rum = G.quote(s, 2, 0).buy
  const timber = G.quote(s, 1, 0).sell
  const risk = G.plan(s, 0).risk
  buy(s, 5)
  assert.equal(G.plan(s, 0).risk, risk - 12)
  assert.equal(E.risk(s, 0), 12)
  assert.equal(E.risk(s, 1), 0)
  buy(s, 13)
  assert.equal(E.count(s), 7)
  assert.equal(
    bank - s.gold,
    E.sectors.slice(0, 7).reduce((n, v) => n + v[1], 0)
  )
  assert.ok(G.quote(s, 2, 0).buy < rum)
  assert.ok(G.quote(s, 1, 0).sell > timber)
  assert.equal(E.factor(s, 0, 2), 0.9)
  assert.equal(E.factor(s, 0, 1), 1.12)
  assert.equal(E.factor(s, 1, 2), 1)
  assert.match(buy(s, 12), /cabin/)
  sign(s)
  s.seas.war = { blocked: 0, attack: 1, defence: 0, aid: 0, sortie: false, end: s.day }
  assert.match(buy(s, 12), /blockade/)
  s.seas.war = null
  buy(s, 12)
  assert.equal(L.flag(s, 0), 3)
  assert.ok(L.appoint(s, 0))
  s.seas.war = { blocked: 0, attack: 1, defence: 3, aid: 0, sortie: true, end: s.day }
  const perDay = E.revenue(s)
  G.advance(s, 4)
  assert.equal(s.empire.estates.income, 4 * perDay)
  assert.equal(s.admiralty.salvage, 1)
  assert.equal(s.world.standing[0], 1)
  assert.equal(L.flag(s, 0), 3)
  assert.equal(s.seas.governors[0], 0)
  assert.deepEqual(load(s), s)
})
function dominantCompany() {
  const s = start()
  sign(s)
  s.world.expeditions = 1
  D.init(s).made = 8
  for (let p = 0; p < 7; p++) {
    s.port = p
    if (p) s.visited.push(p)
    s.world.standing[p] = 3
    for (const i of [0, 1, 2, 3, 13, 12]) buy(s, i)
    assert.equal(E.titles(s, p), 26)
  }
  assert.equal(E.count(s), 56)
  assert.equal(E.dominant(s), false)
  acquire(s, 0)
  for (let p = 0; p < 7; p++) assert.equal(E.titles(s, p), 27)
  const before = load(s)
  buy(s, 4)
  assert.deepEqual(s, before)
  for (let i = 1; i < 5; i++) {
    assert.equal(E.dominant(s), false)
    acquire(s, i)
  }
  assert.equal(E.dominant(s), true)
  return s
}
test('All 189 titles and five negotiated buyouts unlock a persistent, reversible choice of trade policy', () => {
  const s = dominantCompany()
  const original = E.revenue(s)
  assert.equal(E.risk(s, 3), 47)
  E.act(s, 'policy', '1')
  assert.equal(E.revenue(s), Math.floor(original * 1.5))
  assert.equal(E.risk(s, 3), 17)
  E.act(s, 'policy', '0')
  assert.equal(s.empire.estates.policy, 1)
  const restored = load(s)
  G.advance(restored, 30)
  E.act(restored, 'policy', '0')
  assert.equal(restored.empire.estates.policy, 0)
  assert.equal(E.dominant(load(restored)), true)
})
test('Losing a property at the tables ends tolls and clears either policy’s cooldown before autosave', () => {
  for (const policy of [1, 0]) {
    let s = dominantCompany()
    s.port = 0
    const base = E.revenue(s)
    E.act(s, 'policy', '1')
    if (policy === 0) {
      G.advance(s, 30)
      E.act(s, 'policy', '0')
    }
    assert.ok(G.H.found(s, 'Copper Cay'))
    assert.ok(G.H.visit(s))
    assert.equal(s.empire.estates.policy, policy)
    assert.ok(s.empire.estates.next > s.day)
    assert.ok(G.T.start(s, 1, 0, 'p0-4'))
    s = load(s)
    assert.ok(G.T.forfeit(s))
    assert.equal(E.dominant(s), false)
    s = load(s)
    assert.equal(s.empire.estates.policy, 0)
    assert.equal(s.empire.estates.next, 0)
    assert.equal(E.risk(s, 0), 27)
    assert.ok(s.log.some((entry) => entry.msg.includes('passage policy')))
    const income = s.empire.estates.income
    assert.ok(G.H.leave(s))
    assert.equal(s.empire.estates.income - income, base)
    buy(s, 0)
    s = load(s)
    assert.ok(E.dominant(s))
    assert.equal(E.revenue(s), base)
    E.act(s, 'policy', '1')
    assert.equal(load(s).empire.estates.policy, 1)
  }
})
test('Malformed deeds, forged Crown grants and premature company tolls cannot be imported', () => {
  for (const change of [
    (x) => x.deeds.pop(),
    (x) => x.deeds[0].push(true),
    (x) => (x.deeds[0][0] = 1),
    (x) => (x.deeds[1][7] = true),
    (x) => x.deeds[1].fill(true),
    (x) => (x.income = -1),
    (x) => (x.next = 99),
    (x) => (x.policy = 1),
  ]) {
    const s = start()
    sign(s)
    change(s.empire.estates)
    assert.throws(() => load(s))
  }
})

test('Marlin acquired before founding workshops conveys all branches without starting a second industry', () => {
  const s = start()
  acquire(s, 0)
  const purchased = load(s)
  assert.equal(E.titles(s, 0), 1)
  assert.equal(E.titles(s, 6), 1)
  assert.equal(D.blocked(s, 4), true)
  buy(s, 4)
  assert.deepEqual(s, purchased)
})

test('A single starting sloop can reach total control with earned funds and developed rivals', (t) => {
  let s = G.start(190)
  s.world.mode = 'free'
  assert.ok(C.charter(s, 'Crossing'))
  G.X.start(s)
  sign(s)
  function work() {
    assert.ok(s.day < 5000, 'Stalled at day ' + s.day)
    G.work(s)
  }
  function fund(gold) {
    while (s.gold < gold) work()
  }
  function purchase(i) {
    assert.match(buy(s, i), /acquired|control all/)
  }
  function sail(p) {
    assert.ok(s.stats.voyages < 40, 'No chart fragments after 40 voyages')
    fund(1000)
    G.supply(s, 'repair')
    if (s.seas.unrest) L.settle(s, 'pay')
    assert.ok(G.sail(s, p, 'safe'))
    if (s.battle) assert.ok(G.turn(s, 'yield'))
    if (s.world.event !== null) W.resolve(s, false) || W.resolve(s, true)
    s = load(s)
  }
  fund(1100)
  assert.ok(W.build(s, 1))
  fund(9300)
  purchase(0)
  fund(3000)
  assert.ok(C.duty(s, 6))
  assert.ok(D.build(s, 0, 0))
  for (let i = 0; i < 8; i++) {
    while (!G.trade(s, 0, 2, true)) work()
    assert.ok(W.transfer(s, 0, true))
    work()
  }
  assert.ok(s.industry.made >= 8)
  for (let p = 0; p < 7; p++) {
    if (p) sail(p)
    fund(200000)
    if (p) purchase(0)
    purchase(1)
    purchase(13)
    while (s.world.standing[p] < 3 || s.seas.war?.blocked === p) work()
    purchase(3)
    purchase(12)
  }
  while (!s.world.found.length) sail((s.port + 1) % 7)
  assert.ok(W.explore(s, 0))
  for (let p = 0; p < 7; p++) {
    if (s.port !== p) sail(p)
    fund(3100)
    purchase(2)
  }
  for (let i = 0; i < 5; i++) {
    fund(500000)
    acquire(s, i)
  }
  assert.ok(E.dominant(load(s)))
  t.diagnostic(
    'All holdings and rivals secured on day ' + s.day + ' with ' + s.gold + ' gold remaining.'
  )
})
