// Optional for existing saves. Each system owns its data and validates it on import.
// The order here matters: restock, trade, deliver, then settle the day's accounts.
function createEmpire(G) {
  const node = typeof module !== 'undefined'
  const modules = {
    markets: (node ? require('./markets') : createMarkets)(G),
    firms: (node ? require('./firms') : createFirms)(G),
    fleets: (node ? require('./fleets') : createFleets)(G),
    atlas: (node ? require('./atlas') : createAtlas)(G),
    crew: (node ? require('./officers') : createCrew)(G),
    court: (node ? require('./court') : createCourt)(G),
    estates: (node ? require('./estates') : createEstates)(G),
    legacy: (node ? require('./legacy') : createLegacy)(G),
  }
  const keys = Object.keys(modules)
  const { markets, firms, fleets, court, estates, crew, atlas, legacy } = modules
  function available(s) {
    return (
      !s.battle &&
      !s.prize &&
      !s.club?.game &&
      !s.home?.away &&
      s.world.event === null &&
      !Number.isInteger(s.lesson)
    )
  }
  function start(s) {
    if (s.empire || !available(s)) return false
    const data = { since: s.day }
    for (const key of keys) data[key] = modules[key].init(s)
    s.empire = data
    delete s.empirePending
    G.log(
      s,
      'Five trading houses are vying for the Caribbean. Open Empire in Fleet to follow their fortunes.'
    )
    return true
  }
  function validate(s, check, int, list, place, str) {
    check(s.empirePending === undefined || (s.empirePending === true && s.empire === undefined))
    check(s.club?.lost?.ship?.duty === undefined)
    if (s.empire === undefined) {
      check(s.ships.every((b) => b.duty === undefined))
      return
    }
    check(s.empire && int(s.empire.since, 1, s.day))
    for (const key of keys) modules[key].validate(s, check, int, list, place, str)
  }
  function daily(s) {
    for (const key of keys) modules[key].daily?.(s)
  }
  function land(s, t, title) {
    for (const key of keys) modules[key].land?.(s, t, title)
    s.report.detail = s.report.detail.slice(0, 500)
  }
  function factor(s, p, i) {
    if (!s.empire) return 1
    return markets.factor(s, p, i) * court.factor(s, p, i) * estates.factor(s, p, i)
  }
  function risk(s, p) {
    if (!s.empire) return 0
    return (
      fleets.risk(s, p) + court.risk(s, p) + estates.risk(s, p) + legacy.risk(s, p) + atlas.risk(s, p)
    )
  }
  function saving(s, from, to) {
    if (!s.empire) return 0
    return atlas.saving(s, from, to) + crew.saving(s, from, to) + legacy.saving(s, from, to)
  }
  function act(s, command) {
    if (!available(s)) return
    if (command === 'beginempire' && start(s)) return { next: 'empire', msg: 'Your new ledger is open.' }
    if (!s.empire) return
    const [action, ...args] = command.split(' ')
    if (!action.startsWith('do')) return
    const key = action.slice(2)
    if (!keys.includes(key)) return
    const result = modules[key].act(s, ...args)
    return result && typeof result === 'object' ? result : { next: 'x' + key, msg: result || '' }
  }
  return { ...modules, keys, start, available, validate, daily, land, factor, risk, saving, act }
}
if (typeof module !== 'undefined') module.exports = createEmpire

// Use the same navigation, keyboard focus, autosave and log as the harbour.
function empireViews(X) {
  const titles = {
    markets: 'Living markets',
    firms: 'Rival companies',
    fleets: 'Fleet orders',
    atlas: 'Hidden passages',
    crew: 'Officer stories',
    court: 'Island politics',
    estates: 'Buy the Caribbean',
    legacy: 'Amara’s ledger',
  }
  function summary() {
    return (
      '<div class="summary"><b>' + port(s.port) + ' · Day ' + number(s.day) + '</b>' + gold() + '</div>'
    )
  }
  function headline() {
    if (!s.empire) return 'Five flags on the horizon'
    if (X.estates.dominant(s)) return 'The Caribbean is yours'
    if (X.court.independent(s)) return 'The Sovereign'
    if (X.firms.count(s) || X.estates.count(s)) return 'The Magnate'
    if (s.ships.length >= 4) return 'The Commodore'
    if (s.company.name) return 'The Merchant'
    return s.staff.length || s.ships.length > 1 ? 'The Captain' : 'The Sailor'
  }
  function ledger() {
    const banner =
      '<div class="empire-banner"><strong>' +
      headline() +
      '</strong><span>' +
      (s.empire
        ? X.firms.count(s) + ' of 5 houses · ' + X.estates.count(s) + ' of 56 deeds'
        : 'Empire · 1690') +
      '</span></div>'
    if (!s.empire)
      return frame(
        'Empire',
        banner +
          '<p>Five companies are bidding for the islands. Trade through shortages, send out squadrons and negotiate for control of every harbour.</p>' +
          (s.empirePending
            ? '<p>Your ledger opens automatically after your eighth crossing. You can open it early here.</p>'
            : '<p>Opening the ledger permanently adds living markets, rivals and tactical battles to this voyage. Your fleet, money and story stay with you.</p>') +
          '<div class="actions">' +
          button('beginempire', 'Open the ledger', 'gold') +
          button('slots', 'Save slots & backups') +
          '</div>',
        'imperial',
        'fleet'
      )
    const held = s.ships.filter((b) => b.duty).length
    const notes = {
      markets: X.markets.headline(s),
      atlas: X.atlas.count(s) + ' of 7 passages charted',
      crew: s.staff.length
        ? 'Hear your officers’ requests'
        : 'Hire an officer in Crew to hear their story',
      fleets: held
        ? plural(held, 'ship') + ' on assignment'
        : 'Send a spare ship on an independent mission',
      firms:
        X.firms.count(s) === 5
          ? 'Review income from your subsidiaries'
          : 'Back a rival or negotiate a takeover',
      estates: X.estates.dominant(s)
        ? 'Set your policy for the seven ports'
        : 'Acquire local businesses, deeds and Crown grants',
      court: X.court.coalition(s)
        ? 'A coalition is moving against you'
        : 'Negotiate treaties or lead the islands to independence',
      legacy:
        s.stage === 6 ? 'Prepare for Voss off Cartagena' : 'See how your decisions shape the coast',
    }
    const entry = (key, i) =>
      button(
        'x' + key,
        art(i) +
          '<span><b>' +
          titles[key] +
          '</b><small>' +
          notes[key] +
          '</small></span>' +
          icon('chevron-right', 19),
        'link empire-entry'
      )
    return frame(
      'Empire',
      banner +
        summary() +
        entry('markets', 9) +
        entry('atlas', 13) +
        entry('crew', 5) +
        entry('fleets', 4) +
        (s.world.mode === 'story' ? entry('legacy', 6) : '') +
        '<h3>' +
        (s.company.name ? esc(s.company.name) : 'Your company') +
        '</h3>' +
        (!s.company.name
          ? '<p>Register your company to buy property and make offers for rival houses.</p>' +
            button('charter', 'Found a company · 600 gold', 'gold')
          : '') +
        entry('firms', 0) +
        entry('estates', 8) +
        entry('court', 11) +
        '<div class="actions">' +
        button('company', 'Company') +
        button('fleet', 'Fleet') +
        button('log', 'Logbook') +
        '</div>',
      'imperial',
      'fleet'
    )
  }
  const pages = { empire: ledger }
  for (const key of X.keys)
    pages['x' + key] = () => {
      if (!s.empire) return ledger()
      const balance = ['markets', 'legacy', 'court'].includes(key) ? summary() : ''
      return frame(
        titles[key],
        balance + X[key].view(s),
        'imperial' + (key === 'atlas' ? ' wide' : ''),
        'empire'
      )
    }
  return pages
}
