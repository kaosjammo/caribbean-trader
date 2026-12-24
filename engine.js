// Pure game rules. Time only passes through advance(), including for captains.
const Trader = (() => {
  const goods = [
    ['Sugar', 18, 'candy'],
    ['Timber', 24, 'logs'],
    ['Rum', 36, 'barrel'],
    ['Coffee', 48, 'coffee'],
    ['Indigo', 70, 'flower-2'],
    ['Silk', 105, 'scroll'],
  ]
  // Name, region, chart position, local export, local import, danger, artwork
  const ports = [
    ['Port Royal', 'Jamaica', 44, 49, 2, 1, 18, 'harbour'],
    ['Havana', 'Cuba', 15, 29, 0, 2, 20, 'havana'],
    ['Nassau', 'New Providence', 39, 16, 1, 4, 46, 'nassau'],
    ['Santo Domingo', 'Hispaniola', 78, 24, 3, 0, 28, 'santo'],
    ['San Juan', 'Puerto Rico', 84, 58, 4, 5, 40, 'sanjuan'],
    ['Willemstad', 'Curaçao', 57, 79, 5, 3, 35, 'willemstad'],
    ['Cartagena', 'New Granada', 24, 68, 1, 5, 32, 'cartagena'],
  ]
  const hulls = [
    { name: 'Sloop', price: 1100, space: 24, power: 4, hands: 6 },
    { name: 'Brig', price: 3200, space: 60, power: 10, hands: 14 },
    { name: 'Galleon', price: 8500, space: 150, power: 22, hands: 32 },
    {
      name: 'Schooner',
      price: 4200,
      space: 48,
      power: 9,
      hands: 10,
      days: -1,
      armour: 1,
      role: 'Blockade runner · Saves a day. Bypasses blockades and embargoes as flagship or on its own route.',
    },
    {
      name: 'Frigate',
      price: 10600,
      space: 64,
      power: 34,
      hands: 36,
      armour: 8,
      role: 'Warship · Absorbs 8 damage per hit in the line.',
    },
    {
      name: 'East Indiaman',
      price: 13900,
      space: 280,
      power: 16,
      hands: 40,
      days: 1,
      armour: 3,
      role: 'Heavy freighter · One extra day as flagship or on its own route.',
    },
  ]
  const officers = [
    ['Amara Reid', 'Navigator', 360, 'Shortens voyages by one day, down to a minimum of one.'],
    ['Kit Bell', 'Shipwright', 420, 'Halves storm damage and repairs 8 hull on arrival.'],
    ['Tomás Vale', 'Merchant', 640, 'Improves market sale prices and narrows forecast errors.'],
    ['Elias Cole', 'First mate', 550, 'Adds 6 strength in battle and improves your chance of escape.'],
  ]
  const weather = [
    ['Fair winds', 'sun', 0, 0],
    ['Tailwind', 'wind', -1, 0],
    ['Headwind', 'cloud-sun', 1, 0],
    ['Squalls', 'cloud-rain', 1, 9],
    ['Storm', 'cloud-lightning', 2, 20],
  ]
  const story = [
    [
      'A cask for Havana',
      'The governor slides a letter across the desk. “A harbour pilot in Havana has a chart I need. Bring him four casks of rum for his trouble.”',
      'Deliver 4 rum to Havana',
      280,
    ],
    [
      'The missing coast',
      'The chart is torn. Amara recognises the hand that drew it. Her old teacher kept a second copy in the Bahamas.',
      'Hire Amara at the tavern and visit Nassau',
      380,
    ],
    [
      'Red pennants',
      'Someone else is hunting the chart. A corsair called the Shrike waits outside Santo Domingo. Break her blockade to get the missing page.',
      'Defeat the Shrike en route to Santo Domingo',
      720,
    ],
    [
      'The pilot lights',
      'The chart shows a passage through the reefs. San Juan needs timber for a pair of signal towers before the first convoy can cross.',
      'Deliver 16 timber to San Juan',
      1100,
    ],
    [
      'Two flags',
      'The pilots will only trust a company that can sail two routes at once. Give a captain a ship and let them prove their worth.',
      'Complete a profitable trade under a hired captain',
      1250,
    ],
    [
      'The seven seals',
      'Every port gets a vote. Carry the charter to all seven harbours and bring the seals home to Jamaica. Earlier visits count.',
      'Visit all seven ports and return to Port Royal',
      2400,
    ],
    [
      'A free sea',
      'A privateer squadron has seized the last passage. Raise a fleet and meet Admiral Voss off Cartagena.',
      'Own 5 ships and defeat Voss en route to Cartagena',
      5000,
    ],
  ]
  const names = [
    'Sea Wren',
    'Kestrel',
    'Wild Rose',
    'Meridian',
    'North Star',
    'Peregrine',
    'Morning Tide',
    'Silver Gull',
    'Dauntless',
    'Coral Queen',
    'Highwater',
    'Firefly',
    'Tradition',
    'Blue Orchid',
    'Starlight',
    'Fortune',
  ]
  const captains = [
    'Vega',
    'Reyes',
    'Da Silva',
    'James',
    'Roux',
    'Cheng',
    'Baptiste',
    'Steele',
    'Moreno',
    'Bakker',
    'Singh',
    'Costa',
  ]
  const blank = () => goods.map(() => 0)
  function start(seed = Date.now() >>> 0) {
    return {
      version: 1,
      difficulty: 'captain',
      world: W.init(),
      admiralty: F.init(),
      company: C.init(),
      seed,
      day: 1,
      port: 0,
      gold: 850,
      food: 12,
      hp: 100,
      heat: 0,
      cargo: blank(),
      cost: blank(),
      stock: ports.map((p) => goods.map((_, i) => (i === p[4] ? 80 : 38))),
      ships: [{ id: 0, name: names[0], type: 0 }],
      next: 1,
      staff: [],
      visited: [0],
      stage: 0,
      job: null,
      stats: { voyages: 0, victories: 0, raids: 0, contracts: 0, profit: 0, routes: 0 },
      battle: null,
      report: null,
      log: [
        {
          day: 1,
          msg: 'Took command of the Sea Wren in Port Royal. Havana pays well for Jamaican rum.',
        },
      ],
    }
  }
  const sum = (list) => list.reduce((a, b) => a + b, 0)
  const hold = (s) => sum(s.cargo)
  const convoy = (s) => s.ships.filter((b) => !b.route && !b.duty && b.laidUp === undefined)
  const total = (s, key) =>
    sum(convoy(s).map((b) => (key === 'space' ? W.capacity(b) : hulls[b.type][key])))
  const has = (s, i) => s.staff.includes(i)
  const free = (s) => total(s, 'space') - hold(s)
  const leg = (a, b) =>
    1 + Math.round(Math.hypot(ports[a][2] - ports[b][2], ports[a][3] - ports[b][3]) / 21)
  const count = (n) => Number.isSafeInteger(n) && n > 0
  function log(s, msg) {
    s.log.unshift({ day: s.day, msg })
    s.log.length = Math.min(100, s.log.length)
  }
  function random(s) {
    s.seed = (Math.imul(s.seed, 1664525) + 1013904223) >>> 0
    return s.seed / 4294967296
  }
  function forecast(s, p) {
    const n = (s.day * 7 + p * 13 + Math.floor(s.day / 3) * 3) % 17
    return n < 8 ? 0 : n < 11 ? 1 : n < 14 ? 2 : n < 16 ? 3 : 4
  }
  // One regional event per six-day market window. It never consumes a
  // random roll, so opening a forecast cannot change a later encounter.
  function news(s) {
    const cycle = Math.floor((s.day - 1) / 6)
    const p = (cycle * 3 + 1) % ports.length
    const i = (cycle + Math.floor(cycle / 7) + 2) % goods.length
    const item = i === ports[p][4] ? ports[p][5] : i
    const events = [
      'A confectioners’ fair',
      'A wharf repair order',
      'A harbour festival',
      'A new coffee house',
      'A dyers’ guild order',
      'A royal wedding',
    ]
    return { p, item, reason: events[item], end: (cycle + 1) * 6 }
  }
  function base(s, i, p = s.port, auto = false) {
    const cycle = Math.floor((s.day - 1) / 3)
    const demand =
      i >= 6
        ? D.recipes[i - 6][2] === p
          ? 1.42
          : 0.94
        : ports[p][5] === i
          ? 1.46
          : ports[p][4] === i
            ? 0.67
            : 1
    const event = news(s)
    const surge = (event.p === p && event.item === i) || D.festival(s, p, i) ? 1.28 : 1
    const price =
      catalogue[i][1] *
      demand *
      surge *
      W.factors(s, p, i) *
      X.factor(s, p, i) *
      (1 + 0.12 * Math.sin(cycle * 2.7 + p * 4 + i * 7))
    const premium = auto ? 0 : s.world.career === 0 ? 0.02 : 0
    const rep = s.world.standing[p]
    const standing = rep >= 5 ? 0.01 : rep <= -5 ? -0.04 : 0
    return {
      buy: Math.ceil(price * 1.05),
      sell: Math.floor(price * Math.min(1.05, (has(s, 2) && !auto ? 1.02 : 0.95) + premium + standing)),
    }
  }
  function limit(s, i, buy, budget = s.gold) {
    if (!D.valid(s, i) || W.embargo(s, s.port, i)) return 0
    return buy ? E.affordable(s, i, Math.min(free(s), s.stock[s.port][i]), budget) : s.cargo[i]
  }
  function remove(s, i, n) {
    s.cost[i] = Math.round((s.cost[i] * (s.cargo[i] - n)) / s.cargo[i])
    s.cargo[i] -= n
  }
  function trade(s, i, n, buy) {
    if (!D.valid(s, i) || !count(n) || n > limit(s, i, buy)) return false
    const { value: price, fees } = E.lot(s, i, n, buy)
    E.record(s, i, n, buy)
    if (buy) {
      s.cost[i] += price
      s.cargo[i] += n
    } else {
      const cost = s.cost[i]
      remove(s, i, n)
      P.sale(s, i, price - cost + s.cost[i])
    }
    s.gold += buy ? -price : price
    s.stock[s.port][i] += buy ? -n : n
    if (s.empire) X.markets.traded(s, i, n, buy)
    log(
      s,
      (buy ? 'Bought ' : 'Sold ') +
        n +
        ' ' +
        catalogue[i][0].toLowerCase() +
        ' for ' +
        price +
        ' gold in ' +
        ports[s.port][0] +
        (fees ? ' after ' + fees + ' gold customs.' : '.')
    )
    return true
  }
  function purchase(s, type) {
    const h = hulls[type]
    if (s.battle || s.prize || !h || s.gold < h.price || s.ships.length >= 60) return false
    const id = s.next++
    const name =
      names[id % names.length] + (id >= names.length ? ' ' + (1 + Math.floor(id / names.length)) : '')
    s.gold -= h.price
    s.ships.push({ type, id, name })
    log(s, name + ' joined the convoy.')
    return true
  }
  // IDs are permanent. Selling a ship leaves a gap, never a dangling reference to a new owner.
  function yard(s, id) {
    const v = s.ships.find((v) => v.id === id)
    if (!v || s.battle || s.prize) return null
    const stored = v.laidUp !== undefined
    const upgrades =
      (v.gear || []).reduce((n, i) => n + W.fittings[i][1], 0) +
      F.cannons.slice(0, (v.cannons || 0) + 1).reduce((n, c) => n + c[1], 0)
    const rate = v.prize && E.mode(s) !== 'relaxed' ? 30 : 60
    const price = Math.floor((hulls[v.type].price * rate + upgrades * 60) / 100)
    const reason = v.duty
      ? 'Recall this ship from fleet orders first.'
      : v.route
        ? 'Recall the trading captain first.'
        : stored
          ? v.laidUp !== s.port
            ? 'Visit ' + ports[v.laidUp][0] + ' to manage this ship.'
            : ''
          : convoy(s).length <= 1
            ? 'Keep at least one ship sailing.'
            : free(s) < W.capacity(v)
              ? 'Unload ' + (W.capacity(v) - free(s)) + ' cargo first.'
              : ''
    return { v, stored, price, rate, reason }
  }
  function manage(s, id, order) {
    const options = yard(s, id)
    if (!options || options.reason) return false
    const { v, stored, price } = options
    if (order === 'launch' && stored) {
      delete v.laidUp
      log(s, v.name + ' returned to the convoy.')
      return true
    }
    if (order !== 'sell' && (order !== 'layup' || stored)) return false
    if (v === s.ships[0]) F.lead(s, convoy(s)[1].id)
    if (order === 'sell') {
      s.ships.splice(s.ships.indexOf(v), 1)
      s.gold += price
      log(s, 'Sold ' + v.name + ' for ' + price + ' gold.')
    } else {
      v.laidUp = s.port
      log(s, v.name + ' laid up in ' + ports[s.port][0] + '.')
    }
    return true
  }
  function settle(s, choice) {
    if (!s.prize || !['capture', 'ransom'].includes(choice)) return false
    const { type, name, deed } = s.prize
    const reclaimed = deed ? s.club.lost.ship : null
    if (deed) s.club.lost = null
    delete s.prize
    if (choice === 'capture' && s.ships.length < 60) {
      s.ships.push(
        reclaimed
          ? { ...reclaimed, hull: s.battle ? 0 : 15 }
          : { id: s.next++, type, name, prize: true, hull: s.battle ? 0 : 15 }
      )
      log(s, name + ' taken as a prize. Repair at the shipyard.')
    } else {
      const gold = F.ransom(type)
      s.gold += gold
      s.admiralty.salvage += 2
      log(s, 'Ransomed ' + name + ' for ' + gold + ' gold and 2 salvage.')
    }
    return true
  }
  function hire(s, i) {
    if (!officers[i] || has(s, i) || s.gold < officers[i][2]) return false
    s.staff.push(i)
    s.gold -= officers[i][2]
    log(s, 'Hired ' + officers[i][0] + ' as ' + officers[i][1].toLowerCase() + '.')
    return true
  }
  // Captains trade with independent wholesalers. A bond finances each trip.
  // All expenses and losses come out of that run, never out of the player's purse.
  const bond = (b) => W.capacity(b) * 10
  function best(s, a, b) {
    return goods
      .map((_, i) => ({ i, margin: quote(s, i, b, true).sell - quote(s, i, a, true).buy }))
      .sort((x, y) => y.margin - x.margin)[0]
  }
  const routeDays = (b, from, to, style) =>
    Math.max(
      1,
      leg(from, to) + (hulls[b.type].days || 0) - (style === 1 ? 1 : 0) - (W.gear(b, 2) ? 1 : 0)
    )
  function load(s, b) {
    const r = b.route
    r.good = r.order >= 0 ? r.order : best(s, r.from, r.to).i
    C.dispatch(s, b)
    const i = r.good
    r.days = routeDays(b, r.from, r.to, r.style)
    r.unit = quote(s, i, r.from, true).buy
    r.qty = W.embargo(s, r.from, i, b) ? 0 : Math.min(W.capacity(b), Math.floor(bond(b) / r.unit))
  }
  const routeCaptain = (id) => captains[(id + captains.length - 1) % captains.length]
  function assign(s, id, to, style = 0, order = -1) {
    if (!W.captains[style] || !Number.isInteger(order) || order < -1 || order >= goods.length)
      return false
    const b = s.ships.find((b) => b.id === id)
    if (
      !b ||
      s.battle ||
      s.prize ||
      b.laidUp !== undefined ||
      b === s.ships[0] ||
      b.route ||
      b.duty ||
      !ports[to] ||
      s.port === to ||
      s.gold < bond(b) + 180 ||
      free(s) < W.capacity(b)
    )
      return false
    s.gold -= bond(b) + 180
    b.route = {
      from: s.port,
      style,
      order,
      to,
      profit: 0,
      trips: 0,
      captain: routeCaptain(id),
    }
    load(s, b)
    log(s, 'Captain ' + b.route.captain + ' took command of ' + b.name + '.')
    return true
  }
  function recall(s, id) {
    const b = s.ships.find((b) => b.id === id)
    if (s.battle || s.prize || !b?.route) return false
    s.gold += bond(b)
    delete b.route
    log(s, b.name + ' rejoined your convoy. The trading bond was returned.')
    return true
  }
  function advance(s, days, prepaid = false) {
    for (let d = 0; d < days; d++) {
      if (!prepaid) s.gold = Math.max(0, s.gold - E.wages(s))
      s.day++
      E.recover(s)
      W.daily(s)
      C.daily(s)
      D.daily(s)
      L.daily(s)
      if (s.day % 5 === 0) s.heat = Math.max(0, s.heat - 1)
      if (s.empire) X.daily(s)
      else
        for (const row of s.stock)
          row.forEach((q, i) => {
            if (i < 6) row[i] = Math.min(q + 12, 240)
          })
      // Take one snapshot before any dispatcher can move another ship.
      const demand = new Map()
      for (const b of s.ships) {
        const r = b.route
        if (r?.days === 1) demand.set(b, C.routeRate(s, r.from, r.to, b))
      }
      for (const b of s.ships) {
        const r = b.route
        if (!r || --r.days > 0) continue
        b.miles = (b.miles || 0) + 1
        const mishap =
          random(s) <
            (ports[r.to][6] / (r.style === 0 ? 500 : 250)) *
              (s.empire ? 1 - X.fleets.protection(s, r.from, r.to) : 1) ||
          W.embargo(s, r.to, r.good, b) ||
          L.intercept(s, r)
        const gross = (quote(s, r.good, r.to, true).sell - r.unit) * r.qty * (demand.get(b) / 100)
        const payout = mishap
          ? 0
          : Math.max(
              0,
              Math.floor(
                gross *
                  ((r.style === 2 ? 0.75 : 0.65) +
                    (L.lvl(s, 0) >= 2 ? 0.05 : 0) +
                    (W.gear(b, 5) ? 0.08 : 0) +
                    (s.world.service[2] >= 5 ? 0.05 : 0) +
                    (s.empire ? X.legacy.route(s) : 0))
              ) - 5
            )
        s.gold += payout
        r.profit += payout
        r.trips++
        if (payout) s.stats.routes++
        s.stats.profit += payout
        log(
          s,
          b.name +
            ' reached ' +
            ports[r.to][0] +
            (mishap
              ? ' after delays. No profit.'
              : ' with ' +
                r.qty +
                ' ' +
                goods[r.good][0].toLowerCase() +
                '. Earned ' +
                payout +
                ' gold.')
        )
        ;[r.from, r.to] = [r.to, r.from]
        load(s, b)
      }
    }
  }
  function work(s) {
    s.gold += 35
    s.food += 2
    F.restoreHull(s, 6)
    // On dock shifts the crew earn their own pay in addition to the captain’s share.
    advance(s, 1, true)
    log(s, 'Worked the docks for 35 gold and two provisions.')
  }
  function supply(s, kind) {
    const price = kind === 'food' ? 20 : F.repairBill(s)
    if (price <= 0 || s.gold < price) return false
    s.gold -= price
    if (kind === 'food') s.food += 5
    else F.restoreHull(s, 100)
    return true
  }
  function contract(s) {
    const i = ports[s.port][4]
    const to = (s.port + 1 + (Math.floor((s.day - 1) / 4) % 6)) % 7
    const qty = 5 + (Math.floor(s.day / 4) % 6)
    return {
      i,
      to,
      qty,
      end: s.day + 8,
      reward: goods[i][1] * qty + 160 + (s.empire ? X.legacy.contract(s) : 0),
    }
  }
  function claim(s) {
    const j = s.job
    if (!j || s.port !== j.to || s.day > j.end || s.cargo[j.i] < j.qty) return false
    remove(s, j.i, j.qty)
    s.gold += j.reward
    s.stats.contracts++
    W.rep(s, 3)
    s.job = null
    log(s, 'Fulfilled a contract for ' + j.reward + ' gold.')
    return true
  }
  function ready(s) {
    if (s.world.mode === 'free' || P.active(s)) return false
    const done = [
      s.port === 1 && s.cargo[2] >= 4,
      s.port === 2 && has(s, 0),
      false,
      s.port === 4 && s.cargo[1] >= 16,
      s.stats.routes > 0,
      s.port === 0 && s.visited.length === 7,
      false,
    ]
    return Boolean(done[s.stage] || s.bossWin)
  }
  function complete(s) {
    if (!ready(s) || (s.world.mode === 'story' && s.world.decisions.length <= s.stage)) return false
    if (s.stage === 0) remove(s, 2, 4)
    if (s.stage === 3) remove(s, 1, 16)
    const [title, , , reward] = story[s.stage++]
    s.bossWin = false
    s.gold += reward
    log(s, 'Completed “' + title + '” for ' + reward + ' gold.')
    return true
  }
  function plan(s, to, mode = 'trade') {
    const w = forecast(s, to)
    const region = W.state(s.day, s),
      blockade = region.war && region.blocked === to && s.ships[0].type !== 3
    const swift = W.gear(s.ships[0], 2) ? 1 : 0
    const days = Math.max(
      1,
      leg(s.port, to) -
        X.saving(s, s.port, to) +
        (hulls[s.ships[0].type].days || 0) -
        swift -
        (s.seas?.wear[2] === 2 ? 1 : 0) +
        weather[w][2] -
        (has(s, 0) ? 1 : 0) +
        (mode === 'safe' ? 2 : 0)
    )
    const food = days * Math.ceil(total(s, 'hands') / 8)
    const provisions = Math.max(0, food - s.food) * 4
    const wages = E.wages(s, days)
    const bill = provisions + wages
    const { cargo, bonus, level } = E.danger(s)
    const boss =
      s.world.mode !== 'free' &&
      !P.active(s) &&
      (!s.empire || s.world.mode !== 'story' || s.world.decisions.length > s.stage) &&
      !s.bossWin &&
      ((s.stage === 2 && to === 3) ||
        (s.stage === 6 && to === 6 && s.ships.filter((v) => v.laidUp === undefined).length >= 5))
    const hunt = !boss && mode !== 'raid' && s.admiralty.to === to
    const pursuit = !!(
      !boss &&
      !hunt &&
      mode === 'trade' &&
      s.club?.lost?.track &&
      s.club.lost.to === to
    )
    const mission = !pursuit && !hunt && !boss && mode === 'trade' ? L.encounter(s, to, days) : null
    const deep = !mission && !pursuit && !hunt && !boss && mode === 'trade' && F.deep(s)
    const bait = deep && s.admiralty.lure && s.admiralty.salvage >= 5
    // Use the same escort strength on the chart and at sea, even if heat fades in transit.
    const silver = region.convoy === to
    const watch =
      mode === 'raid' && !boss && E.mode(s) !== 'relaxed' && (silver || s.heat >= 3)
        ? E.hard(s) || s.heat >= 7
          ? 2
          : 1
        : 0
    const forced = !!mission || pursuit || bait || hunt || boss || mode === 'raid'
    const risk = forced
      ? 100
      : Math.min(
          90,
          Math.max(
            deep ? 2 : 0,
            ports[to][6] +
              bonus +
              s.heat * 6 -
              (H.installed(s, 1) ? 6 : 0) -
              (W.gear(s.ships[0], 6) ? 10 : 0) +
              (blockade ? 30 : 0) +
              (W.influence(s, L.flag(s, to)) <= -4 ? 12 : 0) -
              L.risk(s, to) -
              X.risk(s, to) -
              (mode === 'safe' ? 35 : 0)
          )
        )
    const damage = Math.max(
      0,
      Math.ceil(
        weather[w][3] *
          (E.hard(s) && w === 4 ? 1.4 : 1) *
          (has(s, 1) ? 0.5 : 1) *
          (mode === 'safe' ? 0.4 : 1)
      ) -
        W.armour(s) -
        (L.lvl(s, 3) >= 2 ? 5 : 0)
    )
    return {
      to,
      ...(s.empire ? { origin: s.port } : {}),
      w,
      days,
      food,
      bill,
      wages,
      provisions,
      cargo,
      bonus: forced ? 0 : bonus,
      ...(mission ? { mission } : {}),
      pursuit,
      level: forced ? 0 : level,
      stormRisk: E.stormRisk(s, w, mode),
      boss,
      hunt,
      deep,
      bait,
      risk,
      damage,
      mode,
      blockade,
      convoy: silver,
      ...(watch ? { watch } : {}),
    }
  }
  function arrive(s, trip, title, detail) {
    s.port = trip.to
    if (s.club?.lost?.to === s.port) s.club.lost.to = (s.port + 2) % 7
    if (!s.visited.includes(s.port)) {
      s.visited.push(s.port)
      if (s.world.career === 3) {
        s.gold += 120
        detail += ' Survey fee of 120 gold.'
      }
    }
    F.land(s)
    if (has(s, 1)) F.restoreHull(s, s.world.service[1] >= 5 ? 12 : 8)
    s.battle = null
    s.report = { title, detail, trip }
    log(s, title + '. ' + detail + ' Docked in ' + ports[s.port][0] + '.')
    W.land(s, trip, title)
    C.arrive(s)
    L.land(s, trip, title)
    P.land(s, trip, title)
    if (s.empire) X.land(s, trip, title)
    else if (s.empirePending && s.stats.voyages >= 3) X.start(s)
  }
  function sail(s, to, mode) {
    if (s.seas?.unrest) return false
    if (
      s.world.event !== null ||
      s.battle ||
      s.prize ||
      s.home?.away ||
      s.club?.game ||
      !ports[to] ||
      to === s.port ||
      !['trade', 'safe', 'raid'].includes(mode)
    )
      return false
    const t = plan(s, to, mode)
    if (s.gold < t.bill || s.hp <= t.damage + 10) return false
    s.report = null
    if (s.seas) s.seas.order = null
    s.gold -= t.bill
    s.food = Math.max(0, s.food - t.food)
    s.hp -= t.damage
    const landIncome = s.world.officeGold + s.company.interest
    const before = s.stats.profit
    advance(s, t.days, true)
    E.spoil(s, t, C.reserved)
    t.earnings = s.stats.profit - before
    t.propertyIncome = s.world.officeGold + s.company.interest - landIncome
    s.stats.voyages++
    if (t.mode === 'raid') W.loyalty(s, -3)
    const roll = random(s) * 100
    t.kraken = t.mission?.kind === 'serpent' || (t.deep && (t.bait || roll < 2))
    if (t.bait) {
      s.admiralty.salvage -= 5
      s.admiralty.lure = false
    }
    if (roll >= t.risk) {
      arrive(s, t, 'Safe passage', t.spoiled ? 'The storm damaged some cargo.' : 'Your cargo is intact.')
      return true
    }
    const raid = !t.boss && mode === 'raid'
    const patrol = !t.mission && !t.pursuit && !t.kraken && !t.boss && !t.hunt && !raid && s.heat >= 3
    if (raid) {
      s.heat = Math.min(10, s.heat + 4)
      s.stats.raids++
      W.rep(s, -2, to)
    }
    const name = t.mission
      ? L.enemy(t.mission)
      : t.pursuit
        ? T.rivals[s.club.lost.rival]
        : t.kraken
          ? 'The Kraken'
          : t.hunt
            ? F.hunt(s).name
            : t.boss
              ? s.stage === 2
                ? 'The Shrike'
                : 'Admiral Voss'
              : raid
                ? t.convoy
                  ? 'Silver convoy'
                  : 'Merchant escort'
                : patrol
                  ? 'Crown patrol'
                  : t.level >= 2 && !X.firms.owns(s, 0)
                    ? 'Marlin hunters'
                    : 'Black Reef pirates'
    const max = t.pursuit
      ? 75 + 15 * s.club.lost.ship.type
      : t.boss
        ? s.stage === 2
          ? 88
          : 195
        : raid
          ? t.watch
            ? (t.convoy ? 175 : 85) + 15 * t.watch
            : 65
          : patrol
            ? 86
            : 48 + 3 * to
    s.battle = {
      trip: t,
      name,
      raid,
      patrol,
      max,
      hp: max,
      round: 1,
      focus: 0,
      record: 'The crews look to you for orders.',
    }
    F.begin(s)
    if (s.empire) X.legacy.begin(s)
    log(s, 'Encountered ' + name + ' off ' + ports[to][0] + '.')
    return true
  }

  function escapeChance(s) {
    return Math.min(
      95,
      55 +
        F.escapeBonus(s) +
        (has(s, 3) ? 20 : 0) +
        s.battle.round * 5 +
        (F.live(s.battle).some((v) => v.chain) ? 20 : 0)
    )
  }
  function turn(s, order) {
    const b = s.battle
    if (!F.allowed(s, order)) return false
    if (order === 'flee' && random(s) * 100 < escapeChance(s)) {
      arrive(s, b.trip, 'Broke away', F.escapeReport(s))
      return true
    }
    if (order !== 'yield') {
      F.round(s, order)
      if (s.prize && s.ships.length >= 60) {
        settle(s, 'ransom')
        b.record = 'Fleet full. ' + s.log[0].msg
        b.trip.conversion = b.record
      }
      if (b.hp <= 0) {
        const prize = b.trip.mission
          ? L.reward(b.trip.mission)
          : b.trip.kraken
            ? 6000
            : b.trip.hunt
              ? F.hunt(s).price
              : b.trip.boss
                ? 360
                : b.raid
                  ? 290 + 30 * b.trip.to
                  : b.patrol
                    ? 130
                    : 115 + b.trip.to * 12
        const bonus = b.raid
          ? (b.trip.convoy ? 220 : 0) + (s.world.career === 2 ? 160 : 0)
          : !b.trip.kraken && !b.patrol && !b.trip.hunt && s.world.career === 1
            ? 140
            : 0
        if (b.trip.kraken || b.trip.boss || b.trip.hunt) D.reward(s, b.trip.kraken ? 'essence' : 'seals')
        const salvage = F.prize(s)
        s.gold += prize + bonus
        log(s, b.name + ' defeated · ' + (prize + bonus) + ' gold and ' + salvage + ' salvage.')
        s.stats.victories++
        if (b.trip.boss) s.bossWin = true
        if (b.patrol) s.heat = Math.min(10, s.heat + 2)
        arrive(
          s,
          b.trip,
          'Victory',
          'You overcame ' +
            (b.trip.kraken && !b.trip.mission ? 'the Kraken' : b.name) +
            ' and gained ' +
            (prize + bonus) +
            ' gold and ' +
            salvage +
            ' salvage. ' +
            (b.trip.conversion || 'Spend salvage on cannon upgrades at the shipyard.') +
            F.debrief(s)
        )
        return true
      }
      if (F.relief(s)) {
        arrive(
          s,
          b.trip,
          'Pilot rescued',
          'You held the line for six rounds. The pilot led you past the reef and paid 360 gold.'
        )
        return true
      }
      if (F.line(s).length) return true
      // A boarding party without a surviving convoy must abandon its prize.
      // An outstanding stolen deed stays with the opponent for another attempt.
      if (s.prize) {
        delete s.prize
        delete b.trip.taken
        log(s, 'The boarding party abandoned the prize to save the crew.')
      }
      if (s.empire && X.crew.rescue(s)) {
        arrive(s, b.trip, 'Broke away', s.log[0].msg)
        return true
      }
    }
    const loss = E.loss(s, order === 'yield')
    s.gold -= loss
    const lost = hold(s)
    s.cargo.forEach((n, i) => {
      if (n) remove(s, i, Math.ceil(n / (order === 'yield' ? 4 : 2)))
    })
    s.hp = Math.max(15, s.hp)
    if (b.patrol) s.heat = 0
    arrive(
      s,
      b.trip,
      order === 'yield' ? 'Terms accepted' : 'Towed to shore',
      'Lost ' + loss + ' gold and ' + (lost - hold(s)) + ' cargo. Your ships survived.'
    )
    return true
  }
  // Check the full structure before replacing a save or displaying its text.
  function restore(raw) {
    const s = JSON.parse(raw)
    function check(ok) {
      if (!ok) throw Error('Invalid Caribbean Trader save')
    }
    const int = (n, min = 0, max = Number.MAX_SAFE_INTEGER) =>
      Number.isSafeInteger(n) && n >= min && n <= max
    const str = (x) => typeof x === 'string' && x.length <= 500 && !/[<>&]/.test(x)
    const place = (n) => int(n, 0, ports.length - 1)
    const list = (arr, fn, len) =>
      Array.isArray(arr) && (len === undefined || arr.length === len) && arr.every(fn)
    const counts = (row) => list(row, (n) => int(n), s.industry ? catalogue.length : goods.length)
    const fields = (obj, keys) => keys.every((k) => int(obj[k]))
    function trip(t) {
      return (
        place(t.to) &&
        (t.origin === undefined || place(t.origin)) &&
        int(t.w, 0, 4) &&
        (t.propertyIncome === undefined || int(t.propertyIncome)) &&
        ['wages', 'provisions', 'cargo', 'bonus', 'stormRisk'].every(
          (k) => t[k] === undefined || int(t[k])
        ) &&
        (t.watch === undefined || (t.mode === 'raid' && int(t.watch, 1, 2))) &&
        (t.level === undefined || int(t.level, 0, 6)) &&
        (t.spoiled === undefined ||
          (int(t.spoiled.i, 0, catalogue.length - 1) && int(t.spoiled.n, 1))) &&
        fields(t, ['days', 'food', 'bill', 'risk', 'damage', 'earnings']) &&
        typeof t.boss === 'boolean' &&
        ['trade', 'safe', 'raid'].includes(t.mode)
      )
    }
    check(s.version === 1 && int(s.seed, 0, 4294967295) && int(s.day, 1, 10000000) && place(s.port))
    check(
      fields(s, ['gold', 'food']) &&
        int(s.hp, s.battle ? 0 : 1, 100) &&
        int(s.heat, 0, 10) &&
        int(s.stage, 0, story.length)
    )
    check(!s.bossWin || (s.bossWin === true && [2, 6].includes(s.stage)))
    check(counts(s.cargo) && counts(s.cost) && list(s.stock, counts, ports.length))
    check(list(s.staff, (i) => int(i, 0, 3)) && list(s.visited, place) && s.visited.includes(s.port))
    check(fields(s.stats, Object.keys(start().stats)))
    check(list(s.log, (x) => int(x.day) && str(x.msg)) && s.log.length <= 100)
    check(
      int(s.next, 1) &&
        Array.isArray(s.ships) &&
        int(s.ships.length, 1, 60) &&
        list(
          s.ships,
          (b) => {
            if (!int(b.id, 0, s.next - 1) || !str(b.name) || !int(b.type, 0, hulls.length - 1))
              return false
            if (b.laidUp !== undefined && (!place(b.laidUp) || b.route || b === s.ships[0])) return false
            if ([b.prize, b.krakenBane, b.master].some((k) => k !== undefined && typeof k !== 'boolean'))
              return false
            const r = b.route
            return (
              !r ||
              (str(r.captain) &&
                place(r.from) &&
                place(r.to) &&
                r.to !== r.from &&
                fields(r, ['qty', 'unit', 'profit', 'trips']) &&
                int(r.good, 0, goods.length - 1) &&
                int(r.days, 1))
            )
          },
          s.ships.length
        ) &&
        new Set(s.ships.map((b) => b.id)).size === s.ships.length
    )
    check(!s.ships[0].route && free(s) >= 0)
    const j = s.job
    check(!j || (place(j.to) && int(j.i, 0, goods.length - 1) && fields(j, ['qty', 'end', 'reward'])))
    const b = s.battle
    check(
      !b ||
        (!s.report &&
          trip(b.trip) &&
          str(b.name) &&
          str(b.record) &&
          int(b.max, 1) &&
          int(b.hp, 1, b.max) &&
          int(b.round, 1) &&
          int(b.focus, 0, 28))
    )
    check(!s.report || (str(s.report.title) && str(s.report.detail) && trip(s.report.trip)))
    if (s.prize !== undefined)
      check(
        s.prize &&
          int(s.prize.type, 0, hulls.length - 1) &&
          str(s.prize.name) &&
          s.prize.name.length <= 24 &&
          ((b && !b.trip.kraken) ||
            ((s.report?.title === 'Victory' || (s.empire && s.report?.title === 'Pilot rescued')) &&
              !s.report.trip.kraken))
      )
    X.validate(s, check, int, list, place, str)
    E.validate(s, check, int, list)
    W.validate(s, check, int, list, place, str)
    P.validate(s, check, int, list, place)
    F.validate(s, check, int, str)
    C.validate(s, check, int, place)
    D.validate(s, check, int, list)
    H.validate(s, check, int, list)
    T.validate(s, check, int, list, str)
    L.validate(s, check, int, list, place, str)
    if (s.prize?.deed) check(s.club?.lost && s.prize.name === s.club.lost.ship.name)
    return s
  }
  const createIndustry = typeof module !== 'undefined' ? require('./craft') : createCraft
  const D = createIndustry({ goods, ports, log, free, remove, world: () => W, company: () => C })
  const catalogue = D.catalogue
  const economy = typeof module !== 'undefined' ? require('./economy') : createEconomy
  const E = economy({
    D,
    base,
    goods: catalogue,
    ports,
    hulls,
    convoy,
    total,
    has,
    news,
    world: () => W,
    remove,
    random,
  })
  const { quote } = E
  const create = typeof module !== 'undefined' ? require('./world') : createWorld
  const W = create({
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
  })
  const naval = typeof module !== 'undefined' ? require('./naval') : createNaval
  const F = naval({ getGame: () => G, living: () => L, W, ports, hulls, convoy, has, log, random })
  const company = typeof module !== 'undefined' ? require('./company') : createCompany
  const passageRules = typeof module !== 'undefined' ? require('./passage') : createPassage
  const P = passageRules({ ports, goods: catalogue, remove, log })
  const C = company({
    empire: () => X,
    P,
    living: () => L,
    W,
    E,
    F,
    ports,
    goods,
    log,
    quote,
    trade,
    total,
    routeDays,
    bond,
  })
  const haven = typeof module !== 'undefined' ? require('./haven') : createHaven
  const H = haven({ D, E, F, W, C, ports, advance, log, remove, convoy, officers, random, free, hulls })
  const tables = typeof module !== 'undefined' ? require('./tables') : createTables
  const T = tables({ H, D, W, C, ports, officers, hulls, yard, recall, log, random })
  const living = typeof module !== 'undefined' ? require('./living') : createLiving
  const L = living({ W, F, H, D, ports, goods, officers, convoy, remove, log, yard })
  const G = {
    remove,
    P,
    L,
    H,
    T,
    D,
    catalogue,
    E,
    W,
    F,
    C,
    log,
    goods,
    ports,
    hulls,
    officers,
    weather,
    story,
    start,
    restore,
    hold,
    free,
    total,
    convoy,
    has,
    forecast,
    quote,
    news,
    ready,
    limit,
    trade,
    purchase,
    manage,
    yard,
    settle,
    routeDays,
    hire,
    bond,
    best,
    assign,
    routeCaptain,
    recall,
    advance,
    work,
    supply,
    contract,
    claim,
    complete,
    plan,
    sail,
    turn,
    intent: F.intent,
    escapeChance,
    leg,
  }
  const empire = typeof module !== 'undefined' ? require('./empire') : createEmpire
  const X = empire(G)
  G.X = X
  return G
})()
if (typeof module !== 'undefined') module.exports = Trader
