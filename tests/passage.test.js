const test = require('node:test')
const assert = require('node:assert/strict')
const G = require('../engine')
const { P, W, D, ports } = G
const reload = (s) => G.restore(JSON.stringify(s))
function story() {
  const s = G.start(413)
  s.world.mode = 'story'
  s.dismissedLesson = true
  P.start(s)
  W.decide(s, 0)
  return s
}
test('campaign gates, margin, distinct sales and partial deliveries survive reload', () => {
  let s = story()
  s.stage = 1
  W.decide(s, 1)
  assert.ok(G.trade(s, 2, 8, true))
  assert.ok(G.trade(s, 2, 1, false))
  assert.equal(P.finish(s), false)
  s.port = 1
  s.visited.push(1)
  G.trade(s, 2, 2, false)
  G.trade(s, 2, 2, false)
  assert.deepEqual(s.passage.marks, [1])
  assert.equal(reload(s).passage.margin, 4 * (G.quote(s, 2).sell - 29))
  assert.ok(P.finish(s))
  assert.equal(P.finish(s), false)
  P.start(s, 6)
  s.port = 0
  assert.ok(G.trade(s, 1, 4, true))
  assert.equal(G.C.manifest(s).lines.find((l) => l.i === 1).qty, 0)
  assert.ok(P.deliver(s))
  assert.equal(P.deliver(s), false)
  s = reload(s)
  assert.equal(s.passage.loads[0], 4)
  assert.ok(G.trade(s, 1, 5, true))
  assert.ok(P.deliver(s))
  assert.equal(s.cargo[1], 3)
  assert.ok(P.finish(s))
  for (const patch of [
    { step: 13 },
    { marks: [1, 1] },
    { marks: ['<'] },
    { base: -1 },
    { loads: [0] },
  ]) {
    assert.throws(() => reload({ ...s, passage: { ...s.passage, ...patch } }))
  }
})
test('full campaign from one sloop with real economy, voyages and chapter gates', (t) =>
  campaign(t, false))
test('full campaign with Empire activated automatically at crossing eight', (t) => campaign(t, true))
function campaign(t, empire) {
  let s = story()
  if (empire) s.empirePending = true
  const guard = () => assert.ok(s.day < 6000, 'stalled at ' + s.passage.step + ' on day ' + s.day)
  function fund(n) {
    while (s.gold < n) {
      guard()
      G.work(s)
    }
  }
  function sail(to, mode = 'safe') {
    if (s.port === to) return
    guard()
    fund(500)
    G.supply(s, 'repair')
    assert.ok(G.sail(s, to, mode))
    while (s.battle) {
      assert.ok(G.turn(s, G.intent(s.battle) === 1 ? 'brace' : 'press'))
      if (s.prize) G.settle(s, 'ransom')
    }
    if (s.world.event !== null) assert.ok(W.resolve(s, false) || W.resolve(s, true))
    s = reload(s)
  }
  function buy(i, n) {
    while (n > 0) {
      guard()
      fund(5 * G.catalogue[i][1] * n)
      const q = Math.min(G.limit(s, i, true), n)
      if (!q) {
        G.work(s)
        continue
      }
      assert.ok(G.trade(s, i, q, true))
      n -= q
    }
  }
  function ship() {
    fund(1200)
    assert.ok(G.purchase(s, 0))
  }
  function trade(i, to) {
    sail(ports.findIndex((p) => p[4] === i))
    buy(i, 10)
    sail(to)
    while (s.cargo[i] && !G.trade(s, i, s.cargo[i], false)) {
      guard()
      G.work(s)
    }
  }
  function letter() {
    fund(100)
    if (!W.listen(s, true) || !W.job(s, 'letter')) {
      G.work(s)
      return
    }
    sail(s.world.job.to, 'trade')
  }
  function route() {
    if (s.ships.every((b, i) => !i || b.route)) ship()
    fund(1000)
    const to = ports.findIndex((_, i) => i !== s.port && !s.ships.some((b) => b.route?.to === i))
    assert.ok(G.assign(s, s.ships.find((b) => b.id && !b.route).id, to))
  }
  function solve() {
    const p = s.passage,
      { kind, orders, qty } = P.current(p)
    const next = ports.findIndex((_, i) => !p.marks.includes(i) && i !== s.port)
    switch (kind) {
      case 'markets':
      case 'imports':
        if (!p.step && s.cargo[2]) G.trade(s, 2, s.cargo[2], false)
        else trade(ports[next][5], next)
        break
      case 'goods': {
        const i = G.goods.findIndex((_, i) => !p.marks.includes(i))
        trade(i, i === 3 ? 5 : i === 5 ? 4 : i === 4 ? 2 : i === 2 ? 1 : i === 1 ? 0 : 3)
        break
      }
      case 'safe':
      case 'sound':
        sail(next)
        break
      case 'quick':
        sail((s.port + 1) % 7, 'trade')
        break
      case 'crew':
      case 'navigator':
        fund(800)
        assert.ok(G.hire(s, s.staff.length))
        break
      case 'cargo': {
        const [to, i] = orders.find(([to]) => p.loads[to] < qty)
        sail(to)
        buy(i, Math.min(G.free(s), qty - p.loads[to]))
        assert.ok(P.deliver(s))
        break
      }
      case 'contracts': {
        const j = G.contract(s)
        buy(j.i, j.qty)
        s.job = G.contract(s)
        sail(s.job.to, 'trade')
        G.claim(s)
        if (s.job) {
          s.job = null
          G.trade(s, j.i, s.cargo[j.i], false)
        }
        break
      }
      case 'jobs':
      case 'sites':
        letter()
        break
      case 'fit':
        fund(300)
        assert.ok(W.refit(s, 0, 0))
        break
      case 'warehouse':
      case 'farm':
      case 'house': {
        const i = { warehouse: 0, farm: 2, house: 1 }[kind]
        sail(
          s.world.branches.findIndex((b) => !b.assets.includes(i) && (i !== 2 || b.assets.includes(0)))
        )
        fund(1200)
        assert.ok(W.build(s, i))
        break
      }
      case 'stored':
        buy(1, 12)
        assert.ok(W.transfer(s, 1, true))
        break
      case 'made':
        sail(1)
        fund(4000)
        if (!s.industry?.works[1].length) assert.ok(D.build(s, 1, 0))
        for (const i of [0, 2]) {
          buy(i, 6)
          assert.ok(W.transfer(s, i, true))
        }
        G.advance(s, 3)
        break
      case 'refined':
        if (!s.cargo[6]) {
          sail(1)
          // Extra crossings and cargo losses can exhaust the first batch.
          if (empire && !s.world.branches[1].store[6]) {
            for (const i of [0, 2]) {
              buy(i, 8)
              assert.ok(W.transfer(s, i, true))
            }
            G.advance(s, 4)
          }
          assert.ok(W.transfer(s, 6, false))
        }
        sail(next)
        assert.ok(G.trade(s, 6, 1, false))
        break
      case 'ships':
        ship()
        break
      case 'lanes':
        route()
        break
      case 'routes':
        if (!s.ships.some((b) => b.route)) route()
        G.advance(s, 3)
        break
      case 'explore':
        fund(200)
        while (s.food < 4) G.work(s)
        assert.ok(W.explore(s, 0))
        break
      case 'hunts':
        while (s.ships.length < 7) ship()
        if (s.admiralty.to === null) G.F.track(s)
        if (s.port === s.admiralty.to) sail((s.port + 1) % 7)
        sail(s.admiralty.to)
        break
      default:
        assert.fail(kind)
    }
  }
  G.trade(s, 2, 24, true)
  sail(1)
  assert.ok(G.complete(s))
  for (let stage = 1; stage <= 6; stage++) {
    assert.ok(W.decide(s, stage % 2))
    for (let k = 0; k < 12; k++) {
      assert.ok(P.active(s))
      assert.equal(G.complete(s), false)
      assert.equal(G.plan(s, stage === 2 ? 3 : 6).boss, false)
      for (let n = 0; !P.progress(s).done; n++) {
        assert.ok(n < 60, 'stalled step ' + s.passage.step + ' ' + P.current(s.passage).kind)
        solve()
        s = reload(s)
      }
      assert.ok(P.finish(s))
      s = reload(s)
    }
    assert.ok(!P.active(s))
    if (stage === 3) {
      sail(4)
      buy(1, 16)
    }
    if (stage === 6) for (const b of s.ships) if (b.route) G.recall(s, b.id)
    const dest = [null, 2, 3, 4, null, 0, 6][stage]
    if (dest !== null && !G.ready(s)) {
      if (dest === s.port) sail(0)
      sail(dest)
    }
    assert.ok(G.complete(s), 'chapter ' + stage)
    s = reload(s)
  }
  assert.equal(s.stage, 7)
  assert.equal(s.passage.step, 72)
  assert.equal(!!s.empire, empire)
  if (empire) assert.equal(s.empire.legacy.battle, 0)
  t.diagnostic(s.stats.voyages + ' crossings, day ' + s.day)
}
