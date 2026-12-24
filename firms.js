// The five houses trade from their own books. Their ships remain in service
// after a sale, outside the player's convoy and its sixty berths.
function createFirms(G) {
  const names = ['Marlin Line', 'The Gilded Crown', 'Red Nell', 'Jack Brine', 'Mara Vane']
  const homes = [0, 1, 2, 5, 4]
  const trades = [
    'Moves bulk cargo between the islands. Buying the line ends its competition at every quay.',
    'Plants cane and sells the harvest through its own warehouses.',
    'Takes prizes from the richest rival fleet. A larger escort can turn her back.',
    'Smuggles the most profitable local export, even past a blockade.',
    'Collects dues from allied ports and pays less to open branches.',
  ]
  const init = (s) => ({
    focus: -1,
    houses: names.map((_, i) => ({
      // Older voyages have already funded Marlin and outfitted privateers.
      cash: Math.min(25000, [3200, 2700, 2400, 2000, 2500][i] + (i === 0 ? s.world.rivalGold : 0)),
      ships: [3, 2, 4, 2, 2][i] + (s.seas?.rivals[i - 2]?.rank || 0),
      branches: [homes[i]],
      profit: 0,
      report: '',
      owned: false,
      pact: false,
      paid: 0,
      dividends: 0,
      retainUntil: 0,
      retry: 0,
      talks: null,
    })),
  })
  const house = (s, i) => s.empire?.firms?.houses[i]
  const owns = (s, i) => !!house(s, i)?.owned
  const allied = (s, i) => owns(s, i) || !!house(s, i)?.pact
  const count = (s) => s.empire?.firms?.houses.filter((h) => h.owned).length || 0
  // Surplus above the reserve leaves the company in distributions. Even a
  // centuries-old house has a reachable price.
  function grant(s, i, amount) {
    const h = house(s, i)
    if (!h?.cash || h.owned || !Number.isSafeInteger(amount) || amount <= 0) return 0
    const n = Math.min(25000 - h.cash, amount)
    h.cash += n
    return n
  }
  function pressure(s, i, amount) {
    const h = house(s, i)
    if (!h?.cash || h.owned || !Number.isSafeInteger(amount) || amount <= 0) return 0
    const n = Math.min(h.cash, amount)
    h.cash -= n
    if (!h.cash) {
      h.profit = 0
      h.report = 'Creditors have impounded the fleet.'
      G.log(s, names[i] + ' is in receivership. Its ships are idle.')
    }
    return n
  }
  function raid(s, p, strength) {
    const i = s.empire?.firms?.houses.findIndex(
      (h, j) => h.cash && !allied(s, j) && h.branches.includes(p)
    )
    const loss = pressure(s, i, Math.max(180, Math.floor(strength * 15)))
    return loss ? names[i] + ' lost ' + loss + ' gold.' : ''
  }

  // One settlement per house every four days. The hold comes from actual
  // port stocks, leaving a small supply for local and campaign errands.
  function shipment(s, i, h, turn) {
    const farm = i === 1
    if (farm && !h.owned)
      s.stock[1][0] += Math.min(h.branches.length + 1, Math.max(0, 120 - s.stock[1][0]))
    const open = (p) => i !== 0 || h.owned || !G.D.blocked(s, p)
    const legal = (p, g) => open(p) && (i === 3 || !G.W.embargo(s, p, g, null))
    let best = null
    const sources = farm ? [1] : i === 3 ? h.branches : [h.branches[turn % h.branches.length]]
    for (const from of sources) {
      const g = G.ports[from][4]
      if (!legal(from, g)) continue
      const cost = G.quote(s, g, from, true).buy
      const qty = Math.min(
        Math.max(0, s.stock[from][g] - 2),
        3 + h.ships + (i === 0 ? 4 : 0),
        Math.floor(h.cash / cost)
      )
      if (!qty) continue
      for (let to = 0; to < G.ports.length; to++) {
        if (to === from || !legal(to, g)) continue
        const n = Math.min(qty, 240 - s.stock[to][g])
        if (n <= 0) continue
        // Local market flooding depresses the price a rival can obtain.
        const unit = Math.min(G.quote(s, g, to).sell, G.quote(s, g, to, true).sell)
        const income = (unit - cost + (farm ? 9 : 0)) * n
        if (income > 0 && (!best || income > best.income)) best = { from, to, g, n, income, cost }
      }
    }
    if (!best) return [0, 'No profitable cargo.']
    const { from, to, g, n, income, cost } = best
    if (!h.owned) s.stock[from][g] -= n
    if ((turn + 3 * i) % 11 === 8 && G.forecast(s, to) >= 2)
      return [-cost * n, 'Lost a cargo off ' + G.ports[to][0] + '.']
    if (!h.owned) s.stock[to][g] += n
    return [
      income,
      n +
        ' ' +
        G.goods[g][0].toLowerCase() +
        ' from ' +
        G.ports[from][0] +
        ' to ' +
        G.ports[to][0] +
        '.',
    ]
  }
  function privateer(s, h, turn) {
    const rivals = s.empire.firms.houses
      .map((other, i) => i)
      .filter(
        (i) => i !== 2 && house(s, i).cash && !house(s, i).owned && !(allied(s, 2) && allied(s, i))
      )
      .sort((a, b) => house(s, b).cash - house(s, a).cash)
    if (!rivals.length) return [75 * h.ships, 'Escorted the silver convoy.']
    const victim = rivals[0]
    if (h.ships + (turn % 4) < house(s, victim).ships)
      return [-125, names[victim] + ' drove the squadron off.']
    const loss = pressure(s, victim, 100 + 30 * h.ships)
    if (turn % 5 === 3 && house(s, victim).ships > 1) {
      house(s, victim).ships--
      G.log(s, 'Red Nell sank a ship belonging to ' + names[victim] + '.')
    }
    return [loss, 'Seized ' + loss + ' gold from ' + names[victim] + '.']
  }
  function expand(s, i, h, turn) {
    const cost = i === 4 ? 1800 : 2700
    const office = h.branches.length < 7 && (h.ships >= 12 || (h.branches.length < h.ships && i !== 2))
    if (office && h.cash >= cost + 1200) {
      const p = (turn + i) % 7
      const next = G.ports
        .map((_, j) => (j + p) % 7)
        .find((j) => !h.branches.includes(j) && (i !== 0 || h.owned || !G.D.blocked(s, j)))
      if (next === undefined) return
      h.cash -= cost
      h.branches.push(next)
      G.log(s, names[i] + ' opened a branch in ' + G.ports[next][0] + '.')
    } else if (h.ships < 12 && h.cash >= 3700) {
      h.cash -= 2500
      h.ships++
      G.log(s, names[i] + ' launched ship number ' + h.ships + '.')
    }
  }
  function daily(s) {
    const age = s.day - s.empire.since
    const turn = Math.floor(age / 4)
    for (const [i, h] of s.empire.firms.houses.entries()) {
      if (h.talks && h.talks.end < s.day) {
        h.talks = null
        G.log(s, names[i] + ' closed the negotiations. You can reopen talks.')
      }
      if (!h.cash || (age + i) % 4) continue
      const [income, report] = i === 2 ? privateer(s, h, turn) : shipment(s, i, h, turn)
      h.report = report
      const net = income + h.branches.length * (i === 4 ? 48 : 16) - 26 - 10 * h.ships
      const share = h.owned
        ? s.day <= h.retainUntil
          ? 0
          : count(s) === 5
            ? 0.9
            : 0.7
        : h.pact
          ? 0.15
          : 0
      const dividend = Math.floor(Math.max(0, net) * share)
      s.gold += dividend
      s.world.officeGold += dividend
      h.dividends += dividend
      h.profit = net
      if (h.owned) h.cash = Math.max(1500, Math.min(25000, h.cash + net - dividend))
      else if (net < 0) pressure(s, i, -net)
      else grant(s, i, net - dividend)
      expand(s, i, h, turn)
    }
  }

  // The asking price is always rebuilt from the live ledger. Imported saves
  // never supply a price, a discount or a pre-approved offer.
  function value(s, i) {
    const h = house(s, i)
    if (!h) return 0
    const assets =
      12000 + 7000 * h.ships + 5500 * h.branches.length + 2 * h.cash + 25 * Math.max(0, h.profit)
    return Math.ceil(assets * (h.cash ? 1 : 0.7))
  }
  const directors = [
    '“Our crews put this line on the chart. Keep them aboard.”',
    '“If Havana stands behind you, so will the growers.”',
    '“Show me you have the ships to keep my captains in line.”',
    '“A bad quarter? Go on then, show me the figures.”',
    '“I want a familiar face beside me at the table.”',
  ]
  const titles = [
    'Keep every hand',
    'Call in favours',
    'Show your guns',
    'Challenge the books',
    'Bring a partner',
    'Guarantee a premium',
  ]
  const financed = (s, i) =>
    house(s, i).pact || ['friend', 'crew'].includes(s.seas?.rivals[i - 2]?.status)
  const subsidy = 2500
  const fleet = (n) => n + (n === 1 ? ' ship' : ' ships')
  function tactics(s, i) {
    const h = house(s, i)
    const p = homes[i]
    return [
      [true, 'Reinvest the first 60 days of dividends.'],
      [s.world.standing[p] >= 2, 'Spend 2 standing in ' + G.ports[p][0] + '.'],
      [
        G.convoy(s).length >= h.ships,
        'Bring ' + fleet(h.ships) + '. Lose 3 standing in ' + G.ports[p][0] + '.',
      ],
      [h.profit < 0 || h.cash < 1200, 'Use a loss or reserves below 1,200 gold.'],
      [financed(s, i), 'Secure a partnership or win the captain’s friendship.'],
      [true, 'Pay 15% extra at signing.'],
    ]
  }
  function terms(s, i) {
    const h = house(s, i)
    const moves = h.talks?.moves || []
    // The first five tactics follow the directors in house order.
    const favoured = moves.includes(i)
    const broker = !!G.X.crew?.broker(s)
    const chance = Math.max(
      10,
      Math.min(
        90,
        35 +
          (favoured ? 15 : 0) +
          (financed(s, i) ? 15 : 0) +
          (h.cash < 1200 || h.profit < 0 ? 20 : 0) +
          Math.max(-20, Math.min(20, 4 * s.world.standing[homes[i]])) -
          count(s) * 5
      )
    )
    const markup =
      10 * count(s) -
      (h.talks?.agreed ? 12 : 0) +
      (moves.includes(5) ? 15 : 0) -
      (favoured ? 18 : 0) -
      (broker ? 5 : 0)
    const price = Math.ceil((value(s, i) * (100 + markup)) / 100)
    return { price, favoured, broker, moves, chance, markup }
  }
  function act(s, cmd, arg) {
    if (!s.empire || s.battle || s.prize || s.club?.game || s.home?.away || s.world.event !== null)
      return 'Finish your current business first.'
    const f = s.empire.firms
    if (cmd === 'list') {
      f.focus = -1
      return ''
    }
    if (cmd === 'inspect' && /^[0-4]$/.test(arg)) {
      f.focus = Number(arg)
      return ''
    }
    const i = f.focus
    const h = house(s, i)
    if (!h || h.owned || !s.company.name) return 'Register a company and select an independent house.'
    const log = (msg) => {
      G.log(s, names[i] + ' · ' + msg)
      return msg
    }
    if (cmd === 'fund' && (!h.pact || !h.cash) && s.gold >= subsidy) {
      s.gold -= subsidy
      if (!h.cash) h.report = 'The fleet has returned to service.'
      h.cash = Math.min(25000, h.cash + subsidy)
      h.pact = true
      return log('You financed operations for 2,500 gold. Your share is 15% of profits.')
    }
    if (cmd === 'open' && !h.talks && s.day >= h.retry) {
      h.talks = { end: s.day + 7, moves: [], agreed: false }
      return 'Choose two terms before signing.'
    }
    if (!h.talks || h.talks.end < s.day) return 'Open negotiations first.'
    if (cmd === 'leave') {
      h.talks = null
      h.retry = s.day + 4
      return log('You walked away. Talks can resume in four days.')
    }
    const { price, moves, chance } = terms(s, i)
    if (cmd === 'move' && /^[0-5]$/.test(arg)) {
      const m = Number(arg)
      if (moves.length >= 2 || moves.includes(m) || !tactics(s, i)[m][0]) return 'Choose another term.'
      moves.push(m)
      return m === i ? 'The directors concede 18% of the valuation.' : 'The directors accept your term.'
    }
    if (!['sign', 'counter'].includes(cmd) || moves.length !== 2) return 'Agree two terms first.'
    if (!moves.every((m) => tactics(s, i)[m][0]))
      return 'Your circumstances changed. Meet the terms again or withdraw.'
    if (String(price) !== arg) return 'Check the current price before signing.'
    if (cmd === 'counter') {
      if (h.talks.agreed) return 'The directors have given their final price.'
      // Reopening an identical save cannot reroll an offer.
      const roll = (h.talks.end * 37 + i * 53 + (s.seed % 100)) % 100
      if (roll >= chance) {
        h.talks = null
        h.retry = s.day + 8
        return log('Your counteroffer failed. The directors will not meet for eight days.')
      }
      h.talks.agreed = true
      return log('The directors concede another 12% of the valuation.')
    }
    if (s.gold < price) return 'Your treasury cannot meet the offer.'
    s.gold -= price
    if (moves.includes(0)) h.retainUntil = s.day + 60
    if (moves.includes(1)) G.W.rep(s, -2, homes[i])
    if (moves.includes(2)) G.W.rep(s, -3, homes[i])
    h.paid = price
    if (!h.cash) h.report = 'The fleet has returned to service.'
    h.cash = Math.max(1500, h.cash)
    h.owned = true
    const captain = s.seas?.rivals[i - 2]
    if (captain) {
      // Keep earned friendships and officers, but settle unfinished disputes.
      if (['captive', 'pact'].includes(captain.status)) captain.status = 'free'
      captain.hate = 0
      if (s.seas.order?.kind === 'rival' && s.seas.order.i === i - 2) s.seas.order = null
    }
    h.pact = false
    h.talks = null
    return log(
      'Acquired for ' +
        price.toLocaleString('en-AU') +
        ' gold.' +
        (count(s) === 5 ? ' All five houses now answer to you.' : '')
    )
  }

  function validate(s, check, int, list, place, str) {
    const f = s.empire.firms
    check(f && int(f.focus, -1, 4))
    check(
      list(
        f.houses,
        (h, i) => {
          if (
            !h ||
            !list(h.branches, place) ||
            h.branches[0] !== homes[i] ||
            new Set(h.branches).size !== h.branches.length ||
            !str(h.report)
          )
            return false
          const t = h.talks
          return (
            int(h.ships, 1, 12) &&
            int(h.cash, 0, 25000) &&
            int(h.profit, -100000, 100000) &&
            typeof h.pact === 'boolean' &&
            typeof h.owned === 'boolean' &&
            int(h.dividends) &&
            int(h.retry, 0, s.day + 8) &&
            int(h.retainUntil, 0, s.day + 60) &&
            (h.owned
              ? !h.pact && h.cash > 0 && int(h.paid, 1) && t === null
              : h.paid === 0 && !h.retainUntil) &&
            (t === null ||
              (s.company.name &&
                h.retry <= s.day &&
                int(t.end, s.day, s.day + 7) &&
                list(t.moves, (m) => int(m, 0, 5)) &&
                t.moves.length <= 2 &&
                new Set(t.moves).size === t.moves.length &&
                typeof t.agreed === 'boolean' &&
                (!t.agreed || t.moves.length === 2)))
          )
        },
        5
      )
    )
  }
  function view(s) {
    const f = s.empire.firms
    const i = f.focus
    const h = house(s, i)
    const action = (cmd, label, cls = '', disabled = false) =>
      button('dofirms ' + cmd, label, cls, disabled)
    const state = (a) =>
      a.owned ? 'Subsidiary' : !a.cash ? 'Receivership' : a.pact ? 'Partner' : 'Independent'
    const title =
      '<div class="summary"><b>' + count(s) + ' of 5 houses owned</b>' + money(s.gold) + '</div>'
    if (!h)
      return (
        title +
        '<p>' +
        (count(s) === 5
          ? 'You control the trade. Your houses pay 90% of profits.'
          : 'Buy a house to collect 70% of profits every four days. Take all five to collect 90%. Their ships keep trading separately.') +
        '</p>' +
        f.houses
          .map((a, j) =>
            row(
              Cast.line(
                names[j],
                '<b>' +
                  names[j] +
                  '</b><br>' +
                  state(a) +
                  ' · ' +
                  fleet(a.ships) +
                  '<br>' +
                  (a.owned
                    ? money(a.dividends) + ' received'
                    : a.talks
                      ? 'Talks end on day ' + a.talks.end
                      : money(value(s, j)) + ' valuation')
              ),
              action('inspect ' + j, 'Inspect').replace(
                '<button ',
                '<button aria-label="Inspect ' + names[j] + '" '
              )
            )
          )
          .join('')
      )
    const { price, moves, broker, chance, markup } = terms(s, i)
    const dossier =
      title +
      '<div class="actions">' +
      action('list', 'All houses') +
      Cast.line(names[i], '<h3>' + names[i] + '</h3>') +
      '</div>' +
      '<b>' +
      state(h) +
      ' · ' +
      fleet(h.ships) +
      ' · ' +
      money(h.cash) +
      ' in reserve</b>' +
      '<p>' +
      h.branches.map(port).join(' · ') +
      '</p>' +
      (h.talks
        ? ''
        : '<div class="inset">' +
          (h.report || 'The first accounts are due within four days.') +
          (h.profit ? ' <b>' + (h.profit > 0 ? '+' : '') + money(h.profit) + '</b>' : '') +
          '</div>')
    if (h.owned)
      return (
        dossier +
        '<p>Bought for ' +
        money(h.paid) +
        '. You have collected ' +
        money(h.dividends) +
        ' including any partnership earnings.</p><p>' +
        (i === 0 ? 'You hold Marlin’s branch rights in all seven ports. ' : '') +
        (h.retainUntil >= s.day
          ? 'Dividends are reinvested through day ' + h.retainUntil + '.'
          : 'Your share is ' + (count(s) === 5 ? 90 : 70) + '% of profits every four days.') +
        '</p>'
      )
    const valuation =
      '<details><summary>Valuation · ' +
      money(value(s, i)) +
      '</summary><p>12,000 gold for the charter, 7,000 per ship and 5,500 per branch, plus twice the reserves and 25 times the last positive profit. Receivers cut 30%.</p><p>Each house you already own adds 10% to the offer.' +
      (broker ? ' Tomás saves you 5%.' : '') +
      '</p></details>'
    if (!s.company.name)
      return (
        dossier +
        '<p>' +
        trades[i] +
        '</p>' +
        valuation +
        '<p>Register your company to finance rivals and negotiate takeovers.</p>' +
        button('company', 'Your company', 'gold')
      )
    const finance =
      h.pact && h.cash
        ? '<p>Your 15% share has earned ' + money(h.dividends) + '.</p>'
        : '<p>Back this house for 15% of its profits and a seat at the bargaining table.</p>' +
          action(
            'fund',
            (h.cash ? 'Finance a partnership' : 'Rescue the house') + ' · ' + money(subsidy),
            '',
            s.gold < subsidy
          )
    if (!h.talks)
      return (
        dossier +
        '<p>' +
        trades[i] +
        '</p>' +
        valuation +
        (h.retry > s.day
          ? '<p>Talks can resume on day ' + h.retry + '.</p>'
          : '<div class="actions">' + action('open', 'Open negotiations', 'gold') + '</div>') +
        finance
      )
    const options = tactics(s, i)
    const valid = moves.every((m) => options[m][0])
    const selected = moves
      .map(
        (m) =>
          '<li><b>' +
          titles[m] +
          '</b> · ' +
          options[m][1] +
          (!options[m][0] ? ' <b class="negative">No longer met</b>' : '') +
          '</li>'
      )
      .join('')
    const offer =
      '<h3>Asking price · ' +
      money(price) +
      '</h3><p>Day ' +
      s.day +
      ' · Sign by day ' +
      h.talks.end +
      ' · ' +
      (markup >= 0 ? '+' : '') +
      markup +
      '% on the live valuation. Terms take effect at signing.</p>' +
      (selected ? '<ul>' + selected + '</ul>' : '')
    const choices =
      '<div class="inset">' +
      directors[i] +
      '</div><p>Agree two terms. <b>' +
      titles[i] +
      '</b> saves 18% of the valuation.</p>' +
      '<div class="stack">' +
      options
        .map(([ok, desc], m) =>
          moves.includes(m)
            ? ''
            : action(
                'move ' + m,
                '<span><b>' + titles[m] + '</b> · ' + desc + '</span>',
                m === i ? 'gold' : '',
                !ok
              )
        )
        .join('') +
      '</div>'
    const sign =
      (valid ? '' : '<p>Meet the agreed terms again or withdraw.</p>') +
      '<div class="actions">' +
      action('sign ' + price, 'Sign for ' + money(price), 'gold', !valid || s.gold < price) +
      '</div>' +
      (s.gold < price ? '<p>Raise another ' + money(price - s.gold) + ' to sign.</p>' : '') +
      (h.talks.agreed
        ? '<p>The directors have accepted your counteroffer.</p>'
        : '<p>Risk an eight-day lockout to save another 12% of the valuation. Partnerships, a struggling house and support in ' +
          port(homes[i]) +
          ' improve your chances.</p>' +
          action('counter ' + price, 'Counteroffer · ' + chance + '% chance', '', !valid))
    return (
      dossier +
      offer +
      (moves.length === 2 ? sign : choices) +
      '<div class="actions">' +
      action('leave', 'Withdraw · wait 4 days') +
      '</div>' +
      valuation
    )
  }
  return {
    init,
    daily,
    validate,
    act,
    view,
    names,
    owns,
    allied,
    count,
    pressure,
    grant,
    raid,
    value,
    terms,
  }
}
if (typeof module !== 'undefined') module.exports = createFirms
