// Additional port, story and trading screens. All routes use the same game state.
const Adventure = (() => {
  const P = Trader.P
  const W = Trader.W
  let shipId = 0,
    style = 0,
    order = -1
  const signed = (n) => (n > 0 ? '+' : '') + number(n)
  const status = () => `<div class="summary">${port(s.port)} · Day ${s.day} ${gold()}</div>`
  const items = (arr, fn) => arr.map(fn).join('')
  const actions = (...links) =>
    `<div class="actions">${links.map(([act, label, cls]) => button(act, label, cls)).join('')}</div>`
  let sealSeq = 0
  const waxSeal = (kind) => {
    const palette = {
      pilot: [
        'wax-pilot',
        '#3a8173',
        '#1d564c',
        '#10342e',
        '#0e2a25',
        '#8ad3c2',
        '<path d="M28 16v22M22 23h12M20 31c1.5 5 5 7 8 7s6.5-2 8-7" fill="none" stroke="#e9f5ee" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><circle cx="28" cy="14.5" r="2.2" fill="none" stroke="#e9f5ee" stroke-width="1.6"/>',
      ],
      crown: [
        'wax-crown',
        '#c4442f',
        '#8b2217',
        '#511009',
        '#3d0b06',
        '#f6c79a',
        '<path d="M18 35h20l2-12-6 4.5-6-7.5-6 7.5-6-4.5z" fill="none" stroke="#fde8d2" stroke-width="1.9" stroke-linejoin="round"/>',
      ],
      compass: [
        'wax-compass',
        '#b97831',
        '#804816',
        '#4c2708',
        '#381a04',
        '#ffe0a3',
        '<circle cx="28" cy="28" r="10.5" fill="none" stroke="#fff0d1" stroke-width="1.7"/><path d="M32.5 23.5 30 30l-6.5 2.5L26 26z" fill="#fff0d1" fill-opacity="0.28" stroke="#fff0d1" stroke-width="1.6" stroke-linejoin="round"/>',
      ],
    }
    const [base, hi, mid, lo, rim, ring, glyph] = palette[kind] || palette.pilot
    const id = `${base}-${++sealSeq}`
    return `<span class="wax-seal" aria-hidden="true"><svg viewBox="0 0 56 56" width="48" height="48"><defs><radialGradient id="${id}" cx="35%" cy="30%" r="70%"><stop offset="0%" stop-color="${hi}"/><stop offset="62%" stop-color="${mid}"/><stop offset="100%" stop-color="${lo}"/></radialGradient></defs><path d="M28 3 C33 2,38 5,42 7 C47 9,50 14,52 19 C54 24,52 29,52 34 C51 40,47 46,42 49 C37 52,31 54,26 53 C20 52,14 49,10 45 C6 41,3 35,4 29 C4 23,5 16,10 11 C14 7,21 4,28 3 Z" fill="url(#${id})" stroke="${rim}" stroke-width="1.2"/><circle cx="28" cy="28" r="17.5" fill="none" stroke="${rim}" stroke-opacity="0.5" stroke-width="1.5"/><circle cx="28" cy="28" r="16" fill="none" stroke="${ring}" stroke-opacity="0.58" stroke-width="1.2"/>${glyph}</svg></span>`
  }
  const statTone = (text) =>
    /gold/i.test(text)
      ? 'gold-ink'
      : /^(?:−|-|lose\b)|(?:−|-)\d+|\b\d+\s+(?:hull|supplies)\b|\brisk\b/i.test(text)
        ? 'neg'
        : 'pos'
  const decisionStats = (parts) =>
    parts.length
      ? `<span class="choice-stats">${parts
          .map((t) => `<span class="${statTone(t)}">${t}</span>`)
          .join('<span class="choice-dot" aria-hidden="true">·</span>')}</span>`
      : ''
  const decisionPlate = (act, title, stats, note, seal, disabled = false) =>
    button(
      act,
      `${waxSeal(seal)}<span class="choice-copy"><span class="choice-title">${title}</span>${stats}${note}</span>`,
      'choice-plate',
      disabled
    )
  const chapters = [
    [
      'Amara',
      'The ink that runs',
      'Amara presses a damp cloth to the harbour chart. A second coastline bleeds through. “My sister Nella drew that line the night her pilot boat went missing. The governor wants it washed away.” A pilot in Havana will trade his half of the chart for four casks of rum.',
      'Hide the chart with Amara',
      'Sell the governor a tracing',
      'Amara stitches the chart into the lining of your coat.',
      'The governor pays in new coins stamped with a thorn.',
    ],
    [
      'pilot',
      'Six feet of water',
      'The Havana pilot lays four corks across the map. “Six feet of water at low tide. Enough for a pilot boat. Too little for the admiral.” Amara knows a teacher in Nassau who can read Nella’s soundings.',
      'Give the pilot a berth',
      'Grant Marlin Line first passage',
      'The pilot teaches your hands the sound of the reef.',
      'A Marlin clerk copies every sounding into a red book.',
    ],
    [
      'teacher',
      'The woman with the red pennant',
      'In Nassau, a school slate bears a list of boats lost to false lights. The teacher draws a thorn beside each. “Voss pays the Shrike to keep witnesses bottled up off Santo Domingo.” Break the blockade and recover the light keeper’s ledger.',
      'Promise the witnesses passage',
      'Sign a salvage contract',
      'Six families wait on the quay with their bags packed.',
      'The agent has already put a price on each wreck.',
    ],
    [
      'Amara',
      'A light in the wrong place',
      'Between the ledger’s pages lies a letter. Nella is alive. She has been tending the true beacon alone, burning her furniture for fuel. The builders in San Juan need sixteen loads of timber for two permanent towers.',
      'Entrust the lights to local pilots',
      'Lease the lights to merchants',
      'Each pilot family takes one night a month.',
      'A toll collector orders a brass bell for the tower.',
    ],
    [
      'Nella',
      'Two wakes',
      'The first beacon answers the second. A boat comes through and Nella steps ashore barefoot. She unrolls a charter granting safe passage to every port. The council wants proof that another captain can use the route without you.',
      'Share the tide tables',
      'Patent the tide tables',
      'A printer sets the first page in type before dawn.',
      'A clerk delivers the first licence fee in a waxed purse.',
    ],
    [
      'messenger',
      'The coast votes',
      'A messenger brings an ultimatum. Voss will burn the charter unless every harbour puts its seal on it. Gather the seven seals and return to Port Royal. The last vote belongs to your own crew.',
      'Give each sailor a vote',
      'Buy the deciding vote',
      'The youngest deckhand makes the final mark.',
      'The clerk folds the ballot before anyone can read it.',
    ],
    [
      'Admiral Voss',
      'The last toll',
      'Voss has moored his squadron across the passage to Cartagena. Nella asks for five ships. “When the lanterns change, take the channel we marked together.” Who will hold the charter once the blockade falls?',
      'Keep the passage open',
      'Claim the passage for the company',
      'Nella gives each captain a key to the lantern room.',
      'A company flag rises over the old customs house.',
    ],
  ]
  const aid = [
    'Crew rallies (+8 morale) · Port Royal remembers (+2 standing)',
    'Crew rallies (+8 morale) · 14 free provisions',
    'Crew rallies (+8 morale) · +1 chart fragment',
    'Crew rallies (+8 morale) · San Juan remembers (+5 standing)',
    'Crew rallies (+8 morale) · +1 standing in every port',
    'Crew rallies (+8 morale) · Clears Wanted level',
    'Crew rallies (+8 morale) · Restores full hull',
  ]
  const terms = [
    'Quick coin (+120 gold) · Crew mutters (−3 morale)',
    'Quick coin (+180 gold) · Crew mutters (−3 morale)',
    'Quick coin (+220 gold) · Crew mutters (−3 morale)',
    'Quick coin (+300 gold) · −2 San Juan · −3 morale',
    'Quick coin (+400 gold) · Crew mutters (−3 morale)',
    'Quick coin (+500 gold) · −3 Port Royal · −3 morale',
    'Quick coin (+800 gold) · Crew mutters (−3 morale)',
  ]
  const illustration = (i) =>
    `<div class="story-art" role="img" aria-label="${i === 7 ? 'A dinghy off a hidden cove' : chapters[i][1]}" style="background-position:${(i % 2) * 100}% ${[0, 33.333, 66.667, 100][Math.floor(i / 2)]}%"></div>`
  function unlocked(feature) {
    if (feature === 'stronghold') return G.H.available(s)
    const guided = s.world.mode === 'story' && s.world.mentor && !tutorial.step()
    if (!guided) return true
    const v = s.stats.voyages
    switch (feature) {
      case 'crew':
      case 'fleet':
      case 'governor':
      case 'planner':
        return v >= 1 || s.stage >= 1 || s.world.planned > 0
      case 'yard':
        return v >= 2 || s.stage >= 2 || s.hp < 90 || s.gold >= 1000
      case 'jobs':
        return v >= 2 || !!s.world.job || s.world.round === s.day
      case 'bounties':
        return v >= 3 || s.stats.victories >= 1 || s.admiralty.to !== null || s.admiralty.cleared > 0
      case 'salon':
        return v >= 3 || !!s.club
      case 'company':
      case 'specialists':
      case 'expeditions':
        return (
          v >= 4 ||
          s.ships.length >= 2 ||
          !!s.company.name ||
          s.world.found.length > 0 ||
          s.world.fragments >= 2
        )
      case 'cabin':
        return v >= 5 || !!s.seas
      case 'empire':
        return v >= 6 || !!s.empire
      default:
        return true
    }
  }
  function coaching() {
    const w = s.world
    if (!w.mentor || tutorial.step() || w.training >= 10) return ''
    if (s.passage && s.stage > 0 && s.stats.voyages >= 6) return ''
    const firstTrade = s.stage === 0 && s.port === 0
    const safeHavana = firstTrade ? G.plan(s, 1, 'safe') : null
    const ev = G.news(s)
    const festival = firstTrade && ev.p === 1 && ev.item === 2 && s.day + safeHavana.days <= ev.end
    const havanaBid = G.quote(s, 2, 1).sell
    const rumPaid = s.cargo[2] ? Math.round(s.cost[2] / s.cargo[2]) : 0
    const lines = {
      tavern: firstTrade
        ? festival
          ? `Word is all over the quay — Havana’s festival runs through day ${ev.end}. Buy Jamaican rum at the Market before the tide turns.`
          : 'The festival has passed, but the Havana pilot still needs four rum. Check fresh leads for your next run.'
        : 'Listen for a hungry harbour before you spend a coin — your logbook keeps every lead.',
      planner:
        firstTrade && target === 1
          ? festival
            ? `Switch to Cautious — we still reach Havana by day ${ev.end}. Tap Rum to load up in the Market.`
            : 'The pilot still needs four rum even if we miss the festival. Check the arrival bid before buying extra.'
          : 'Green margins mean coin on arrival. Tap any good to jump straight to Market with that load ready.',
      market: firstTrade
        ? s.cargo[2] >= 4
          ? 'Rum’s stowed in the hold. Tap Plan voyage and set our course for Havana.'
          : festival
            ? 'Four casks buy the Havana pilot’s chart. Fill all twenty-four spaces and the festival pays for our whole voyage.'
            : 'Four casks buy the Havana pilot’s chart. Fill what you want to trade alongside them.'
        : s.port === 1 && s.stage === 0
          ? s.cargo[2] < 4
            ? 'We’re short of four rum for the pilot. Pick up the rest here so we can claim the chart.'
            : 'Save four casks for the pilot! Tap the delivery banner above before selling the rest.'
          : s.port === 1 && s.stage === 1 && s.cargo[2] && item === 2
            ? havanaBid > rumPaid
              ? `Havana pays ${havanaBid} a cask — we paid ${rumPaid}! Tap Max sell, then Sell and count the coin.`
              : `Havana offers ${havanaBid} a cask. Sell now or hold for a stronger buyer.`
            : 'Buy a harbour’s cheap export and sail where buyers are hungry. Check the arrival estimate before you load.',
      chart:
        s.hp < 60
          ? 'She’s taking on water, Captain. Patch the hull in Supplies before we cast off.'
          : firstTrade
            ? festival
              ? `Direct is quicker, but Black Reef watches the lane. Take Cautious to Havana — ${plural(safeHavana.days, 'day')}, zero pirates, and we still catch the festival.`
              : `Direct is quicker, but Black Reef watches the lane. Take Cautious to Havana — ${plural(safeHavana.days, 'day')} and zero pirates.`
            : 'Compare arrival day, provisions and risk. Cautious adds two days at sea to steer clear of pirates.',
      crew: !G.has(s, 0)
        ? 'Put me at the chart table and I’ll shave a day off every crossing. Nassau’s waiting.'
        : 'Every officer pulls their weight — five voyages together unlocks a loyal bonus.',
      fleet:
        s.ships.length === 1
          ? 'A second hull doubles your hold — or put a hired captain at the helm to earn gold while you sail.'
          : 'Tap Trade route on a spare ship to send a captain trading on their own.',
      route:
        'Leave cargo on Automatic and your captain picks the best margin each leg. Your bond returns when you recall them.',
      yard: 'Patch battle scars here, or tap Refit flagship to bolt on cargo racks, thicker oak or faster canvas.',
      arrival: campaignReady()
        ? s.stage === 0
          ? 'Claim the pilot’s reward first — before you sell the rest of your cargo!'
          : 'Your reward is ready — collect it before heading out again.'
        : s.stats.voyages === 1 && s.port === 1 && s.stage === 1 && s.cargo[2]
          ? ev.p === 1 && ev.item === 2 && s.day <= ev.end
            ? 'Now visit the Market and empty the hold while Havana’s festival prices hold.'
            : 'Visit the Market to sell your remaining cargo before setting out for Nassau.'
          : 'Step ashore and check the objective card for your next lead.',
    }
    return lines[screen]
      ? `<div class="mentor-tip">${Cast.line('Amara', '<b>Amara</b> ' + lines[screen], 'cast-small')}</div>`
      : ''
  }
  function spotlight() {
    for (const old of document.querySelectorAll('.nudge')) old.classList.remove('nudge')
    if (tutorial.step() || !s.world.mentor) return
    const root = screen ? panel : game
    let cmd = ''
    const firstRun = s.stage === 0 && s.port === 0 && !s.stats.voyages
    const havanaLandfall = s.port === 1 && s.stats.voyages === 1
    if (screen === 'battle') {
      if (!s.stats.victories && !s.admiralty.cleared && !s.battle.trip.kraken) {
        const { threat } = F.forecast(s)
        if (s.battle.focus >= 14 && F.allowed(s, 'surge')) cmd = 'turn surge'
        else if (threat === 1 && F.allowed(s, 'brace')) cmd = 'turn brace'
        else if (s.battle.round === 1 && F.allowed(s, 'press')) cmd = 'turn press'
      }
    } else if (!screen) {
      if (firstRun) cmd = s.cargo[2] >= 4 ? 'chart' : 'market'
      else if (campaignReady()) cmd = 'quests'
      else if (havanaLandfall && s.stage === 1 && s.cargo[2]) cmd = 'market'
      else if (havanaLandfall && s.stage === 1 && !s.cargo[2] && !G.has(s, 0)) cmd = 'crew'
    } else if (screen === 'market') {
      if (firstRun) {
        if (s.cargo[2] >= 4) cmd = 'chart'
        else if (item !== 2) cmd = 'item 2'
        else if (qty < 4 && G.limit(s, 2, true) >= 4) cmd = 'maxbuy'
        else cmd = 'buy'
      } else if (havanaLandfall && s.stage === 0 && s.cargo[2] >= 4) {
        cmd = 'quests'
      } else if (havanaLandfall && s.stage === 1 && s.cargo[2]) {
        if (item !== 2) cmd = 'item 2'
        else if (qty < s.cargo[2]) cmd = 'maxsell'
        else cmd = 'sell'
      }
    } else if (screen === 'chart' && firstRun && s.cargo[2] >= 4) {
      if (target !== 1) cmd = 'dest 1'
      else if (mode !== 'safe') cmd = 'mode safe'
      else cmd = 'sail'
    } else if (screen === 'arrival' && campaignReady()) {
      cmd = 'quests'
    } else if (screen === 'quests' && campaignReady()) {
      cmd = 'complete'
    } else if (screen === 'crew' && !G.has(s, 0) && s.gold >= 360 && s.stage >= 1) {
      cmd = 'hire 0'
    }
    if (!cmd) return
    const el = root.querySelector(
      screen
        ? `[data-do="${cmd}"]:enabled`
        : `.pin[data-do="${cmd}"]:enabled, nav [data-do="${cmd}"]:enabled`
    )
    if (el) el.classList.add('nudge')
  }
  function crewNotes() {
    const talks = [
      [
        'I knew that sandbar would move. It always does after a northerly.',
        'Better estimates on unfamiliar routes',
      ],
      [
        'Listen to her creak. I can tell you which plank that is.',
        'Four more hull repaired per arrival',
      ],
      [
        'I know who actually pays the dockers here. Give me an hour.',
        'Five extra percentage points of captain profits',
      ],
      [
        'The green hands follow the old ones. Let them see us keep a promise.',
        'Two more battle strength',
      ],
    ]
    return !s.staff.length
      ? ''
      : `<details><summary>Talk to your officers</summary><p>Officers become loyal after five voyages together.</p>${items(s.staff, (i) => Cast.line(G.officers[i][0].split(' ')[0], `<p><b>${G.officers[i][0]} · ${s.world.service[i]}/5</b><br>“${talks[i][0]}”<small>${s.world.service[i] >= 5 ? 'Active' : 'At 5 voyages'} · ${talks[i][1]}</small></p>`, 'cast-small'))}</details>`
  }
  function islands() {
    return (
      (G.H.available(s)
        ? `<button class="marker discovery hideout" data-do="passage" aria-label="Visit the eighth island">${icon('flag', 18)}</button>`
        : '') +
      items(
        s.world.found,
        (i) =>
          `<button class="marker discovery" style="left:${[29, 64, 74][i]}%;top:${[37, 42, 91][i]}%" data-do="survey" title="${W.places[i]}" aria-label="Explore ${W.places[i]}">${icon('star', 15)}</button>`
      )
    )
  }

  function ending() {
    const votes = s.world.decisions.filter((x) => x === 0).length
    const [name, text] =
      votes >= 5
        ? [
            'The lantern coast',
            'The old tollhouse becomes a school. Amara and Nella teach the children to read the reef. On a clear night, seven lights answer the lamp on your stern.',
          ]
        : votes >= 3
          ? [
              'The pilots’ bargain',
              'Nella keeps the lanterns. Your company keeps the warehouses. Each year you meet on the quay at Port Royal to argue over a fair price for passage.',
            ]
          : [
              'The eighth seal',
              'Your mark appears beside the seven seals. Voss is gone, but his clerk still sits at the quay, collecting your toll. Amara leaves a clean chart on your desk and walks away.',
            ]
    return `<h3>${name}</h3><p>${text}</p><p>${votes} of seven decisions favoured the pilots. Your fleet can keep sailing.</p>`
  }
  function tale() {
    if (s.stage === 7)
      return frame(
        'The Free Sea',
        illustration(3) +
          (s.empire ? G.X.legacy.ending(s) : '') +
          ending() +
          (s.passage ? historyBook(P.episodes.length) : '') +
          actions(['close', 'Keep sailing', 'gold'])
      )
    const [portrait, title, text, a, b, ra, rb] = chapters[s.stage]
    const choice = s.world.decisions[s.stage]
    const history = s.world.decisions
      .map((n, i) => `<p>${chapters[i][1]} · ${chapters[i][5 + n]}</p>`)
      .join('')
    const nextAction =
      s.stage === 0 && s.world.mentor && !s.cargo[2] && s.port === 0
        ? actions(['cargo 2', 'Buy Jamaican rum', 'gold'], ['advice', 'Ask Amara'])
        : actions(
            P.active(s)
              ? ['brief', 'Open voyage journal', 'gold']
              : s.world.mentor && lesson() && !campaignReady()
                ? ['advice', 'Ask Amara', 'gold']
                : ['quests', 'View objective', 'gold']
          )
    return frame(
      'The Free Sea',
      `${Cinema.chapter(s.stage, illustration(s.stage))}<div class="story-head">${Cast.line(portrait, `<small>Story mode · Chapter ${s.stage + 1} of 7</small><h3>${title}</h3>`)}</div>
    <p>${text}</p>${choice === undefined ? `<div class="choice-heading" aria-hidden="true"><span>Captain’s orders</span></div><div class="decisions">${decisionPlate('decide 0', a, decisionStats(aid[s.stage].split(' · ')), G.X.legacy.effect(s, s.stage, 0), 'pilot')}${decisionPlate('decide 1', b, decisionStats(terms[s.stage].split(' · ')), G.X.legacy.effect(s, s.stage, 1), 'crown')}</div>${s.stage === 0 ? `<div class="story-length"><span>${s.passage ? 'Full campaign · 24 guided episodes' : 'Short story · 7 chapters'}</span>${button('length', s.passage ? 'Play short story' : 'Play full campaign', 'link')}</div>` : ''}` : `<div class="inset">${choice ? rb : ra}${G.X.legacy.effect(s, s.stage, choice)}</div>${G.X.legacy.muster(s)}${nextAction}`}
    ${history ? '<details><summary>Your decisions</summary>' + history + '</details>' : ''}`,
      'storyframe'
    )
  }
  const lessons = [
    [
      'Fill the hold with rum',
      'Twenty-four empty spaces aboard the Sea Wren. Buy Jamaican rum at the Market — four casks claim the pilot’s chart, and twenty more pay off big at Havana’s festival.',
      'cargo 2',
      'Buy rum',
    ],
    [
      'Set sail for Havana',
      'Plot a Cautious course to Havana. Five days at sea, zero pirates, and we land before the festival ends.',
      'dest 1',
      'Plot course',
    ],
    [
      'Cash in & hire Amara',
      'Hand four casks to the pilot, sell the remaining rum for a small fortune, then hire Amara in Crew to shave a day off every crossing.',
      'quests',
      'Review the quest',
    ],
    [
      'Hear word on the quay',
      'Now your purse is full, step into The Salted Gull for harbour rumours and compare ports before choosing your own cargo.',
      'tavern',
      'Hear rumours',
    ],
    [
      'Sail your own cargo',
      'Compare Nassau’s arrival bids, load a profitable hold and meet Amara’s old teacher in the Bahamas.',
      'compare 2',
      'Plan for Nassau',
    ],
    [
      'Trouble off Santo Domingo',
      'The Shrike waits outside Santo Domingo. Patch the hull first, Brace against heavy broadsides, then unleash Surge to strike every enemy ship.',
      'dest 3',
      'Check the route',
    ],
    [
      'A ship worth keeping',
      'Visit the Shipyard to repair battle scars and refit your flagship with cargo racks, oak sheathing or fast canvas.',
      'outfit',
      'Refit your ship',
    ],
    [
      'A trusted crew',
      'Hire a second officer in Crew. Kit repairs hull on arrival, Tomás sharpens bids and forecasts, and Elias strengthens every broadside.',
      'crew',
      'Meet the crew',
    ],
    [
      'Expanding the fleet',
      'When you can spare 1,100 gold, buy a second hull at the Shipyard — ready to sail with you or earn coin on its own.',
      'yard',
      'Visit the shipyard',
    ],
    [
      'Captain of captains',
      'Put a spare ship on a Trade route in Fleet. Your hired captain buys, sails and earns gold while you chase the chart.',
      'fleet',
      'Set up a route',
    ],
  ]
  function learn() {
    const w = s.world
    if (!w.mentor || tutorial.step()) return
    const milestones = [
      s.cargo[2] >= 4 || s.stage > 0,
      s.port === 1 || s.stage > 0,
      (s.stage >= 1 && G.has(s, 0) && (!s.cargo[2] || s.port !== 1)) || s.stage >= 2,
      (w.heard && w.planned) || s.stage >= 2,
      s.stage >= 2,
      s.stage >= 3 || (s.stage === 2 && s.bossWin),
      w.improved,
      s.staff.length >= 2,
      s.ships.length >= 2,
      s.stats.routes,
    ]
    while (w.training < 10 && milestones[w.training]) w.training++
  }
  function lesson() {
    const w = s.world
    if (!w.mentor || w.training >= 10) return null
    const l = lessons[w.training]
    if (s.stage === 0 && s.cargo[2] < 4) {
      const missing = 4 - s.cargo[2]
      if (G.free(s) < missing)
        return [
          lessons[0][0],
          'Sell a few other crates to make room for four casks of rum.',
          'market',
          'Make room',
        ]
      if (s.gold < E.lot(s, 2, missing, true).value)
        return [
          lessons[0][0],
          'Work a day at the tavern or sell spare cargo to pay for the missing rum.',
          'tavern',
          'Visit the tavern',
        ]
      return [
        lessons[0][0],
        s.port === 1
          ? 'Buy ' +
            plural(missing, 'cask') +
            ' of rum right here in Havana and hand it over to the pilot.'
          : lessons[0][1],
        'cargo 2',
        'Buy rum',
      ]
    }
    if (w.training >= 1 && s.stage === 0 && s.port !== 1)
      return [
        lessons[1][0],
        'The pilot is waiting in Havana. Bring at least four rum to claim the chart.',
        'dest 1',
        s.port === 0 ? 'Plot course' : 'Return to Havana',
      ]
    if (w.training >= 2 && s.stage === 0 && s.port === 1 && s.cargo[2] >= 4)
      return [
        lessons[2][0],
        'The Havana pilot is waiting — claim your reward in Quests before selling the rest.',
        'quests',
        'Claim reward',
      ]
    if (w.training === 2 && s.stage >= 1) {
      if (s.port === 1 && s.cargo[2]) {
        const bid = G.quote(s, 2, 1).sell
        return [
          'Sell your remaining rum',
          `${plural(s.cargo[2], 'cask')} left while Havana pays ${bid} gold each. Open Market and empty the hold.`,
          'cargo 2',
          'Sell your rum',
        ]
      }
      if (!G.has(s, 0))
        return [
          'Hire your navigator',
          'Put Amara at the chart table for 360 gold — she cuts a full day off every crossing.',
          'crew',
          'Hire Amara',
        ]
    }
    if (w.training === 3 && w.heard && !w.planned)
      return [
        'Compare ports',
        'Now open the Trade Planner to see what Nassau pays on arrival before you load cargo.',
        'compare 2',
        'Compare Nassau',
      ]
    if (w.training === 5 && s.hp < 85)
      return [
        l[0],
        'Patch the hull before facing the Shrike. Work a day at the docks if you need gold.',
        'supply',
        'Supplies',
      ]
    if (w.training === 5 && s.port === 3)
      return [
        l[0],
        'Sail out to Nassau for timber, then come back to Santo Domingo to face the Shrike.',
        'dest 2',
        'Plot course',
      ]
    if (w.training === 9 && s.ships.some((b) => b.route))
      return [
        l[0],
        'Your captain is already underway. Wait 3 days in Fleet or make a crossing to see your first payout.',
        'fleet',
        'Review captains',
      ]
    return l
  }
  function challengeHint(kind) {
    switch (kind) {
      case 'markets':
        return 'Check the arrival bid against your purchase price. Try bringing a local export to a port that imports it. Each port counts once.'
      case 'goods':
        return 'Try a mixed hold. Two small profitable sales of different goods can both count at the same stop.'
      case 'imports':
        return (
          'Look for ports still missing from your list. ' +
          ports
            .map((v, i) => (s.passage.marks.includes(i) ? '' : port(i) + ' buys ' + good(v[5])))
            .filter(Boolean)
            .join(' · ')
        )
      case 'refined':
        return 'Withdraw finished crates from a workshop warehouse. Split a batch between buyers in different ports. Keep one for the collector if you can.'
      case 'contracts':
        return 'Check the contract board in Quests before buying. Take the cargo to the named port and claim payment before selling any surplus.'
      case 'jobs':
        return 'Buy a round at the tavern. A chartmaker needs no cargo space. Take a side job and dock by the deadline.'
      case 'safe':
        return 'Select Cautious on the chart. Allow two extra days of provisions. Try a different destination each time.'
      case 'quick':
        return 'Look for short direct passages. Check the forecast before leaving. Amara and fast canvas can each save a day.'
      case 'sound':
        return 'Repair before departure. Choose a fair forecast or take Kit along to restore hull on arrival.'
      case 'routes':
        return 'Assign a spare ship to a Trade route in Fleet. Sail your own cargo or wait three days. Compare the captain’s returns before changing orders.'
      case 'stored':
        return 'Buy goods and deposit them in a port warehouse. Plantations fill shelves each day. Workshops draw from the same stock.'
      case 'warehouse':
        return 'Visit a port without a warehouse and buy one under Port business.'
      case 'lanes':
        return 'Buy a spare hull for each destination. In Fleet, recall captains who share a destination and give them different orders.'
      case 'made':
        return 'Check the recipe in Workshops. Deposit ingredients in the same port and clear space on the shelves. Each working day produces another crate.'
      case 'sites':
        return 'Buy a round at the tavern and ferry a chartmaker. Each pair of fragments reveals a new site.'
      case 'explore':
        return 'Choose an unlocked expedition with at least 70 gold and four provisions in reserve.'
      case 'hunts':
        return 'Track a bounty and sail to the marked port. Repair first. If you lose, sail out and return to try again.'
      case 'cargo':
        return 'Choose the order of the stops. Look for a local export that the next port needs. Bring several orders in one hold to save a return trip.'
    }
  }
  function debrief(kind, value) {
    const p = s.passage
    switch (kind) {
      case 'cargo':
        return (
          'Your deliveries brought in ' +
          money(P.current(p).orders.reduce((sum, [to, i]) => sum + p.loads[to] * goods[i][1] * 2, 0)) +
          '. Every crate on the list is accounted for.'
        )
      case 'routes':
        return (
          'While you held the helm, your captains paid you ' + money(s.stats.profit - p.income) + '.'
        )
      case 'markets':
      case 'goods':
      case 'imports':
        return '“Keep those buyers in mind. Now you know where to take the next load.”'
      case 'stored':
        return value + ' goods ashore, without taking a single place in your hold.'
      case 'farm':
        return 'Your workers will restock the warehouse while you’re away. Leave room for the harvest.'
      case 'house':
        return 'You now pay no local customs at ' + plural(value, 'trading house') + '.'
      case 'crew':
        return 'The longer these officers sail together, the more valuable their service becomes.'
      case 'made':
        return (
          'You turned raw goods into ' +
          plural(value, 'crate') +
          ' of finished cargo. Compare the collector’s bid before you sell.'
        )
      case 'hunts':
        return 'Alongside the bounty money, you brought back salvage to spend on your fleet.'
      case 'navigator':
        return 'Amara can already see a shorter way through the reef. Check the new crossing times on your chart.'
      case 'safe':
        return 'The extra provisions bought you quieter waters. Next, try beating the clock.'
      case 'contracts':
        return 'The freight office stamps your slip. The next buyer will take you at your word.'
      case 'jobs':
        return 'Word spreads along the waterfront. You’re a captain who keeps a promise.'
      case 'ships':
        return (
          'Your fleet now has ' +
          plural(value, 'ship') +
          ' in service. Keep them close for cargo space or send them out to earn their keep.'
        )
      case 'lanes':
        return (
          'Your captains now reach ' +
          plural(value, 'destination') +
          '. A bad price in one harbour needn’t spoil every run.'
        )
      case 'sites':
        return 'The gaps in the chart have names now. Your expedition desk can arrange a landing.'
      case 'explore':
        return 'Your crew bring back salvage and a relic. Keep the relic for the master atelier.'
      case 'fit':
        return 'The yard strikes your name from the waiting list. The fitting stays with the ship even if you change flagships.'
      case 'warehouse':
        return 'Your warehouse keeps stock safe from storms. You can leave a load until prices recover.'
      case 'sound':
        return 'Your flagship came in ready for another crossing. That saves time at the yard.'
      case 'refined':
        return (
          'The guild has buyers in ' + plural(value, 'port') + '. The next batch already has a market.'
        )
    }
  }
  function historyBook(count) {
    if (!count) return ''
    return (
      '<details><summary>Voyage journal · ' +
      count +
      ' complete</summary>' +
      items(P.episodes.slice(0, count), ([name, , , ending], i) =>
        Cast.line(Cast.episodes[i], '<p><b>' + name + '</b><br>' + ending + '</p>', 'cast-small')
      ) +
      '</details>'
    )
  }
  function journal() {
    if (!P.active(s)) return quests()
    if (s.world.decisions.length <= s.stage) return tale()
    const p = s.passage,
      phase = p.step % 3,
      [title, scene, tip, result] = P.episode(p)
    const { kind, orders, qty } = P.current(p)
    const [label, act, link] = P.goals[kind]
    const { value, total, done, sealed } = P.progress(s)
    const alt = G.X.legacy.alternative(s)
    const job =
      alt && !done
        ? '<div class="inset"><h3>Another way · ' +
          alt.name +
          '</h3><p>' +
          alt.detail +
          '</p><small>Earn Amara’s seal in place of this task. Six seals rally the ports on your last run.</small>' +
          button('sealbrief ' + p.step, alt.label, '', !alt.ready) +
          '</div>'
        : ''
    const marks = p.marks.map((i) => (kind === 'goods' ? goods[i][0] : port(i)))
    const stops =
      orders && !sealed
        ? items(orders, ([to, i]) => {
            const remaining = qty - p.loads[to],
              n = Math.min(remaining, s.cargo[i])
            return row(
              '<b>' + port(to) + '</b><br>' + p.loads[to] + ' / ' + qty + ' ' + good(i),
              !remaining
                ? '✓'
                : to !== s.port
                  ? button('dest ' + to, 'Sail')
                  : n
                    ? button('consign', 'Deliver ' + n + ' · ' + money(n * goods[i][1] * 2), 'gold')
                    : button('cargo ' + i, 'Buy')
            )
          })
        : ''
    const help =
      (phase === 0
        ? tip +
          (kind === 'imports'
            ? ' Here in ' + port(s.port) + ', buyers want ' + good(ports[s.port][5]) + '.'
            : '')
        : (challengeHint(kind) ?? tip)) +
      (orders ? ' Deliver here for twice the base price. Each stop accepts partial loads.' : '')
    const details =
      phase === 0 && s.world.mentor
        ? '<p>' + help + '</p>'
        : '<details><summary>Ask Amara for a hint</summary><p>' + help + '</p></details>'
    return frame(
      'The Free Sea',
      status() +
        '<div class="person intro">' +
        Cast.portrait(Cast.episodes[Math.floor(p.step / 3)]) +
        '<div><small>Episode ' +
        (Math.floor(p.step / 3) + 1) +
        ' of ' +
        P.episodes.length +
        ' · ' +
        ['With Amara', 'Try it yourself', 'Your command'][phase] +
        '</small><h3>' +
        title +
        '</h3></div></div>' +
        (phase === 0 ? '<p>' + scene + '</p>' : '') +
        '<div class="inset"><strong>' +
        (sealed ? alt.name + ' · Amara’s seal' : label + ' · ' + value + ' / ' + total) +
        '</strong>' +
        (marks.length ? '<p>' + marks.join(' · ') + '</p>' : '') +
        (p.margin
          ? '<p>Profitable sales earned ' +
            money(p.margin) +
            ' above cargo cost, before voyage expenses.</p>'
          : '') +
        stops +
        '</div>' +
        job +
        (done
          ? '<p>' +
            (phase === 2
              ? result
              : sealed
                ? 'Amara closes her ledger. “We can leave the rest to them.”'
                : debrief(kind, value)) +
            '</p>' +
            actions([
              'nextbrief',
              phase === 2 ? 'Collect ' + money(200 * s.stage) : 'Next challenge',
              'gold',
            ])
          : details +
            actions(
              [act, link, 'gold'],
              ...(kind === 'refined'
                ? [
                    ['workshops', 'Workshops'],
                    ['market', 'Market'],
                  ]
                : []),
              ...(kind === 'imports' ? [['tavern', 'Rumours']] : []),
              ...(kind === 'lanes' ? [['yard', 'Shipyard']] : [])
            )) +
        historyBook(Math.floor(p.step / 3))
    )
  }
  function goal() {
    if (s.seas?.unrest)
      return ['Mutiny on deck', 'Hear your crew before sailing', 'bonds', 'Settle dispute']
    const w = s.world
    if (w.mode === 'story' && s.stage < 7 && w.decisions[s.stage] == null)
      return ['The Free Sea', chapters[s.stage][1], 'tale', 'Read chapter']
    if (campaignReady() || jobReady())
      return ['Ready to collect', 'Your reward awaits', 'quests', 'Collect']
    if (P.active(s)) {
      const { value, total, done, sealed } = P.progress(s)
      return [
        P.episode(s.passage)[0] + (sealed ? ' · Sealed' : ' · ' + value + '/' + total),
        done ? 'Report to Amara' : P.goals[P.current(s.passage).kind][0],
        'brief',
        'Journal',
      ]
    }
    if (s.passage && s.stage > 0 && s.stage < 7)
      return ['The Free Sea', story[s.stage][2], 'quests', 'Details']

    const help = s.passage && s.stage === 7 ? null : lesson()
    if (help) return ['Amara · Lesson ' + (w.training + 1) + ' of 10', help[0], 'advice', 'Ask Amara']
    if (!s.passage && w.mentor && w.training === 10)
      return ['Lessons complete', 'You have the helm', 'coach', 'Finish']
    if (s.admiralty.to !== null)
      return ['Bounty · ' + F.hunt(s).name, 'Hunt off ' + port(s.admiralty.to), 'hunts', 'Bounty board']
    if (w.job) return ['Special delivery', port(w.job.to) + ' by day ' + w.job.end, 'jobs', 'Details']
    if (w.mode !== 'free' && s.stage < 7) return ['The Free Sea', story[s.stage][2], 'quests', 'Details']
    if (s.job) return ['Freight contract', port(s.job.to) + ' by day ' + s.job.end, 'quests', 'Details']
    if (s.seas?.rivals.some((r) => r.status === 'captive'))
      return ['Prisoner aboard', 'Decide a captain’s fate', 'nemeses', 'Rivals']
    if (s.seas?.war)
      return [
        'War · day ' + s.seas.war.end + ' deadline',
        'Siege of ' + port(s.seas.war.blocked),
        'colours',
        'View orders',
      ]
    if (s.passage && s.stage === 7)
      return ['The Free Sea · Complete', 'Read your voyage journal', 'tale', 'Ending']
    if (w.mode === 'free' && !s.stats.voyages)
      return ['Free play · Port Royal', 'Buy cheap rum or hear harbour leads', 'market', 'Market']
    return ['Open waters', 'Find a profitable voyage', 'tavern', 'Rumours']
  }
  function objective() {
    if (tutorial.step() || (tutorial.fresh() && !s.dismissedLesson) || s.world.event != null) return ''
    const [sub, title, act, label] = goal()
    return `<aside class="objective">${button(act, `${s.world.mentor || act === 'tale' ? face(3) : art(act === 'tavern' ? 10 : 6)}<span><small>${sub}</small><strong>${title}</strong><em>${label} ›</em></span>`)}</aside>`
  }
  function advice() {
    if (s.passage && s.stage > 0)
      return frame(
        'Voyage journal',
        '<h3>The Free Sea</h3><p>Three steps to every lead — first we sail it together, then I leave the helm to you.</p>' +
          actions(
            P.active(s) ? ['brief', 'Current episode', 'gold'] : ['quests', 'Current chapter', 'gold']
          ) +
          historyBook(Math.floor(s.passage.step / 3))
      )

    const help = lesson()
    return frame(
      'Amara’s lessons',
      `<div class="person">${face(3)}<div><small>${Math.min(s.world.training + 1, 10)} of 10</small><h3>${help?.[0] || (s.world.training === 10 ? 'You have the helm' : 'Your first ten lessons')}</h3></div></div>
      <p>${help?.[1] || (s.world.training === 10 ? 'You have traded, fought, refitted your ship and put a captain to work. Your company can grow while you follow the chart.' : 'Read any lesson below or enable Amara’s guidance to see one objective at a time.')}</p>
      ${help ? actions([help[2], help[3], 'gold'], ['coach', 'Pause lessons']) : actions(s.world.mode === 'free' || s.world.training === 10 ? ['close', 'Continue', 'gold'] : ['coach', 'Enable lessons', 'gold'])}
      <details><summary>Voyage syllabus</summary>${items(lessons, ([title, desc], i) => `<p><b>${i < s.world.training ? '✓ ' : ''}${title}</b><br>${desc}</p>`)}</details>`
    )
  }
  function rumourList(all = false) {
    const notes = s.world.rumours
    if (!notes.length) return '<p>Ask around at the tavern to record your first leads.</p>'
    const curated =
      !all &&
      s.world.mode === 'story' &&
      s.world.mentor &&
      s.stats.voyages < 2 &&
      s.world.round !== s.day
    const today = all ? notes : notes.filter((r) => r.day === s.day)
    const featured = G.news(s).p
    const shown = curated
      ? [...today.filter((r) => (s.stage === 0 && r.p === 1) || r.p === featured), ...today]
          .filter((r, idx, arr) => arr.indexOf(r) === idx)
          .slice(0, 3)
      : today
    return (
      items(shown, (r) => {
        const expired = r.end < s.day
        const confirmed = ['Informant', 'Dockmaster', 'Merchant', 'Courier', 'Pilot'].includes(r.source)
        return `<div class="row lead"><div>${Cast.portrait(Cast.source(r), 'cast-tiny')}<small>${r.source} · ${expired ? 'Expired' : confirmed ? 'Confirmed' : 'Word of mouth'} · ${r.day === s.day ? 'Today' : plural(s.day - r.day, 'day') + ' ago'} · until day ${r.end}</small>${r.text}</div>
      ${r.p === s.port || expired ? '' : button('compare ' + r.p, 'Compare')}</div>`
      }) +
      (curated && today.length > shown.length
        ? '<small>Showing the three sharpest leads today. More dockside chatter unlocks as you sail further.</small>'
        : '')
    )
  }
  function songs() {
    const choice = (i) =>
      `<button data-do="song ${i}" aria-pressed="${music.selection === i}">${music.labels[i]}</button>`
    return `<section class="songs">
    <strong data-now-playing>${sound && music.volume ? 'Playing' : 'Music off'} · ${music.track.dataset.title}</strong>
    <small data-artist>${music.track.dataset.artist || 'Caribbean Trader original score'}</small>
    <div class="song-list">${[0, 7, 1, 2, 4, 5, 6, 3].map(choice).join('')}</div>
    <small>Tap a selected playlist to skip ahead. Your tune returns after storms, battles and story scenes.</small>
    ${!sound || !music.volume ? '<small>Music is muted. Check the speaker and music volume in the game menu.</small>' : ''}</section>`
  }
  function tavern() {
    const w = s.world
    const ev = newsLead()
    const tavernLinks = [
      ['crew', 'Hire crew'],
      ...(unlocked('jobs') ? [['jobs', 'Side jobs']] : []),
      ['songbook', 'Sea songs'],
      ['work', 'Work a day'],
      ...(unlocked('salon') ? [['salon', 'Tavern games']] : []),
    ]
    return frame(
      'The Salted Gull',
      `${status()}
      ${W.owned(s, 4) ? '<small>Your tavern · 10 gold daily and 6 morale on arrival</small>' : ''}
      <div class="person">${face(5)}<div><small>Word on the quay</small><h3>${ev[0]}</h3>${ev[1]}</div>${button('compare ' + ev[2], 'Plan trade', 'gold')}</div>
      ${actions(...tavernLinks)}
    ${s.seas ? actions(['bonds', 'Companions'], ['nemeses', 'Rival captains']) : ''}
    ${W.owned(s, 5) ? button('companynight', 'The Velvet Room', 'gold') : ''}${Island.chase()}
      <h3>Tavern rumours</h3>
      ${row('Buy a round for a private tip and +3 morale.', button('drink', w.round === s.day ? 'Round bought' : '12 gold', '', w.round === s.day || s.gold < 12))}
      ${w.round === s.day || W.owned(s, 3) ? button('jobs', 'Speak to the stranger', 'gold') : ''}
      ${rumourList()}<p>Work a day for 35 gold, two provisions and six hull. Rumours are saved in your logbook.</p>`
    )
  }
  function newsLead() {
    const ev = G.news(s)
    const p =
      ev.p !== s.port && s.day + G.plan(s, ev.p).days <= ev.end
        ? ev.p
        : ports
            .map((_, i) => i)
            .filter((i) => i !== s.port)
            .sort((a, b) => W.compare(s, b).rows[0].net - W.compare(s, a).rows[0].net)[0]
    const i = p === ev.p ? ev.item : ports[p][5]
    return [
      port(p) + ' wants ' + good(i),
      '“' +
        (p === ev.p
          ? ev.reason + ' is driving prices up until day ' + ev.end + '.'
          : 'The merchants are paying ' +
            G.quote(s, i, p).sell +
            ' gold today. Check the price when you get there.') +
        '”',
      p,
    ]
  }
  function jobs() {
    const w = s.world,
      j = w.job
    const deal = W.fence(s)
    const contacts = { letter: 'chartmaker', silks: 'smuggler', race: 'Marlin skipper' }
    const titles = { letter: 'The chartmaker', silks: 'Black market silk', race: 'Beat the Marlin Line' }
    const letter = w.rumours.find((r) => r.source === 'Stranger' && r.day === s.day)
    return frame(
      'Side jobs',
      status() +
        (j
          ? `${Cast.line(contacts[j.kind], '<h3>' + titles[j.kind] + '</h3>')}<p>Reach ${port(j.to)} by day ${j.end}${j.kind === 'race' ? ' with three ' + good(j.i) : ''}. Payment on arrival · ${money(j.pay)}.</p>
       ${actions(j.to === s.port ? ['market', 'Get cargo'] : ['dest ' + j.to, 'Plot course', 'gold'], ['dropjob', 'Abandon job'])}`
          : `${letter ? row(Cast.line(contacts.letter, 'Ferry the chartmaker to ' + port(letter.p) + ' in eight days. Earn 175 gold and a chart fragment.', 'cast-small'), button('job letter', 'Accept')) : '<p>Buy a round at the tavern to meet a stranger.</p>'}
       ${row(Cast.line(contacts.silks, 'Smuggle a sealed case of silk to ' + port((s.port + 3) % 7) + ' in eight days. Earn ' + money(w.career === 4 ? 660 : 480) + ', gain 3 wanted levels and lose 2 standing.', 'cast-small'), button('job silks', 'Smuggle'))}
       ${G.X.firms.owns(s, 0) ? '' : row(Cast.line(contacts.race, 'Race to ' + port((s.port + 2) % 7) + ' with 3 ' + good(ports[s.port][4]) + ' by day ' + (s.day + G.plan(s, (s.port + 2) % 7).days) + ' for 340 gold.', 'cast-small'), button('job race', 'Race'))}`) +
        `<details><summary>Black market · ${goods[deal.i][0]}</summary><p>A broker pays 40% over the local bid, up to five units per sale. Gain 3 wanted levels and lose 2 standing each time.</p>${button('fence', deal.qty ? 'Sell ' + deal.qty + ' for ' + money(deal.pay) : 'None aboard', '', !deal.qty)}</details>`,
      '',
      'tavern'
    )
  }
  function planner() {
    const { t, rows: all } = W.compare(s, target, mode)
    const rows = all.filter((r) => Guild.list().includes(r.i))
    const ev = G.news(s)
    const best = rows.find((r) => r.net > 0 && r.qty)
    const uncertainty = Math.round(100 * Math.max(...rows.map((r) => r.spread)))
    const resale = all.filter((r) => s.cargo[r.i])
    return frame(
      'Trade planner',
      `${status()}
      <div class="destinations">${items(ports, ([name], i) => (i === s.port ? '' : button('compare ' + i, name, target === i ? 'active' : '')))}</div>
      <div class="summary"><h3>${port(target)} · Day ${s.day + t.days}</h3>
      <div class="modes">${button('method trade', 'Direct', mode === 'trade' ? 'active' : '')}${button('method safe', 'Cautious', mode === 'safe' ? 'active' : '')}</div></div>
      <p>${weather[t.w][0]} · ${plural(t.days, 'day')} · ${t.risk}% current risk · ${t.food} provisions${t.provisions || t.wages || rows[0].rate ? '<br>Restock ' + money(t.provisions) + ' · Wages ' + money(t.wages) + ' · ' + rows[0].rate + '% arrival customs' : ''}</p>
      ${ev.p === target && s.day + t.days > ev.end ? '<p class="negative">The current price surge ends before you arrive.</p>' : ''}
      ${Guild.tabs()}<div class="price-table"><div><span>Goods</span><span>Avg buy</span><span>Avg bid</span><span>Gain/unit</span><span>Load</span></div>
      ${items(
        rows,
        (
          r
        ) => `<div><b>${goods[r.i][0]}${r.i >= 6 && G.D.recipes[r.i - 6][2] === target ? ' ★' : ''}</b><span>${W.embargo(s, s.port, r.i) ? 'Banned' : r.buy}</span><span>${r.bid === null ? 'Banned' : (r.exact ? '' : '≈') + r.bid}${r.source ? '<small class="bid-source">' + r.source + '</small>' : ''}</span>
      <span class="${r.margin > 0 ? 'positive' : 'negative'}">${r.margin == null ? '—' : signed(r.margin)}</span>${button('cargo ' + r.i, r.qty ? 'Buy ' + r.qty : 'View', 'link')}</div>`
      )}</div>
      ${best ? `<p class="positive">A load of ${best.qty} ${good(best.i)} could earn ${money(best.net)} after costs.</p>` : !resale.length && rows.some((r) => r.qty) ? '<p class="negative">No single load covers this crossing. Mix goods or try another port.</p>' : ''}
      ${items(resale, (r) => `<p>${s.cargo[r.i]} ${good(r.i)} aboard · ${r.bid === null ? 'embargo on arrival' : (r.exact ? '' : '≈') + signed(r.resale - s.cost[r.i]) + ' gold after customs, before voyage costs'}</p>`)}
      <small>${unlocked('company') ? (uncertainty ? '≈ Estimated bid (±' + uncertainty + '%). ' : '') + 'Fresh trade rumours cover one good. An informant covers their port and an active cartographer covers all ports. Tomás narrows the range. Loads stop when extra units lose money and leave departure costs aside.' : (uncertainty ? '≈ Estimated arrival bid (±' + uncertainty + '%). Fresh tavern rumours firm up a good’s bid. ' : 'Confirmed by your tavern lead. ') + 'Suggested loads leave departure costs aside.'}</small>
      ${actions(['chart', 'Review voyage', 'gold'], ['tavern', 'More rumours'])}`,
      'wide'
    )
  }

  function specialists() {
    return frame(
      'Hire specialists',
      status() +
        `<p>Pay once. Duties run automatically as time passes. Pause or resume each job free of charge.</p>
    ${items(C.staff, ([key, name, role, cost, desc], i) => {
      const hired = C.hired(s, key),
        on = C.active(s, key)
      return `<div class="specialist">
        <i class="portrait" aria-hidden="true" style="background-position:${(i % 3) * 50}% ${Math.floor(i / 3) * 50}%"></i>
        <div><small>${name}${hired ? (on ? ' · On duty' : ' · Paused') : ''}</small><h3>${role}</h3></div>
        ${button('duty ' + i, hired ? (on ? 'Pause' : key === 'sales' ? 'Start sales' : 'Resume') : 'Hire · ' + money(cost), on ? '' : 'gold', !hired && s.gold < cost)}
        <p>${desc}</p></div>`
    })}
    <div class="actions">${button('crew', 'Officers')}${button('company', 'Company')}</div>`,
      '',
      'crew'
    )
  }
  function charter() {
    const c = s.company
    return frame(
      c.name ? 'Company charter' : 'Found a company',
      status() +
        `<p>Register here for 600 gold. Earn 5 gold a day for your home port and every other port where you own property. Your rate rises to 8, 12 and 18 gold at three, five and seven ports. An informant alone does not count.</p>
    <div class="charter"><label>Company name<input id="company-name" value="${c.name || 'Sea Wren Trading Co.'}" maxlength="30"></label>
    ${button('register', c.name ? 'Rename for free' : 'Register · 600 gold', 'gold', !c.name && s.gold < 600)}</div>
    <h3>${c.name ? 'Home port · ' + port(c.home) : 'Proposed home · ' + port(s.port)}</h3>
    <small>${c.name ? 'Established on day ' + c.founded + '. Your home port is permanent.' : 'Choose your home port carefully. It cannot be changed.'}</small>`,
      '',
      'company'
    )
  }
  function company() {
    const w = s.world,
      a = W.state(s.day, s),
      region = C.territory(s)
    return frame(
      'Your company',
      `${status()}
    ${s.company.name ? `<div class="inset"><h3>${s.company.name}</h3><strong>${region.title} · ${region.n}/7 ports</strong><br>Based in ${port(s.company.home)} · ${region.rate} gold per port daily${region.next ? ' · Next rank at ' + region.next + ' ports' : ''}</div>` : '<p>Found a trading company to collect a daily dividend from every port with property.</p>'}
    <div class="actions">${button('charter', s.company.name ? 'Charter' : 'Found a company', 'gold')}${button('branch', 'Port business')}${button('specialists', 'Specialists')}</div>
    <div class="person">${Cast.portrait(Cast.governor(s, s.port))}<div><small>${Trader.L.banner(s, s.port)} · Local standing ${signed(w.standing[s.port])}</small><h3>${W.careers[w.career]?.[0] || 'Independent'}</h3>${W.careers[w.career]?.[1] || 'Pick a career to earn a bonus.'}</div>${button('careers', 'Career')}</div>
    ${Guild.notices()}
    ${actions(['storage', 'Warehouse'], ['survey', 'Expeditions'], ['jobs', 'Side jobs'])}
    ${actions(['workshops', 'Workshops'], ['rivalry', 'Harbour charters'])}<h3>Trading report</h3>
    ${row('Fixed daily income', money(ports.reduce((n, _, p) => n + C.rent(s, p), 0)))}
    ${row('Island earnings to date', money(w.officeGold))}
    ${row('Trading captains', money(s.stats.profit))}
    ${row('Purser sales', money(s.company.sales))}
    ${row('Bank interest', money(s.company.interest))}
    ${s.empire ? row(G.X.firms.owns(s, 0) ? 'Marlin Line · Acquired' : 'Rival companies', button('xfirms', 'Trade houses')) : `<p>The Marlin Line has made ${money(w.rivalGold)}. ${G.D.blocked(s, a.rival) ? 'You control the market for' : 'Marlin is buying up'} ${good(ports[a.rival][4])} in ${port(a.rival)}.</p>`}
    <h3>Flags and favours</h3>
    ${s.seas ? button('colours', 'War & governors') : ''}
    <p>${s.seas ? (a.war ? W.guild[s.seas.war.attack] + ' blockades ' + port(a.blocked) + ' through day ' + a.end + '. Embargo on ' + good(a.ban) + '.' : 'A truce holds across the islands.') : a.war ? 'The Crown and Spanish Council are at war. A blockade at ' + port(a.blocked) + ' adds 30% risk and bans ' + good(a.ban) + ' through day ' + a.end + '.' : 'The Crown and Spanish Council are at peace. The Free Ports remain neutral.'}</p>
    ${items(W.guild, (g, i) => row(g, signed(W.influence(s, i))))}
    <small>Honour contracts to improve standing. At +5 local standing you get better bids. At −4 with a faction, encounters rise by 12 percentage points in its ports.</small>`,
      '',
      'fleet'
    )
  }
  function careers() {
    return frame(
      'Choose a career',
      `<p>Change course freely in port. One bonus applies at a time.</p>
      ${items(W.careers, ([name, text], i) => row('<b>' + name + '</b><br>' + text, button('career ' + i, i === s.world.career ? 'Current' : 'Choose', '', i === s.world.career)))}`,
      '',
      'company'
    )
  }
  function branch() {
    return frame(
      'Port business',
      status() +
        `<h3>${port(s.port)} · ${money(C.rent(s, s.port))} daily</h3><p>Buy property here. All your islands keep earning while you sail, work or wait. Visit another port to buy there.</p>` +
        items(W.offices, ([name, cost, desc], i) =>
          row(
            '<b>' +
              name +
              '</b><br>' +
              desc +
              (i === 2 && !W.owned(s, 0) ? ' Buy a warehouse first.' : ''),
            W.owned(s, i)
              ? 'Operating'
              : button('build ' + i, money(cost), '', s.gold < cost || (i === 2 && !W.owned(s, 0)))
          )
        ) +
        '<div class="actions">' +
        button('workshops', 'Workshops') +
        button('rivalry', 'Harbour charters') +
        (W.owned(s, 5) ? button('companynight', 'The Velvet Room') : '') +
        '</div><h3>Across the islands</h3>' +
        items(s.world.branches, (b, p) =>
          row(
            port(p) +
              ' · ' +
              money(C.rent(s, p)) +
              '/day<br><small>' +
              (b.assets.map((i) => W.offices[i][0]).join(' · ') || 'No property') +
              '</small>',
            p === s.port ? 'Here' : button('dest ' + p, 'Sail')
          )
        ) +
        actions(['storage', 'Warehouse']),
      '',
      'company'
    )
  }
  function survey() {
    const w = s.world
    return frame(
      'Expeditions',
      status() +
        `${s.seas ? button('treasure', 'Treasure charts · ' + G.L.fragments(s) + ' pieces', 'gold') : ''}<p>${w.fragments} chart fragments · ${w.expeditions} expeditions</p><p>Find fragments at sea or ferry a chartmaker from the tavern. Each pair reveals another destination. Expeditions take three days, four provisions and 70 gold. Each recovers salvage and an expedition relic for the master atelier.</p>
    ${items(W.places, (name, i) => (w.found.includes(i) ? row('<b>' + name + '</b><br>' + ['Dive for pearls · 230 gold', 'Search the lost temple · 400 gold and 10 morale', 'Visit a pirate settlement · 660 gold and 2 wanted levels'][i], button('explore ' + i, 'Explore', '', s.food < 4 || s.gold < 70)) : row('Uncharted island ' + (i + 1), 2 * i + 2 + ' fragments')))}
    ${actions(['supply', 'Supplies'], ['tavern', 'Find the chartmaker'])}`,
      '',
      'company'
    )
  }
  function pennant(b) {
    return `<i class="colours colour-${b.colour || 0}" aria-label="${W.paints[b.colour || 0]} sails and flag">${icon('sailboat', 22)}</i>`
  }
  function outfit() {
    const b = s.ships.find((v) => v.id === shipId) || s.ships[0]
    return frame(
      'Ship’s papers',
      status() +
        `<div class="person">${Sea.sprite(b.type)}<div><h3>${pennant(b)} ${b.name}</h3>${W.capacity(b)} cargo · ${b.miles || 0} crossings · ${b.miles >= 10 ? 'Veteran · +3 convoy strength' : 'Veteran at 10 crossings'}</div></div>
      ${Sea.forge(b)}<div class="identity"><label>Ship name<input id="ship-name" maxlength="24" value="${b.name.replaceAll('"', '&quot;')}"></label><label>Sails and flag<select id="colour">${items(W.paints, (name, i) => `<option value="${i}" ${(b.colour || 0) === i ? 'selected' : ''}>${name}</option>`)}</select></label>${button('rename ' + b.id, 'Apply')}</div>
      ${b.route || b.duty ? '<p>Recall this ship to refit it.</p>' : ''}
      ${items(W.fittings, ([name, cost, desc], i) => row('<b>' + name + '</b><br>' + desc, W.gear(b, i) ? 'Fitted' : button('fit ' + i, money(cost), '', !!b.route || !!b.duty || s.gold < cost)))}
      ${repair()}`,
      '',
      'fleet'
    )
  }
  function orders() {
    return `<details><summary>Captain and cargo · ${W.captains[style][0]} · ${order < 0 ? 'Automatic' : goods[order][0]}</summary>
    <p>${W.captains[style][1]}</p><div class="actions">${items(W.captains, ([name], i) => button('style ' + i, name, i === style ? 'active' : ''))}</div>
    <small>Automatic chooses cargo on each leg. Fixed orders load the same good in both directions.</small>
    <div class="actions">${button('order -1', 'Automatic', order === -1 ? 'active' : '')}${items(G.goods, ([name], i) => button('order ' + i, name, i === order ? 'active' : ''))}</div></details>`
  }
  function incident() {
    const i = s.world.event,
      [title, desc, a, b] = W.events[i]
    const first = [s.food < 2, !G.free(s), false, s.hp <= 5, s.gold < 20, false, false, s.food < 3][i]
    const [headA, ...statsA] = a.split(' · ')
    const [headB, ...statsB] = b.split(' · ')
    return frame(
      'At sea',
      `${illustration(7)}${Cast.line(Cast.incidents[i], '<h3>' + title + '</h3>')}<p>${desc}</p>
      ${status()}<p>${s.food} provisions · ${s.hp}% hull · ${G.free(s)} free spaces</p>
      <div class="decisions">${decisionPlate('resolve 1', headA, decisionStats(statsA), '', 'pilot', first)}${decisionPlate('resolve 0', headB, decisionStats(statsB), '', 'compass', i === 6 && s.hp <= 6)}</div>`,
      'incident'
    )
  }
  function record() {
    return frame(
      'Rumour book',
      status() + actions(['tavern', 'Fresh reports']) + rumourList(true),
      '',
      'log'
    )
  }
  const views = {
    brief: journal,
    advice,
    company,
    charter,
    specialists,
    careers,
    branch,
    survey,
    tavern,
    record,
    planner,
    tale,
    incident,
    jobs,
    outfit,
    prologue: () =>
      frame('The Free Sea', Cinema.chapter(0, illustration(0)), 'storyframe picture-house', 'settings'),
    songbook: () => frame('The musicians', songs(), '', 'tavern'),
  }
  function open(view, i) {
    if (view === 'tavern') W.listen(s)
    if (view === 'outfit') shipId = Number.isInteger(i) ? i : s.ships[0].id
    if (view === 'route') {
      style = 0
      order = -1
    }
    if (view === 'planner') {
      if (target === s.port) target = (target + 1) % 7
      if (mode === 'raid') mode = 'trade'
      s.world.planned++
    }
  }
  function act(cmd, arg, i) {
    const w = s.world
    let next = screen,
      msg = ''
    switch (cmd) {
      case 'length':
        if (s.stage || w.decisions.length || w.mode !== 'story') return
        if (s.passage) delete s.passage
        else P.start(s)
        break
      case 'consign':
        if (P.deliver(s)) msg = s.log[0].msg
        break
      case 'sealbrief':
        if (G.X.legacy.seal(s, i)) msg = s.log[0].msg
        break
      case 'nextbrief':
        if (P.finish(s)) next = P.active(s) ? 'brief' : 'quests'
        break
      case 'story':
        P.start(s)
        w.mode = 'story'
        w.mentor = true
        s.dismissedLesson = true
        next = 'tale'
        break
      case 'free':
        w.mode = 'free'
        w.career = 0
        s.dismissedLesson = true
        next = ''
        msg = 'Port Royal is yours. Trade at the market, or pick a career in Company.'
        break
      case 'decide':
        if (!W.decide(s, i)) break
        G.log(s, chapters[s.stage][5 + i])
        break
      case 'coach':
        w.mentor = !w.mentor
        next = ''
        break
      case 'song':
        music.choose(i)
        break
      case 'method':
        mode = arg
        break
      case 'compare':
        target = i
        mode = 'trade'
        next = 'planner'
        open(next)
        break
      case 'cargo': {
        item = i
        const line = screen === 'planner' ? W.compare(s, target, mode).rows.find((v) => v.i === i) : null
        qty =
          line?.qty ||
          (screen === 'tale' && s.stage === 0 && i === 2
            ? G.limit(s, 2, true)
            : screen === 'advice' && s.stage === 0 && i === 2
              ? Math.max(1, 4 - s.cargo[2])
              : 1)
        next = 'market'
        break
      }
      case 'drink':
        if (W.listen(s, true)) msg = 'A stranger beckons from the corner.'
        break
      case 'resolve':
        if (W.resolve(s, i)) next = 'arrival'
        break
      case 'fence':
        if (W.offload(s)) msg = s.log[0].msg
        break
      case 'job':
        if (W.job(s, arg)) msg = 'Job accepted'
        break
      case 'dropjob':
        w.job = null
        break
      case 'explore':
        if (W.explore(s, i)) msg = s.log[0].msg
        break
      case 'deposit':
      case 'withdraw':
        msg = W.transfer(s, i, cmd === 'deposit') ? s.log[0].msg : 'No room for these goods.'
        break
      case 'career':
        w.career = i
        next = 'company'
        break
      case 'register':
        if (C.charter(s, panel.querySelector('#company-name').value)) {
          next = 'company'
          msg = s.log[0].msg
        } else msg = 'Choose a name without quotes, angle brackets or ampersands.'
        break
      case 'duty':
        if (C.duty(s, i)) msg = s.log[0].msg
        break
      case 'build':
        if (W.build(s, i)) msg = s.log[0].msg
        break
      case 'fit':
        if (W.refit(s, shipId, i)) msg = s.log[0].msg
        break
      case 'rename':
        msg = W.customise(
          s,
          i,
          panel.querySelector('#ship-name').value,
          Number(panel.querySelector('#colour').value)
        )
          ? 'Ship’s papers updated.'
          : 'Use a name without quotes, angle brackets or ampersands.'
        break
      case 'style':
        style = i
        break
      case 'order':
        order = i
        break
      case 'feast':
        if (s.gold >= 60 && w.morale < 100) {
          s.gold -= 60
          W.loyalty(s, 15)
        }
        break
      default:
        return null
    }
    return { next, msg }
  }
  return {
    views,
    open,
    act,
    learn,
    crewNotes,
    coaching,
    spotlight,
    unlocked,
    islands,
    objective,
    songs,
    orders,
    pennant,
    get style() {
      return style
    },
    get order() {
      return order
    },
  }
})()
