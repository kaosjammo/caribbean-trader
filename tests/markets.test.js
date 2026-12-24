const { test } = require('node:test')
const assert = require('node:assert/strict')
const G = require('../engine')
const M = G.X.markets
const reload = (s) => G.restore(JSON.stringify(s))
function game(days = 0) {
  const s = G.start(37)
  s.gold = 50000
  assert.ok(G.purchase(s, 1))
  assert.ok(G.X.start(s))
  G.advance(s, days)
  return s
}
function dock(s, p) {
  s.port = p
  if (!s.visited.includes(p)) s.visited.push(p)
}
function load(s, i, n) {
  s.cargo[i] = n
  s.cost[i] = n * G.goods[i][1]
}
test('living prices react to net sales at dawn and leave the other goods alone', () => {
  const s = game()
  const base = reload(s)
  load(s, 1, 36)
  const split = reload(s)
  assert.ok(G.trade(s, 1, 36, false))
  for (const n of [1, 10, 25]) assert.ok(G.trade(split, 1, n, false))
  assert.equal(split.gold, s.gold)
  assert.equal(M.factor(s, 0, 1), 1)
  for (const state of [s, base, split]) G.advance(state, 1)
  assert.ok(M.factor(s, 0, 1) < M.factor(base, 0, 1))
  assert.equal(M.factor(s, 0, 6), 1)
  assert.equal(M.prosperity(s, 0), 53)
  assert.deepEqual(split.empire.markets, s.empire.markets)
  assert.ok(base.empire.firms.houses[0].cash > s.empire.firms.houses[0].cash)
})
test('Havana storm cuts Jamaican production until the port is rebuilt', () => {
  const s = game(3)
  assert.match(M.headline(s), /Havana/)
  assert.ok(M.factor(s, 1, 0) > 2.5)
  assert.ok(s.stock[1][0] <= 12)
  const normal = reload(s)
  dock(normal, 1)
  load(normal, 1, 18)
  M.act(normal, 'repair')
  assert.equal(normal.empire.markets.damage, 0)
  assert.equal(normal.cost[1], 0)
  assert.equal(normal.world.standing[1], 3)
  G.advance(s, 4)
  G.advance(normal, 4)
  assert.ok(M.factor(s, 0, 2) > M.factor(normal, 0, 2))
  assert.ok(s.stock[0][2] < normal.stock[0][2])
  assert.ok(M.prosperity(s, 1) < M.prosperity(normal, 1))
  G.advance(s, 14)
  assert.equal(reload(s).empire.markets.damage, 0)
  assert.ok(M.factor(s, 1, 0) < 2)
})
test('exclusive contract reserves both loads, enforces spacing and expires once', () => {
  const s = game(6)
  load(s, 0, 16)
  M.act(s, 'sign')
  assert.equal(G.C.reserved(s, 0), 16)
  const late = reload(s)
  const before = s.gold
  const premium = M.factor(s, 0, 2)
  M.act(s, 'ship')
  M.act(s, 'ship')
  assert.equal(s.cargo[0], 8)
  assert.equal(G.C.reserved(s, 0), 8)
  assert.ok(M.factor(s, 0, 2) < premium)
  const resumed = reload(s)
  G.advance(resumed, 3, true)
  M.act(resumed, 'ship')
  M.act(resumed, 'sign')
  M.act(resumed, 'ship')
  assert.equal(resumed.cost[0], 0)
  assert.equal(resumed.gold, before + 2 * 16 * 18 + 450)
  assert.equal(reload(resumed).stats.contracts, 1)
  G.advance(late, 17)
  assert.equal(G.C.reserved(late, 0), 0)
  assert.equal(reload(late).world.standing[0], -2)
})
function famine() {
  const s = game(55)
  assert.ok(G.hire(s, 3))
  load(s, 0, 36)
  s.food = 12
  assert.equal(M.hunger(s), 'open')
  assert.equal(G.C.reserved(s, 0), 36)
  return s
}
test('the hunger deal locks actual supplies, allows reversal, then settles only once', () => {
  const s = famine()
  const before = s.gold
  M.act(s, 'withhold')
  assert.equal(s.cargo[0] + s.cost[0] + s.food, 0)
  assert.equal(G.C.reserved(s, 0), 0)
  G.advance(s, 6, true)
  assert.equal(s.gold, before)
  const released = reload(s)
  M.act(released, 'release')
  G.advance(released, 8, true)
  assert.equal(released.gold, before + 8000)
  assert.equal(M.hunger(reload(released)), 'relief')
  G.advance(s, 8, true)
  assert.equal(M.hunger(reload(s)), 'bribed')
  assert.equal(s.gold, before + 15000)
  assert.ok(M.prosperity(s, 3) < M.prosperity(released, 3))
  assert.ok(s.empire.crew[3].regard < released.empire.crew[3].regard)
})
test('food can be carried, chartered, interdicted, seized or left undelivered', () => {
  const s = famine()
  const relief = reload(s)
  dock(relief, 3)
  for (let i = 0; i < 3; i++) M.act(relief, 'feed')
  assert.equal(relief.gold, s.gold + 8000)
  assert.equal(relief.cargo[0] + relief.cost[0] + relief.food, 0)
  assert.equal(M.hunger(reload(relief)), 'relief')
  const hired = reload(s)
  M.act(hired, 'charter')
  assert.equal(hired.gold, s.gold + 3000)
  assert.equal(M.hunger(reload(hired)), 'chartered')
  const raid = reload(s)
  M.land(raid, { to: 3, mode: 'raid', boss: true }, 'Victory')
  assert.equal(M.hunger(raid), 'open')
  M.land(raid, { to: 3, mode: 'raid' }, 'Victory')
  assert.equal(M.hunger(reload(raid)), 'intercepted')
  const expose = reload(s)
  dock(expose, 3)
  M.act(expose, 'expose')
  assert.equal(M.hunger(expose), 'open')
  G.W.rep(expose, 3)
  M.act(expose, 'expose')
  assert.equal(M.hunger(reload(expose)), 'exposed')
  G.advance(s, 12)
  assert.equal(M.hunger(reload(s)), 'failed')
})
test('save checks bound every market record and preserve the full seven-port cycle', () => {
  const s = game(3)
  M.act(s, 'sign')
  for (const patch of [
    (m) => m.prices[1].pop(),
    (m) => (m.towns[2] = 101),
    (m) => (m.flow[6][4] = null),
    (m) => (m.famine.state = 'constructor'),
    (m) => (m.damage = 19),
    (m) => (m.season = 1),
    (m) => (m.contract.i = 4),
    (m) => (m.contract.next = 9999),
  ]) {
    const tampered = structuredClone(s)
    patch(tampered.empire.markets)
    assert.throws(() => reload(tampered), /Invalid/)
  }
  for (let i = 0; i < 250; i++) {
    G.advance(s, 1)
    reload(s)
    for (const row of s.stock) assert.ok(row.slice(0, 6).every((n) => n >= 0))
  }
  assert.equal(s.empire.markets.season, 7)
})
