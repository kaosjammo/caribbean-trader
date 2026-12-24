const test = require('node:test')
const assert = require('node:assert/strict')
const G = require('../engine')
const A = G.X.atlas
const reload = (s) => G.restore(JSON.stringify(s))
function voyage(seed = 13) {
  const s = G.start(seed)
  G.X.start(s)
  return s
}
function discover(s, p) {
  A.scout(s, p)
  A.scout(s, p)
}
test('costed survey, voyage forecasts, private routes and sold rights persist in both directions', () => {
  let s = voyage()
  const prior = G.plan(s, 4)
  A.act(s, 'select', '1')
  A.act(s, 'survey')
  assert.equal(s.day, 1)
  A.act(s, 'select', '0')
  s.food = 2
  A.act(s, 'survey')
  assert.equal(A.count(s), 0)
  assert.equal(s.gold, 850)
  s.food = 12
  A.act(s, 'survey')
  assert.equal(A.count(s), 1)
  assert.equal(s.food, 9)
  assert.equal(s.day, 2)
  const saved = structuredClone(s)
  const days = A.saving(s, 0, 4)
  assert.equal(days, G.leg(0, 4) - 1)
  assert.equal(days, A.saving(s, 4, 0))
  assert.equal(A.risk(s, 4), 8)
  assert.equal(A.saving(s, 1, 0), 0)
  assert.equal(A.scout(s, 0), '')
  const shorter = G.plan(s, 4)
  assert.deepEqual(s, saved)
  assert.ok(shorter.risk < prior.risk)
  const before = s.gold
  A.act(s, 'policy', 'sold')
  A.act(s, 'policy', 'sold')
  A.act(s, 'policy', 'covert')
  A.act(s, 'policy', 'private')
  assert.equal(G.plan(s, 4).days, shorter.days + days)
  assert.equal(s.gold, before + 300)
  assert.equal(A.risk(s, 4), 0)
  s = reload(s)
  s.gold = 3000
  A.act(s, 'policy', 'private')
  assert.equal(s.gold, 0)
  assert.deepEqual(G.plan(s, 4), shorter)
})
test('successful direct delivery pays once, safe crossings and defeats never pay', () => {
  const s = voyage(1024)
  discover(s, 0)
  A.act(s, 'policy', 'covert')
  assert.match(A.notice(s, 4, 'trade'), /Wanted/)
  assert.doesNotMatch(A.notice(s, 4, 'safe'), /Wanted/)
  assert.ok(G.sail(s, 4, 'trade'))
  assert.equal(s.report?.title, 'Safe passage')
  assert.equal(s.empire.atlas.sites[4].depth, 1)
  assert.equal(s.empire.atlas.revenue, 250)
  assert.equal(s.world.standing[4], -1)
  assert.equal(s.heat, 2)
  const copy = reload(s)
  assert.equal(copy.empire.atlas.revenue, 250)
  assert.ok(G.sail(copy, 0, 'safe'))
  assert.equal(copy.report.title, 'Safe passage')
  assert.equal(copy.empire.atlas.revenue, 250)
  const chased = voyage(15789)
  discover(chased, 0)
  A.act(chased, 'policy', 'covert')
  assert.ok(G.sail(chased, 4, 'trade'))
  const continued = reload(chased)
  assert.ok(G.turn(continued, 'yield'))
  assert.equal(continued.report.title, 'Terms accepted')
  assert.equal(continued.empire.atlas.revenue, 0)
  assert.equal(continued.empire.atlas.sites[4].depth, 0)
})
test('scouts, daily tolls, ship designs and the seven-site mystery', () => {
  let s = voyage()
  s.gold = 50000
  assert.ok(G.purchase(s, 0))
  assert.ok(G.X.fleets.dispatch(s, s.ships[1].id, 'scout', 1))
  G.advance(s, s.ships[1].duty.days * 2)
  assert.equal(A.count(s), 1)
  A.act(s, 'select', '1')
  const gold = s.gold
  A.act(s, 'policy', 'toll')
  assert.equal(s.gold, gold - 600)
  G.advance(s, 5)
  assert.equal(s.empire.atlas.revenue, 150)
  A.act(s, 'build', '0')
  assert.equal(s.ships.length, 2)
  discover(s, 2)
  discover(s, 3)
  A.act(s, 'build', '0')
  assert.equal(s.ships.length, 3)
  assert.ok(G.W.gear(s.ships.at(-1), 7))
  assert.ok(s.ships.at(-1).master)
  A.act(s, 'signal', 'Lantern')
  assert.equal(s.empire.atlas.solved, false)
  for (let i = 0; i < 7; i++) discover(s, i)
  const day = s.day
  A.act(s, 'signal', 'Kestrel')
  assert.equal(s.day, day + 1)
  A.act(s, 'signal', 'Lantern')
  s = reload(s)
  assert.equal(A.risk(s, 4), 13)
  assert.equal(A.risk(s, 1), 5)
  const proceeds = s.gold
  A.act(s, 'policy', 'sold')
  assert.equal(s.gold, proceeds + 1800)
  const before = s.gold
  A.act(s, 'build', '1')
  A.act(s, 'build', '1')
  assert.equal(s.gold, before - 14600)
  assert.equal(s.ships.at(-1).name, 'Lantern')
  assert.equal(s.ships.at(-1).cannons, 3)
  assert.deepEqual(reload(s), s)
})
test('invalid discoveries and forged rewards are rejected, legacy games keep old routes', () => {
  const s = G.start(15)
  assert.equal(A.saving(s, 0, 4), 0)
  assert.equal(A.notice(s, 4, 'trade'), '')
  assert.equal(A.risk(s, 4), 0)
  assert.equal(A.count(s), 0)
  assert.deepEqual(reload(s), s)
  for (const corrupt of [
    (a) => (a.selected = 7),
    (a) => (a.solved = true),
    (a) => (a.revenue = -1),
    (a) => a.sites.pop(),
    (a) => (a.sites[0].policy = 'toll'),
    (a) => (a.sites[0].policy = 'constructor'),
    (a) => (a.sites[0].depth = 3),
    (a) => (a.built[0] = true),
    (a) => (a.built[1] = true),
  ]) {
    const sample = voyage()
    corrupt(sample.empire.atlas)
    assert.throws(() => reload(sample))
  }
})
