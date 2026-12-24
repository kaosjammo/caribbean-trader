const { test } = require('node:test')
const assert = require('node:assert/strict')
const G = require('../engine')
const { X } = G
const reload = (s) => G.restore(JSON.stringify(s))
test('only new campaigns with a pending ledger open automatically after crossing nine', () => {
  for (const pending of [true, false]) {
    let s = G.start(444)
    s.world.mode = 'free'
    s.food = 90
    if (pending) s.empirePending = true
    for (const to of [1, 0, 1, 0, 1, 0, 1, 0, 1]) {
      assert.equal(s.empire, undefined)
      G.supply(s, 'repair')
      assert.ok(G.sail(s, to, 'safe'))
      while (s.battle) G.turn(s, 'yield')
      if (s.world.event !== null) {
        G.W.resolve(s, false)
        if (s.empirePending && s.stats.voyages >= 9) X.start(s)
      }
      s = reload(s)
    }
    assert.equal(!!s.empire, pending)
    assert.equal(s.empirePending, undefined)
    if (!pending) assert.ok(X.start(s))
    const bank = structuredClone(s)
    assert.equal(X.start(s), false)
    assert.deepEqual(reload(s), bank)
    assert.equal(s.empire.since, s.day)
  }
})
test('short campaign requires a decision before Voss and rejects missing or contradictory ledgers', () => {
  const s = G.start(511)
  s.gold = 10000
  s.world.mode = 'story'
  s.stage = 6
  s.world.decisions = Array(6).fill(0)
  for (let n = 0; n < 4; n++) assert.ok(G.purchase(s, 0))
  assert.ok(X.start(s))
  assert.equal(G.plan(s, 6).boss, false)
  assert.ok(G.W.decide(s, 0))
  assert.equal(G.plan(s, 6).boss, true)
  assert.ok(G.sail(s, 6, 'trade'))
  assert.equal(reload(s).battle.name, 'Admiral Voss')
  for (const key of X.keys) {
    const copy = structuredClone(s)
    delete copy.empire[key]
    assert.throws(() => reload(copy))
  }
  assert.throws(() => reload({ ...s, empirePending: true }))
})
test('acquired companies cannot ambush, intercept, sell a duplicate branch or offer a new race', () => {
  const s = G.start(445)
  s.gold = 1_000_000
  G.C.charter(s, 'Even Keel')
  G.L.init(s)
  G.L.create(s, 'Iris', 0, 0)
  X.start(s)
  const r = s.seas.rivals[0]
  r.hate = 4
  assert.equal(G.plan(s, r.to).mission.kind, 'rival')
  for (const i of [2, 0]) {
    for (const cmd of ['inspect ' + i, 'open', 'move 0', 'move 5']) X.act(s, 'dofirms ' + cmd)
    X.act(s, 'dofirms sign ' + X.firms.terms(s, i).price)
    assert.ok(X.firms.owns(s, i))
  }
  r.hate = 4
  assert.equal(G.L.intercept(s, { to: r.to, trips: 2 }), false)
  assert.equal(G.L.order(s, 'rival', 0), false)
  assert.equal(G.L.treaty(s, 0, 'pact'), false)
  assert.equal(G.plan(s, r.to).mission, undefined)
  assert.equal(G.W.job(s, 'race'), false)
  assert.equal(G.D.compete(s, 'buyout'), false)
  assert.deepEqual(reload(s), s)
})
