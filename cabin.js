// The only unsaved selections are a new captain's draft and a gift preview.
const Cabin = (() => {
  const { L, H } = Trader
  let portrait = 0,
    background = 0,
    draft = 'Morgan',
    officer = 0
  const list = (arr, fn) => arr.map(fn).join('')
  const actions = (...items) => '<div class="actions">' + items.join('') + '</div>'
  const portraitArt = (i) =>
    `<i class="capt-art" style="background-position:${(i % 3) * 50}% ${Math.floor(i / 3) * 50}%"></i>`
  const scene = (i, copy = '', extra = '') =>
    `<div class="horizon ${extra}" style="background-position:${(i % 2) * 100}% ${Math.floor(i / 2) * 50}%">${copy}</div>`
  const page = (title, body, foot = '') => frame(title, body, 'captains', 'cabin', foot)
  const status = () => `<div class="summary">${port(s.port)} · Day ${s.day} ${gold()}</div>`
  const summary = (x) =>
    x.unrest
      ? 'Mutiny aboard'
      : x.rivals.some((r) => r.status === 'captive')
        ? 'Prisoner awaiting orders'
        : L.points(x)
          ? 'Skill point ready'
          : x.legend
            ? L.enemy(x.legend)
            : x.war
              ? 'Siege of ' + port(x.war.blocked)
              : 'The Living Caribbean'
  function entry() {
    const x = s.seas
    return button(
      'cabin',
      portraitArt(x?.portrait ?? 0) +
        '<span><b>Captain’s cabin</b><br>' +
        (x ? summary(x) : 'Create your captain · The Living Caribbean') +
        '</span>›',
      'cabin-door'
    )
  }
  function papers() {
    return frame(
      'Create a captain',
      `<label class="capt-name">Captain <input id="capt-name" maxlength="24" autocomplete="off" value="${draft.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;')}"></label>
 <div class="capt-choose">${list(
   Array.from({ length: 6 }, (_, i) => i),
   (i) =>
     `<button data-do="portrait ${i}" aria-label="Portrait ${i + 1}" aria-pressed="${portrait === i}">${portraitArt(i)}</button>`
 )}</div>
 <h3>Choose your background</h3>
 <div class="capt-path">${list(L.careers, (n, i) => button('origin ' + i, n, background === i ? 'gold' : ''))}</div>
 <p><b>${L.careers[background]}</b> · ${L.skills[background][0]}. Learn other skills as you sail.</p>
 <small>Signing adds rival captains, wars, treasure charts and crew loyalties to this voyage and all that follow. Keep your current ships and story.</small>`,
      'captains',
      'fleet',
      button('signpapers', 'Sign the ship’s papers', 'gold')
    )
  }
  function identity() {
    const x = s.seas
    return scene(
      1,
      portraitArt(x.portrait) +
        `<div><small>${L.equipment[x.wear[1]][1]} · ${L.careers[x.background]}</small><strong>${x.name}</strong>${x.xp} XP · ${plural(L.points(x), 'skill point')}</div>`,
      'capt-hero dress' + x.wear[0]
    )
  }
  function cabin() {
    const x = s.seas
    if (!x) return papers()
    const nav = (act, i, title, tip) =>
      button(act, art(i) + '<span><b>' + title + '</b><small>' + tip + '</small></span>›', 'cabin-link')
    return frame(
      'Captain’s cabin',
      identity() +
        nav(
          'regalia',
          5,
          'Skills & regalia',
          L.points(x)
            ? 'Spend a skill point'
            : x.xp >= 44
              ? 'All skills learnt'
              : 'Next point in ' + (4 - (x.xp % 4)) + ' XP'
        ) +
        nav(
          'nemeses',
          6,
          'Rival captains',
          x.rivals.some((r) => r.status === 'captive')
            ? 'Decide a prisoner’s fate'
            : 'Track, negotiate or give chase'
        ) +
        nav(
          'colours',
          9,
          'War & governors',
          x.war
            ? 'Blockade at ' + port(x.war.blocked)
            : x.owners.filter((o) => o === 3).length + ' islands under your flag'
        ) +
        nav(
          'treasure',
          13,
          'Treasure charts',
          x.legend
            ? L.enemy(x.legend)
            : x.chart
              ? L.sites[x.chart.site]
              : L.fragments(s) + ' fragments · 3 per chart'
        ) +
        nav(
          'bonds',
          10,
          'Crew & companions',
          x.unrest
            ? 'Mutiny · resolve before sailing'
            : 'Morale ' +
                s.world.morale +
                ' · ' +
                (x.partner < 0
                  ? 'Meet ' + H.companions[H.companion(s)][0]
                  : H.companions[x.partner][0] + ' aboard')
        ),
      'captains',
      'fleet'
    )
  }
  function regalia() {
    const x = s.seas
    return page(
      'Skills & regalia',
      identity() +
        `<p>Earn 1 XP per crossing, 3 for a victory or a fulfilled ambition, and 4 for a cache. Each 4 XP earns a point until all skills are learnt.</p>` +
        list(L.careers, (name, i) => {
          const n = x.levels[i]
          return `<section class="inset"><h3>${name} · ${n}/3</h3>${list(L.skills[i], (desc, j) => '<div class="perk ' + (j < n ? 'learnt' : '') + '">' + (j < n ? '✓ ' : j + 1 + ' · ') + desc + '</div>')}${n < 3 && L.points(x) ? button('learn ' + i, 'Learn ' + name + ' ' + (n + 1), 'gold') : ''}</section>`
        }) +
        '<h3>Legendary regalia</h3><p>Choose one outfit, title and piece of equipment. Only equipment confers a bonus.</p>' +
        list(
          L.equipment,
          (set, i) =>
            `<section class="inset"><b>${set[3]}</b>${x.unlocked[i] ? actions(...set.slice(0, 3).map((n, k) => button('wear ' + (k * 4 + i), n, x.wear[k] === i ? 'gold' : ''))) : '<p>Locked · ' + set[2] + '</p>'}</section>`
        )
    )
  }
  const course = (kind, i = 0, label = 'Plot course') => {
    const p = L.route(s, kind, i)
    if (p < 0) return ''
    if (p === s.port) return '<small>Sail from another port to intercept here.</small>'
    return button('commissioned ' + kind + ',' + i, label + ' · ' + port(p), 'gold')
  }
  function nemeses() {
    const x = s.seas
    return page(
      'Rival captains',
      status() +
        list(x.rivals, (r, i) => {
          if (G.X.firms.owns(s, i + 2))
            return row(
              L.names[i] + ' · Your subsidiary',
              button('dofirms inspect ' + (i + 2), 'Accounts')
            )
          const captive = r.status === 'captive',
            truce = r.status === 'pact' || r.status === 'friend',
            price = L.lvl(s, 2) ? 125 : 250,
            fee = L.lvl(s, 1) === 3 ? 0 : 650
          const label = {
            crew: 'Your officer · +5 strength',
            friend: 'Ally · −20 risk at ' + port(r.to),
            pact: 'Truce',
            captive: 'Prisoner',
            free: r.hate >= 2 ? 'Hunting you' : 'Independent',
          }[r.status]
          const [item, dest, story] = L.requests[i]
          const favour =
            r.status === 'pact'
              ? `<p>${story}</p>${s.port !== dest ? button('dest ' + dest, 'Bring 6 ' + good(item) + ' to ' + port(dest)) : actions(button('favour ' + i, 'Deliver 6 ' + good(item), 'gold', s.cargo[item] < 6), L.lvl(s, 0) >= 2 ? button('bargain ' + i, 'Merchant · “Three will do.”', '', s.cargo[item] < 3) : '', L.lvl(s, 3) >= 2 ? button('mapswap ' + i, 'Explorer · “Take a chart fragment instead.”', '', L.fragments(s) < 1) : '')}<small>Earn their friendship and 3 XP.</small>`
              : ''
          const band = L.fleet({ kind: 'rival', i, rank: r.rank })
          return `<section class="inset"><div class="capt-line">${portraitArt(i + 6)}<div><small>${label}</small><h3>${L.names[i]}</h3>${money(r.gold)} · Rank ${r.rank + 1}</div></div>
 <p>${L.motives[i]}</p>
 ${captive || r.status === 'crew' ? '' : '<b>' + port(r.to) + '</b> · ' + band.map((b) => hulls[b.type].name).join(' + ')}
 <small>${r.beaten} defeats · ${r.wins} escapes & wins · ${r.stolen} ships taken · ${r.broken} betrayals</small>
 ${captive ? actions(button('ransomr ' + i, 'Ransom · +' + money(200 + Math.floor(r.gold / 2)), 'gold'), button('ally ' + i, 'Befriend'), button('enlist ' + i, fee ? 'Recruit · 650 gold' : 'Buccaneer · recruit free', '', s.gold < fee)) + '<small>Ransom invites revenge. Allies patrol a port. Recruits add 5 strength permanently.</small>' : truce ? favour + button('betray ' + i, 'Break agreement · start feud') : r.status === 'crew' ? '' : actions(course('rival', i, 'Hunt'), button('pact ' + i, 'Truce · ' + money(price), '', s.gold < price))}
 </section>`
        }) +
        '<p>Defeat a captain to take them prisoner. Steal their flagship and their grudge grows. Cautious crossings avoid personal ambushes. Feuding captains can also strike trading routes.</p>'
    )
  }
  function colours() {
    const x = s.seas,
      w = x.war,
      p = w?.blocked,
      g = ports[p]?.[5],
      local = p === s.port,
      own = L.flag(s, s.port) === 3
    return page(
      'War & governors',
      status() +
        scene(
          0,
          '<strong>' + (w ? 'Siege of ' + port(p) : 'Truce until day ' + x.nextWar) + '</strong>'
        ) +
        (w
          ? `<p>${W.guild[w.attack]} against ${L.banner(s, p)} · through day ${w.end}. ${G.X.estates.owns(s, p, 7) ? 'Your Crown grant secures this port. Relief still earns a fee.' : x.governors[p] === 2 ? 'Your warden needs one delivery.' : 'Two deliveries save the island.'} ${w.aid}/2 delivered.</p>
 ${row('Relief · 6 ' + good(g), money(goods[g][1] * (L.lvl(s, 0) === 3 ? 20 : 15)))}
 ${actions(local ? button('relief', 'Deliver · ' + s.cargo[g] + ' aboard', 'gold', w.aid >= 2 || s.cargo[g] < 6) : button('dest ' + p, 'Supply ' + port(p)), local && L.lvl(s, 2) === 3 ? button('peace', 'Diplomat · broker peace', '', w.aid >= 2) : '', course('commission', 0, x.commission === w.attack ? 'Break defences' : 'Defend'))}`
          : '<p>During war, supply a besieged island or sign with a belligerent and fight before the deadline.</p>') +
        '<h3>Letter of marque</h3>' +
        actions(
          ...['Neutral', ...W.guild].map((g, i) =>
            button('marque ' + (i - 1), g, x.commission === i - 1 ? 'gold' : '')
          )
        ) +
        (own
          ? '<h3>Govern ' +
            port(s.port) +
            '</h3><p>Appointment or replacement costs 350 gold.</p>' +
            actions(
              ...L.governors.map((g, i) =>
                button(
                  'appoint ' + i,
                  g,
                  x.governors[s.port] === i ? 'gold' : '',
                  s.gold < 350 || x.governors[s.port] === i
                )
              )
            )
          : '') +
        '<h3>Island conquest</h3><p>Bring three active ships and win four battles to challenge a port outside a blockade. Your ports waive customs. Visit to appoint a governor.</p>' +
        list(ports, ([name], i) =>
          row(
            Cast.line(Cast.governor(s, i), '<b>' + name + '</b><br>' + L.banner(s, i), 'cast-small'),
            L.flag(s, i) === 3
              ? x.governors[i] < 0
                ? 'Vacant'
                : L.governors[x.governors[i]].split(' ·')[0]
              : i === s.port
                ? 'Here'
                : p === i
                  ? 'Blockade'
                  : L.canInvade(s)
                    ? course('siege', i, 'Take')
                    : 'Guarded'
          )
        )
    )
  }

  function treasure() {
    const x = s.seas,
      c = x.chart,
      n = L.fragments(s),
      l = x.legend
    const bar = x.settlement
      ? button(
          'village',
          x.rest > s.day ? 'Village · return day ' + x.rest : 'Village · +12 food, +6 morale',
          '',
          x.rest > s.day
        )
      : ''
    if (l)
      return page(
        'Treasure charts',
        status() +
          scene(5, '<strong>' + L.enemy(l) + '</strong>') +
          '<p>' +
          l.note +
          '</p><p>Defeat the guardian off ' +
          port(l.to) +
          ' to open another chart. Take a full battle line.' +
          (x.curse ? ' The curse costs 6 morale each voyage.' : '') +
          '</p>' +
          actions(course(l.kind, 0, 'Hunt'), bar)
      )
    if (!c)
      return page(
        'Treasure charts',
        status() +
          scene(2, '<strong>' + n + ' of 3 fragments</strong>') +
          '<p>Collect a piece every third voyage, ferry a chartmaker or buy the missing pieces here. Assembling a map preserves your expedition discoveries.</p>' +
          actions(
            n >= 3
              ? button('assemble', 'Assemble chart', 'gold')
              : button('mappiece', 'Buy fragment · 125 gold', 'gold', s.gold < 125),
            bar
          ) +
          row('Caches found', x.finds) +
          '<p>Each cache awakens a guardian. Bring a strong fleet and enough provisions to explore.</p>'
      )
    const free = L.lvl(s, 3) > 0
    const last = c.seen.at(-1)
    const direction = L.clue(c)
    const bearing = { North: 0, 'North east': 45, east: 90, west: -90, 'North west': -45 }[direction]
    const tileNames = ['Safe ground', 'Hazard', 'Salvage', 'Village', 'Cache']
    const board = list(c.tiles, (tile, i) => {
      const seen = c.seen.includes(i),
        reach = L.reachable(c, i),
        show = tile === 4 && L.lvl(s, 3) === 3
      const code = 'ABCD'[i % 4] + ((i >> 2) + 1)
      const label = seen ? tileNames[tile] : show ? 'Cache' : reach ? 'Search' : 'Unexplored'
      const mark =
        i === last ? 'flag' : seen ? ['check', 'zap', 'anchor', 'store'][tile] : show ? 'star' : ''
      return `<button data-do="dig ${i}" aria-label="${label} ${code}${last === i ? ', last search' : ''}" class="${i === last ? 'camp' : seen ? 'charted' : reach ? 'gold' : 'fog'}" ${!reach || (!free && !s.food) ? 'disabled' : ''}>${mark ? icon(mark, 22) : reach ? '?' : ''}</button>`
    })
    return page(
      L.sites[c.site],
      `<div class="search-party">
      <div class="dig-board">${scene(c.site + 2)}<div class="dig-grid">${board}</div></div>
      <div class="dig-log">
      <div class="bearing"><span style="--bearing:${bearing}deg" aria-hidden="true"></span><div><small>From your flag</small><h3>${direction[0].toUpperCase() + direction.slice(1)}</h3></div></div>
      <p class="dig-note" role="status">${c.note}</p>
      <p>${free ? 'Explorer · free searches' : s.food ? plural(s.food, 'provision') + ' · 1 per search' : 'Out of provisions. Restock to keep searching.'}</p>
      <small>Search any gold square. Follow the compass to the cache, or look for the hidden village.</small>
      ${actions(bar, button('supply', 'Supplies', !s.food && !free ? 'gold' : ''))}
      </div></div>`
    )
  }
  const first = (i) => G.officers[i][0].split(' ')[0]
  function bonds() {
    const x = s.seas,
      i = H.companion(s),
      name = H.companions[i][0],
      n = x.dates[i]
    return page(
      'Crew & companions',
      status() +
        (x.unrest
          ? '<section class="inset"><h3>Mutiny on deck</h3><p>Pay the crew or stand firm and lose ' +
            (s.staff.length ? 'your least loyal officer' : 'half your provisions') +
            '.</p>' +
            actions(
              button('mutiny pay', 'Pay 180 gold', 'gold', s.gold < 180),
              button('mutiny stand', 'Stand firm'),
              L.lvl(s, 2) >= 2 ? button('mutiny talk', 'Diplomat · hear grievances') : ''
            ) +
            '</section>'
          : '') +
        row(
          'Morale · ' + s.world.morale,
          button('feast', 'Feast · 60 gold', '', s.gold < 60 || s.world.morale >= 100)
        ) +
        '<small>Two arrivals below 25 morale or 15 officer loyalty spark a mutiny. Praise ambitions and share suppers to build loyalty.</small>' +
        list(s.staff, (j) => {
          const b = x.bonds[j]
          return `<section class="inset"><div class="capt-line">${face(j + 3)}<div><h3>${G.officers[j][0]}</h3>${b.trust} loyalty · ${b.dream ? 'Ambition fulfilled' : L.ambitions[j]}</div></div>${actions(!b.dream && L.fulfilled(s, j) ? button('dream ' + j, 'Give praise · +3 XP', 'gold') : '', button('honour ' + j, 'Reward ' + first(j)))}</section>`
        }) +
        button('crew', 'Hire officers') +
        list(L.pairs, ([a, b], j) =>
          s.staff.includes(a) && s.staff.includes(b)
            ? row(
                first(a) +
                  ' & ' +
                  first(b) +
                  '<br>' +
                  (x.rapport[j] > 0 ? 'Friends' : x.rapport[j] < 0 ? 'Rivals' : 'Acquaintances') +
                  ' · ' +
                  x.rapport[j],
                button('mediate ' + j, 'Supper · 80 gold', '', x.rapport[j] === 3 || s.gold < 80)
              )
            : ''
        ) +
        (s.staff.length > 1
          ? '<p>Friends gain loyalty at sea. Rivals lose it. Victories bring officers closer, while raids upset Tomás.</p>'
          : '') +
        Cast.line(x.partner >= 0 ? H.companions[x.partner][0] : name, '<h3>Companions</h3>') +
        (x.partner >= 0
          ? '<p>' +
            H.companions[x.partner][0] +
            ' shares your cabin. +3 morale per crossing.</p><p>' +
            L.letters[x.partner][2] +
            '</p>'
          : '<p>' +
            name +
            ' is at the tavern today. Share three evenings, then choose whether to make a lifelong commitment.</p>' +
            (n ? '<p>' + L.letters[i][n - 1] + '</p>' : '') +
            (n < 3
              ? button(
                  'court ' + i,
                  L.dates[i][n] + ' · 35 gold',
                  'gold',
                  x.lastDate === s.day || s.gold < 35
                )
              : '') +
            list(H.companions, ([who], j) =>
              row(
                Cast.line(who, '<b>' + who + '</b>', 'cast-small'),
                x.dates[j] === 3
                  ? button('court ' + j, 'Commit for life', 'gold', x.lastDate === s.day)
                  : x.dates[j] + ' / 3 evenings'
              )
            ))
    )
  }
  function honour() {
    const b = s.seas.bonds[officer]
    return page(
      'Reward ' + first(officer),
      status() +
        Cast.line(
          first(officer),
          '<p>Each gift is permanent. Gain 25 loyalty and 8 morale. Your officer stays aboard and shares the proceeds.</p>'
        ) +
        '<h3>Estate · 8 gold daily</h3>' +
        (b.estate >= 0
          ? port(b.estate)
          : button('estate ' + officer, 'Buy in ' + port(s.port) + ' · 900 gold', '', s.gold < 900)) +
        '<h3>Command · 16 gold daily</h3>' +
        (b.ship ||
          '<p>Transfer a spare active ship and all its fittings out of your fleet. Your flagship stays with you.</p>' +
            list(G.convoy(s).slice(1), (v) =>
              row(v.name, G.yard(s, v.id).reason || button('giftship ' + v.id, 'Give permanently'))
            ))
    )
  }
  let choice
  // These orders are never serialised. Leaving the review spends nothing.
  function review(title, body, label, apply) {
    choice = { title, body, label, apply, from: screen }
    return { next: 'decision' }
  }
  function decision() {
    return frame(
      choice.title,
      choice.body,
      'captains',
      choice.from,
      button('back', 'Cancel') + button('ratify', choice.label, 'gold')
    )
  }
  const views = { decision, cabin, regalia, nemeses, colours, treasure, bonds, honour }
  function open(act, i) {
    if (act === 'honour') officer = i
    if (act === 'cabin' && !s.seas) {
      portrait = 0
      background = 0
      draft = 'Morgan'
    }
  }
  function act(a, arg, i) {
    let msg,
      next = screen
    switch (a) {
      case 'portrait':
      case 'origin':
        draft = document.querySelector('#capt-name').value
        if (a === 'portrait') portrait = i
        else background = i
        break
      case 'signpapers': {
        const name = document.querySelector('#capt-name').value.trim()
        if (!H.validName(name)) {
          document.querySelector('#capt-name').focus()
          note('Use 2–24 letters, spaces or numbers.')
          return
        }
        L.init(s)
        msg = L.create(s, name, portrait, background)
        break
      }
      case 'learn':
        msg = L.learn(s, i)
        break
      case 'wear':
        msg = L.equip(s, i)
        break
      case 'ratify':
        if (screen !== 'decision' || !choice) return
        next = choice.from
        msg = choice.apply()
        choice = null
        break
      case 'ransomr':
      case 'pact':
        msg = L.treaty(s, i, a === 'pact' ? 'pact' : 'ransom')
        break
      case 'ally':
      case 'enlist':
      case 'betray': {
        const [title, desc, label, order] = {
          ally: [
            'Offer friendship?',
            'Release your prisoner. Their patrol will lower encounter risk by 20 points in the port they visit. You give up the ransom.',
            'Befriend',
            'friend',
          ],
          enlist: [
            'Recruit captain?',
            (L.lvl(s, 1) === 3 ? 'No fee.' : 'Pay 650 gold.') +
              ' They join permanently and add 5 strength. You give up the ransom.',
            'Recruit',
            'recruit',
          ],
          betray: [
            'Break agreement?',
            'You lose their protection. They will hunt you on direct crossings and can seize shipments from your trading captains.',
            'Start feud',
            'break',
          ],
        }[a]
        return review(
          title,
          `<div class="capt-line">${portraitArt(i + 6)}<h3>${L.names[i]}</h3></div><p>${desc}</p>`,
          label,
          () => L.treaty(s, i, order)
        )
      }
      case 'favour':
      case 'bargain':
      case 'mapswap':
        msg = L.treaty(s, i, { favour: 'deliver', bargain: 'bargain', mapswap: 'survey' }[a])
        break
      case 'marque':
        msg = L.commission(s, i)
        break
      case 'relief':
      case 'peace':
        msg = L.aid(s, a === 'peace')
        break
      case 'appoint':
        msg = L.appoint(s, i)
        break
      case 'commissioned': {
        const [kind, id] = arg.split(',')
        if (L.order(s, kind, +id)) {
          target = s.seas.order.to
          mode = 'trade'
          next = 'chart'
          const t = G.plan(s, target, mode)
          if (t.mission?.kind !== kind) {
            s.seas.order = null
            msg =
              t.hunt || t.boss || t.pursuit
                ? 'A tracked encounter takes priority.'
                : 'Too late to reach the siege.'
          }
        }
        break
      }
      case 'assemble':
      case 'mappiece':
        msg = L.map(s, a === 'mappiece')
        if (s.seas.chart) msg = ''
        break
      case 'dig':
        L.survey(s, i)
        break
      case 'village':
        msg = L.village(s)
        break
      case 'dream':
      case 'estate':
        msg = L.gift(s, i, a)
        break
      case 'giftship': {
        const ship = G.yard(s, i)
        if (!ship || ship.reason) return
        return review(
          'Give command?',
          `<div class="wanted">${Sea.sprite(ship.v.type)}<div><h3>${ship.v.name}</h3>${hulls[ship.v.type].name} · ${F.strength(ship.v)} power</div></div>
          <p>${G.officers[officer][0]} takes permanent command. The ship and its fittings leave your fleet. You lose ${W.capacity(ship.v)} cargo spaces.</p>
          <p>In return you gain 16 gold daily while the officer serves, 25 loyalty and 8 morale.</p>`,
          'Give ship',
          () => L.gift(s, officer, 'ship', i)
        )
      }
      case 'mediate':
        msg = L.mediate(s, i)
        break
      case 'court':
        if (s.seas.dates[i] === 3)
          return review(
            'Commit for life?',
            `${Cast.line(H.companions[i][0], '<h3>' + H.companions[i][0] + '</h3>')}<p>${L.letters[i][2]}</p><p>You gain 3 morale every voyage. This choice closes the other romances permanently.</p>`,
            'Commit',
            () => L.date(s, i)
          )
        msg = L.date(s, i)
        break
      case 'mutiny':
        if (arg === 'stand') {
          const j = L.deserter(s)
          return review(
            'Stand firm?',
            `<p>${j === undefined ? 'You lose ' + plural(Math.ceil(s.food / 2), 'provision') + '.' : G.officers[j][0] + ' will desert. Rehiring costs ' + money(G.officers[j][2]) + '.'} The crew regain 35 morale.</p>`,
            'Stand firm',
            () => L.settle(s, arg)
          )
        }
        msg = L.settle(s, arg)
        break
      default:
        return
    }
    return { next, msg: msg || '' }
  }
  return { views, act, open, entry }
})()
