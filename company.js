// A specialist is paid once. Each duty can be suspended independently.
// Automatic sales of personal cargo require a second, explicit instruction.
function createCompany({
  empire,
  P,
  living,
  W,
  E,
  F,
  ports,
  goods,
  log,
  quote,
  trade,
  total,
  routeDays,
  bond,
}) {
  const staff = [
    [
      'stores',
      'Pearl Scott',
      'Quartermaster',
      460,
      'Supplies two days of provisions on arrival, up to five days in reserve.',
    ],
    ['repair', 'Angus Boyd', 'Boatswain', 720, 'Repairs 12 hull on every convoy ship at each landfall.'],
    ['cook', 'Diego Sol', 'Cook', 390, 'Restores 8 morale on arrival.'],
    [
      'sales',
      'Grace Bell',
      'Purser',
      680,
      'Sells profitable surplus cargo on arrival. Protects quest goods. Starts paused.',
    ],
    [
      'estate',
      'Mateo Gil',
      'Estate agent',
      840,
      'Sells each day’s plantation harvest at its local bid. Stored cargo stays put.',
    ],
    [
      'routes',
      'Isaac Grey',
      'Dispatcher',
      1150,
      'After each delivery, sends automatic captains to the best paying port per day. Fixed cargo orders stay on their route.',
    ],
    [
      'charts',
      'Rose Pike',
      'Cartographer',
      880,
      'Confirms arrival bids in every port, collects rumours and finds a chart fragment every fourth crossing.',
    ],
    [
      'command',
      'Ana Cruz',
      'Commodore',
      1550,
      'Unlocks Auto in battle. Takes command until you stop her or the fleet runs low on hull.',
    ],
    [
      'bank',
      'Walter Fern',
      'Banker',
      1300,
      'Earns one gold daily per thousand in the treasury, up to 25 a day.',
    ],
  ]
  const init = () => ({
    name: '',
    home: null,
    founded: null,
    duties: {},
    survey: 0,
    sales: 0,
    interest: 0,
  })
  const active = (s, key) => s.company.duties[key] === true
  const hired = (s, key) => Object.hasOwn(s.company.duties, key)
  function duty(s, i) {
    if (s.battle || !staff[i]) return false
    const [key, name, role, cost] = staff[i]
    const d = s.company.duties
    if (!hired(s, key)) {
      if (s.gold < cost) return false
      s.gold -= cost
      d[key] = key !== 'sales'
      log(s, name + ' hired as ' + role.toLowerCase() + '.' + (d[key] ? '' : ' Start sales when ready.'))
    } else {
      d[key] = !d[key]
      log(s, role + ' duties ' + (d[key] ? 'resumed.' : 'paused.'))
    }
    return true
  }
  const valid = (name) =>
    typeof name === 'string' &&
    name.length <= 30 &&
    name.trim().length > 0 &&
    !/[<>"&\x00-\x1f]/.test(name)
  function charter(s, name) {
    if (s.battle || !valid(name)) return false
    const c = s.company
    if (!c.name) {
      if (s.gold < 600) return false
      s.gold -= 600
      c.home = s.port
      c.founded = s.day
    }
    c.name = name.trim()
    log(s, c.name + ' registered in ' + ports[c.home][0] + '.')
    return true
  }
  function territory(s) {
    const c = s.company
    const n = s.world.branches.filter((b, p) => p === c.home || b.assets.some((i) => i !== 3)).length
    const rank = n >= 7 ? 3 : n >= 5 ? 2 : n >= 3 ? 1 : 0
    return {
      n,
      title: ['Local traders', 'Island merchants', 'Shipping line', 'Caribbean empire'][rank],
      rate: c.name ? [5, 8, 12, 18][rank] : 0,
      next: [3, 5, 7, null][rank],
    }
  }
  function rent(s, p, rate = territory(s).rate) {
    const own = (i) => W.owned(s, i, p)
    const branch = p === s.company.home || s.world.branches[p].assets.some((i) => i !== 3)
    return (
      (branch ? rate : 0) +
      (own(1) ? (s.world.career === 5 ? 28 : 14) : 0) +
      (own(4) ? 10 : 0) +
      (own(5) ? 22 : 0) +
      (own(6) ? 32 : 0)
    )
  }
  function daily(s) {
    const w = s.world,
      { rate } = territory(s)
    let income = 0
    for (const [p, b] of w.branches.entries()) {
      income += rent(s, p, rate)
      if (b.assets.includes(2)) {
        const i = ports[p][4]
        if (active(s, 'estate') && !W.embargo(s, p, i, null)) income += quote(s, i, p, true).sell * 2
        else b.store[i] += Math.max(0, Math.min(2, 120 - b.store.reduce((a, n) => a + n, 0)))
      }
    }
    const interest = active(s, 'bank') ? Math.min(25, Math.floor(s.gold / 1000)) : 0
    s.company.interest += interest
    w.officeGold += income
    s.gold += income + interest
  }
  // Buyers on both quays share a finite market. Count a returning ship on
  // the same run. Exclude the ship being quoted when previewing its next leg.
  function routeRate(s, from, to, ship) {
    if (!E.rules(s).depth) return 100
    const rivals = s.ships.filter((v) => {
      const r = v.route
      return v !== ship && r && ((r.from === from && r.to === to) || (r.from === to && r.to === from))
    }).length
    return Math.round(100 / (1 + rivals * (E.hard(s) ? 0.55 : 0.35)))
  }
  // Destination changes only happen at a dock, never during a delivery.
  function dispatch(s, b) {
    const r = b.route
    if (!active(s, 'routes') || r.order >= 0 || !r.trips) return
    let score = 0
    for (let p = 0; p < ports.length; p++) {
      if (p === r.from) continue
      const days = routeDays(b, r.from, p, r.style)
      const arrival = { ...s, day: s.day + days }
      const demand = routeRate(s, r.from, p, b) / 100
      for (let i = 0; i < goods.length; i++) {
        if (W.embargo(s, r.from, i, b) || W.embargo(arrival, p, i, b)) continue
        const unit = quote(s, i, r.from, true).buy
        const qty = Math.min(W.capacity(b), Math.floor(bond(b) / unit))
        const daily = ((quote(arrival, i, p, true).sell - unit) * qty * demand) / days
        if (daily > score) {
          score = daily
          r.to = p
          r.good = i
        }
      }
    }
  }
  function commitments(s, i) {
    const jobs = s.empire ? empire().markets.commitments(s, i) : []
    if (s.job?.i === i && s.job.end >= s.day) jobs.push(['Freight', s.job.qty, s.job.to, s.job.end])
    const race = s.world.job
    if (race?.kind === 'race' && race.i === i && race.end >= s.day)
      jobs.push(['Race', 3, race.to, race.end])
    if (s.world.mode !== 'free') {
      if (s.stage === 0 && i === 2) jobs.push(['Story', 4, 1])
      if (s.stage === 3 && i === 1) jobs.push(['Story', 16, 4])
    }
    if (P.active(s)) {
      const { orders, qty } = P.current(s.passage)
      for (const [to, good] of orders || []) {
        const left = qty - s.passage.loads[to]
        if (good === i && left) jobs.push(['Passage', left, to])
      }
    }
    const w = s.seas?.war
    if (w && w.end >= s.day && w.aid < 2 && ports[w.blocked][5] === i)
      jobs.push(['Relief', (2 - w.aid) * 6, w.blocked, w.end])
    s.seas?.rivals.forEach((r, j) => {
      if (r.status !== 'pact' || s.empire?.firms.houses[j + 2].owned) return
      const L = living(),
        [good, to] = L.requests[j]
      if (good === i) jobs.push([L.names[j], L.lvl(s, 0) >= 2 ? 3 : 6, to])
    })
    return jobs
  }
  const requested = (jobs) => jobs.reduce((n, [, qty]) => n + qty, 0)
  const reserved = (s, i) => requested(commitments(s, i))
  // Preserve the same rounded cost basis as remove(). Unpriced loot and artisan
  // cargo are left for the captain to sell individually.
  function manifest(s, t = null, excluded = []) {
    const lines = []
    let value = 0,
      cost = 0,
      count = 0,
      fees = 0,
      kept = 0,
      blocked = 0
    for (const [i, held] of s.cargo.entries()) {
      if (!held) continue
      const jobs = commitments(s, i)
      const keep = Math.min(held, requested(jobs)),
        qty = held - keep
      const basis = s.cost[i] - Math.round((s.cost[i] * keep) / held)
      const bid = t
        ? E.resale(s, i, qty, t)
        : { ...E.lot(s, i, qty, false), barred: W.embargo(s, s.port, i) }
      const profit = bid.value - basis
      const eligible = qty > 0 && i < goods.length && basis > 0 && !bid.barred && profit > 0
      const line = { i, held, qty, keep, basis, jobs, profit, eligible, ...bid }
      lines.push(line)
      kept += keep
      if (bid.barred) blocked += qty
      if (!eligible || excluded.includes(i)) continue
      count += qty
      value += bid.value
      fees += bid.fees || 0
      cost += basis
    }
    return { lines, value, count, fees, cost, kept, blocked, profit: value - cost - (t?.bill || 0) }
  }
  function sellSurplus(s, excluded = []) {
    if (s.battle || s.prize || s.club?.game || s.home?.away) return null
    const sale = { count: 0, value: 0, profit: 0, fees: 0 }
    for (const line of manifest(s).lines) {
      if (!line.eligible || excluded.includes(line.i) || !trade(s, line.i, line.qty, false)) continue
      sale.count += line.qty
      sale.value += line.value
      sale.profit += line.profit
      sale.fees += line.fees
    }
    return sale
  }
  function arrive(s) {
    const notes = []
    if (active(s, 'stores')) {
      const ration = Math.ceil(total(s, 'hands') / 8)
      const n = Math.max(0, Math.min(ration * 2, 5 * ration - s.food))
      s.food += n
      if (n) notes.push('+' + n + ' provisions')
    }
    const mend = (active(s, 'repair') ? 12 : 0) + (W.owned(s, 7) ? 30 : 0)
    const before = F.repairBill(s)
    if (mend && before) {
      F.restoreHull(s, mend)
      notes.push('+' + (before - F.repairBill(s)) / 2 + ' hull')
    }
    const morale = s.world.morale
    W.loyalty(s, (active(s, 'cook') ? 8 : 0) + (W.owned(s, 4) ? 6 : 0))
    if (s.world.morale > morale) notes.push('+' + (s.world.morale - morale) + ' morale')
    if (active(s, 'charts')) {
      W.listen(s)
      if (++s.company.survey % 4 === 0) {
        W.fragment(s)
        notes.push('a chart fragment')
      }
    }
    if (active(s, 'sales') && s.lesson == null) {
      const earned = sellSurplus(s)?.value || 0
      s.company.sales += earned
      if (earned) notes.push(earned + ' gold in sales')
    }
    if (notes.length) {
      const text = 'Port services · ' + notes.join(', ') + '.'
      s.report.detail += ' ' + text
      log(s, text)
    }
  }
  function validate(s, check, int, place) {
    if (s.company === undefined) s.company = init()
    const c = s.company
    check(
      c.name === ''
        ? c.home === null && c.founded === null
        : valid(c.name) && place(c.home) && int(c.founded, 1, s.day)
    )
    check(
      int(c.sales) &&
        int(c.interest) &&
        int(c.survey) &&
        c.duties &&
        typeof c.duties === 'object' &&
        !Array.isArray(c.duties)
    )
    check(
      Object.entries(c.duties).every(
        ([k, v]) => staff.some(([key]) => key === k) && typeof v === 'boolean'
      )
    )
  }
  return {
    init,
    staff,
    duty,
    commitments,
    reserved,
    manifest,
    sellSurplus,
    active,
    hired,
    charter,
    territory,
    rent,
    daily,
    dispatch,
    routeRate,
    arrive,
    validate,
  }
}
if (typeof module !== 'undefined') module.exports = createCompany
