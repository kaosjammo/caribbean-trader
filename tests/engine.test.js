const { test } = require('node:test')
const assert = require('node:assert/strict')
const G = require('../engine.js')
const reload = (s) => G.restore(JSON.stringify(s))
const updated = (s, patch) => Object.assign(s, patch)

test('quotes follow local supply and demand without same-port arbitrage', () => {
  const s = G.start()
  G.hire(s, 2)
  for (let d = 0; d < 60; d++) {
    for (const [p, port] of G.ports.entries()) {
      for (const [i] of G.goods.entries()) {
        const q = G.quote(s, i, p)
        assert.ok(q.buy >= q.sell && q.sell > 0)
        if (i === port[4]) assert.ok(q.buy < G.goods[i][1])
        if (i === port[5]) assert.ok(q.sell > G.goods[i][1])
      }
    }
    G.advance(s, 1)
  }
})
test('stock, cost basis, hold and spending limits', () => {
  const s = G.start()
  for (const n of [0, -1, 1.2, 25, NaN, Infinity]) assert.equal(G.trade(s, 2, n, true), false)
  const purchasePrice = G.quote(s, 2).buy
  assert.ok(G.trade(s, 2, 24, true))
  assert.equal(G.free(s), 0)
  assert.equal(G.trade(s, 2, 1, true), false)
  assert.equal(G.trade(s, 2, 25, false), false)
  assert.ok(G.trade(s, 2, 12, false))
  assert.equal(s.cost[2], 12 * purchasePrice)
  assert.equal(G.trade(s, 5, 12, true), false)
  s.stock[0][0] = 1
  assert.equal(G.trade(s, 0, 2, true), false)
})
test('safe routes, navigator and shipwright mitigate adverse weather', () => {
  const s = G.start()
  s.gold = 2000 // Pay wages while waiting for this specific storm.
  while (G.forecast(s, 1) !== 4) G.advance(s, 1)
  const t = G.plan(s, 1)
  assert.equal(t.damage, 20)
  const safe = G.plan(s, 1, 'safe')
  assert.ok(safe.damage < t.damage && safe.risk < t.risk && safe.days > t.days)
  G.hire(s, 1)
  G.hire(s, 0)
  assert.equal(G.plan(s, 1).days, t.days - 1)
  assert.equal(G.plan(s, 1).damage, 10)
  s.hp = 20
  assert.equal(G.sail(s, 1, 'trade'), false)
  updated(s, { hp: 100, gold: 0, food: 0 })
  assert.equal(G.sail(s, 1, 'trade'), false)
  G.work(s)
  assert.ok(G.sail(s, 1, 'safe'))
  assert.equal(s.hp, 100)
})
test('contract requires goods, destination and deadline, pays just once', () => {
  const s = G.start()
  s.job = G.contract(s)
  const j = s.job
  G.trade(s, j.i, j.qty, true)
  assert.equal(G.claim(s), false)
  G.sail(s, j.to, 'safe')
  const late = reload(s)
  G.advance(late, 9)
  assert.equal(G.claim(late), false)
  const gold = s.gold
  assert.ok(G.claim(s))
  assert.equal(s.gold, gold + j.reward)
  assert.equal(G.hold(s), 0)
  assert.equal(G.claim(s), false)
})
test('captain trades both ways and returns the bond exactly once', () => {
  const s = updated(G.start(13), { gold: 30000 })
  G.purchase(s, 1)
  assert.equal(G.assign(s, 0, 1), false)
  G.trade(s, 2, 25, true)
  assert.equal(G.assign(s, 1, 1), false)
  s.ships.reverse()
  assert.ok(G.assign(s, 0, 1))
  const r = s.ships[1].route
  assert.ok(r.captain)
  const gold = s.gold
  const firstWages = G.E.wages(s, r.days)
  G.advance(s, r.days)
  assert.equal(r.from, 1)
  const wages = firstWages + G.E.wages(s, r.days)
  G.advance(s, r.days)
  assert.equal(r.from, 0)
  assert.equal(r.trips, 2)
  assert.ok(r.profit > 0)
  assert.equal(s.gold, gold + r.profit - wages)
  assert.ok(G.recall(s, 0))
  assert.equal(s.gold, gold + r.profit + 240 - wages)
  assert.equal(G.recall(s, 0), false)
  reload(s)
})
test('60 ships, 59 captains and 365 days of trade survive serialisation', () => {
  const s = updated(G.start(258), { gold: 1000000 })
  for (let id = 1; id < 60; id++) {
    assert.ok(G.purchase(s, id % 3))
    assert.ok(G.assign(s, id, (id % 6) + 1))
  }
  assert.equal(G.purchase(s, 1), false)
  assert.equal(G.free(s), 24)
  G.advance(s, 365)
  assert.equal(s.log.length, 100)
  assert.ok(s.ships.slice(1).every((b) => b.route.profit > 0))
  assert.deepEqual(reload(s), s)
})
test('piracy, surrender, patrols, defeat and recovery', () => {
  const s = G.start(1)
  G.trade(s, 2, 8, true)
  G.sail(s, 1, 'raid')
  assert.ok(s.battle.raid)
  G.turn(s, 'yield')
  assert.equal(G.hold(s), 6)
  assert.equal(s.heat, 4)
  s.hp = 20
  s.seed = 1
  G.sail(s, 0, 'trade')
  assert.ok(s.battle.patrol)
  G.turn(s, 'press')
  assert.equal(s.report.title, 'Towed to shore')
  assert.equal(s.heat, 0)
  assert.equal(s.hp, 15)
  G.work(s)
  assert.equal(s.hp, 21)
})
test('saves preserve combat and reject invalid text, indices and cargo', () => {
  const s = G.start(2000)
  G.sail(s, 1, 'trade')
  assert.equal(s.battle.name, 'Black Reef pirates')
  G.turn(s, 'brace')
  assert.deepEqual(reload(s), s)
  for (const patch of [
    { log: [{ day: 1, msg: '<img onerror=bad>' }] },
    { port: 8 },
    { ships: [] },
    { cargo: [999, 0, 0, 0, 0, 0] },
    { hp: -1 },
  ]) {
    assert.throws(() => reload({ ...s, ...patch }))
  }
  G.turn(s, 'flee')
  assert.equal(s.battle, null)
  assert.equal(s.report.title, 'Broke away')
})
for (const difficulty of ['relaxed', 'captain', 'cutthroat']) {
  for (const decisions of [null, '0000000', '0101010', '1111111', '1010101']) {
    test(
      'finish all seven chapters from one sloop · ' + difficulty + ' · ' + (decisions || 'classic'),
      () => {
        let s = G.start(413)
        s.difficulty = difficulty
        if (decisions) s.world.mode = 'story'
        if (decisions === '1010101') {
          G.L.init(s)
          assert.ok(G.L.create(s, 'Amelia', 3, 2))
        }
        function sail(p) {
          if (s.hp < 100) G.supply(s, 'repair')
          const t = G.plan(s, p, 'safe')
          while (s.gold < t.bill) G.work(s)
          assert.ok(G.sail(s, p, 'safe'))
          while (s.battle) {
            s = reload(s)
            G.turn(s, G.intent(s.battle) === 1 ? 'brace' : 'press')
          }
          if (s.world.event !== null) {
            s = reload(s)
            assert.ok(G.W.resolve(s, false) || G.W.resolve(s, true))
          }
          assert.equal(s.port, p)
          s = reload(s)
        }
        function reward() {
          const stage = s.stage
          if (decisions) {
            assert.equal(G.complete(s), false)
            assert.ok(G.W.decide(s, Number(decisions[stage])))
            assert.equal(G.W.decide(s, 1), false)
            s = reload(s)
          }
          assert.ok(G.complete(s), 'Missing chapter ' + (stage + 1))
          assert.equal(s.stage, stage + 1)
        }
        function fill(i) {
          assert.ok(G.trade(s, i, G.limit(s, i, true), true))
        }
        function sell(i) {
          assert.ok(G.trade(s, i, s.cargo[i], false))
        }
        fill(2)
        sail(1)
        reward()
        sell(2)
        assert.ok(G.hire(s, 0))
        fill(0)
        sail(2)
        reward()
        sail(3)
        reward()
        sell(0)
        fill(3)
        sail(5)
        sell(3)
        fill(5)
        sail(6)
        sell(5)
        fill(1)
        sail(4)
        reward()
        sell(1)
        assert.ok(G.purchase(s, 0))
        assert.ok(G.assign(s, 1, 2))
        G.advance(s, 12)
        reward()
        sail(0)
        reward()
        assert.ok(G.recall(s, 1))
        assert.ok(G.hire(s, 3))
        while (s.ships.length < 5) {
          assert.ok(s.day < 400, 'fleet expansion stalled')
          if (s.gold < 1100) {
            fill(2)
            sail(1)
            sell(2)
            fill(0)
            sail(0)
            sell(0)
          } else G.purchase(s, 0)
        }
        sail(6)
        reward()
        assert.equal(s.stage, 7)
        assert.equal(G.complete(s), false)
        sail(1)
      }
    )
  }
}
