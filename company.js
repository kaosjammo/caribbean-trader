// A specialist is paid once. Each duty can be suspended independently.
// Automatic sales of personal cargo require a second, explicit instruction.
function createCompany({ W, E, F, ports, goods, log, quote, trade, total, routeDays, bond }) {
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
  // Destination changes only happen at a dock, never during a delivery.
  function dispatch(s, b) {
    const r = b.route
    if (!active(s, 'routes') || r.order >= 0 || !r.trips) return
    let score = 0
    for (let p = 0; p < ports.length; p++) {
      if (p === r.from) continue
      const days = routeDays(b, r.from, p, r.style)
      const arrival = { ...s, day: s.day + days }
      for (let i = 0; i < goods.length; i++) {
        if (W.embargo(s, r.from, i, b) || W.embargo(arrival, p, i, b)) continue
        const unit = quote(s, i, r.from, true).buy
        const qty = Math.min(W.capacity(b), Math.floor(bond(b) / unit))
        const daily = ((quote(arrival, i, p, true).sell - unit) * qty) / days
        if (daily > score) {
          score = daily
          r.to = p
          r.good = i
        }
      }
    }
  }
  function reserved(s, i) {
    let keep = s.job?.i === i && s.job.end >= s.day ? s.job.qty : 0
    if (s.world.job?.kind === 'race' && s.world.job.i === i) keep += 3
    if (s.world.mode !== 'free') {
      if (s.stage === 0 && i === 2) keep += 4
      if (s.stage === 3 && i === 1) keep += 16
    }
    const siege = s.seas?.war
    if (siege && ports[siege.blocked][5] === i) keep += (2 - siege.aid) * 6
    return keep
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
      const gold = s.gold
      for (let i = 0; i < goods.length; i++) {
        const qty = s.cargo[i] - reserved(s, i)
        if (qty > 0 && s.cost[i] > 0 && E.lot(s, i, qty, false).value * s.cargo[i] > s.cost[i] * qty)
          trade(s, i, qty, false)
      }
      const earned = s.gold - gold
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
    reserved,
    active,
    hired,
    charter,
    territory,
    rent,
    daily,
    dispatch,
    arrive,
    validate,
  }
}
if (typeof module !== 'undefined') module.exports = createCompany
