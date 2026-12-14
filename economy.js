// Price each unit at the depth it actually reaches. Quotes and forecasts are
// read-only, so splitting an order or reopening the planner gives no advantage.
function createEconomy({
  D,
  base,
  goods,
  ports,
  hulls,
  convoy,
  total,
  has,
  news,
  world,
  remove,
  random,
}) {
  const modes = {
    relaxed: {
      name: 'Relaxed',
      duty: 0,
      wage: 0,
      recovery: 12,
      depth: 0,
      spread: 0.07,
      loss: [0, 0],
      caps: [90, 200],
      rival: 9,
    },
    captain: {
      name: 'Captain',
      duty: 6,
      wage: 0.75,
      recovery: 7,
      depth: 1,
      spread: 0.17,
      loss: [0.08, 0.16],
      caps: [2500, 6500],
      rival: 11,
    },
    cutthroat: {
      name: 'Cutthroat',
      duty: 10,
      wage: 1.25,
      recovery: 5,
      depth: 1.4,
      spread: 0.2,
      loss: [0.14, 0.27],
      caps: [6000, 15000],
      rival: 16,
    },
  }
  const mode = (s) => s.difficulty ?? 'captain'
  const rules = (s) => (Number.isInteger(s.lesson) ? modes.relaxed : modes[mode(s)])
  const hard = (s) => rules(s) === modes.cutthroat
  const starter = (s) => s.day <= 10 && s.ships.length === 1 && s.ships[0].type === 0
  function change(s, name) {
    if (!Object.hasOwn(modes, name) || s.battle || s.prize || Number.isInteger(s.lesson)) return false
    s.difficulty = name
    return true
  }
  const blank = (s) => ports.map(() => s.cargo.map(() => 0))
  function validate(s, check, int, list) {
    check(
      s.difficulty === undefined ||
        (typeof s.difficulty === 'string' && Object.hasOwn(modes, s.difficulty))
    )
    if (s.marketDepth === undefined) return
    check(s.marketDepth && typeof s.marketDepth === 'object' && !Array.isArray(s.marketDepth))
    for (const k of ['bought', 'sold']) {
      check(list(s.marketDepth[k], (r) => list(r, (n) => int(n), s.cargo.length), ports.length))
    }
  }
  function record(s, i, n, buy) {
    if (!rules(s).depth) return
    s.marketDepth ??= { bought: blank(s), sold: blank(s) }
    s.marketDepth[buy ? 'bought' : 'sold'][s.port][i] += n
  }
  function recover(s) {
    if (!s.marketDepth) return
    const rate = rules(s).recovery
    for (const key of ['bought', 'sold'])
      for (const row of s.marketDepth[key]) {
        for (let i = 0; i < row.length; i++)
          row[i] = Math.max(0, row[i] - (i >= 14 ? 1 : i >= 6 ? 2 : rate))
      }
  }
  function tariff(s, p = s.port) {
    const standing = s.world.standing[p]
    if (
      s.seas?.owners[p] === 3 ||
      D.concession(s, p)?.charter ||
      starter(s) ||
      standing >= 8 ||
      world().owned(s, 1, p)
    )
      return 0
    const rate = rules(s).duty
    return rate
      ? Math.max(0, rate - (s.seas?.levels[0] ? 2 : 0) + (standing <= -4 ? 2 : standing >= 5 ? -3 : 0))
      : 0
  }
  function book(s, i, p = s.port, days = 0) {
    const at = days ? { ...s, day: s.day + days } : s
    const q = base(at, i, p)
    const { depth, recovery: baseRecovery } = rules(s)
    const recovery = i >= 14 ? 1 : i >= 6 ? 2 : baseRecovery
    const commission = tariff(at, p)
    const event = news(at)
    const boom = D.festival(at, p, i) || (event.item === i && event.p === p)
    const capacity =
      i >= 14
        ? hard(s)
          ? 1
          : 2
        : i >= 6
          ? hard(s)
            ? 3
            : 5
          : starter(at)
            ? 24
            : Math.ceil([30, 28, 24, 21, 18, 15][i] / (depth || 1))
    const sold = Math.max(0, (s.marketDepth?.sold[p][i] || 0) - days * recovery)
    const bought = Math.max(0, (s.marketDepth?.bought[p][i] || 0) - days * recovery)
    const stock = s.stock[p][i]
    function ask(index) {
      if (!depth) return q.buy
      const scarcity = Math.max(0, (i >= 6 ? 2 : 12) - stock + index) / 38
      const volume = Math.max(0, bought + index + 1 - capacity) / capacity
      return Math.ceil(q.buy * (1 + Math.min(2, volume * 0.32 + scarcity)))
    }
    function bid(index) {
      if (!depth) return q.sell
      const volume = Math.max(0, sold + index + 1 - capacity) / capacity
      const festival = boom ? 1 - Math.min(1, volume) * (0.28 / 1.28) : 1
      return Math.max(1, Math.floor((q.sell * festival) / Math.min(5, 1 + volume * 0.46)))
    }
    const tax = (gross) => Math.round((gross * commission) / 100)
    return {
      ask,
      bid,
      tax,
      commission,
      demand: depth ? Math.max(0, capacity - sold) : null,
      flooded: !!depth && sold >= capacity,
      thin: !!depth && (bought >= capacity || stock < (i >= 6 ? 2 : 12)),
    }
  }
  function quote(s, i, p = s.port, auto = false) {
    if (auto) return base(s, i, p, true)
    const b = book(s, i, p),
      sell = b.bid(0)
    return { buy: b.ask(0), sell: sell - b.tax(sell) }
  }
  function lot(s, i, n, buy) {
    const b = book(s, i)
    let gross = 0,
      fees = 0
    for (let j = 0; j < n; j++) {
      const price = buy ? b.ask(j) : b.bid(j)
      gross += price
      if (!buy) fees += b.tax(price)
    }
    const value = gross - fees
    return {
      value,
      fees,
      average: n ? value / n : 0,
      rate: b.commission,
      demand: b.demand,
      flooded: b.flooded,
      thin: b.thin,
    }
  }
  function affordable(s, i, max, budget) {
    const b = book(s, i)
    let n = 0
    while (n < max) {
      budget -= b.ask(n)
      if (budget < 0) break
      n++
    }
    return n
  }
  // Only market reports can firm up a quote. A storm warning is not a bid.
  function intel(s, p, i) {
    const w = s.world
    if (world().owned(s, 3, p)) return 'Informant'
    if (
      w.rumours.some(
        (r) =>
          r.p === p &&
          r.i === i &&
          r.day <= s.day &&
          r.end >= s.day &&
          ['Dockmaster', 'Merchant', 'Grower', 'Informant'].includes(r.source)
      )
    )
      return 'Rumour'
    if (s.company?.duties.charts) return 'Cartographer'
    if (
      !rules(s).depth &&
      (has(s, 2) || w.service[0] >= 5 || s.visited.includes(p) || s.stats.voyages >= 12)
    )
      return 'Known route'
    return ''
  }
  // The planner and the chart must use the same information and volume pricing.
  function forecastBid(s, p, i, days) {
    const at = { ...s, day: s.day + days }
    const source = intel(s, p, i)
    const spread = source
      ? 0
      : rules(s).spread * (has(s, 2) ? 0.35 : 1) * (s.world.service[0] >= 5 ? 0.8 : 1)
    const drift = 1 + spread * Math.sin(p * 17 + i * 5 + at.day * 1.3)
    const there = book(s, i, p, days)
    const predict = (j) => {
      const gross = there.bid(j)
      return Math.max(1, Math.round((gross - there.tax(gross)) * drift))
    }
    return { source, spread, there, predict, barred: world().embargo(at, p, i) }
  }
  function resale(s, i, n, t) {
    const { predict, barred, source } = forecastBid(s, t.to, i, t.days)
    let value = 0
    if (!barred) for (let j = 0; j < n; j++) value += predict(j)
    return { value, barred, source }
  }
  function estimate(s, p, i, t, limit) {
    const { source, spread, there, predict, barred } = forecastBid(s, p, i, t.days)
    const here = book(s, i),
      local = world().embargo(s, s.port, i)
    const held = s.cargo[i]
    let resale = 0
    for (let j = 0; j < held; j++) resale += predict(j)
    let qty = 0,
      cost = 0,
      sales = 0
    const available = limit(s, i, true, s.gold - t.bill)
    while (qty < available && !barred && !local) {
      const price = here.ask(qty),
        bid = predict(qty + held)
      if (bid <= price) break
      cost += price
      sales += bid
      qty++
    }
    const buy = qty ? Math.round(cost / qty) : here.ask(0)
    const bid = barred ? null : qty ? Math.round(sales / qty) : predict(held)
    const margin = local || barred ? null : qty ? Math.round((sales - cost) / qty) : bid - buy
    return {
      i,
      qty,
      buy,
      bid,
      margin,
      source,
      spread,
      exact: !!source,
      net: margin === null ? null : sales - cost - t.bill,
      resale: barred ? null : resale,
      rate: there.commission,
    }
  }
  function wages(s, days = 1) {
    const hands = total(s, 'hands')
    const grace = Math.min(days, Math.max(0, 11 - s.day))
    const rate = rules(s).wage
    return grace * Math.ceil(Math.max(0, hands - 6) * rate) + (days - grace) * Math.ceil(hands * rate)
  }
  function danger(s) {
    const cargo = s.cargo.reduce((n, q, i) => n + goods[i][1] * q, 0)
    const strength = convoy(s).reduce((n, b) => n + hulls[b.type].power + (b.cannons || 0) * 5, 0)
    if (!rules(s).depth) return { cargo, bonus: 0, level: 0 }
    const bonus = Math.min(
      hard(s) ? 32 : 24,
      Math.ceil(Math.max(0, cargo - 1200) / (hard(s) ? 270 : 380))
    )
    const wealth = s.gold + cargo * 1.5
    const level = Math.min(6, Math.floor((wealth / 11000 + strength / 45) * (hard(s) ? 1.35 : 1)))
    return { cargo, bonus, level }
  }
  function loss(s, yielding) {
    const k = yielding ? 0 : 1,
      r = rules(s)
    return Math.min(s.gold, r.caps[k], Math.max([90, 200][k], Math.ceil(s.gold * r.loss[k])))
  }
  function stormRisk(s, w, mode) {
    return rules(s).depth && w === 4 && mode !== 'safe' && !starter(s) ? (hard(s) ? 42 : 22) : 0
  }
  function spoil(s, t, protectedQty) {
    if (!t.stormRisk || !s.cargo.some(Boolean) || random(s) * 100 >= t.stormRisk) return
    const available = s.cargo.map((n, i) => Math.max(0, n - protectedQty(s, i)))
    const i = available.indexOf(Math.max(...available))
    if (!available[i]) return
    const n = Math.ceil(available[i] * (hard(s) ? 0.12 : 0.06))
    remove(s, i, n)
    t.spoiled = { i, n }
  }
  return {
    modes,
    mode,
    rules,
    change,
    hard,
    validate,
    record,
    recover,
    tariff,
    quote,
    lot,
    affordable,
    estimate,
    resale,
    wages,
    danger,
    loss,
    stormRisk,
    spoil,
  }
}
if (typeof module !== 'undefined') module.exports = createEconomy
