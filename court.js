// Treaties belong to a port's merchants. A change of flag does not tear them up.
function createCourt(G) {
  const { W, L, ports } = G
  const sections = {
    local: 'Elections & trade',
    policy: 'Foreign policy',
    charter: 'Charter',
    ports: 'All ports',
  }
  const init = () => ({
    section: 'local',
    ports: ports.map(() => ({ government: 0, treaty: 0, ally: false, sanctions: 0, stability: 60 })),
    relief: 0,
    town: false,
    league: false,
    sovereign: false,
    opposition: false,
    truce: 0,
  })
  const council = (s) => s.empire?.court
  const controlled = (s) => s.seas?.owners.filter((flag) => flag === 3).length || 0
  const allied = (s, p) => !!council(s)?.ports[p]?.ally
  const independent = (s) => !!council(s)?.sovereign
  const league = (s) => !!council(s)?.league
  const signatories = (s) => council(s).ports.filter((t) => t.treaty).length
  const allies = (s) => council(s).ports.filter((t) => t.ally).length
  const exposed = (s) =>
    independent(s) || controlled(s) >= 3 || G.X.firms.count(s) >= 3 || G.X.estates.count(s) >= 14
  const coalition = (s) => !!council(s) && council(s).truce < s.day && exposed(s)
  const opposed = (s, p) => !allied(s, p) && L.flag(s, p) !== 3 && coalition(s)
  const sanctioned = (s, p) => L.flag(s, p) !== 3 && council(s).ports[p].sanctions >= s.day
  const income = (s) =>
    (council(s).town ? 35 : 0) +
    (league(s) ? 12 * signatories(s) : 0) +
    (independent(s) ? 45 * controlled(s) : 0)

  function factor(s, p, i) {
    const t = council(s)?.ports[p]
    if (!t || (i !== ports[p][4] && i !== ports[p][5])) return 1
    const local = i === ports[p][4]
    if (sanctioned(s, p)) return local ? 0.8 : 1.15
    if (!local && opposed(s, p)) return 0.88
    return t.treaty && (league(s) || t.treaty === (local ? 1 : 2)) ? (local ? 0.92 : 1.1) : 1
  }
  function risk(s, p) {
    const t = council(s)?.ports[p]
    if (!t) return 0
    return (
      (t.ally ? 10 : 0) +
      (t.government === 2 ? 6 : 0) -
      (opposed(s, p) ? 15 : 0) -
      (sanctioned(s, p) ? 10 : 0)
    )
  }

  function daily(s) {
    const c = council(s)
    if (!c) return
    const amount = income(s)
    s.gold += amount
    s.world.officeGold += amount
    const war = s.seas?.war
    if (!s.battle && war && allied(s, war.blocked) && c.relief !== s.seas.season) {
      c.relief = s.seas.season
      if (war.aid < 2 && war.end > s.day) {
        war.aid++
        G.log(s, 'Allied pilots delivered relief to ' + ports[war.blocked][0] + '.')
      }
    }
    for (const [p, t] of c.ports.entries()) {
      if (!sanctioned(s, p)) t.sanctions = 0
      if (t.sanctions) {
        t.stability = Math.max(0, t.stability - 4)
        G.X.markets.aid(s, p, -2)
        for (const [i, firm] of s.empire.firms.houses.entries()) {
          if (firm.branches.includes(p) && !G.X.firms.allied(s, i)) G.X.firms.pressure(s, i, 80)
        }
      } else if (war?.blocked === p) t.stability = Math.max(0, t.stability - 3)
      else {
        const normal = 45 + Math.floor(G.X.markets.prosperity(s, p) / 4) + (t.government ? 10 : 0)
        t.stability += Math.sign(normal - t.stability)
      }
    }
    const threat = coalition(s)
    if (threat !== c.opposition) {
      c.opposition = threat
      G.log(
        s,
        threat
          ? 'The crowns have joined forces. Expect patrols and lower import prices at unallied foreign ports.'
          : 'The crowns have recalled their patrols.'
      )
    }
  }

  // Share eligibility and terms between the council papers and the transaction.
  function papers(s) {
    const p = s.port,
      c = council(s),
      t = c.ports[p],
      x = s.seas
    const own = L.flag(s, p) === 3
    const standing = s.world.standing[p],
      war = x?.war
    const motions = []
    function propose(group, id, name, cost, detail, reason, apply) {
      motions.push({
        group,
        id,
        name,
        cost,
        detail,
        reason: reason || (s.gold < cost ? 'Insufficient gold.' : ''),
        apply,
      })
    }
    if (!t.government && !sanctioned(s, p)) {
      const elect = (candidate) => {
        t.government = candidate
        t.stability = Math.min(100, t.stability + 10)
        W.rep(s, candidate === 1 ? 3 : 1)
        if (candidate === 1) G.X.markets.aid(s, p, 8)
      }
      propose('election', 'civil', 'Back the miller', 1800, '+3 standing and +8 prosperity.', '', () =>
        elect(1)
      )
      propose(
        'election',
        'navy',
        'Back the admiral',
        1800,
        '+1 standing and −6 encounter risk.',
        '',
        () => elect(2)
      )
    }
    if (!t.treaty && !sanctioned(s, p)) {
      const blocked = standing < 1 && !own && 'Earn 1 standing or control this port.'
      propose('local', 'export', 'Export treaty', 1200, 'Local export prices fall 8%.', blocked, () => {
        t.treaty = 1
        t.sanctions = 0
      })
      propose(
        'local',
        'import',
        'Import treaty',
        1200,
        'Favourite import prices rise 10%. Coalition penalties override this.',
        blocked,
        () => {
          t.treaty = 2
          t.sanctions = 0
        }
      )
    }
    if (t.treaty && !t.ally) {
      propose(
        'local',
        'ally',
        'Naval alliance',
        3200,
        '−10 risk, protection from the coalition and one relief delivery per siege on the next morning.',
        !own &&
          standing < 3 &&
          t.government !== 2 &&
          'Earn 3 standing, elect the admiral or control this port.',
        () => {
          t.ally = true
        }
      )
    }
    if (!own && !t.treaty && !sanctioned(s, p)) {
      propose(
        'policy',
        'sanction',
        'Impose sanctions',
        900,
        'Through day ' +
          (s.day + 8) +
          ', exports fall 20% and imports rise 15%. +10 risk, −3 standing and −12 stability now. Each morning costs the port 4 stability, 2 prosperity and each rival without a pact 80 gold per local branch.',
        !signatories(s) && 'Sign a treaty at another port first.',
        () => {
          t.sanctions = s.day + 8
          t.stability = Math.max(0, t.stability - 12)
          W.rep(s, -3)
        }
      )
    }
    if (x && !own && !t.ally) {
      propose(
        'policy',
        'revolt',
        'Fund a rebellion',
        4200 + 40 * t.stability,
        'The rebels raise your flag and lift sanctions. Lose 8 local prosperity and 2 standing in other ports under the old flag. An enemy can retake the port.',
        (war?.blocked === p && 'Wait until the blockade ends.') ||
          (t.stability > 45 && 'Stability must fall to 45. Sieges and sanctions weaken a government.'),
        () => {
          const flag = x.owners[p]
          x.owners[p] = 3
          x.governors[p] = -1
          if (x.order?.kind === 'siege' && x.order.to === p) x.order = null
          x.owners.forEach((owner, i) => {
            if (owner === flag) W.rep(s, -2, i)
          })
          t.sanctions = 0
          t.stability = 60
          G.X.markets.aid(s, p, -8)
        }
      )
    }
    if (war) {
      propose(
        'peace',
        'peace',
        'Broker peace at ' + ports[war.blocked][0],
        4600 - 400 * allies(s),
        'Both sides stand down immediately. No new war for 14 days.',
        !allied(s, war.blocked) &&
          !league(s) &&
          'Ally with the besieged port or form a free trade league.',
        () => {
          if (x.order?.kind === 'commission') x.order = null
          x.war = null
          x.nextWar = s.day + 15
          W.rep(s, 2, war.blocked)
        }
      )
    }
    if (!c.town) {
      propose(
        'charter',
        'settle',
        'Found a settlement',
        3600,
        'Send 8 timber from your hold to settle your Stronghold. Collect 35 gold daily.',
        (!s.home && 'Claim a Stronghold first.') || (s.cargo[1] < 8 && 'Load 8 timber.'),
        () => {
          G.remove(s, 1, 8)
          c.town = true
        }
      )
    }
    if (!c.league) {
      propose(
        'charter',
        'league',
        'Form a free trade league',
        6000,
        'Enable both treaty terms at every signatory port. Collect 12 gold per member daily.',
        signatories(s) < 3 && 'Sign trade treaties with three ports.',
        () => {
          c.league = true
        }
      )
    }
    if (x && !c.sovereign) {
      propose(
        'charter',
        'declare',
        'Declare independence',
        12000,
        'Collect 45 gold daily per port you control. The crowns will oppose your republic permanently, outside negotiated truces.',
        (!c.town || !c.league || controlled(s) < 2) &&
          'Found a settlement and league and control two ports.',
        () => {
          c.sovereign = true
        }
      )
    }
    if (coalition(s)) {
      propose(
        'policy',
        'summit',
        'Call a summit',
        7200 - allies(s) * 700,
        'Suspend coalition patrols and price penalties through day ' + (s.day + 30) + '.',
        !allies(s) && 'Secure at least one naval alliance.',
        () => {
          c.truce = s.day + 30
        }
      )
    }
    return motions
  }
  function act(s, id, section) {
    if (!council(s) || !G.X.available(s)) return 'Return to port first.'
    if (!s.company.name) return 'Found a company first.'
    if (id === 'section' && typeof section === 'string' && Object.hasOwn(sections, section)) {
      council(s).section = section
      return ''
    }
    const m = papers(s).find((o) => o.id === id)
    if (!m) return 'The council has withdrawn this offer.'
    if (m.reason) return m.reason
    s.gold -= m.cost
    m.apply()
    const msg = ports[s.port][0] + ' · ' + m.name + ' · ' + m.cost + ' gold.'
    G.log(s, msg)
    return msg
  }
  function view(s) {
    if (!s.company.name)
      return (
        '<p>Found a company to stand for election, negotiate treaties and fund a republic.</p>' +
        button('company', 'Your company', 'gold')
      )
    const c = council(s),
      p = s.port,
      t = c.ports[p],
      papersToday = papers(s)
    const group = (key) =>
      papersToday
        .filter((m) => m.group === key)
        .map((m) =>
          row(
            Cast.line(
              key === 'election' ? m.id + p : null,
              m.detail + (m.reason ? ' <b>' + m.reason + '</b>' : ''),
              'cast-small'
            ),
            button(
              'docourt ' + m.id,
              m.name + '<br>' + money(m.cost),
              !m.reason && ['declare', 'ally', 'peace', 'summit'].includes(m.id) ? 'gold' : '',
              !!m.reason
            )
          )
        )
        .join('')
    const count = controlled(s),
      war = s.seas?.war
    const policy = group('policy')
    const status = (i) => {
      const a = c.ports[i]
      return [
        L.banner(s, i),
        a.government ? ['', 'Miller', 'Admiral'][a.government] : '',
        a.treaty ? (league(s) ? 'Free trade' : a.treaty === 1 ? 'Export treaty' : 'Import treaty') : '',
        a.ally ? 'Ally' : opposed(s, i) ? 'Coalition' : '',
        sanctioned(s, i) ? 'Sanctions to day ' + a.sanctions : '',
      ]
        .filter(Boolean)
        .join(' · ')
    }
    const intro = `<div class="inset">
    <div class="summary">${Cast.line(Cast.governor(s, p), '<b>' + status(p) + '</b>')}${s.seas ? button('colours', 'War & governors', 'link') : button('cabin', 'Captain’s cabin', 'link')}</div>
    ${G.X.markets.prosperity(s, p)} prosperity · ${t.stability} stability · ${s.world.standing[p]} standing${income(s) ? '<br>' + money(income(s)) + ' daily council income' : ''}
    ${war ? '<div class="summary"><b>Siege of ' + port(war.blocked) + ' through day ' + war.end + '</b>' + (c.section === 'policy' ? '' : button('docourt section policy', 'Peace talks', 'link')) + '</div>' : ''}
    </div>
    <div class="actions">${Object.entries(sections)
      .map(
        ([key, name]) =>
          `<button data-do="docourt section ${key}" class="${c.section === key ? 'gold' : ''}" aria-pressed="${c.section === key}">${name}</button>`
      )
      .join('')}</div>`
    if (c.section === 'local')
      return (
        intro +
        `
    ${!t.government && !sanctioned(s, p) ? '<h3>Governor’s election</h3><p>Back one candidate for life. Either brings 10 stability.</p>' : ''}
    ${group('election')}
    ${!t.treaty && !sanctioned(s, p) ? '<h3>Trade terms</h3><p>Choose one treaty. You cannot sanction a signatory. A league unlocks both terms.</p>' : ''}
    ${group('local') || (sanctioned(s, p) ? '<p>Sanctions suspend local talks.</p>' : '<p>Local talks have concluded.</p>')}
    ${t.ally ? '<p>Allied ships provide relief during a siege and cut local risk by 10.</p>' : ''}`
      )
    if (c.section === 'policy')
      return (
        intro +
        `
    ${!s.seas ? '<p>Sign your papers in the captain’s cabin to broker peace, back a rebellion or declare independence.</p>' : group('peace')}
    ${policy || '<p>The council has no motions for this port. Sanctions target foreign ports without treaties. Only unallied foreign ports can rebel.</p>'}
    ${L.flag(s, p) === 3 && G.X.estates.owns(s, p, 7) ? '<p>Protected by a permanent Crown grant.</p>' : '<p>A Crown grant secures the port against future sieges.</p>' + button('xestates', 'Buy the port')}
    `
      )
    if (c.section === 'charter')
      return (
        intro +
        `<h3>${independent(s) ? 'Independent republic' : 'The charter'}</h3>
    <p>${c.town ? 'Settlement at ' + esc(s.home.name) : 'No settlement'} · ${signatories(s)} treaties · ${allies(s)} allies · ${count} ports under your flag</p>
    ${!s.home ? button('passage', 'Claim a Stronghold') : ''}${group('charter')}
    ${!s.seas ? '<p>Sign your papers in the captain’s cabin to unlock independence.</p>' : ''}
    `
      )
    return (
      intro +
      `<h3>Balance of power</h3>
    <p>${coalition(s) ? '<b>The coalition is active.</b>' : c.truce >= s.day ? 'Truce through day ' + c.truce + '.' : 'Control three ports, own three companies, acquire 14 deeds or declare independence to trigger a coalition.'} Unallied foreign ports under the coalition add 15 risk and pay 12% less than normal for their favourite import.</p>
    ${ports.map(([name], i) => row(Cast.line(Cast.governor(s, i), '<b>' + name + '</b><br>' + status(i), 'cast-small'), c.ports[i].stability + ' stability')).join('')}`
    )
  }
  function validate(s, check, int, list) {
    const c = council(s)
    const bool = (v) => typeof v === 'boolean'
    check(
      c &&
        typeof c.section === 'string' &&
        Object.hasOwn(sections, c.section) &&
        [c.league, c.town, c.sovereign, c.opposition].every(bool) &&
        int(c.relief, 0, s.seas?.season || 0) &&
        int(c.truce, 0, s.day + 30) &&
        (!c.town || !!s.home) &&
        (!c.sovereign || (s.seas && c.town && c.league)) &&
        list(
          c.ports,
          (t) =>
            t &&
            int(t.government, 0, 2) &&
            int(t.treaty, 0, 2) &&
            bool(t.ally) &&
            (!t.ally || !!t.treaty) &&
            int(t.stability, 0, 100) &&
            int(t.sanctions, 0, s.day + 8) &&
            (!t.treaty || !t.sanctions),
          ports.length
        ) &&
        (!c.league || signatories(s) >= 3)
    )
  }
  return { init, validate, view, act, daily, factor, risk, coalition, allied, independent, league }
}
if (typeof module !== 'undefined') module.exports = createCourt
