const { test } = require('node:test')
const assert = require('node:assert/strict')
const G = require('../engine')
const { E, W, C } = G
const greedy = require('./curve')
const reload = (s) => G.restore(JSON.stringify(s))
function merchant(difficulty = 'captain', seed = 1) {
  const s = G.start(seed)
  s.difficulty = difficulty
  s.gold = 200000
  assert.ok(G.purchase(s, 2))
  s.stock[0][2] = 200
  return s
}

test('earlier saves default to Captain and preserve the unfinished encounter', () => {
  const old = require('./fixtures/battle-2.2.json')
  const s = reload(old)
  assert.deepEqual(s, old)
  assert.equal(E.mode(s), 'captain')
  assert.equal(E.change(s, 'relaxed'), false)
  assert.equal(E.change(G.start(1), '__proto__'), false)
  for (const extra of [
    { difficulty: 'toString' },
    { marketDepth: null },
    { marketDepth: { sold: [], bought: [] } },
  ])
    assert.throws(() => reload({ ...s, ...extra }), /Invalid/)
  const game = G.start(1)
  assert.ok(E.change(game, 'cutthroat'))
  game.lesson = 0
  assert.equal(E.rules(game).name, 'Relaxed')
  delete game.lesson
  assert.equal(E.rules(reload(game)).name, 'Cutthroat')
})

test('order splitting preserves bulk prices, festival taper, customs and recovery', () => {
  for (const difficulty of ['captain', 'cutthroat', 'relaxed']) {
    const s = merchant(difficulty)
    const split = structuredClone(s)
    const flat = difficulty === 'relaxed'
    const cost = E.lot(s, 2, 100, true)
    assert.equal(cost.average > G.quote(s, 2).buy, !flat)
    assert.equal(G.limit(s, 2, true, cost.value - 1), 99)
    assert.equal(G.limit(s, 2, true, cost.value), 100)
    assert.ok(G.trade(s, 2, 100, true))
    for (const n of [22, 28, 50]) assert.ok(G.trade(split, 2, n, true))
    assert.equal(s.gold, split.gold)
    for (const v of [s, split]) {
      v.port = 1
      v.visited.push(1)
    }
    const bid = G.quote(s, 2).sell
    const sale = E.lot(s, 2, 100, false)
    assert.equal(sale.average < bid, !flat)
    assert.equal(sale.fees > 0, !flat)
    const before = s.gold
    assert.ok(G.trade(s, 2, 100, false))
    for (const n of [30, 50, 20]) assert.ok(G.trade(split, 2, n, false))
    assert.equal(s.gold, before + sale.value)
    assert.equal(s.gold, split.gold)
    assert.equal(E.lot(s, 2, 1, false).flooded, !flat)
    if (flat) continue
    assert.deepEqual(reload(s).marketDepth, s.marketDepth)
    const invalid = structuredClone(s)
    invalid.marketDepth.sold[1][2] = -1
    assert.throws(() => reload(invalid))
    G.advance(s, 1)
    assert.equal(s.marketDepth.sold[1][2], 100 - E.rules(s).recovery)
    G.advance(s, 20)
    assert.equal(s.marketDepth.bought[0][2], 0)
    assert.equal(s.marketDepth.sold[1][2], 0)
  }
})

test('planner intelligence depends on the good, location, crew and expiry', () => {
  for (const difficulty of ['captain', 'cutthroat']) {
    const s = merchant(difficulty)
    s.stats.voyages = 15
    s.visited = G.ports.map((_, i) => i)
    const line = (p = 1, i = 2) => W.compare(s, p).rows.find((r) => r.i === i)
    const initial = line()
    assert.ok(initial.spread >= 0.15 && initial.spread <= 0.2)
    assert.equal(initial.exact, false)
    assert.ok(G.hire(s, 2))
    assert.ok(line().spread > 0 && line().spread < initial.spread)
    W.listen(s)
    assert.equal(line().source, 'Rumour')
    assert.equal(line(1, 4).exact, false)
    G.advance(s, 6)
    assert.equal(line().exact, false)
    assert.ok(C.duty(s, 6))
    assert.equal(line().source, 'Cartographer')
    C.duty(s, 6)
    assert.equal(line().exact, false)
    s.port = 1
    assert.ok(W.build(s, 3))
    s.port = 0
    G.advance(s, 3)
    assert.equal(line(1, 5).source, 'Informant')
    assert.equal(line(2, 4).exact, false)
  }
})

test('wages follow active hands, cross day 10 and are charged once. Dock work always pays', () => {
  const s = G.start(1)
  s.day = 10
  assert.equal(E.wages(s), 0)
  assert.equal(E.wages(s, 3), 10)
  G.advance(s, 1)
  const t = G.plan(s, 1, 'safe')
  const before = s.gold
  assert.equal(t.wages, 5 * t.days)
  assert.ok(G.sail(s, 1, 'safe'))
  assert.equal(s.gold, before - t.provisions - t.wages)
  const fleet = merchant()
  fleet.day = 12
  assert.equal(E.wages(fleet), 29)
  assert.ok(G.manage(fleet, 1, 'layup'))
  assert.equal(E.wages(fleet), 5)
  assert.ok(G.manage(fleet, 1, 'launch'))
  assert.ok(G.assign(fleet, 1, 2))
  assert.equal(E.wages(fleet), 5)
  assert.ok(G.recall(fleet, 1))
  E.change(fleet, 'cutthroat')
  assert.ok(E.wages(fleet) > 35)
  fleet.gold = 0
  G.work(fleet)
  assert.equal(fleet.gold, 35)
})

test('local standing and a trading house reduce customs at the destination only', () => {
  const s = merchant()
  assert.equal(E.tariff(s), 6)
  s.world.standing[0] = 5
  assert.equal(E.tariff(s), 3)
  s.world.standing[0] = 8
  assert.equal(E.tariff(s), 0)
  s.world.standing[0] = 0
  assert.ok(W.build(s, 1))
  assert.equal(E.tariff(s), 0)
  E.change(s, 'cutthroat')
  assert.equal(E.tariff(s, 1), 10)
  assert.equal(E.tariff(s), 0)
})

test('wealth and cargo draw squadrons and increase surrender and defeat losses', () => {
  const runs = ['relaxed', 'captain', 'cutthroat'].map((mode) => {
    const s = merchant(mode)
    assert.ok(G.purchase(s, 2))
    s.gold = 10000
    const empty = G.plan(s, 2)
    s.cargo[5] = 250
    const t = G.plan(s, 2)
    assert.equal(t.risk > empty.risk, mode !== 'relaxed')
    assert.ok(G.sail(s, 2, 'trade'))
    const b = reload(s).battle
    assert.equal(b.foes.length, 3)
    const before = s.gold
    const loss = E.loss(s, true)
    const defeat = E.loss(s, false)
    G.turn(s, 'yield')
    assert.equal(s.gold, before - loss)
    s.gold = 1e6
    assert.equal(E.loss(s, false), E.rules(s).caps[1])
    return { hp: b.max, loss, defeat, type: b.foes[0].type }
  })
  for (const key of ['hp', 'loss', 'defeat']) {
    assert.ok(runs[0][key] < runs[1][key])
    assert.ok(runs[1][key] < runs[2][key])
  }
  assert.equal(runs[1].type, 4)
})

test('cautious crossings protect goods in a storm and direct losses respect reserved cargo', () => {
  for (const mode of ['relaxed', 'captain', 'cutthroat']) {
    const s = merchant(mode, 2000)
    s.day = 41
    s.cargo[2] = 100
    assert.equal(G.plan(s, 1).w, 4)
    assert.equal(G.plan(s, 1, 'safe').stormRisk, 0)
    const reserved = C.reserved(s, 2)
    assert.ok(G.sail(s, 1, 'trade'))
    const n = Math.ceil((100 - reserved) * { relaxed: 0, captain: 0.06, cutthroat: 0.12 }[mode])
    assert.equal(s.cargo[2], 100 - n)
    assert.equal((s.battle || s.report).trip.spoiled?.n || 0, n)
  }
})

test('day 60 compare and max-buy strategy stays below 70,000 gold on Captain and Cutthroat', (t) => {
  for (const mode of ['relaxed', 'captain', 'cutthroat']) {
    const runs = [1, 13, 41, 101, 258, 413, 733, 1083].map((seed) => greedy(G, mode, seed))
    const balances = runs.map((r) => r.gold)
    t.diagnostic(`${mode} · ${Math.min(...balances)}–${Math.max(...balances)} gold after ship purchases`)
    for (const run of runs) {
      assert.equal(run.day, 60)
      assert.ok(run.voyages >= 10 && run.ships > 1)
      assert.ok(mode === 'relaxed' ? run.gold > 70000 : run.gold < 70000)
    }
  }
})

test('a confirmed forecast includes demand recovery, held goods and the exact voyage bill', () => {
  const s = merchant()
  s.day = 12
  s.port = 1
  E.record(s, 2, 42, false)
  assert.ok(W.build(s, 3))
  s.port = 0
  s.visited.push(1)
  assert.ok(G.trade(s, 2, 5, true))
  const { t, rows } = W.compare(s, 1, 'safe')
  const r = rows.find((r) => r.i === 2)
  assert.ok(r.qty > 0 && r.exact)
  const before = s.gold
  assert.ok(G.trade(s, 2, r.qty, true))
  assert.ok(G.sail(s, 1, 'safe'))
  assert.ok(!s.battle)
  assert.ok(G.trade(s, 2, s.cargo[2], false))
  assert.equal(s.gold - before, r.resale + r.net)
  assert.ok(t.wages > 0)
})

test('the Marlin Line takes more stock on Cutthroat and the purser declines an unprofitable bulk sale', () => {
  const rival = Object.keys(E.modes).map((mode) => {
    const s = merchant(mode)
    G.advance(s, 4)
    return s.world.rivalGold
  })
  assert.ok(rival[0] < rival[1] && rival[1] < rival[2])
  const s = merchant()
  s.world.mode = 'free'
  s.port = 1
  s.cargo[2] = 150
  s.cost[2] = 150 * (G.quote(s, 2).sell - 1)
  assert.ok(E.lot(s, 2, 150, false).value < s.cost[2])
  C.duty(s, 3)
  C.duty(s, 3)
  assert.ok(C.active(s, 'sales'))
  C.arrive(s)
  assert.equal(s.cargo[2], 150)
})
