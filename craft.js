// Cargo 0–5 always belongs to the original wholesale market. The new indices
// are stable across ports, even when guilds are founded in a different order.
function createCraft({ goods, ports, log, free, remove, world, company }) {
  const guilds = [
    'Distillery',
    'Silk mill',
    'Roastery',
    'Seasoning yard',
    'Perfumery',
    'Brass foundry',
    'Apothecary',
    'Chart house',
    'Master atelier',
  ]
  const materials = ['Salvage', 'Relic', 'Ledger seal', 'Kraken essence']
  // Product, value, collector port, ingredients (negative keys are materials)
  const recipes = [
    [
      'Spiced Reserve',
      145,
      2,
      [
        [0, 2],
        [2, 2],
      ],
    ],
    [
      'Fine Velvet',
      340,
      1,
      [
        [5, 1],
        [4, 2],
      ],
    ],
    [
      'Roast Gold',
      170,
      0,
      [
        [3, 2],
        [0, 1],
      ],
    ],
    [
      'Seasoned Oak',
      210,
      6,
      [
        [1, 4],
        [-1, 1],
      ],
    ],
    [
      'Island Perfume',
      248,
      4,
      [
        [4, 1],
        [3, 2],
      ],
    ],
    [
      'Naval Brass',
      295,
      5,
      [
        [1, 3],
        [4, 1],
        [-1, 1],
      ],
    ],
    [
      'Botanical Elixir',
      204,
      3,
      [
        [3, 1],
        [4, 1],
        [0, 1],
      ],
    ],
    [
      'Pilot Charts',
      260,
      2,
      [
        [1, 2],
        [4, 2],
      ],
    ],
    [
      'Kraken Ink',
      2600,
      5,
      [
        [12, 2],
        [10, 1],
        [-4, 1],
      ],
    ],
    [
      'Gilded Contraband',
      1510,
      2,
      [
        [11, 2],
        [7, 1],
        [-3, 1],
      ],
    ],
    [
      'Captain’s Reserve',
      960,
      6,
      [
        [6, 3],
        [9, 1],
        [-1, 2],
      ],
    ],
    [
      'Sovereign Curios',
      1680,
      0,
      [
        [11, 1],
        [13, 2],
        [-2, 2],
      ],
    ],
    [
      'Royal Brocade',
      1260,
      3,
      [
        [7, 2],
        [10, 1],
        [-1, 2],
      ],
    ],
    [
      'Star Astrolabe',
      1450,
      1,
      [
        [11, 1],
        [13, 2],
        [-2, 1],
      ],
    ],
    [
      'Rosewood Violin',
      1190,
      4,
      [
        [9, 2],
        [7, 1],
        [-2, 1],
      ],
    ],
    [
      'Siren Pearls',
      1990,
      4,
      [
        [12, 2],
        [8, 2],
        [-3, 1],
      ],
    ],
  ]
  const catalogue = goods.concat(recipes.map(([name, value]) => [name, value, 'scroll']))
  const extended = () => catalogue.map(() => 0)
  const valid = (s, i) => Number.isInteger(i) && i >= 0 && (i < 6 || s.industry?.known.includes(i))
  const indices = (s) => [0, 1, 2, 3, 4, 5, ...(s.industry?.known || [])]
  const bay = (s, p) => (p === 7 ? s.home : s.world.branches[p])
  const room = (s, p) => (p === 7 ? 300 : 120) - bay(s, p).store.reduce((n, v) => n + v, 0)
  const warehouse = (s, p) => (p === 7 ? !!s.home : !!s.world.branches[p]?.assets.includes(0))
  const location = (s, p) => (p === 7 ? s.home.name : ports[p][0])
  function init(s) {
    if (s.industry) return s.industry
    // Preserve unexpanded saves byte for byte until the first new action.
    for (const row of [
      s.cargo,
      s.cost,
      ...s.stock,
      ...s.world.branches.map((b) => b.store),
      ...(s.marketDepth?.sold || []),
      ...(s.marketDepth?.bought || []),
    ]) {
      while (row.length < catalogue.length) row.push(0)
    }
    return (s.industry = {
      known: [],
      works: Array.from({ length: 8 }, () => []),
      links: [],
      made: 0,
      relics: s.world.expeditions,
      seals: s.admiralty.cleared + (s.stage >= 3 ? 1 : 0) + (s.stage === 7 ? 1 : 0),
      essence: s.admiralty.krakens,
      concessions: ports.map(() => ({ until: 0, bought: false, charter: false, festival: null })),
    })
  }
  function discover(s, i) {
    const d = init(s)
    if (valid(s, i)) return
    d.known.push(i)
    d.known.sort((a, b) => a - b)
    for (const [p, row] of s.stock.entries()) row[i] = i < 14 && p !== recipes[i - 6][2] ? 2 : 0
    log(s, catalogue[i][0] + ' unlocked. Collectors in ' + ports[recipes[i - 6][2]][0] + ' pay extra.')
  }
  function unlock(s) {
    const d = init(s)
    for (let i = 0; i < 8; i++) if (d.works.some((w) => w.some((r) => r.id === i))) discover(s, i + 6)
    if (s.world.expeditions) discover(s, 13)
    if (s.admiralty.cleared || s.stage >= 3 || s.bossWin) discover(s, 11)
    if (s.admiralty.krakens) discover(s, 14)
    if (!d.works.some((w) => w.some((r) => r.id === 8))) return
    for (let i = 14; i < catalogue.length; i++) {
      if (recipes[i - 6][3].every(([j]) => (j >= 0 ? valid(s, j) : j === -1 || resource(s, j) > 0)))
        discover(s, i)
    }
  }
  function reward(s, type) {
    const d = init(s)
    d[type]++
    unlock(s)
    if (type === 'essence') discover(s, 14)
    if (type === 'seals') discover(s, 11)
    if (type === 'relics') discover(s, 13)
    log(
      s,
      'Recovered ' +
        { relics: 'an expedition relic', seals: 'a Ledger seal', essence: 'Kraken essence' }[type] +
        '.'
    )
  }
  const guildCost = (i) => (i === 8 ? 3100 : 650 + i * 95)
  const master = (s) =>
    s.industry?.made >= 8 &&
    (s.world.expeditions || s.admiralty.cleared || s.admiralty.krakens || s.stage >= 3)
  function build(s, p, id) {
    if (!warehouse(s, p) || !guilds[id] || s.gold < guildCost(id) || (id === 8 && !master(s)))
      return false
    const line = init(s).works[p]
    if (line.some((r) => r.id === id)) return false
    s.gold -= guildCost(id)
    line.push({ id, product: id === 8 ? null : 6 + id, count: 0 })
    unlock(s)
    return true
  }
  const resource = (s, i, p) =>
    i >= 0
      ? bay(s, p).store[i]
      : i === -1
        ? s.admiralty.salvage
        : s.industry[['', '', 'relics', 'seals', 'essence'][-i]]
  function consume(s, p, i, n) {
    if (i >= 0) bay(s, p).store[i] -= n
    else if (i === -1) s.admiralty.salvage -= n
    else s.industry[['', '', 'relics', 'seals', 'essence'][-i]] -= n
  }
  function produce(s, p, id, product) {
    const r = s.industry?.works[p]?.find((r) => r.id === id)
    if (
      !r ||
      (product !== null && (!valid(s, product) || (id === 8 ? product < 14 : product !== id + 6)))
    )
      return false
    r.product = product
    return true
  }
  function link(s, from, to, i) {
    if (
      !company().active(s, 'routes') ||
      from === to ||
      !warehouse(s, from) ||
      !warehouse(s, to) ||
      !valid(s, i)
    )
      return false
    const d = init(s)
    if (d.links.some((l) => l.from === from && l.i === i) || d.links.length >= 12) return false
    d.links.push({ from, to, i })
    return true
  }
  function daily(s) {
    const d = s.industry
    if (!d) return
    if (company().active(s, 'routes')) {
      // Reserve shipments before delivery. A crate cannot hop twice in a day.
      const freight = []
      for (const l of d.links) {
        const a = bay(s, l.from).store
        const space = room(s, l.to) - freight.reduce((n, v) => (v.to === l.to ? n + v.qty : n), 0)
        const qty = Math.min(2, a[l.i], space, Math.floor(s.gold / 4))
        if (qty <= 0) continue
        s.gold -= qty * 4
        a[l.i] -= qty
        freight.push({ ...l, qty })
      }
      for (const l of freight) bay(s, l.to).store[l.i] += l.qty
    }
    for (const [p, line] of d.works.entries())
      for (const r of line) {
        if (r.product === null) continue
        const needs = recipes[r.product - 6][3]
        if (!needs.every(([i, n]) => resource(s, i, p) >= n)) continue
        for (const [i, n] of needs) consume(s, p, i, n)
        bay(s, p).store[r.product]++
        d.made++
        r.count++
      }
    for (const i of d.known)
      if (i < 14 && s.day % 5 === 0)
        for (const [p, row] of s.stock.entries()) {
          if (p !== recipes[i - 6][2] && row[i] < 3) row[i]++
        }
  }
  const concession = (s, p) => s.industry?.concessions[p]
  const blocked = (s, p) =>
    s.empire?.firms.houses[0].owned || concession(s, p)?.bought || concession(s, p)?.until >= s.day
  const festival = (s, p, i) => {
    const f = concession(s, p)?.festival
    return f?.i === i && f.end >= s.day
  }
  function compete(s, act, i) {
    const p = s.port
    if (!s.company.name || s.battle || s.home?.away) return false
    const c = init(s).concessions[p]
    const item = ports[p][5]
    if (act === 'charter' && !c.charter && s.gold >= 1800 && s.world.standing[p] >= 3) {
      s.gold -= 1800
      c.charter = true
    } else if (act === 'sponsor' && valid(s, i) && s.gold >= 480 && !(c.festival?.end >= s.day)) {
      c.festival = { i, end: s.day + 4 }
      s.gold -= 480
    } else if (act === 'buyout' && !s.empire?.firms.houses[0].owned && !c.bought && s.gold >= 4400) {
      c.bought = true
      s.gold -= 4400
    } else if (act === 'undercut' && !blocked(s, p) && s.cargo[item] >= 8) {
      remove(s, item, 8)
      c.until = s.day + 9
      world().rep(s, 2)
    } else if (act === 'raidbranch' && !blocked(s, p) && s.hp > 30) {
      s.heat = Math.min(10, s.heat + 3)
      s.hp -= 20
      c.until = s.day + 5
      s.admiralty.salvage += 2
      world().rep(s, -2)
    } else return false
    return true
  }
  function refit(s) {
    const b = s.ships[0]
    if (b.master || !s.cargo[19] || s.cargo[11] < 2) return false
    remove(s, 19, 1)
    remove(s, 11, 2)
    b.master = true
    return true
  }
  function validate(s, check, int, list) {
    const d = s.industry
    if (d === undefined) return
    check(
      list(d.known, (i) => int(i, 6, catalogue.length - 1)) && new Set(d.known).size === d.known.length
    )
    for (const k of ['made', 'seals', 'essence', 'relics']) check(int(d[k]))
    check(
      list(
        d.works,
        (line) =>
          list(
            line,
            (r) =>
              int(r.id, 0, 8) &&
              (r.product === null ||
                (valid(s, r.product) && (r.id === 8 ? r.product >= 14 : r.product === r.id + 6))) &&
              int(r.count)
          ) && new Set(line.map((r) => r.id)).size === line.length,
        8
      )
    )
    for (const [p, w] of d.works.entries()) if (w.length) check(warehouse(s, p))
    check(
      list(
        d.links,
        (l) =>
          int(l.from, 0, 7) &&
          int(l.to, 0, 7) &&
          l.from !== l.to &&
          warehouse(s, l.from) &&
          warehouse(s, l.to) &&
          valid(s, l.i)
      ) && d.links.length <= 12
    )
    check(
      list(
        d.concessions,
        (c) =>
          int(c.until) &&
          typeof c.bought === 'boolean' &&
          typeof c.charter === 'boolean' &&
          (c.festival === null || (valid(s, c.festival.i) && int(c.festival.end))),
        7
      )
    )
    for (let i = 6; i < catalogue.length; i++)
      if (!valid(s, i)) check(!s.cargo[i] && !s.cost[i] && s.world.branches.every((b) => !b.store[i]))
    for (const b of s.world.branches) check(b.store.reduce((a, n) => a + n, 0) <= 120)
  }
  return {
    catalogue,
    guilds,
    recipes,
    materials,
    init,
    extended,
    unlock,
    indices,
    valid,
    warehouse,
    room,
    bay,
    location,
    reward,
    build,
    guildCost,
    master,
    resource,
    consume,
    produce,
    link,
    daily,
    concession,
    blocked,
    festival,
    compete,
    refit,
    validate,
  }
}
if (typeof module !== 'undefined') module.exports = createCraft
