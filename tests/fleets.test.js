const test = require('node:test')
const assert = require('node:assert/strict')
const G = require('../engine')
const orders = G.X.fleets
const reload = (s) => G.restore(JSON.stringify(s))
function fleet(...types) {
  const s = G.start(131)
  s.gold = 100000
  assert.ok(G.X.start(s))
  for (const type of types) assert.ok(G.purchase(s, type))
  return s
}

test('patrol cover follows the lane in both directions and excludes ships from the convoy', () => {
  const s = fleet(1, 4)
  const initial = G.plan(s, 2).risk
  const balance = s.gold
  const space = G.free(s)
  assert.ok(orders.dispatch(s, 1, 'patrol', 2))
  assert.equal(G.free(s), space - 60)
  assert.equal(s.gold, balance - 120)
  assert.equal(G.plan(s, 2).risk, initial - 11)
  assert.equal(orders.risk(s, 1), 0)
  assert.equal(orders.protection(s, 0, 2), 11 / 40)
  assert.equal(orders.protection(s, 2, 0), 11 / 40)
  assert.deepEqual(
    G.F.line(s).map((b) => b.id),
    [0, 2]
  )
  assert.equal(G.F.lead(s, 1), false)
  assert.equal(G.W.refit(s, 1, 0), false)
  assert.equal(G.F.upgrade(s, 1), false)
  assert.equal(G.manage(s, 1, 'sell'), false)
  assert.equal(G.manage(s, 1, 'layup'), false)
  assert.equal(G.assign(s, 1, 2), false)
  assert.equal(orders.dispatch(s, 1, 'scout', 2), false)
  assert.ok(orders.dispatch(s, 2, 'patrol', 2))
  assert.equal(orders.protection(s, 0, 2), 0.75)
  assert.deepEqual(reload(s), s)
  assert.ok(orders.recall(s, 2))
  assert.ok(orders.recall(s, 1))
  assert.equal(orders.recall(s, 1), false)
  assert.equal(s.gold, balance - 240)
  assert.equal(G.free(s), space)
  assert.equal(G.plan(s, 2).risk, initial)
})
test('dispatch requires a free spare ship, its cargo space, hull and fee', () => {
  const s = fleet(0)
  const send = () => orders.dispatch(s, 1, 'merchant', 1)
  assert.equal(orders.dispatch(s, 0, 'merchant', 1), false)
  assert.equal(orders.dispatch(s, 1, 'merchant', 0), false)
  assert.equal(orders.dispatch(s, 1, 'merchant', 9), false)
  assert.equal(orders.dispatch(s, 1, 'pirate', 1), false)
  assert.ok(G.assign(s, 1, 1))
  assert.equal(send(), false)
  assert.ok(G.recall(s, 1))
  assert.ok(G.manage(s, 1, 'layup'))
  assert.equal(send(), false)
  assert.ok(G.manage(s, 1, 'launch'))
  s.cargo[0] = 25
  assert.equal(send(), false)
  s.cargo[0] = 24
  s.ships[1].hull = 39
  assert.equal(send(), false)
  s.ships[1].hull = 40
  s.gold = 179
  assert.equal(send(), false)
  s.gold = 180
  assert.ok(send())
  assert.equal(s.gold, 0)
  assert.equal(G.free(s), 0)
  reload(s)
})
test('merchant contracts use local stock, pay on completion and stop when recalled', () => {
  let s = fleet(1)
  assert.ok(orders.dispatch(s, 1, 'merchant', 1))
  const days = s.ships[1].duty.days
  G.advance(s, days - 1)
  s = reload(s)
  assert.equal(s.ships[1].duty.earned, 0)
  const other = structuredClone(s)
  assert.ok(orders.recall(other, 1))
  G.advance(s, 1)
  G.advance(other, 1)
  const earned = s.ships[1].duty.earned
  assert.ok(earned > 0)
  assert.equal(s.empire.fleets.earnings, earned)
  assert.equal(other.stock[0][2] - s.stock[0][2], 20)
  assert.equal(s.stock[1][2] - other.stock[1][2], 20)
  assert.ok(orders.recall(s, 1))
  G.advance(s, days)
  assert.equal(s.empire.fleets.earnings, earned)
  reload(s)
})
test('warehouse runs share the available room and cannot move stock twice per day', () => {
  const s = fleet(0, 0, 0)
  assert.equal(orders.dispatch(s, 1, 'supply', 1, 0), false)
  for (const p of [2, 1, 0]) {
    s.port = p
    if (p) s.visited.push(p)
    assert.ok(G.W.build(s, 0))
  }
  const store = (p) => G.D.bay(s, p).store
  store(0)[0] = 20
  store(1)[1] = 109
  assert.ok(orders.dispatch(s, 1, 'supply', 1, 0))
  assert.ok(orders.dispatch(s, 2, 'supply', 1, 0))
  s.port = 1
  assert.ok(orders.dispatch(s, 3, 'supply', 2, 0))
  for (const b of s.ships.slice(1)) b.duty.days = 1
  G.advance(s, 1)
  assert.equal(store(0)[0], 9)
  assert.equal(store(1)[0], 11)
  assert.equal(store(2)[0], 0)
  assert.equal(s.empire.fleets.delivered, 11)
  reload(s)
})
test('scouts chart passages then stand by, reserves respond only at their assigned port', () => {
  const s = fleet(3, 0)
  assert.ok(orders.dispatch(s, 1, 'scout', 2))
  assert.ok(orders.dispatch(s, 2, 'reserve', 1))
  s.hp = 27
  G.advance(s, s.ships[1].duty.days * 3)
  assert.equal(s.empire.atlas.sites[2].depth, 2)
  assert.equal(s.ships[1].duty.runs, 2)
  assert.equal(s.hp, 27)
  assert.ok(G.sail(s, 1, 'safe'))
  assert.equal(s.hp, 45 - s.report.trip.damage)
  assert.equal(s.empire.fleets.rescues, 1)
  reload(s)
})
test('privateers damage a real rival and smugglers take cargo or risk seizure and stand down', () => {
  const s = fleet(4, 1)
  assert.ok(orders.dispatch(s, 1, 'privateer', 1))
  assert.ok(orders.dispatch(s, 2, 'smuggle', 1))
  let prize = false,
    profit = false,
    seized = false
  for (let seed = 1; seed <= 100; ++seed) {
    const t = structuredClone(s)
    t.seed = seed
    const [, hunter, runner] = t.ships
    hunter.duty.days = runner.duty.days = 1
    runner.hull = 40
    orders.daily(t)
    if (hunter.duty.earned) {
      prize = true
      assert.ok(t.empire.firms.houses[1].cash < s.empire.firms.houses[1].cash)
      assert.equal(t.admiralty.salvage, 1)
    }
    if (runner.duty.earned) {
      profit = true
      assert.equal(t.stock[1][5], s.stock[1][5] + 20)
    } else {
      seized = true
      assert.equal(t.heat, 2)
      assert.equal(runner.hull, 22)
      assert.equal(t.world.standing[1], -2)
      const days = runner.duty.days
      orders.daily(t)
      assert.equal(runner.duty.days, days)
    }
    reload(t)
    if (prize && profit && seized) break
  }
  assert.ok(prize && profit && seized)
})
test('orders cannot leak between saves or be restored with conflicting or forged assignments', () => {
  const s = fleet(1)
  assert.equal(orders.act(s, 'select', '1').next, 'xfleets')
  orders.act(s, 'role', 'merchant')
  orders.act(s, 'to', '2')
  const other = reload(s)
  orders.act(other, 'dispatch')
  assert.ok(!other.ships[1].duty)
  orders.act(s, 'dispatch')
  assert.equal(s.ships[1].duty.kind, 'merchant')
  assert.equal(s.ships[1].duty.to, 2)
  for (const patch of [
    { last: '<b>' },
    { days: 0 },
    { to: 7 },
    { from: 2 },
    { kind: 'other' },
    { good: -1 },
    { earned: -1 },
  ]) {
    const t = structuredClone(s)
    Object.assign(t.ships[1].duty, patch)
    assert.throws(() => reload(t))
  }
  const t = structuredClone(s)
  t.ships[1].laidUp = 0
  assert.throws(() => reload(t))
  const u = structuredClone(s)
  delete u.empire
  assert.throws(() => reload(u))
  s.ships[0].duty = s.ships[1].duty
  assert.throws(() => reload(s))
})
test('a blockade turns the silk run into a delivery of the banned commodity', () => {
  const s = fleet(3)
  s.day = 15
  s.port = 1
  s.visited.push(1)
  const w = G.W.state(s.day, s)
  assert.ok(w.war)
  assert.notEqual(w.ban, 5)
  assert.ok(G.W.embargo(s, w.blocked, w.ban))
  assert.ok(orders.dispatch(s, 1, 'smuggle', w.blocked))
  for (let seed = 1; seed <= 100; seed++) {
    const t = structuredClone(s)
    t.seed = seed
    const duty = t.ships[1].duty
    duty.days = 1
    orders.daily(t)
    if (!duty.earned) continue
    assert.equal(t.stock[1][w.ban], s.stock[1][w.ban] - 16)
    assert.equal(t.stock[w.blocked][w.ban], s.stock[w.blocked][w.ban] + 16)
    assert.equal(t.stock[w.blocked][5], s.stock[w.blocked][5])
    assert.equal(duty.earned, 16 * 9 + G.ports[w.blocked][6] + 80)
    return
  }
  assert.fail('No successful blockade run')
})
test('detached ships stay off the line through an imported raid and cannot be recalled mid-battle', () => {
  const s = fleet(4, 1)
  assert.ok(orders.dispatch(s, 1, 'patrol', 2))
  assert.ok(G.sail(s, 2, 'raid'))
  const t = reload(s)
  assert.ok(t.battle)
  assert.equal(orders.recall(t, 1), false)
  assert.equal(orders.dispatch(t, 2, 'patrol', 2), false)
  assert.deepEqual(
    G.F.line(t).map((b) => b.id),
    [0, 2]
  )
})
