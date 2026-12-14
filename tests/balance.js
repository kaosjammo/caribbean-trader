// Deterministic play styles, not a prediction of human win rates.
// Pass another engine module to compare a previous release.
const greedy = require('./curve')
const assert = require('node:assert/strict')
const seeds = Array.from({ length: 64 }, (_, i) => Math.imul(i + 1, 2654435761) >>> 0)

function raid(G, difficulty, seed, types, silver = true) {
  const s = G.start(seed)
  s.difficulty = difficulty
  s.world.mode = 'free'
  // Buy escorts at full price, leaving each captain the same opening purse.
  for (const type of types) {
    s.gold += G.hulls[type].price
    assert.ok(G.purchase(s, type))
  }
  assert.ok(G.sail(s, silver ? G.W.state(s.day).convoy : 1, 'raid'))
  let turns = 0
  while (s.battle) {
    assert.ok(++turns < 60)
    const b = s.battle
    // Clear escorts, save charge for the leader, then subdue and board.
    const support = b.foes.findIndex((v, i) => i && v.hp)
    G.F.select(s, support > 0 ? support : 0)
    const { threat } = G.F.forecast(s)
    G.F.ammo(s, support > 0 ? 'round' : 'grape')
    const order =
      support < 0
        ? G.F.boarding(s) >= 55
          ? 'board'
          : threat === 1
            ? 'brace'
            : 'press'
        : b.focus >= 14
          ? 'surge'
          : threat === 1
            ? 'brace'
            : 'press'
    assert.ok(G.turn(s, order))
    if (s.prize) assert.ok(G.settle(s, 'capture'))
  }
  const prize = s.ships.find((v) => v.prize)
  if (prize) assert.ok(G.manage(s, prize.id, 'sell'))
  return { won: s.report.title === 'Victory', capture: !!prize, cash: s.gold - G.F.repairBill(s), turns }
}
// Sell the tutorial cargo, return home, then reinvest every spare coin
// in fast captains. Work dock shifts to advance time without cash subsidies.
function automate(G, difficulty, seed) {
  const s = G.start(seed)
  s.world.mode = 'free'
  s.difficulty = difficulty
  assert.ok(G.trade(s, 2, G.limit(s, 2, true), true))
  assert.ok(G.sail(s, 1, 'safe'))
  assert.ok(G.trade(s, 2, s.cargo[2], false))
  assert.ok(G.sail(s, 0, 'safe'))
  const price = G.hulls[0].price + G.bond(s.ships[0]) + 180
  while (s.day < 100) {
    while (s.gold >= price && s.ships.length < 60) {
      assert.ok(G.purchase(s, 0))
      assert.ok(G.assign(s, s.ships.at(-1).id, 6, 1))
    }
    G.work(s)
  }
  return { ships: s.ships.length, profit: s.ships.reduce((sum, v) => sum + (v.route?.profit || 0), 0) }
}
function median(values) {
  values.sort((a, b) => a - b)
  const middle = Math.floor(values.length / 2)
  return (values[middle] + values[Math.floor((values.length - 1) / 2)]) / 2
}
if (require.main === module) {
  const G = require(process.argv[2] || '../engine')
  for (const difficulty of ['relaxed', 'captain', 'cutthroat']) {
    const runs = seeds.map((seed) => greedy(G, difficulty, seed))
    console.log(
      difficulty,
      'day 60 median cash',
      median(runs.map((r) => r.gold)),
      'median capacity',
      median(runs.map((r) => r.hold))
    )
    const fleets = seeds.map((seed) => automate(G, difficulty, seed))
    console.log(
      'Day 100, single route, median ships',
      median(fleets.map((r) => r.ships)),
      'median route profit',
      median(fleets.map((r) => r.profit))
    )
    for (const types of [null, [], [1], [1, 4]]) {
      const raids = seeds.map((seed) => raid(G, difficulty, seed, types || [], !!types))
      console.log(
        types ? 'Silver convoy + ' + types.length + ' escorts' : 'Ordinary raid, solo',
        'wins',
        raids.filter((r) => r.won).length,
        'prizes',
        raids.filter((r) => r.capture).length,
        'median cash after sale and repairs',
        median(raids.map((r) => r.cash))
      )
    }
  }
}
module.exports = { seeds, raid, automate }
