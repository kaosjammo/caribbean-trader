// Each permanent deed conveys one local monopoly. Keep the original titles in
// their own registers so buildings, workshops and concessions have one owner.
function createEstates(G) {
  const { W, D, ports, log } = G
  const sectors = [
    ['Pilot service', 5400, 32, 'Cut encounter risk here by 12 points.'],
    ['Export wharves', 8200, 46, 'Cut the price of the local export by 10%.'],
    ['Auction house', 9800, 50, 'Raise the price of the favourite import by 12%.'],
    ['Royal gazette', 12500, 60, 'Gain 1 local standing every five days.'],
    ['Wrecking rights', 15500, 85, 'Recover 1 salvage every four days.'],
    ['Bank of issue', 21300, 120, 'Collect up to 100 extra gold daily, 1 per 1,000 in your treasury.'],
    ['Coastal forts', 28400, 160, 'Cut encounter risk here by another 15 points.'],
    ['Crown grant', 65000, 320, 'Fly your colours for good, appoint governors and repel annexation.'],
  ]
  const policies = [
    ['Free passage', 'Cut encounter risk by another 20 points in every port.'],
    [
      'Company tolls',
      'Earn 50% more from deeds. Encounter risk rises by 10 points across the Caribbean.',
    ],
  ]
  const init = () => ({
    deeds: ports.map(() => sectors.map(() => false)),
    income: 0,
    policy: 0,
    next: 0,
  })
  const owns = (s, p, i) => s.empire?.estates?.deeds[p]?.[i] === true
  const count = (s) =>
    s.empire?.estates?.deeds.reduce((n, line) => n + line.filter(Boolean).length, 0) ?? 0
  const marlin = (s, p) => D.concession(s, p)?.bought || G.X.firms.owns(s, 0)
  const total = W.offices.length + D.guilds.length + 2 + sectors.length
  function titles(s, p) {
    return (
      s.world.branches[p].assets.length +
      (s.industry?.works[p].length ?? 0) +
      Number(!!D.concession(s, p)?.charter) +
      Number(!!marlin(s, p)) +
      s.empire.estates.deeds[p].filter(Boolean).length
    )
  }
  // A lost wager can cost a port business. Check the current register each time.
  // Buying Marlin conveys its branches even during a local suspension.
  const dominant = (s) =>
    count(s) === ports.length * sectors.length &&
    G.X.firms.count(s) === 5 &&
    ports.every((_, p) => titles(s, p) === total)
  function risk(s, p) {
    const base = (owns(s, p, 0) ? 12 : 0) + (owns(s, p, 6) ? 15 : 0)
    return base + (base === 27 && dominant(s) ? (s.empire.estates.policy ? -10 : 20) : 0)
  }
  function factor(s, p, i) {
    if (owns(s, p, 1) && i === ports[p][4]) return 0.9
    if (owns(s, p, 2) && i === ports[p][5]) return 1.12
    return 1
  }
  function revenue(s) {
    let sum = 0
    const interest = Math.min(100, Math.floor(s.gold / 1000))
    for (const line of s.empire.estates.deeds)
      for (const [i, bought] of line.entries())
        if (bought) sum += sectors[i][2] + (i === 5 ? interest : 0)
    return s.empire.estates.policy && dominant(s) ? Math.floor(sum * 1.5) : sum
  }
  function daily(s) {
    const x = s.empire.estates
    const amount = revenue(s)
    x.income += amount
    s.world.officeGold += amount
    s.gold += amount
    for (let p = 0; p < ports.length; p++) {
      if (owns(s, p, 3) && s.day % 5 === 0) W.rep(s, 1, p)
      if (owns(s, p, 4) && s.day % 4 === 0) s.admiralty.salvage++
    }
  }
  // Quote only unowned items. Use the same construction rules as single
  // purchases, in dependency order (warehouse before plantation and mills).
  function lots(s) {
    const p = s.port,
      standing = s.world.standing[p]
    const properties = W.offices.flatMap(([name, price], i) =>
      W.owned(s, i) ? [] : [{ name, price, buy: () => W.build(s, i) }]
    )
    const works = D.guilds.flatMap((name, i) =>
      s.industry?.works[p].some((r) => r.id === i)
        ? []
        : [{ name, price: D.guildCost(i), buy: () => D.build(s, p, i) }]
    )
    const atelier = works.filter((l) => l.name === D.guilds[8])
    const guilds = works.filter((l) => l.name !== D.guilds[8])
    const line = s.empire.estates.deeds[p]
    const crown = !s.seas
      ? 'Sign your papers in the captain’s cabin.'
      : s.seas.war?.blocked === p
        ? 'Lift the blockade first.'
        : line.slice(0, 7).includes(false)
          ? 'Buy the other seven deeds here first.'
          : ''
    const lot = (name, items, reason = '') => ({
      name,
      items,
      price: items.reduce((n, i) => n + i.price, 0),
      reason,
    })
    const charter = D.concession(s, p)?.charter
    const blocked = D.blocked(s, p)
    const results = [
      lot('Port businesses', properties),
      lot('Workshops', guilds, D.warehouse(s, p) ? '' : 'Buy a warehouse first.'),
      lot(
        'Master atelier',
        atelier,
        !D.warehouse(s, p)
          ? 'Buy a warehouse first.'
          : !D.master(s)
            ? 'Produce eight crates and finish an expedition or beat a boss.'
            : ''
      ),
      lot(
        'Harbour charter',
        charter ? [] : [{ price: 1800, buy: () => D.compete(s, 'charter') }],
        standing < 3 ? 'Reach +3 standing here.' : ''
      ),
      lot(
        'Marlin branch',
        marlin(s, p) ? [] : [{ price: 4400, buy: () => D.compete(s, 'buyout') }],
        blocked && !marlin(s, p) ? 'Suspension ends after day ' + D.concession(s, p).until + '.' : ''
      ),
    ]
    const buySector = (i) => {
      line[i] = true
      if (i === 7) {
        s.seas.owners[p] = 3
        s.seas.unlocked[1] = true
        if (s.seas.order?.kind === 'siege' && s.seas.order.to === p) s.seas.order = null
      }
      return true
    }
    const portfolio = []
    for (const [i, [name, price]] of sectors.entries()) {
      const items = line[i] ? [] : [{ name, price, buy: () => buySector(i) }]
      if (i !== 7) portfolio.push(...items)
      results.push(lot(name, items, i === 7 ? crown : ''))
    }
    results.push(lot('All remaining commercial deeds', portfolio))
    return results
  }
  function act(s, command, arg) {
    if (!s.empire || !s.company.name || !G.X.available(s) || !/^\d{1,2}$/.test(arg))
      return 'Open the company register in port.'
    const i = Number(arg)
    if (command === 'policy') {
      const x = s.empire.estates
      if (!dominant(s) || !policies[i] || x.policy === i || s.day < x.next)
        return 'That order is unavailable.'
      x.policy = i
      x.next = s.day + 30
      const note = policies[i][0] + ' in effect across all seven ports.'
      log(s, note)
      return note
    }
    if (command !== 'buy') return 'Choose a deed.'
    const offer = lots(s)[i]
    if (!offer || !offer.items.length) return 'Nothing left to buy.'
    if (offer.reason) return offer.reason
    if (s.gold < offer.price) return 'You need another ' + (offer.price - s.gold) + ' gold.'
    // Only permanent sector deeds have no existing builder to collect the price.
    if (i >= 5) s.gold -= offer.price
    for (const item of offer.items) if (!item.buy()) return 'Check your holdings before trying again.'
    const note = offer.name + ' acquired in ' + ports[s.port][0] + ' for ' + offer.price + ' gold.'
    log(s, note)
    return dominant(s) ? 'You control all seven ports and every rival company.' : note
  }
  function view(s) {
    const p = s.port,
      x = s.empire.estates,
      firms = G.X.firms.count(s)
    const num = ports.reduce((n, _, j) => n + titles(s, j), 0)
    const full = dominant(s)
    let html =
      '<div class="inset"><h3>' +
      (full ? 'Master of the Caribbean' : num + ' of ' + ports.length * total + ' titles') +
      '</h3>' +
      '<b>' +
      firms +
      ' of 5 companies acquired</b><p>' +
      (full
        ? 'Every harbour flies your colours. Set the terms of passage for all seven ports.'
        : 'Own every business, workshop, branch, charter and deed in all seven ports. Take over all five rival companies to set tolls across the Caribbean.') +
      '</p>' +
      button('xfirms', 'Rival companies') +
      '</div>'
    if (!s.company.name)
      return (
        html +
        '<p>Register a company before acquiring a portfolio.</p>' +
        button('charter', 'Found a company', 'gold')
      )
    if (full) {
      html +=
        policies
          .map(([name, effect], i) =>
            row(
              '<b>' + name + '</b><br>' + effect,
              i === x.policy ? 'In force' : button('doestates policy ' + i, 'Order', '', s.day < x.next)
            )
          )
          .join('') +
        '<small>' +
        (s.day < x.next ? 'Change orders from day ' + x.next + '.' : 'Orders stand for 30 days.') +
        '</small>'
    }
    html +=
      '<h3>' +
      port(p) +
      ' · ' +
      titles(s, p) +
      '/' +
      total +
      '</h3><div class="summary">' +
      gold() +
      '<span>Standing ' +
      s.world.standing[p] +
      '</span></div>' +
      '<p>Buy the remaining holdings at their usual prices. Existing titles are deducted.</p>'
    const notes = [
      '',
      'New mills start work when supplies arrive.',
      'Choose a recipe in Workshops.',
      'Waive local customs.',
      'Take over Marlin’s local trade. Buying the whole company grants all seven branches.',
    ]
    const offers = lots(s)
    const bundle = offers.pop()
    for (const [i, offer] of offers.entries()) {
      if (i === 5)
        html +=
          '<h3>Permanent deeds · ' +
          count(s) +
          '/56</h3><p>Deeds earn ' +
          money(revenue(s)) +
          ' daily at your current balance. Collected to date · ' +
          money(x.income) +
          '.</p>'
      if (i === 5 && bundle.items.length > 1 && s.gold >= bundle.price)
        html +=
          '<details><summary>Buy ' +
          bundle.items.length +
          ' commercial deeds together · ' +
          money(bundle.price) +
          '</summary><p>' +
          bundle.items.map((o) => o.name).join(', ') +
          '. The Crown grant is sold separately.</p>' +
          button('doestates buy ' + offers.length, 'Buy all · ' + money(bundle.price), 'gold') +
          '</details>'
      const held = !offer.items.length
      const desc = i >= 5 ? money(sectors[i - 5][2]) + ' daily. ' + sectors[i - 5][3] : notes[i]
      const detail = i < 2 && !held ? offer.items.map((item) => item.name).join(', ') + '. ' : ''
      const reason = held ? '' : offer.reason
      const sale = held
        ? '<span class="positive">Owned</span>'
        : button(
            'doestates buy ' + i,
            'Buy<span class="sr"> ' + offer.name + ' for ' + money(offer.price) + '</span>',
            '',
            !!reason || s.gold < offer.price
          )
      html += row(
        '<b>' +
          offer.name +
          '</b>' +
          (held ? '' : ' · ' + money(offer.price)) +
          (detail || desc ? '<br><small>' + detail + desc + '</small>' : '') +
          (reason ? '<br><small class="negative">' + reason + '</small>' : ''),
        sale
      )
    }
    html +=
      '<div class="actions">' +
      button('branch', 'Port business') +
      button('workshops', 'Workshops') +
      button('rivalry', 'Charters') +
      (s.seas ? button('colours', 'Governors') : button('cabin', 'Captain’s cabin')) +
      '</div><h3>Across the Caribbean</h3>'
    return (
      html +
      ports
        .map((_, j) =>
          row(
            port(j) + ' · ' + titles(s, j) + '/' + total,
            j === p
              ? 'Here'
              : button('dest ' + j, 'Plot course<span class="sr"> to ' + port(j) + '</span>')
          )
        )
        .join('')
    )
  }
  function validate(s, check, int, list) {
    const x = s.empire.estates
    check(
      x &&
        list(x.deeds, (line) => list(line, (n) => typeof n === 'boolean', sectors.length), ports.length)
    )
    check(int(x.income) && int(x.policy, 0, 1) && int(x.next, 0, s.day + 30))
    if (count(s)) check(!!s.company.name)
    for (const [p, line] of x.deeds.entries())
      if (line[7]) check(line.every(Boolean) && s.seas?.owners[p] === 3)
    if (x.policy || x.next) check(dominant(s))
  }
  return {
    init,
    validate,
    view,
    act,
    owns,
    count,
    daily,
    risk,
    factor,
    dominant,
    revenue,
    titles,
    sectors,
  }
}
if (typeof module !== 'undefined') module.exports = createEstates
