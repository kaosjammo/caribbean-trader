// Each numbered sounding uncovers one two-way passage. An owner may sell the
// sailing rights without losing the site, its history or the shipwright's plans.
function createAtlas(G) {
  const sites = [
    [
      4,
      'Last Bell',
      'A bell rings underwater on the ebb.',
      'The sunken packet still carries seven mailbags. Each holds a single wooden letter.',
    ],
    [
      3,
      'Anchor Yard',
      'A chain runs into a mangrove swamp.',
      'The abandoned yard has a cradle big enough for a frigate. Its keel blocks are still warm.',
    ],
    [
      5,
      'Needle Cay',
      'A needle of limestone shifts at sunrise.',
      'An island lies behind the rock. Seven families have cut their names into the jetty.',
    ],
    [
      2,
      'Tern Haven',
      'Terns roost on bare water.',
      'A hidden anchorage. A pilot has left a note under the mooring ring. “Read the heads in chart order.”',
    ],
    [
      6,
      'Empty Chapel',
      'A cross rises above the salt pans.',
      'The last entry in the parish book records seven families leaving on the same night.',
    ],
    [
      1,
      'Rain Cistern',
      'Fresh water bubbles up through the brine.',
      'The drowned village kept its debts on slate. Someone has struck out every name.',
    ],
    [
      0,
      'Night Watch',
      'Three flashes come from a blank stretch of coast.',
      'A signalman waits at the ruins. “Give me the name of the ship that took them.”',
    ],
  ]
  const plans = [
    { name: 'Petrel', type: 3, cost: 5700, gear: [2, 6, 7], tier: 1 },
    { name: 'Lantern', type: 4, cost: 14600, gear: [1, 2, 4], tier: 3 },
  ]
  const policies = {
    private: 'Private passage',
    toll: 'Toll house',
    covert: 'Smuggling route',
    sold: 'Rights sold',
  }
  const answers = ['Kestrel', 'Lantern', 'Sparrow']
  const state = (s) => s.empire?.atlas
  const init = (s) => ({
    selected: s.port,
    sites: sites.map((_, i) => ({ depth: i === s.port ? 1 : 0, policy: 'private' })),
    solved: false,
    built: [false, false],
    revenue: 0,
  })
  const count = (s) => state(s)?.sites.filter((site) => site.depth === 2).length ?? 0
  // A lone sounding is a poor substitute for a network of proven routes.
  // The maximum sale price stays below the cost of buying back the rights.
  const offer = (s) => 300 + 250 * (count(s) - 1)
  const unlocked = (s, i) => (i === 0 ? count(s) >= 3 : state(s).solved)
  const route = (from, to) =>
    sites.findIndex(([p], i) => (i === from && p === to) || (i === to && p === from))
  function saving(s, from, to) {
    const site = state(s)?.sites[route(from, to)]
    if (site?.depth !== 2 || site.policy === 'sold') return 0
    return site.policy === 'private' ? G.leg(from, to) - 1 : 1
  }
  function risk(s, p) {
    const a = state(s)
    if (!a) return 0
    const site = a.sites[route(s.port, p)]
    return (a.solved ? 5 : 0) + (site?.depth === 2 && site.policy === 'private' ? 8 : 0)
  }
  function scout(s, p) {
    const site = Number.isInteger(p) && state(s)?.sites[p]
    if (!site || site.depth >= 2) return ''
    site.depth++
    const message =
      site.depth === 1
        ? 'First sounding off ' + G.ports[p][0] + '. Survey the coast in Hidden passages.'
        : sites[p][1] + ' charted. Private passage to ' + G.ports[sites[p][0]][0] + ' found.'
    G.log(s, message)
    return message
  }
  function land(s, t) {
    const a = state(s)
    if (!a) return
    a.selected = t.to
    if (['Towed to shore', 'Terms accepted'].includes(s.report?.title)) return
    let note = ''
    if (!a.sites[t.to].depth) note = scout(s, t.to)
    const site = a.sites[route(t.origin, t.to)]
    if (site?.policy === 'covert' && t.mode === 'trade') {
      // The smugglers supply sealed letters, never cargo reserved by the purser.
      s.gold += 250
      a.revenue += 250
      s.heat = Math.min(10, s.heat + 2)
      G.W.rep(s, -1, t.to)
      const paid = 'Smuggled letters earned 250 gold. Wanted +2, standing −1.'
      G.log(s, paid)
      note = paid + ' ' + note
    }
    if (s.report && note) s.report.detail = (s.report.detail + ' ' + note.trim()).slice(0, 500)
  }
  const income = (a) => 30 * a.sites.filter((site) => site.policy === 'toll').length
  function daily(s) {
    const a = state(s)
    if (!a) return
    const gold = income(a)
    s.gold += gold
    s.world.officeGold += gold
    a.revenue += gold
  }
  function validate(s, check, int, list, place) {
    const a = state(s)
    check(a && place(a.selected) && int(a.revenue) && typeof a.solved === 'boolean')
    check(
      list(
        a.sites,
        (site) =>
          site &&
          int(site.depth, 0, 2) &&
          typeof site.policy === 'string' &&
          Object.hasOwn(policies, site.policy) &&
          (site.depth === 2 || site.policy === 'private'),
        sites.length
      )
    )
    check(!a.solved || count(s) === sites.length)
    check(
      list(a.built, (built, i) => typeof built === 'boolean' && (!built || unlocked(s, i)), plans.length)
    )
  }
  function act(s, command, arg) {
    const a = state(s)
    if (!a || s.battle || s.prize || s.world.event !== null || s.home?.away || s.club?.game) return ''
    const p = a.selected
    const site = a.sites[p]
    const name = sites[p][1]
    const finish = (msg) => {
      G.log(s, msg)
      return msg
    }
    if (command === 'select' && /^[0-6]$/.test(arg)) {
      a.selected = Number(arg)
      return ''
    }
    if (command === 'survey' && s.port === p && site.depth < 2) {
      if (s.food < 3 || s.gold < 80 + G.E.wages(s))
        return 'Set aside three provisions, 80 gold and a day’s wages.'
      s.food -= 3
      s.gold -= 80
      const result = scout(s, p)
      G.advance(s, 1)
      return result
    }
    if (
      command === 'policy' &&
      site.depth === 2 &&
      typeof arg === 'string' &&
      Object.hasOwn(policies, arg) &&
      arg !== site.policy
    ) {
      if (site.policy === 'sold' && arg !== 'private') return 'Buy the rights back first.'
      const price = site.policy === 'sold' ? 3000 : arg === 'sold' ? -offer(s) : arg === 'toll' ? 600 : 0
      if (s.gold < price) return 'You need ' + price + ' gold.'
      s.gold -= price
      site.policy = arg
      return finish(
        name +
          ' · ' +
          policies[arg] +
          (price ? ' · ' + (price > 0 ? 'Paid ' : 'Received ') + Math.abs(price) + ' gold.' : '.')
      )
    }
    if (command === 'signal' && !a.solved && count(s) === sites.length && answers.includes(arg)) {
      if (arg !== plans[1].name) {
        G.advance(s, 1)
        return finish('A day passes in silence. Read the first letter of each site in chart order.')
      }
      a.solved = true
      return finish(
        'The Lantern answers. Its pilots will guide your ships. Encounter risk falls by five points.'
      )
    }
    if (command === 'build' && /^[01]$/.test(arg)) {
      const i = Number(arg)
      const plan = plans[i]
      if (!unlocked(s, i) || a.built[i]) return 'That design is unavailable.'
      if (s.gold < plan.cost || !G.purchase(s, plan.type)) return 'Check your gold and fleet space.'
      s.gold -= plan.cost - G.hulls[plan.type].price
      const b = s.ships.at(-1)
      Object.assign(b, { name: plan.name, gear: [...plan.gear], master: true, cannons: plan.tier })
      a.built[i] = true
      return finish('Commissioned the ' + plan.name + ' for ' + plan.cost + ' gold.')
    }
    return 'Choose a charted passage or survey your current port.'
  }

  function notice(s, to, mode) {
    const n = saving(s, s.port, to)
    if (!n) return ''
    const i = route(s.port, to)
    const policy = state(s).sites[i].policy
    const warning =
      policy === 'covert' && mode === 'trade'
        ? '<small>Successful crossing · 250 gold, +2 Wanted, −1 standing</small>'
        : ''
    return `<p><b>${sites[i][1]}</b> · ${policies[policy]} · up to ${n + (n === 1 ? ' day' : ' days')} faster${warning}</p>`
  }
  function map(a, here) {
    const coordinates = (i) => G.ports[i].slice(2, 4).join(' ')
    const paths = sites
      .map(([other], i) => {
        if (a.sites[i].depth < 2 || a.sites[i].policy === 'sold') return ''
        const selected = a.selected === i
        return `<path d="M${coordinates(i)} L${coordinates(other)}" stroke="${selected ? '#8b241b' : '#134d40'}" stroke-width="${selected ? 1.5 : 0.8}" stroke-dasharray="2 1"/>`
      })
      .join('')
    const markers = G.ports
      .map(
        ([title, , x, y], i) =>
          `<button class="marker ${a.selected === i ? 'chosen' : here === i ? 'here' : ''}" style="left:${x}%;top:${y}%" aria-label="${title} · ${a.sites[i].depth} of 2 soundings" aria-pressed="${i === a.selected}" data-do="doatlas select ${i}">${i + 1}</button>`
      )
      .join('')
    return `<div class="map"><svg aria-hidden="true" viewBox="0 0 100 100" preserveAspectRatio="none">${paths}</svg>${markers}</div>`
  }
  function control(command, text, disabled = false, cls = '') {
    return button('doatlas ' + command, text, cls, disabled)
  }
  function survey(s, p) {
    if (s.port !== p)
      return `<p>Sail to ${port(p)} or send an exploration fleet.</p>${button('xfleets', 'Fleet orders')}`
    const wages = G.E.wages(s)
    return `<p>Take a sounding · 1 day, 3 provisions, 80 gold${wages ? ' + ' + money(wages) + ' wages' : ''}.</p>
      ${control('survey', 'Survey the coast', s.food < 3 || s.gold < 80 + wages, 'gold')}`
  }
  function licence(s, policy, days) {
    const info = {
      private: `Save up to ${days + (days === 1 ? ' day' : ' days')} and cut encounter risk by 8 points.`,
      covert:
        'Save up to a day. On a successful Direct crossing, smuggle letters for 250 gold, +2 Wanted and −1 local standing.',
      toll: 'Save up to a day and collect 30 gold daily. Opening the toll house costs 600 gold each time.',
      sold:
        policy === 'sold'
          ? 'Buy the rights back for 3,000 gold.'
          : 'Buyers offer 250 gold more per extra passage charted. Selling ends travel and income benefits here. Buy back for 3,000 gold.',
    }
    const open = (key, label, cost = 0) =>
      key === policy ? '' : `<p>${info[key]}</p>${control('policy ' + key, label, cost > s.gold)}`
    const rights =
      policy === 'sold'
        ? open('private', 'Buy back · 3,000 gold', 3000)
        : open('private', 'Keep private') +
          open('toll', 'Open toll house · 600 gold', 600) +
          open('covert', 'Run letters') +
          open('sold', 'Sell rights · ' + money(offer(s)))
    return `<b>${policies[policy]}</b><p>${info[policy]}</p><details><summary>Change passage rights</summary>${rights}</details>`
  }
  function designs(s) {
    return plans
      .map((plan, i) => {
        if (!unlocked(s, i))
          return i === 0
            ? '<p>Chart three sites for a masterwork schooner.</p>'
            : '<p>Solve the mystery for a masterwork frigate.</p>'
        const action = state(s).built[i]
          ? '<b>Commissioned</b>'
          : s.ships.length >= 60
            ? '<p>Make room in your fleet to commission this ship.</p>'
            : control('build ' + i, 'Build once · ' + money(plan.cost), s.gold < plan.cost)
        return `<h3>${plan.name} · ${G.hulls[plan.type].name}</h3><p>Masterwork · +8 power · ${G.F.cannons[plan.tier][0]}<br>${plan.gear.map((k) => G.W.fittings[k][0]).join(' · ')}</p>${action}`
      })
      .join('')
  }
  function view(s) {
    const a = state(s)
    const p = a.selected
    const site = a.sites[p]
    const [to, name, clue, history] = sites[p]
    const detail =
      site.depth < 2
        ? `<p>${clue}</p><b>${site.depth}/2 soundings</b>${survey(s, p)}`
        : `<p><b>${name}</b> · ${history}</p>${licence(s, site.policy, G.leg(p, to) - 1)}`
    const register = sites
      .map(([end, title], i) => {
        const { depth, policy } = a.sites[i]
        const label =
          depth === 2
            ? ` ↔ ${port(end)}<small>${title} · ${policies[policy]}</small>`
            : `<small>${depth}/2 soundings</small>`
        return row(
          `${i + 1} · ${port(i)}${label}`,
          control('select ' + i, i === p ? 'Selected' : 'Inspect', i === p)
        )
      })
      .join('')
    const puzzle = a.solved
      ? '<p>Seven families slipped away aboard the <i>Lantern</i> while the debt collectors slept. Their pilots guide you into every harbour. Ordinary encounter risk falls by 5 points.</p>'
      : count(s) === sites.length
        ? `<p>Read the heads of all seven sites in chart order. Signal the ship by name. A wrong signal costs one day.</p><div class="actions">${answers.map((answer) => control('signal ' + answer, answer)).join('')}</div>`
        : '<p>Seven families vanished in one night. Chart all seven passages to find their ship. Your first successful arrival gives one sounding. Survey the coast or send an exploration fleet to finish the chart.</p>'
    return `<div class="voyage"><div>${map(a, s.port)}
      <div class="summary"><b>${port(s.port)}</b>${gold()}</div>
      ${s.food} provisions · ${count(s)}/7 charted</div>
      <div><h3>${p + 1} · ${port(p)}${site.depth === 2 ? ' ↔ ' + port(to) : ''}</h3>${detail}</div></div>
      <h3>The missing families</h3>${puzzle}${register}
      <p>Passage income · ${money(income(a))} daily · ${money(a.revenue)} earned from tolls and letters</p>
      <h3>Recovered designs</h3>${designs(s)}`
  }
  return { init, validate, scout, count, saving, risk, daily, land, act, view, notice }
}
if (typeof module !== 'undefined') module.exports = createAtlas
