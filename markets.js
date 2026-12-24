// At dawn the exchanges publish prices from yesterday's closing stocks. A
// merchant cannot move the bid by splitting a purchase into smaller lots.
function createMarkets(G) {
  const { ports, goods, log, W } = G
  const name = (p) => ports[p][0]
  const item = (i) => goods[i][0].toLowerCase()
  const clamp = (x, lo, hi) => Math.min(hi, Math.max(lo, x))
  const ledger = (s) => s.empire.markets
  const blank = () => ports.map(() => goods.map(() => 0))
  const prosperity = (s, p) => s.empire?.markets?.towns[p] ?? 50
  function aid(s, p, change) {
    const m = s.empire?.markets
    if (m && Number.isInteger(change) && Number.isInteger(p) && ports[p])
      m.towns[p] = clamp(m.towns[p] + change, 0, 100)
  }
  // Source, dependent port, account of the interruption, downstream effect.
  // The two goods are the respective local exports.
  const shocks = [
    [1, 0, 'A hurricane flattened the cane fields.', 'The Jamaican stills are running dry.'],
    [4, 5, 'The dye vats split in the heat.', 'The silk merchants are short of indigo.'],
    [2, 6, 'Fire gutted the Nassau sawmills.', 'Shipyards are buying up Colombian oak.'],
    [3, 1, 'Blight stripped the coffee slopes.', 'Havana is bartering cane for coffee.'],
    [
      0,
      3,
      'A lightning strike burnt the rum stores.',
      'Coffee merchants have lost their biggest buyer.',
    ],
    [5, 4, 'The silk fleet ran aground.', 'The dyers have no cloth to sell.'],
    [6, 2, 'Floods washed away the logging camps.', 'New Providence is supplying both dockyards.'],
  ]
  const period = 35
  const start = (s) => s.empire.since + 3
  const season = (s) => Math.floor((s.day - start(s)) / period)
  const scarcity = (s) => {
    const m = ledger(s)
    if (!m.damage || season(s) < 0 || season(s) !== m.season) return null
    const [source, buyer, why, effect] = shocks[m.season % shocks.length]
    const age = s.day - start(s) - m.season * period
    if (age >= 18) return null
    const input = ports[source][4]
    return {
      source,
      buyer,
      why,
      effect,
      input,
      output: ports[buyer][4],
      repair: input === 1 ? 2 : 1,
      age,
      supplied: m.contract?.left === 0 || (m.contract?.left === 1 && m.contract.next > s.day),
    }
  }
  const hunger = (s) => s.empire?.markets?.famine.state ?? 'waiting'
  const active = (s) => ['open', 'pledged'].includes(hunger(s)) && s.day <= ledger(s).famine.end
  const owned = (s) => G.X.firms.owns(s, 0)
  const init = () => ({
    towns: ports.map(() => 50),
    flow: blank(),
    prices: blank(),
    season: -1,
    damage: 0,
    contract: null,
    famine: { state: 'waiting', end: 0, due: 0, loads: 0 },
  })
  function factor(s, p, i) {
    if (!s.empire?.markets || i >= goods.length) return 1
    const crisis = scarcity(s)
    let scale = 1
    if (crisis) {
      if (p === crisis.source && i === crisis.input) scale = 3
      else if (p === crisis.source && i === crisis.repair) scale = 1.55
      else if (!crisis.supplied && p === crisis.buyer && i === crisis.input) scale = 1.8
      else if (!crisis.supplied && p === crisis.buyer && i === crisis.output && crisis.age >= 3)
        scale = 1.45
    }
    if (p === 3 && i === 0 && active(s)) scale = 2
    return (scale * (100 + ledger(s).prices[p][i])) / 100
  }
  function traded(s, i, n, buy) {
    if (!s.empire?.markets || i >= goods.length) return
    ledger(s).flow[s.port][i] += buy ? -n : n
  }
  function settleMarket(s, p, i, crisis) {
    const m = ledger(s)
    const local = i === ports[p][4]
    const wanted = i === ports[p][5]
    const sold = m.flow[p][i]
    m.flow[p][i] = 0
    if (wanted && Math.abs(sold) >= 10) aid(s, p, clamp(Math.trunc(sold / 10), -3, 3))
    if (sold >= 30) {
      const firm = i === 0 ? 1 : 0
      if (G.X.firms.pressure(s, firm, Math.min(1200, 6 * sold))) {
        log(
          s,
          name(p) +
            ' is awash with ' +
            item(i) +
            '. ' +
            (firm ? 'The Gilded Crown' : 'Marlin Line') +
            ' lost sales.'
        )
      }
    }
    const wealth = Math.floor((m.towns[p] - 50) / 10)
    const goal = local ? 120 : wanted ? 30 : 44
    const stock = s.stock[p][i]
    const premium = ((goal - stock) * 40) / goal + (wanted ? wealth * 3 : local ? -wealth * 2 : 0)
    m.prices[p][i] = clamp(Math.round(premium), -28, 45)
    const hit = crisis?.source === p && local
    const delayed = crisis?.buyer === p && local && crisis.age >= 3 && !crisis.supplied
    // Local production, consumption and imports move stock towards the normal
    // reserve. Small emergency deliveries keep even a ruined port playable.
    const demand = p === 3 && i === 0 && active(s) ? 22 : wanted ? 10 : local ? 4 : 6
    const output = hit ? 2 : delayed ? 5 : local ? 18 + wealth : 9
    const imports = Math.max(0, Math.min(12, goal - stock))
    const production = hit || delayed ? output : output + imports
    const spoilage = Math.ceil(Math.max(0, stock - goal) / 5)
    s.stock[p][i] = clamp(stock + production - demand - spoilage, hit ? 4 : 8, 240)
  }
  function notice(s, message) {
    log(s, message)
    return message
  }
  function rebuild(s, early) {
    const m = ledger(s)
    const [source] = shocks[m.season % shocks.length]
    m.damage = 0
    aid(s, source, early ? 17 : 5)
    if (early) W.rep(s, 3, source)
    return notice(
      s,
      name(source) + (early ? ' rebuilt with your help. Standing +3.' : ' has resumed exports.')
    )
  }
  const results = {
    relief: 'The governor paid for three loads of food. Families are back at the market.',
    chartered: 'An outside convoy fed the town. The governor covered the charter.',
    exposed: 'The governor seized the hoarded grain. Marlin’s scheme is public.',
    intercepted: 'The captured shipment went straight to the kitchens.',
    bribed: 'Marlin paid you to hold the food back. Families fled the town.',
    failed: 'The stores ran dry. The families who stayed remember the empty quay.',
  }
  function resolve(s, state) {
    const f = ledger(s).famine
    f.state = state
    const bribe = state === 'bribed'
    const success = !bribe && state !== 'failed'
    const reward = bribe ? 15000 : state === 'relief' || state === 'chartered' ? 8000 : 0
    s.gold += reward
    aid(s, 3, success ? 20 : bribe ? -28 : -15)
    W.rep(s, success ? 6 : bribe ? -10 : -2, 3)
    W.loyalty(s, success ? 10 : bribe ? -18 : -5)
    if (G.has(s, 3)) G.X.crew.trust(s, 3, success ? 15 : bribe ? -28 : -5)
    if (state === 'intercepted' || state === 'exposed') G.X.firms.pressure(s, 0, 2600)
    if (success) s.stock[3][0] = Math.max(36, s.stock[3][0])
    return notice(s, results[state] + (reward ? ' Received ' + reward + ' gold.' : ''))
  }
  function land(s, trip, title) {
    if (
      s.empire?.markets &&
      active(s) &&
      trip.to === 3 &&
      trip.mode === 'raid' &&
      !trip.boss &&
      title === 'Victory' &&
      !owned(s)
    )
      resolve(s, 'intercepted')
  }
  function daily(s) {
    const m = ledger(s)
    const f = m.famine
    if (s.day === start(s) + (m.season + 1) * period) {
      m.season++
      m.contract = null
      m.damage = 18
      const { source, input, why } = scarcity(s)
      aid(s, source, -10)
      s.stock[source][input] = Math.min(s.stock[source][input], 12)
      log(s, name(source) + ' · ' + why + ' Open Living markets for a supply contract.')
    } else if (m.damage === 1) rebuild(s, false)
    else if (m.damage) m.damage--
    if (m.contract && m.contract.left && s.day === m.contract.end + 1) {
      W.rep(s, -2, m.contract.to)
      log(s, 'Supply contract expired. Standing −2 in ' + name(m.contract.to) + '.')
    }
    if (s.day === s.empire.since + 55) {
      f.state = 'open'
      f.end = s.day + 11
      s.stock[3][0] = 4
      log(s, 'The Price of Hunger · Santo Domingo has twelve days of food. Open Living markets.')
    } else if (f.state === 'pledged' && owned(s)) resolve(s, 'relief')
    else if (f.state === 'pledged' && s.day >= f.due) resolve(s, 'bribed')
    else if (f.state === 'open' && s.day > f.end) resolve(s, 'failed')
    const crisis = scarcity(s)
    for (let p = 0; p < ports.length; p++)
      for (let i = 0; i < goods.length; i++) settleMarket(s, p, i, crisis)
  }
  const eligible = (s, c) => c && c.left && c.end >= s.day
  function commitments(s, i) {
    const c = s.empire?.markets?.contract
    const jobs = eligible(s, c) && c.i === i ? [['Supply contract', c.left * 8, c.to, c.end]] : []
    if (i === 0 && hunger(s) === 'open') {
      const f = ledger(s).famine
      jobs.push(['The Price of Hunger', 12 * (3 - f.loads), 3, f.end])
    }
    return jobs
  }
  const fee = (i) => 16 * goods[i][1]
  function act(s, command) {
    if (
      !s.empire?.markets ||
      s.battle ||
      s.prize ||
      s.club?.game ||
      s.home?.away ||
      s.world.event !== null
    )
      return 'Return to port first.'
    const m = ledger(s)
    const c = m.contract
    const f = m.famine
    const a = scarcity(s)
    if (command === 'sign' && a && !c) {
      m.contract = { i: a.input, to: a.buyer, left: 2, next: s.day, end: s.day + 15 }
      return notice(
        s,
        'Signed a supply contract with ' +
          name(a.buyer) +
          '. Deliver two lots of eight ' +
          item(a.input) +
          '.'
      )
    }
    if (
      command === 'ship' &&
      eligible(s, c) &&
      s.port === c.to &&
      s.day >= c.next &&
      s.cargo[c.i] >= 8
    ) {
      G.remove(s, c.i, 8)
      c.left--
      c.next = s.day + 3
      const pay = fee(c.i) + (c.left ? 0 : 450)
      s.gold += pay
      s.stock[c.to][c.i] += 8
      aid(s, c.to, 4)
      if (!c.left) {
        W.rep(s, 2, c.to)
        s.stats.contracts++
      }
      return notice(
        s,
        (c.left ? 'First delivery.' : 'Supply contract fulfilled.') + ' Received ' + pay + ' gold.'
      )
    }
    if (command === 'repair' && a && a.source === s.port && s.cargo[a.repair]) {
      const n = Math.min(m.damage, s.cargo[a.repair])
      G.remove(s, a.repair, n)
      m.damage -= n
      return m.damage ? notice(s, 'Repairs brought forward by ' + n + ' days.') : rebuild(s, true)
    }
    if (active(s)) {
      if (command === 'expose' && !owned(s) && s.port === 3 && s.world.standing[3] >= 3)
        return resolve(s, 'exposed')
      if (command === 'release' && f.state === 'pledged') return resolve(s, 'relief')
      if (f.state === 'open') {
        if (command === 'charter' && s.gold >= 5000) {
          s.gold -= 5000
          return resolve(s, 'chartered')
        }
        if (
          command === 'withhold' &&
          !owned(s) &&
          !f.loads &&
          s.day + 7 <= f.end &&
          s.cargo[0] >= 36 &&
          s.food >= 12
        ) {
          G.remove(s, 0, 36)
          s.food -= 12
          f.state = 'pledged'
          f.due = s.day + 7
          return notice(
            s,
            'Marlin sealed the food in bond until day ' + f.due + '. Release it to break the deal.'
          )
        }
        if (command === 'feed' && s.port === 3 && s.cargo[0] >= 12 && s.food >= 4) {
          G.remove(s, 0, 12)
          s.food -= 4
          f.loads++
          return f.loads === 3
            ? resolve(s, 'relief')
            : notice(s, 'Food unloaded at Santo Domingo. ' + (3 - f.loads) + ' loads to go.')
        }
      }
    }
    return 'Check the port, supplies and deadline.'
  }
  function validate(s, check, int, list, place) {
    const m = ledger(s)
    const age = s.day - s.empire.since
    const matrix = (r, pred) => list(r, (row) => list(row, pred, goods.length), ports.length)
    check(
      m &&
        list(m.towns, (n) => int(n, 0, 100), ports.length) &&
        matrix(m.flow, (n) => int(n, -1000000, 1000000)) &&
        matrix(m.prices, (n) => int(n, -28, 45))
    )
    check(
      m.season === season(s) &&
        int(m.damage, 0, m.season < 0 ? 0 : Math.max(0, 18 - ((age - 3) % period)))
    )
    const c = m.contract
    if (c !== null) {
      check(m.season >= 0 && c && place(c.to))
      const [source, to] = shocks[m.season % shocks.length]
      const opened = c.end - 15
      const first = start(s) + m.season * period
      check(
        c.to === to &&
          c.i === ports[source][4] &&
          int(c.left, 0, 2) &&
          int(c.end) &&
          int(opened, first, Math.min(first + 17, s.day)) &&
          int(c.next, opened, Math.min(c.end, s.day) + 3) &&
          (c.left !== 2 || c.next === opened)
      )
    }
    const f = m.famine
    check(f && int(f.loads, 0, 3) && int(f.due) && int(f.end))
    if (age < 55) check(f.state === 'waiting' && !f.loads && !f.due && !f.end)
    else {
      check(
        typeof f.state === 'string' &&
          f.end === s.empire.since + 66 &&
          (active(s) || Object.hasOwn(results, f.state)) &&
          (f.state === 'relief' || f.loads < 3)
      )
      if (f.due) check(!f.loads && int(f.due, f.end - 4, Math.min(f.end, s.day + 7)))
      if (f.state === 'pledged') check(f.due > s.day)
      if (f.state === 'relief') check(f.loads === 3 || f.due > 0)
      if (f.state === 'bribed') check(f.due && f.due <= s.day)
      if (f.state === 'open') check(!f.due)
      if (f.state === 'failed') check(s.day > f.end)
    }
  }
  function headline(s) {
    const m = ledger(s)
    if (active(s)) return 'The Price of Hunger · Santo Domingo by day ' + m.famine.end
    if (eligible(s, m.contract))
      return name(m.contract.to) + ' · Supply ' + item(m.contract.i) + ' by day ' + m.contract.end
    const a = scarcity(s)
    return a
      ? name(a.source) + ' · ' + goods[a.input][0] + ' shortage'
      : 'The next storm season opens on day ' + (start(s) + (m.season + 1) * period)
  }
  function view(s) {
    const m = ledger(s)
    const a = scarcity(s)
    const c = m.contract
    const f = m.famine
    const go = (id, label, ready) => button('domarkets ' + id, label, ready ? 'gold' : '', !ready)
    const parts = []
    if (active(s)) {
      const full = s.cargo[0] >= 36 && s.food >= 12
      parts.push(
        '<section class="inset">' +
          Cast.line(Cast.governor(s, 3), '<h3>The Price of Hunger</h3>') +
          '<p>Santo Domingo has food until day ' +
          f.end +
          '. ' +
          (G.has(s, 3) ? 'Elias has family there. ' : '') +
          'Relief earns 6 standing and 10 morale.</p>'
      )
      if (f.state === 'pledged') {
        parts.push(
          '<p>Marlin holds your cargo in bond. Release it for 8,000 gold or collect 15,000 on day ' +
            f.due +
            ' at the cost of 10 standing and 18 morale.</p>' +
            go('release', 'Break the deal and feed the port', true)
        )
      } else {
        parts.push(
          '<p>Deliver 3 loads to Santo Domingo for 8,000 gold. Each takes 12 sugar and 4 provisions. You have ' +
            s.cargo[0] +
            ' sugar and ' +
            s.food +
            ' provisions.</p>' +
            row(
              'Unloaded in Santo Domingo · ' + f.loads + ' / 3',
              go('feed', 'Unload one', s.port === 3 && s.cargo[0] >= 12 && s.food >= 4)
            ) +
            row(
              'Hire a food convoy for 5,000 gold. The governor pays 8,000.',
              go('charter', 'Hire convoy', s.gold >= 5000)
            )
        )
        if (!owned(s) && !f.loads && s.day + 7 <= f.end)
          parts.push(
            '<p>Marlin offers 15,000 gold to withhold 36 sugar and 12 provisions for seven days. Lose 10 standing and 18 morale.</p>' +
              go('withhold', 'Seal the cargo', full)
          )
      }
      if (!owned(s))
        parts.push(
          '<p>Win a raid into Santo Domingo or use your influence there to seize Marlin’s stores. Either costs Marlin up to 2,600 gold. No bounty.</p>' +
            row(
              'Santo Domingo · ' + s.world.standing[3] + ' / 3',
              go('expose', 'Expose Marlin', s.port === 3 && s.world.standing[3] >= 3)
            )
        )
      parts.push('</section>')
    }
    if (a) {
      const n = Math.min(m.damage, s.cargo[a.repair])
      parts.push(
        '<section class="inset"><h3>' +
          name(a.source) +
          ' · ' +
          goods[a.input][0] +
          ' shortage</h3><p>' +
          a.why +
          ' Local ' +
          item(a.input) +
          ' prices have tripled. ' +
          (a.supplied
            ? 'Your shipment keeps the workshops in ' + name(a.buyer) + ' running.'
            : a.effect +
              ' ' +
              name(a.buyer) +
              ' pays 80% more for ' +
              item(a.input) +
              '.</p><p>' +
              goods[a.output][0] +
              ' output ' +
              (a.age >= 3 ? 'has fallen' : 'falls on day ' + (s.day + 3 - a.age)) +
              ' in ' +
              name(a.buyer) +
              '.') +
          '</p>' +
          row(
            'Rebuild in ' +
              name(a.source) +
              ' · ' +
              m.damage +
              ' days left. Each ' +
              item(a.repair) +
              ' saves a day. Finish early for 3 standing.',
            go(
              'repair',
              n ? 'Give ' + n + ' ' + item(a.repair) : 'Bring ' + item(a.repair),
              s.port === a.source && n > 0
            )
          ) +
          '</section>'
      )
    }
    if (a && !c)
      parts.push(
        '<h3>Exclusive supply offer</h3><p>Deliver two lots of 8 ' +
          item(a.input) +
          ' to ' +
          name(a.buyer) +
          ' at least three days apart within 15 days. Earn ' +
          money(fee(a.input)) +
          ' per lot plus a 450 gold bonus. Deliveries restore production. Miss the deadline and lose 2 standing.</p>' +
          go('sign', 'Sign supply contract', true)
      )
    if (eligible(s, c))
      parts.push(
        '<h3>' +
          name(c.to) +
          ' · Supply contract</h3>' +
          row(
            c.left +
              ' × 8 ' +
              item(c.i) +
              ' due by day ' +
              c.end +
              ' · ' +
              money(fee(c.i)) +
              ' per lot + 450 on completion.' +
              (c.next > s.day ? ' Next delivery from day ' + c.next + '.' : ''),
            go('ship', 'Deliver 8', s.port === c.to && s.day >= c.next && s.cargo[c.i] >= 8)
          )
      )
    if (!parts.length) parts.push('<p>' + headline(s) + '.</p>')
    parts.push(
      '<div class="actions">' +
        button('market', 'Local market') +
        button('chart', 'Plot course') +
        '</div>' +
        '<h3>Harbour reserves</h3><p>Morning prices reflect stock and prosperity. Sell 10 more of a port’s favourite import than you buy to raise prosperity by 1, up to 3 a day. A surplus of 30 crates can undercut a rival.</p>'
    )
    for (const [p, entry] of ports.entries()) {
      const i = entry[5]
      const delta = Math.round((factor(s, p, i) - 1) * 100)
      parts.push(
        row(
          '<b>' +
            name(p) +
            '</b> · ' +
            prosperity(s, p) +
            '/100<br>' +
            s.stock[p][entry[4]] +
            ' ' +
            item(entry[4]) +
            ' for export',
          goods[i][0] + '<br>' + (delta > 0 ? '+' : '') + delta + '%'
        )
      )
    }
    if (Object.hasOwn(results, f.state))
      parts.push('<p><b>The Price of Hunger</b> · ' + results[f.state] + '</p>')
    return parts.join('')
  }
  return {
    init,
    daily,
    factor,
    traded,
    prosperity,
    aid,
    headline,
    commitments,
    land,
    hunger,
    act,
    view,
    validate,
  }
}
if (typeof module !== 'undefined') module.exports = createMarkets
