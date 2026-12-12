// One profitable-looking good per voyage. Buy up to the affordable maximum,
// leave departure costs in the purse, and reinvest in hulls up to two galleons.
function greedy(G, difficulty, seed, mode = 'trade', load = 'max') {
  const s = G.start(seed)
  s.difficulty = difficulty
  s.world.mode = 'free'
  s.world.career = 0
  const sell = () =>
    s.cargo.forEach((n, i) => {
      if (n) G.trade(s, i, n, false)
    })
  for (let step = 0; s.day < 60 && step < 100; step++) {
    if (s.world.event !== null) G.W.resolve(s, false) || G.W.resolve(s, true)
    sell()
    if (s.hp < 100) G.supply(s, 'repair')
    if (s.gold >= 1100) G.hire(s, 0)
    if (s.gold >= 1700) G.hire(s, 2)
    if (s.gold >= 2000 && s.ships.length < 3) G.purchase(s, 0)
    if (s.gold >= 5000 && !s.ships.some((v) => v.type === 1)) G.purchase(s, 1)
    if (s.gold >= 12500 && s.ships.filter((v) => v.type === 2).length < 2) {
      G.purchase(s, 2)
      G.F.lead(s, s.ships.at(-1).id)
    }
    const options = G.ports.flatMap((_, p) => {
      if (p === s.port) return []
      const { t, rows } = G.W.compare(s, p, mode)
      if (s.day + t.days > 60 || s.hp <= 10 + t.damage) return []
      return rows.filter((r) => r.qty && r.net > 0).map((r) => ({ p, t, ...r }))
    })
    const best = options.sort((a, b) => b.net - a.net)[0]
    if (!best) {
      G.work(s)
      continue
    }
    const { p, t, i, qty } = best
    const n = load === 'max' ? G.limit({ ...s, gold: s.gold - t.bill }, i, true) : qty
    if (!G.trade(s, i, n, true)) throw Error('Planner offered an invalid load')
    if (!G.sail(s, p, mode)) throw Error('Planner left insufficient funds')
    while (s.battle) {
      const order = G.F.auto(s)
      G.turn(s, order || 'yield')
    }
  }
  if (s.world.event !== null) G.W.resolve(s, false) || G.W.resolve(s, true)
  sell()
  return {
    day: s.day,
    gold: s.gold,
    hold: G.total(s, 'space'),
    voyages: s.stats.voyages,
    ships: s.ships.length,
  }
}
module.exports = greedy
if (require.main === module) {
  const G = require(process.argv[2] || '../engine')
  for (const mode of ['trade', 'safe'])
    for (const difficulty of ['relaxed', 'captain', 'cutthroat']) {
      const runs = [1, 13, 41, 101, 258, 413, 733, 1083].map((seed) => greedy(G, difficulty, seed, mode))
      console.log(mode, difficulty, runs.map((r) => r.gold).join(' '), runs[0])
    }
}
