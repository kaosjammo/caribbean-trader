// Systems shared by the campaign and open sea. Reading a forecast never rolls dice.
function createWorld({
  D,
  E,
  ports,
  goods,
  hulls,
  log,
  forecast,
  news,
  quote,
  plan,
  free,
  has,
  hold,
  remove,
  limit,
  advance,
}) {
  const guild = ['Crown', 'Spanish Council', 'Free Ports']
  const flag = [0, 1, 2, 1, 1, 2, 1]
  const careers = [
    ['Merchant', 'Earn 2% more on personal market sales.'],
    ['Privateer', 'Collect 140 extra gold for defeating pirates.'],
    ['Pirate', 'Take 160 extra gold from merchant escorts.'],
    ['Explorer', 'Earn a 120 gold survey fee on each new island.'],
    ['Smuggler', 'Earn 180 extra gold per clandestine delivery.'],
    ['Magnate', 'Collect double trading house income.'],
  ]
  const fittings = [
    ['Cargo racks', 240, 'Carry 12 more units.'],
    ['Oak sheathing', 360, 'Absorb 3 damage on this ship. Storm protection stacks up to 9.'],
    ['Fast canvas', 480, 'Cut a day from passages led by this ship.'],
    ['Crew cabins', 220, 'Improve morale by 2 per voyage.'],
    ['Rescue launch', 440, 'One extra fleet repair per battle, up to three in total.'],
    ['Cargo crane', 600, 'Keep an extra 8% of the margin on captain runs.'],
    ['Lookout platform', 540, 'As flagship, reduce normal encounter risk by 10 percentage points.'],
    ['Diving bell', 780, 'As flagship, recover 2 salvage per expedition instead of 1.'],
  ]
  const offices = [
    ['Warehouse', 380, 'Store 120 goods in this port.'],
    ['Trading house', 1100, 'Earn 14 gold per day and pay no local customs.'],
    ['Plantation', 860, 'Send two local exports to your warehouse daily.'],
    ['Informant', 320, 'Get reliable estimates for this port, plus new leads in your logbook.'],
    ['Tavern', 760, 'Earn 10 gold daily and restore 6 morale when you dock here.'],
    ['Brothel', 1650, 'Earn 22 gold daily from the waterfront pleasure house.'],
    ['Seafront villas', 2450, 'Earn 32 gold daily in rent.'],
    ['Dry dock', 1850, 'Repair 30 hull on every convoy ship on arrival here.'],
  ]
  const paints = ['Crimson', 'Azure', 'Emerald', 'Amber']
  const captains = [
    ['Prudent', 'Half the chance of a failed run.'],
    ['Swift', 'Saves a day per leg.'],
    ['Persuasive', 'Keeps 10 percentage points more of the trading margin for you.'],
  ]
  const places = ['Glass Cay', 'The Lantern Steps', 'Wreckers’ Haven']
  const events = [
    [
      'A boat adrift',
      'Two sailors wave a red coat from a waterlogged dinghy. They know a path through the reefs.',
      'Take them aboard · 2 supplies',
      'Mark their position',
    ],
    [
      'The floating orchard',
      'A cargo of sealed coffee chests floats past. The mark on each lid belongs to a local family.',
      'Keep up to 6 coffee',
      'Return the chests · goodwill',
    ],
    [
      'A message in green glass',
      'A note names a shoal and promises another piece of an old chart. The tide is already turning.',
      'Search for a day',
      'Sell the clue · 65 gold',
    ],
    [
      'The silent cutter',
      'An abandoned cutter drifts under a torn pennant. Kit spots a chart case hanging from the rail.',
      'Salvage the chart · 5 hull',
      'Take 4 supplies',
    ],
    [
      'A passing trader',
      'A coastal trader offers provisions at half the usual price, or news from the next harbour.',
      'Buy 10 supplies · 20 gold',
      'Exchange rumours',
    ],
    [
      'Under a black pennant',
      'A rival offers hush money to keep a pirate anchorage off your charts.',
      'Chart the anchorage',
      'Take 140 gold · lose goodwill',
    ],
    [
      'Rain across the deck',
      'A second squall is coming. The crew can shelter for a day or try to beat it to the harbour.',
      'Shelter for a day',
      'Push on · 6 hull',
    ],
    [
      'The bell below the reef',
      'A bell rings below the cliff at low tide. Your pilot can lead an expedition through the sea caves.',
      'Explore · 3 supplies',
      'Make for port',
    ],
  ]
  const blank = () => ports.map(() => 0)
  const init = () => ({
    mode: 'classic',
    service: [0, 0, 0, 0],
    mentor: false,
    training: 0,
    career: -1,
    decisions: [],
    morale: 70,
    standing: blank(),
    branches: ports.map(() => ({ assets: [], store: goods.map(() => 0) })),
    rumours: [],
    round: -1,
    heard: 0,
    fragments: 0,
    found: [],
    expeditions: 0,
    job: null,
    event: null,
    lastEvent: -1,
    officeGold: 0,
    rivalGold: 0,
    delivered: 0,
    covert: 0,
    won: 0,
    improved: 0,
    planned: 0,
  })
  function validate(s, check, int, list, place, str) {
    if (s.world === undefined) s.world = init()
    const w = s.world
    check(list(w.service, (n) => int(n, 0, 5), 4))
    const unique = (a, max) => list(a, (x) => int(x, 0, max)) && new Set(a).size === a.length
    check(
      ['classic', 'story', 'free'].includes(w.mode) &&
        typeof w.mentor === 'boolean' &&
        int(w.career, -1, 5)
    )
    check(int(w.training, 0, 10) && int(w.morale, 0, 100) && list(w.standing, (n) => int(n, -20, 20), 7))
    check(
      list(w.decisions, (n) => int(n, 0, 1)) &&
        w.decisions.length <= 7 &&
        (w.mode !== 'story' || (w.decisions.length >= s.stage && w.decisions.length <= s.stage + 1)) &&
        unique(w.found, 2)
    )
    check(
      [
        'heard',
        'fragments',
        'expeditions',
        'officeGold',
        'rivalGold',
        'delivered',
        'covert',
        'won',
        'improved',
        'planned',
      ].every((k) => int(w[k]))
    )
    check(
      int(w.round, -1) &&
        int(w.lastEvent, -1) &&
        list(
          w.branches,
          (b) =>
            unique(b.assets, offices.length - 1) && list(b.store, (n) => int(n, 0, 120), s.cargo.length),
          7
        )
    )
    check(
      list(
        w.rumours,
        (r) =>
          str(r.text) && int(r.day, 1) && int(r.end) && place(r.p) && int(r.i, 0, 5) && str(r.source)
      ) && w.rumours.length <= 35
    )
    check(w.event === null || (int(w.event, 0, events.length - 1) && !s.battle && s.report))
    check(
      !w.job ||
        (['letter', 'silks', 'race'].includes(w.job.kind) &&
          place(w.job.to) &&
          int(w.job.end) &&
          int(w.job.pay) &&
          int(w.job.i, 0, 5))
    )
    for (const b of s.ships) {
      check(b.gear === undefined || unique(b.gear, fittings.length - 1))
      check(b.colour === undefined || int(b.colour, 0, 3))
      check(b.miles === undefined || int(b.miles))
      if (b.route) {
        check(b.route.style === undefined || int(b.route.style, 0, 2))
        check(b.route.order === undefined || int(b.route.order, -1, 5))
      }
    }
    return s
  }
  const gear = (b, i) => b.gear?.includes(i) || false
  const capacity = (b) => hulls[b.type].space + (gear(b, 0) ? 12 : 0)
  const armour = (s) =>
    Math.min(
      9,
      3 * s.ships.filter((b) => !b.route && !b.duty && b.laidUp === undefined && gear(b, 1)).length
    )
  const crewBonus = (s) =>
    (s.club?.charmed >= s.day ? 3 : 0) +
    (s.world.service[3] >= 5 ? 2 : 0) +
    (s.world.morale >= 85 ? 4 : s.world.morale < 35 ? -3 : 0)
  const owned = (s, i, p = s.port) => s.world.branches[p].assets.includes(i)
  const loyalty = (s, n) => (s.world.morale = Math.max(0, Math.min(100, s.world.morale + n)))
  function rep(s, n, p = s.port) {
    const a = s.world.standing
    a[p] = Math.max(-20, Math.min(20, a[p] + n))
  }
  const influence = (s, f) =>
    s.world.standing.reduce((sum, x, p) => sum + ((s.seas?.owners[p] ?? flag[p]) === f ? x : 0), 0)
  function decide(s, i) {
    const w = s.world
    if (w.mode !== 'story' || w.decisions.length !== s.stage || s.stage >= 7 || ![0, 1].includes(i))
      return false
    w.decisions.push(i)
    if (i) {
      const rewards = [120, 180, 220, 300, 400, 500, 800]
      s.gold += rewards[s.stage]
      loyalty(s, -3)
      if (s.stage === 3) rep(s, -2, 4)
      if (s.stage === 5) rep(s, -3, 0)
    } else {
      loyalty(s, 8)
      if (s.stage === 0) rep(s, 2)
      if (s.stage === 1) s.food += 14
      if (s.stage === 2) fragment(s)
      if (s.stage === 3) rep(s, 5, 4)
      if (s.stage === 4) for (let p = 0; p < ports.length; p++) rep(s, 1, p)
      if (s.stage === 5) s.heat = 0
      if (s.stage === 6) {
        s.hp = 100
        for (const v of s.ships.slice(1)) if (!v.route && !v.duty && v.laidUp === undefined) v.hull = 100
      }
    }
    return true
  }
  function refit(s, id, i) {
    const b = s.ships.find((v) => v.id === id)
    if (
      s.battle ||
      !b ||
      b.route ||
      b.duty ||
      b.laidUp !== undefined ||
      !fittings[i] ||
      gear(b, i) ||
      s.gold < fittings[i][1]
    )
      return false
    s.gold -= fittings[i][1]
    ;(b.gear ??= []).push(i)
    s.world.improved++
    log(s, b.name + ' fitted with ' + fittings[i][0].toLowerCase() + '.')
    return true
  }
  function customise(s, id, name, colour) {
    const b = s.ships.find((v) => v.id === id)
    if (!b || !paints[colour] || !name.trim() || name.length > 24 || /[<>&"\x00-\x1f]/.test(name))
      return false
    b.name = name.trim()
    b.colour = colour
    return true
  }
  function build(s, i) {
    const b = s.world.branches[s.port]
    if (!offices[i] || s.gold < offices[i][1] || owned(s, i) || (i === 2 && !owned(s, 0))) return false
    s.gold -= offices[i][1]
    b.assets.push(i)
    log(s, offices[i][0] + ' established in ' + ports[s.port][0] + '.')
    if (i === 3) listen(s, false, true)
    return true
  }
  function transfer(s, i, deposit) {
    const p = s.home?.away ? 7 : s.port
    if (!D.warehouse(s, p) || !D.valid(s, i)) return false
    const b = D.bay(s, p)
    const n = deposit ? Math.min(D.room(s, p), s.cargo[i]) : Math.min(free(s), b.store[i])
    if (n <= 0) return false
    if (deposit) remove(s, i, n)
    else s.cargo[i] += n
    b.store[i] += deposit ? n : -n
    log(
      s,
      (deposit ? 'Stored ' : 'Loaded ') +
        n +
        ' ' +
        D.catalogue[i][0].toLowerCase() +
        ' in ' +
        D.location(s, p) +
        '.'
    )
    return true
  }
  // The rival line changes destination every four days. Legacy campaigns keep the original fortnightly war cycle.
  function state(day, s) {
    const cycle = Math.floor((day - 1) / 14),
      phase = (day - 1) % 14
    const battle = s?.seas?.war
    const war = s?.seas ? !!battle && day <= battle.end : day >= 15 && phase < 6
    const blocked = battle?.blocked ?? [1, 0, 3, 4, 6][cycle % 5]
    const rival = (Math.floor((day - 1) / 4) + 2) % 7
    const harvest = (Math.floor((day - 1) / 8) + 3) % 7
    return {
      war,
      blocked,
      rival,
      harvest,
      end: battle?.end ?? cycle * 14 + 6,
      convoy: (rival + 3) % 7,
      ban:
        battle && (ports[blocked][4] + 2) % 6 === ports[blocked][5]
          ? (ports[blocked][4] + 3) % 6
          : (ports[blocked][4] + 2) % 6,
    }
  }
  function factors(s, p, i) {
    const a = state(s.day, s)
    let amount = 1
    if (s.day > 6 && p === a.rival && !D.blocked(s, p) && i === ports[p][5])
      amount *= E.hard(s) ? 0.89 : 0.96
    if (s.day > 6 && p === a.harvest && i === ports[p][4]) amount *= 0.8
    if (a.war && p === a.blocked && i === ports[p][5]) amount *= 1.22
    return amount
  }
  const embargo = (s, p, i, ship = s.ships[0]) => {
    if (ship?.type === 3) return false
    const a = state(s.day, s)
    return a.war && a.blocked === p && a.ban === i
  }
  function daily(s) {
    const w = s.world,
      a = state(s.day, s)
    const i = ports[a.rival][4]
    const taken = s.empire || D.blocked(s, a.rival) ? 0 : Math.min(s.stock[a.rival][i], E.rules(s).rival)
    s.stock[a.rival][i] -= taken
    w.rivalGold += taken * 4
    if (s.day % 3 === 1 && w.branches.some((b) => b.assets.includes(3))) listen(s, false, true)
    if (w.job && s.day > w.job.end) {
      log(
        s,
        w.job.kind === 'race' ? 'The Marlin Line beat you to the quay.' : 'The delivery deadline passed.'
      )
      w.job = null
    }
  }
  function compare(s, p, mode = 'trade') {
    const t = plan(s, p, mode)
    const rows = D.indices(s).map((i) => E.estimate(s, p, i, t, limit))
    return { t, rows: rows.sort((a, b) => (b.net ?? -Infinity) - (a.net ?? -Infinity)) }
  }
  function listen(s, drink = false, reportsOnly = false) {
    const w = s.world,
      ev = news(s),
      a = state(s.day, s)
    if (drink) {
      if (w.round === s.day || s.gold < 12) return false
      s.gold -= 12
      w.round = s.day
      loyalty(s, 3)
    }
    function add(source, p, i, text, end = s.day + 2) {
      if (w.rumours.some((r) => r.day === s.day && r.text === text)) return
      w.rumours.unshift({ source, p, i, text, day: s.day, end })
    }
    const near = ports.map((v, p) => p).filter((p) => (reportsOnly ? owned(s, 3, p) : p !== s.port))
    for (const p of near) {
      const item = ports[p][5]
      const source = owned(s, 3, p) ? 'Informant' : 'Dockmaster'
      add(
        source,
        p,
        item,
        ports[p][0] +
          ' needs ' +
          goods[item][0].toLowerCase() +
          '. The going rate is ' +
          quote(s, item, p).sell +
          ' gold.'
      )
    }
    if (reportsOnly) {
      w.rumours = w.rumours.slice(0, 35)
      return true
    }
    add(
      'Merchant',
      ev.p,
      ev.item,
      ev.reason +
        ' in ' +
        ports[ev.p][0] +
        ' has driven up the price of ' +
        goods[ev.item][0].toLowerCase() +
        '.',
      ev.end
    )
    if (s.day > 6)
      add(
        'Grower',
        a.harvest,
        ports[a.harvest][4],
        'A bumper crop in ' +
          ports[a.harvest][0] +
          ' means cheaper ' +
          goods[ports[a.harvest][4]][0].toLowerCase() +
          '.',
        Math.ceil(s.day / 8) * 8
      )
    const storm = near.find((p) => forecast(s, p) >= 3)
    if (storm != null)
      add(
        'Pilot',
        storm,
        ports[storm][5],
        'Dark clouds off ' + ports[storm][0] + '. Check the forecast before leaving.',
        s.day
      )
    if (a.war)
      add(
        'Courier',
        a.blocked,
        a.ban,
        'Blockade at ' +
          ports[a.blocked][0] +
          '. The port has banned ' +
          goods[a.ban][0].toLowerCase() +
          '.',
        a.end
      )
    const risky = near.sort((a, b) => plan(s, b).risk - plan(s, a).risk)[0]
    add(
      'Lookout',
      risky,
      ports[risky][5],
      'Trouble near ' +
        ports[risky][0] +
        '. A direct crossing carries ' +
        plan(s, risky).risk +
        '% encounter risk.',
      s.day
    )
    if (w.round === s.day || owned(s, 3)) {
      add(
        'Sailor',
        a.convoy,
        ports[a.convoy][5],
        'The silver convoy is making for ' + ports[a.convoy][0] + '. Rich pickings for a raider.',
        Math.ceil(s.day / 4) * 4
      )
      const to = near.find((p) => p !== a.rival)
      add(
        'Stranger',
        to,
        ports[to][5],
        'A chartmaker at ' + ports[to][0] + ' will pay for a passage. Ask for the sealed letter.',
        s.day + 1
      )
    }
    w.rumours = w.rumours.slice(0, 35)
    w.heard++
    return true
  }
  function fence(s) {
    const a = state(s.day, s)
    const i = embargo(s, s.port, a.ban) ? a.ban : 5
    const qty = Math.min(s.cargo[i], 5)
    const pay = Math.floor(E.lot(s, i, qty, false).value * 1.4)
    return { i, qty, pay }
  }
  function offload(s) {
    const { i, qty, pay } = fence(s)
    if (!qty) return false
    E.record(s, i, qty, false)
    remove(s, i, qty)
    s.gold += pay
    rep(s, -2)
    s.heat = Math.min(10, s.heat + 3)
    log(
      s,
      'Sold ' + qty + ' ' + goods[i][0].toLowerCase() + ' on the black market for ' + pay + ' gold.'
    )
    return true
  }
  function job(s, kind) {
    const w = s.world,
      a = state(s.day, s)
    if (kind === 'race' && s.empire?.firms.houses[0].owned) return false
    if (w.job || !['letter', 'silks', 'race'].includes(kind)) return false
    if (kind === 'letter' && w.round !== s.day && !owned(s, 3)) return false
    const to =
      kind === 'letter'
        ? w.rumours.find((r) => r.source === 'Stranger' && r.day === s.day)?.p
        : kind === 'race'
          ? (s.port + 2) % 7
          : (s.port + 3) % 7
    if (to == null || to === s.port) return false
    const pay = kind === 'letter' ? 175 : kind === 'race' ? 340 : 480
    w.job = { kind, to, end: s.day + (kind === 'race' ? plan(s, to).days : 8), pay, i: ports[s.port][4] }
    log(
      s,
      'Accepted a ' +
        (kind === 'race' ? 'race' : kind === 'letter' ? 'passenger' : 'contraband') +
        ' contract to ' +
        ports[to][0] +
        '.'
    )
    return true
  }
  function fragment(s) {
    const w = s.world
    w.fragments++
    if (w.fragments % 2 === 0 && w.found.length < 3) {
      const i = w.found.length
      w.found.push(i)
      log(s, 'Decoded a chart to ' + places[i] + '. Visit the expedition desk in Fleet.')
    }
  }
  function explore(s, p) {
    const w = s.world
    if (!w.found.includes(p) || s.food < 4 || s.gold < 70) return false
    s.food -= 4
    s.gold -= 70
    advance(s, 3)
    const reward = [230, 400, 660][p] + (w.career === 3 ? 120 : 0)
    s.gold += reward
    if (p === 1) loyalty(s, 10)
    if (p === 2) s.heat = Math.min(10, s.heat + 2)
    const recovered = gear(s.ships[0], 7) ? 2 : 1
    s.admiralty.salvage += recovered
    D.reward(s, 'relics')
    w.expeditions++
    log(
      s,
      'Expedition to ' + places[p] + ' recovered ' + reward + ' gold and ' + recovered + ' salvage.'
    )
    return true
  }
  function land(s, t, title) {
    const w = s.world
    for (const i of s.staff) w.service[i] = Math.min(5, w.service[i] + 1)
    for (const b of s.ships)
      if (!b.route && !b.duty && b.laidUp === undefined) b.miles = (b.miles || 0) + 1
    loyalty(
      s,
      (title === 'Victory' ? 5 : title === 'Towed to shore' ? -15 : 0) +
        (s.ships.some((b) => !b.route && !b.duty && b.laidUp === undefined && gear(b, 3)) ? 2 : 0)
    )
    if (title === 'Victory') {
      w.won++
      rep(s, t.mode === 'raid' && !t.boss ? -3 : 2)
    }
    const j = w.job
    if (j && s.port === j.to && (j.kind !== 'race' || s.cargo[j.i] >= 3)) {
      if (j.kind === 'race') remove(s, j.i, 3)
      if (j.kind === 'silks') {
        s.heat = Math.min(10, s.heat + 3)
        rep(s, -2)
        w.covert++
      } else rep(s, 2)
      if (j.kind === 'letter') fragment(s)
      const earned = j.pay + (j.kind === 'silks' && w.career === 4 ? 180 : 0)
      s.gold += earned
      w.job = null
      w.delivered++
      s.report.detail += ' Special delivery paid ' + earned + ' gold.'
      log(s, 'Special delivery paid ' + earned + ' gold.')
    }
    if (s.stats.voyages < 2 || title !== 'Safe passage' || s.lesson != null || w.event !== null) return
    if (t.w >= 3) w.event = 6
    else if (s.stats.voyages % 3 !== 0)
      w.event = (s.stats.voyages + 2 * t.to + Math.floor(s.day / 4)) % events.length
    if (w.event !== null && w.event === w.lastEvent) w.event = (w.event + 1) % events.length
  }
  function resolve(s, yes) {
    const w = s.world,
      i = w.event
    if (i === null) return false
    let result = ''
    if (yes) {
      if (
        (i === 0 && s.food < 2) ||
        (i === 7 && s.food < 3) ||
        (i === 4 && s.gold < 20) ||
        (i === 3 && s.hp <= 5) ||
        (i === 1 && !free(s))
      )
        return false
      if (i === 0) {
        s.food -= 2
        loyalty(s, 8)
        fragment(s)
        result = 'The sailors shared a chart fragment. Morale rose by 8.'
      }
      if (i === 1) {
        const n = Math.min(6, free(s))
        s.cargo[3] += n
        rep(s, -1)
        result = 'Loaded ' + n + ' coffee. Local standing fell.'
      }
      if (i === 2 || i === 6) {
        advance(s, 1)
        result = 'One day passed.'
        if (i === 2) {
          fragment(s)
          result += ' Found a chart fragment.'
        }
      }
      if (i === 3) {
        s.hp -= 5
        fragment(s)
        result = 'Recovered a chart fragment at a cost of 5 hull.'
      }
      if (i === 4) {
        s.gold -= 20
        s.food += 10
        result = 'Loaded 10 provisions.'
      }
      if (i === 5 || i === 7) {
        if (i === 7) s.food -= 3
        fragment(s)
        result = 'Added a fragment to the treasure chart.'
      }
    } else {
      if (i === 6 && s.hp <= 6) return false
      if (i === 0 || i === 1) {
        rep(s, 2)
        result = 'The harbourmaster thanked you. Standing rose by 2.'
      }
      if (i === 2 || i === 5) {
        s.gold += i === 2 ? 65 : 140
        if (i === 5) rep(s, -2)
        result = events[i][3] + '.'
      }
      if (i === 3) {
        s.food += 4
        result = 'Took 4 provisions.'
      }
      if (i === 4) {
        listen(s)
        result = 'Recorded fresh rumours in the logbook.'
      }
      if (i === 6) {
        s.hp -= 6
        result = 'The squall cost 6 hull.'
      }
      if (i === 7) result = 'The bell faded behind us.'
    }
    w.lastEvent = i
    w.event = null
    log(s, result)
    s.report.detail = (s.report.detail + ' ' + result).slice(0, 500)
    return true
  }
  return {
    init,
    decide,
    validate,
    gear,
    capacity,
    armour,
    crewBonus,
    owned,
    rep,
    influence,
    loyalty,
    refit,
    customise,
    build,
    transfer,
    state,
    factors,
    embargo,
    daily,
    compare,
    listen,
    fence,
    offload,
    job,
    fragment,
    explore,
    land,
    resolve,
    flag,
    guild,
    offices,
    careers,
    captains,
    paints,
    fittings,
    events,
    places,
  }
}
if (typeof module !== 'undefined') module.exports = createWorld
