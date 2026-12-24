// The cabin is opt-in. A voyage keeps the opposition it previewed even if
// a war ends, or a captain moves, during the crossing.
function createLiving({ W, F, H, D, ports, goods, officers, convoy, remove, log, yard }) {
  const careers = ['Merchant', 'Buccaneer', 'Diplomat', 'Explorer']
  const skills = [
    ['Customs duty −2 points', 'Route margin share +5 points', 'Negotiate premium siege contracts'],
    ['+3 battle strength', '+5 more battle strength', 'Press a captive into service without a fee'],
    ['Truces cost half', '+1 standing after a victory', 'Broker peace at a besieged port'],
    ['Survey without spending provisions', '−5 storm damage', 'Reveal the cache on every chart'],
  ]
  const equipment = [
    ['Salt-stained coat', 'Captain', 'No equipment', 'Your first command'],
    ['Admiral’s blues', 'Conqueror', 'Lion signet', 'Take a port · +5 battle strength'],
    ['Moonlit silks', 'Reef walker', 'Pearl compass', 'Find a cache · −1 day at sea'],
    ['Ember doublet', 'Peacemaker', 'Silver tongue', 'Befriend a rival · +2 morale per voyage'],
  ]
  // The three captains command the last three houses. An acquisition
  // retires their private feuds, including an interception already plotted.
  const acquired = (s, i) => !!s.empire?.firms.houses[i + 2]?.owned
  const names = ['Red Nell', 'Jack Brine', 'Mara Vane']
  const motives = [
    'A relentless privateer. She wants to command the largest fleet.',
    'A smuggler who hoards gold and preys on rich convoys.',
    'A proud corsair. She never forgives a broken truce.',
  ]
  const requests = [
    [
      1,
      2,
      '“A gale took the mast clean off my second ship. Get me timber in Nassau and I’ll keep the strait clear for you.”',
    ],
    [
      3,
      5,
      '“The customs men have my coffee in a locked shed. Bring a fresh load to Willemstad and we’ll call it even.”',
    ],
    [
      4,
      4,
      '“My mother’s dye house in San Juan stands empty. Fill her vats and my crew will see you safely home.”',
    ],
  ]
  const governors = [
    'Treasurer · 24 gold daily',
    'Shipwright · repair 30 on arrival',
    'Warden · −25 risk here, harder to capture',
  ]
  const sites = ['Castaway Cay', 'Echo Caverns', 'Widow’s Wreck']
  const ambitions = [
    'Visit five ports',
    'Collect six salvage',
    'Earn 1,000 trade profit',
    'Win three battles',
  ]
  const pairs = [
    [0, 1],
    [0, 2],
    [0, 3],
    [1, 2],
    [1, 3],
    [2, 3],
  ]
  const limit = (n) => Math.max(0, Math.min(100, n))
  const flag = (s, p) => s.seas?.owners[p] ?? W.flag[p]
  const banner = (s, p) => W.guild[flag(s, p)] || 'Your colours'
  const init = (s) =>
    (s.seas ??= {
      name: 'Morgan',
      portrait: 0,
      background: -1,
      xp: 0,
      levels: [0, 0, 0, 0],
      unlocked: [true, false, false, false],
      wear: [0, 0, 0],
      owners: [...W.flag],
      governors: ports.map(() => -1),
      commission: -1,
      war: null,
      nextWar: Math.max(15, s.day + 2),
      season: 0,
      rivals: names.map((_, i) => ({
        to: [2, 1, 5][i],
        gold: 350 + i * 250,
        rank: 0,
        status: 'free',
        hate: 0,
        beaten: 0,
        stolen: 0,
        broken: 0,
        wins: 0,
      })),
      order: null,
      parts: 0,
      spent: 0,
      finds: 0,
      chart: null,
      curse: false,
      settlement: false,
      rest: 0,
      legend: null,
      bonds: officers.map(() => ({ trust: 55, ship: '', estate: -1, dream: false })),
      rapport: [0, -1, 0, 0, 1, 0],
      dates: [0, 0, 0],
      partner: -1,
      lastDate: 0,
      neglect: 0,
      unrest: false,
    })
  const lvl = (s, i) => s.seas?.levels[i] || 0
  const points = (x) => Math.min(12, 1 + Math.floor(x.xp / 4)) - x.levels.reduce((a, b) => a + b, 0)
  const power = (s) =>
    (lvl(s, 1) ? 3 : 0) +
    (lvl(s, 1) >= 2 ? 5 : 0) +
    (s.seas?.wear[2] === 1 ? 5 : 0) +
    5 * (s.seas?.rivals.filter((r) => r.status === 'crew').length || 0)
  const risk = (s, p) =>
    (s.seas?.governors[p] === 2 ? 25 : 0) +
    (s.seas?.rivals.some((r) => r.status === 'friend' && r.to === p) ? 20 : 0)
  const noAction = (s) => !s.seas || s.battle || s.prize || s.club?.game || s.world.event !== null
  function create(s, name, i, b) {
    if (
      noAction(s) ||
      !H.validName(name) ||
      !Number.isInteger(i) ||
      i < 0 ||
      i > 5 ||
      !careers[b] ||
      s.seas.background !== -1
    )
      return false
    Object.assign(s.seas, { name, portrait: i, background: b })
    s.seas.levels[b] = 1
    log(s, 'Captain ' + name + ' signed the ship’s papers as a ' + careers[b] + '.')
    return 'Welcome aboard, Captain ' + name + '.'
  }
  function learn(s, i) {
    const x = s.seas
    if (noAction(s) || x.background < 0 || !careers[i] || points(x) < 1 || lvl(s, i) >= 3) return false
    return skills[i][x.levels[i]++]
  }
  function equip(s, i) {
    if (noAction(s) || !Number.isInteger(i) || i < 0 || i >= 12 || !s.seas.unlocked[i % 4]) return false
    s.seas.wear[Math.floor(i / 4)] = i % 4
    return 'Equipped ' + equipment[i % 4][Math.floor(i / 4)] + '.'
  }
  function daily(s) {
    const x = s.seas
    if (!x) return
    for (const [i, r] of x.rivals.entries()) {
      if (acquired(s, i) || ['crew', 'captive'].includes(r.status)) continue
      r.gold += [34, 48, 30][i]
      if (r.rank < 3 && r.gold >= 1000 + 600 * r.rank) {
        r.gold -= 700 + 400 * r.rank
        r.rank++
        log(s, names[i] + ' refitted a squadron at ' + ports[r.to][0] + '.')
      }
      if (s.day % (6 + i) === 0) {
        r.to = (r.to + 2 + i) % 7
        if (x.order?.kind === 'rival' && x.order.i === i) x.order = null
      }
    }
    const income =
      x.governors.filter((g) => g === 0).length * 24 +
      s.staff.reduce((n, i) => n + (x.bonds[i].ship ? 16 : 0) + (x.bonds[i].estate >= 0 ? 8 : 0), 0)
    s.gold += income
    s.world.officeGold += income
    if (x.war && s.day > x.war.end) {
      const { blocked: p, attack, aid } = x.war
      if (!s.empire?.estates.deeds[p][7] && aid + (x.governors[p] === 2 ? 1 : 0) < 2) {
        x.owners[p] = attack
        x.governors[p] = -1
        log(s, W.guild[attack] + ' captured ' + ports[p][0] + '.')
      } else log(s, ports[p][0] + ' held the line. The blockade lifted.')
      x.war = null
      x.nextWar = s.day + 6
      if (x.order?.kind === 'commission') x.order = null
    }
    if (!x.war && s.day >= x.nextWar) {
      // The first blockade teaches the Havana run. Later conflicts follow
      // fleet movements and the changing balance of power.
      const blocked = x.season ? (x.season * 3 + x.rivals[x.season % 3].to + 1) % 7 : 1,
        defence = flag(s, blocked)
      let attack = (x.season + Math.floor(x.season / 7)) % 3
      if (attack === defence) attack = (attack + 1) % 3
      x.war = { attack, defence, blocked, end: s.day + 11, aid: 0, sortie: false }
      x.season++
      log(
        s,
        W.guild[attack] +
          ' blockades ' +
          ports[blocked][0] +
          '. Deliver ' +
          goods[ports[blocked][5]][0] +
          ' or fight for a commission.'
      )
    }
  }
  function intercept(s, r) {
    const x = s.seas
    if (!x) return false
    const i = x.rivals.findIndex(
      (a, i) => !acquired(s, i) && a.to === r.to && a.status === 'free' && a.hate >= 2
    )
    if (i < 0 || (s.day + r.trips + i) % 3) return false
    x.rivals[i].gold += Math.floor((r.unit * r.qty) / 2)
    log(s, names[i] + ' seized a shipment near ' + ports[r.to][0] + '.')
    return true
  }
  function treaty(s, i, choice) {
    const x = s.seas,
      r = x?.rivals[i]
    if (noAction(s) || !r || acquired(s, i)) return false
    const [good, dest] = requests[i]
    const change = (status, hate, msg) => {
      r.status = status
      r.hate = hate
      log(s, names[i] + ' · ' + msg)
      return msg
    }
    if (choice === 'pact' && r.status === 'free') {
      const cost = lvl(s, 2) ? 125 : 250
      if (s.gold < cost) return false
      s.gold -= cost
      if (x.order?.kind === 'rival' && x.order.i === i) x.order = null
      return change('pact', 0, 'A truce until you break it.')
    }
    if (r.status === 'pact' && s.port === dest) {
      const cost = choice === 'bargain' && lvl(s, 0) >= 2 ? 3 : 6
      if ((choice === 'deliver' || (choice === 'bargain' && lvl(s, 0) >= 2)) && s.cargo[good] >= cost) {
        remove(s, good, cost)
        x.xp += 3
        x.unlocked[3] = true
        return change('friend', 0, 'A promise kept. +3 XP and an ally at sea.')
      }
      if (choice === 'survey' && lvl(s, 3) >= 2 && fragments(s) > 0) {
        x.spent++
        x.xp += 3
        x.unlocked[3] = true
        return change('friend', 0, 'They take your chart fragment. +3 XP and an ally at sea.')
      }
    }
    if (choice === 'break' && ['pact', 'friend'].includes(r.status)) {
      r.broken++
      return change('free', 4, 'Betrayal! Watch your trade routes.')
    }
    if (r.status !== 'captive') return false
    if (choice === 'ransom') {
      const cash = 200 + Math.floor(r.gold / 2)
      s.gold += cash
      r.gold = Math.floor(r.gold / 2)
      return change('free', Math.max(2, r.hate), 'Paid ' + cash + ' gold. Revenge is coming.')
    }
    if (choice === 'friend') {
      x.unlocked[3] = true
      return change('friend', 0, 'An ally patrols your route. Ember regalia unlocked.')
    }
    if (choice === 'recruit') {
      const cost = lvl(s, 1) === 3 ? 0 : 650
      if (s.gold < cost) return false
      s.gold -= cost
      return change('crew', 0, 'Joined your crew. +5 strength.')
    }
    return false
  }
  function commission(s, i) {
    if (noAction(s) || !Number.isInteger(i) || i < -1 || i > 2) return false
    const x = s.seas
    if (x.order?.kind === 'commission') x.order = null
    x.commission = i
    return i === -1 ? 'You sail under neutral colours.' : 'Letter of marque signed.'
  }
  function aid(s, peace = false) {
    const x = s.seas,
      w = x?.war
    if (noAction(s) || !w || w.blocked !== s.port || w.aid >= 2) return false
    const i = ports[s.port][5]
    if (peace) {
      if (lvl(s, 2) !== 3) return false
      w.aid = 2
      w.end = s.day
    } else {
      if (s.cargo[i] < 6) return false
      remove(s, i, 6)
      const fee = goods[i][1] * (lvl(s, 0) === 3 ? 20 : 15)
      s.gold += fee
      w.aid++
      W.rep(s, 2)
      return 'Delivered relief for ' + fee + ' gold.'
    }
    return 'Peace brokered. The blockade lifts tomorrow.'
  }
  function appoint(s, i) {
    if (
      noAction(s) ||
      flag(s, s.port) !== 3 ||
      !governors[i] ||
      s.seas.governors[s.port] === i ||
      s.gold < 350
    )
      return false
    s.gold -= 350
    s.seas.governors[s.port] = i
    return 'Governor appointed in ' + ports[s.port][0] + '.'
  }
  const canInvade = (s) => convoy(s).length >= 3 && s.stats.victories >= 4
  function route(s, kind, i) {
    const x = s.seas,
      w = x?.war
    if (kind === 'rival' && !acquired(s, i) && x.rivals[i]?.status === 'free') return x.rivals[i].to
    if (
      kind === 'commission' &&
      w &&
      !w.sortie &&
      x.commission >= 0 &&
      [w.attack, w.defence].includes(x.commission)
    )
      return w.blocked
    if (kind === 'siege' && canInvade(s) && ports[i] && flag(s, i) !== 3 && w?.blocked !== i) return i
    if (x.legend && kind === x.legend.kind) return x.legend.to
    return -1
  }
  function order(s, kind, i = 0) {
    if (noAction(s)) return false
    const to = route(s, kind, i)
    if (to < 0 || s.port === to) return false
    s.seas.order = { kind, i, to }
    return true
  }
  function encounter(s, to, days) {
    const x = s.seas
    if (!x) return null
    const o = x.order
    if (o?.to === to && route(s, o.kind, o.i) === to) {
      const w = x.war
      if (o.kind === 'rival') return { ...o, rank: x.rivals[o.i].rank }
      if (o.kind === 'commission')
        return s.day + days <= w.end ? { ...o, rank: 1, attack: x.commission === w.attack } : null
      return { ...o, rank: 3 }
    }
    const i = x.rivals.findIndex(
      (r, i) =>
        !acquired(s, i) &&
        r.status === 'free' &&
        r.hate >= 2 &&
        (r.to === to ||
          (s.stats.voyages + i) % [3, 5, 4][i] === 0 ||
          (i === 1 && s.gold > 5000) ||
          (i === 2 && r.broken && to === 5))
    )
    return i < 0 ? null : { kind: 'rival', to, i, rank: x.rivals[i].rank }
  }
  const enemy = (m) =>
    m.kind === 'rival'
      ? names[m.i]
      : {
          ghost: 'The Hollow Armada',
          serpent: 'The Leviathan',
          siege: 'Island guard',
          commission: m.attack ? 'Relief squadron' : 'Blockade squadron',
        }[m.kind]
  function fleet(m) {
    const ghost = m.kind === 'ghost',
      n = m.rank
    return [
      [enemy(m), [0, 1, 4, 2][n], 72 + n * 36, 'Leader'],
      ['Windward', 3, 40 + n * 10, 'Cutter'],
      [ghost ? 'Pale Lantern' : 'Ironclad', 4, 85, ghost ? 'Tender' : 'Guard'],
    ]
      .slice(0, Math.min(3, n + 1))
      .map(([name, type, hp, role]) => ({ name, type, hp, max: hp, role }))
  }
  const reward = (m) => [180, 310, 500, 850][m.rank] + (['serpent', 'ghost'].includes(m.kind) ? 1200 : 0)

  const fragments = (s) => s.world.fragments + s.seas.parts - s.seas.spent
  const adjacent = (a, b) => Math.abs((a % 4) - (b % 4)) + Math.abs((a >> 2) - (b >> 2)) === 1
  const reachable = (c, i) =>
    Number.isInteger(i) && i >= 0 && i < 16 && !c.seen.includes(i) && c.seen.some((j) => adjacent(j, i))
  const clue = (c) => {
    const d = c.tiles.indexOf(4),
      a = c.seen.at(-1)
    const north = d >> 2 < a >> 2 ? 'North' : ''
    const across = d % 4 < a % 4 ? 'west' : d % 4 > a % 4 ? 'east' : ''
    return [north, across].filter(Boolean).join(' ')
  }
  function map(s, buy = false) {
    const x = s.seas
    if (noAction(s) || x.chart || x.legend) return false
    if (buy) {
      if (s.gold < 125 || fragments(s) >= 3) return false
      s.gold -= 125
      x.parts++
      return 'A chart fragment from the map seller.'
    }
    if (fragments(s) < 3) return false
    x.spent += 3
    // A separate deterministic stream keeps weather and battles unchanged.
    let seed = (s.seed ^ Math.imul(x.finds + 1, 2654435761)) >>> 0
    const roll = (n) => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
      return Math.floor((seed / 4294967296) * n)
    }
    const site = (s.port + x.finds + (seed % 3)) % 3,
      tiles = Array.from({ length: 16 }, () => roll(3))
    const start = roll(4) + 12
    tiles[start] = 0
    tiles[roll(4) + 4] = 3
    tiles[roll(4)] = 4
    x.chart = {
      tiles,
      site,
      seen: [start],
      note: 'Landfall. Follow the compass or search for a village.',
    }
    return sites[site]
  }
  function survey(s, i) {
    const x = s.seas,
      c = x?.chart
    if (noAction(s) || !c || !reachable(c, i) || (!lvl(s, 3) && s.food < 1)) return false
    if (!lvl(s, 3)) s.food--
    c.seen.push(i)
    if (c.tiles[i] === 4) {
      x.finds++
      x.xp += 4
      x.unlocked[2] = true
      x.chart = null
      D.reward(s, 'relics')
      const loot = 500 + 100 * c.site
      s.gold += loot
      let note = loot + ' gold, a relic and the Reef walker set.'
      if (x.finds % 3 === 1) {
        x.curse = true
        note += ' A cursed idol drains morale until the guardian falls.'
      } else if (x.finds % 3 === 2 && s.ships.length < 60) {
        const name = 'Star of Orinoco ' + Math.ceil(x.finds / 3)
        s.ships.push({ id: s.next++, type: 4, name, master: true, prize: true })
        note += ' The legendary frigate ' + name + ' joins you.'
      } else {
        s.admiralty.salvage += 12
        note += ' 12 salvage recovered.'
      }
      x.legend = { kind: x.finds % 2 ? 'serpent' : 'ghost', to: (s.port + c.site + 1) % 7, note }
      log(s, note)
      return note
    }
    if (c.tiles[i] === 0)
      c.note = ['Palm grove', 'Still pool', 'Driftwood'][c.site] + '. A safe crossing.'
    if (c.tiles[i] === 1) {
      W.loyalty(s, -3)
      c.note = ['Fire ants', 'Rockfall', 'Jagged coral'][c.site] + '! −3 morale.'
    }
    if (c.tiles[i] === 2) {
      s.admiralty.salvage++
      c.note = 'An abandoned camp. +1 salvage.'
    }
    if (c.tiles[i] === 3) {
      x.settlement = true
      c.note = 'Hidden village found. Free provisions every seven days.'
    }
    return c.note
  }
  function village(s) {
    const x = s.seas
    if (noAction(s) || !x.settlement || x.rest > s.day) return false
    x.rest = s.day + 7
    s.food += 12
    W.loyalty(s, 6)
    return 'Village supplies · +12 food and +6 morale.'
  }
  const fulfilled = (s, i) =>
    [s.visited.length >= 5, s.admiralty.salvage >= 6, s.stats.profit >= 1000, s.stats.victories >= 3][i]
  function gift(s, i, kind, id) {
    const x = s.seas,
      b = x?.bonds[i]
    if (noAction(s) || !b || !s.staff.includes(i)) return false
    if (kind === 'ship') {
      const a = yard(s, id)
      if (b.ship || !a || a.reason || a.stored || a.v === s.ships[0]) return false
      b.ship = a.v.name
      s.ships.splice(s.ships.indexOf(a.v), 1)
    } else if (kind === 'estate') {
      if (b.estate >= 0 || s.gold < 900) return false
      b.estate = s.port
      s.gold -= 900
    } else if (kind === 'dream') {
      if (b.dream || !fulfilled(s, i)) return false
      b.dream = true
      x.xp += 3
    } else return false
    b.trust = limit(b.trust + 25)
    W.loyalty(s, 8)
    return officers[i][0] + ' · +25 loyalty, +8 morale.'
  }
  function mediate(s, j) {
    const x = s.seas
    if (noAction(s) || !pairs[j]?.every((i) => s.staff.includes(i)) || x.rapport[j] >= 3 || s.gold < 80)
      return false
    s.gold -= 80
    x.rapport[j]++
    for (const i of pairs[j]) x.bonds[i].trust = limit(x.bonds[i].trust + 5)
    return 'A shared supper. Both officers gain 5 loyalty.'
  }
  const letters = [
    [
      '“I never knew a customs ledger could be so funny.”',
      '“From these rooftops we could sail anywhere.”',
      '“Leave a page for the two of us.”',
    ],
    [
      '“Caught you looking back to make sure I was there.”',
      '“When the thunder comes, stay.”',
      '“You’re the first person I’ve brought up here.”',
    ],
    [
      '“My father built this jetty. I still count his nails.”',
      '“Keep the low part. I’ll follow you in.”',
      '“I want to hear that tune in every harbour.”',
    ],
  ]
  const dates = [
    ['Trade tall tales at the quay', 'Follow Inez to a rooftop theatre', 'Write the ending together'],
    ['Race Ruby to the headland', 'Watch a storm roll in', 'Share a secret at the lighthouse'],
    ['Walk the old harbour', 'Learn a duet with Celeste', 'Play for the evening tide'],
  ]
  function date(s, i) {
    const x = s.seas
    if (noAction(s) || !dates[i] || x.partner !== -1 || x.lastDate === s.day) return false
    if (x.dates[i] === 3) {
      x.partner = i
      W.loyalty(s, 15)
      return H.companions[i][0] + ' joins you for life. +3 morale after each voyage.'
    }
    if (H.companion(s) !== i || s.gold < 35) return false
    s.gold -= 35
    x.dates[i]++
    x.lastDate = s.day
    W.loyalty(s, 5)
    const note = H.companions[i][0] + ' · ' + letters[i][x.dates[i] - 1]
    log(s, note)
    return note
  }
  const deserter = (s) =>
    s.staff.slice().sort((a, b) => s.seas.bonds[a].trust - s.seas.bonds[b].trust)[0]
  function settle(s, choice) {
    const x = s.seas
    if (noAction(s) || !x.unrest || !['pay', 'stand', 'talk'].includes(choice)) return false
    if (choice === 'pay') {
      if (s.gold < 180) return false
      s.gold -= 180
    } else if (choice === 'talk') {
      if (lvl(s, 2) < 2) return false
    } else {
      const i = deserter(s)
      if (i !== undefined) {
        s.staff = s.staff.filter((j) => j !== i)
        log(s, officers[i][0] + ' deserted. Rehire at the docks.')
      } else s.food = Math.floor(s.food / 2)
    }
    x.unrest = false
    x.neglect = 0
    W.loyalty(s, 35)
    for (const i of s.staff) x.bonds[i].trust = limit(x.bonds[i].trust + 15)
    return 'Order restored · +35 morale.'
  }
  function voyage(s, t, win) {
    const x = s.seas
    x.xp += win ? 3 : 1
    if (s.stats.voyages % 3 === 0) x.parts++
    if (win && lvl(s, 2) >= 2) W.rep(s, 1)
    W.loyalty(s, (x.partner >= 0 ? 3 : 0) + (x.wear[2] === 3 ? 2 : 0) - (x.curse ? 6 : 0))
    for (const [j, p] of pairs.entries()) {
      if (!p.every((i) => s.staff.includes(i))) continue
      const change = t.mode === 'raid' && p.includes(2) ? -1 : win ? 1 : s.world.morale < 35 ? -1 : 0
      x.rapport[j] = Math.max(-3, Math.min(3, x.rapport[j] + change))
    }
    for (const i of s.staff) {
      const b = x.bonds[i],
        friends = pairs.reduce(
          (n, p, j) =>
            n + (p.includes(i) && p.every((k) => s.staff.includes(k)) ? Math.sign(x.rapport[j]) : 0),
          0
        )
      b.trust = limit(b.trust + friends + (s.world.morale < 35 ? -10 : win ? 5 : 1))
    }
    if (s.world.morale < 25 || s.staff.some((i) => x.bonds[i].trust < 15)) x.neglect++
    else x.neglect = 0
    if (x.neglect >= 2) x.unrest = true
  }
  function land(s, t, title) {
    const x = s.seas
    if (!x) return
    const win = title === 'Victory',
      m = t.mission
    voyage(s, t, win)
    if (x.governors[s.port] === 1) F.restoreHull(s, 30)
    let note = ''
    if (m?.kind === 'rival') {
      const r = x.rivals[m.i]
      r.to = (s.port + 1 + m.i) % 7
      if (t.taken) r.stolen++
      if (win) {
        r.status = 'captive'
        r.beaten++
        r.hate += t.taken ? 3 : 1
        r.rank = Math.max(0, r.rank - 1)
        note = names[m.i] + ' is your prisoner. Decide their fate in the cabin.'
      } else {
        r.gold += 250
        r.wins++
        r.hate = t.taken ? 4 : Math.max(0, r.hate - 1)
        note = names[m.i] + ' sailed away with fresh spoils.'
      }
    } else if (win && m) {
      if (m.kind === 'siege') {
        x.owners[s.port] = 3
        x.governors[s.port] = -1
        x.unlocked[1] = true
        if (x.war?.blocked === s.port) {
          x.war = null
          x.nextWar = s.day + 6
        }
        note = ports[s.port][0] + ' flies your colours. Appoint a governor. Admiral’s blues unlocked.'
      } else if (m.kind === 'commission') {
        const w = x.war
        w.sortie = true
        w.aid = m.attack ? 0 : 2
        w.end = s.day
        note = m.attack
          ? 'Defences broken. The island falls tomorrow unless resupplied.'
          : 'The relief fleet got through. The blockade lifts tomorrow.'
      } else {
        x.curse = false
        x.legend = null
        x.xp += 3
        note = 'The waters are calm. You can assemble another chart.'
      }
    }
    if (x.unrest) note += ' Mutiny! Settle the dispute before sailing.'
    else if (x.neglect) note += ' The crew are close to mutiny.'
    if (note) {
      log(s, note)
      s.report.detail = (s.report.detail + ' ' + note).slice(0, 500)
    }
  }

  function validate(s, check, int, list, place, str) {
    const x = s.seas
    const bool = (n) => typeof n === 'boolean'
    const range = (a, b) => (n) => int(n, a, b)
    const fields = (o, keys) => keys.split(' ').every((k) => int(o[k]))
    const validOrder = (m) =>
      x &&
      place(m.to) &&
      ['rival', 'commission', 'siege', 'serpent', 'ghost'].includes(m.kind) &&
      int(m.i, 0, m.kind === 'rival' ? 2 : 6)
    for (const t of [s.battle?.trip, s.report?.trip]) {
      if (!t?.mission) continue
      const m = t.mission
      check(
        validOrder(m) &&
          m.to === t.to &&
          int(m.rank, 0, 3) &&
          (t.taken === undefined || (m.kind === 'rival' && t.taken === true)) &&
          t.mode === 'trade' &&
          !t.hunt &&
          !t.boss &&
          !t.pursuit &&
          t.kraken === (m.kind === 'serpent')
      )
      if (m.kind === 'commission')
        check(bool(m.attack) && (t !== s.battle?.trip || x.war?.blocked === t.to))
    }
    if (x === undefined) return
    check(
      x &&
        H.validName(x.name) &&
        int(x.portrait, 0, 5) &&
        int(x.background, 0, 3) &&
        fields(x, 'xp season nextWar parts spent finds rest lastDate neglect') &&
        fragments(s) >= 0
    )
    check(
      list(x.levels, range(0, 3), 4) &&
        points(x) >= 0 &&
        x.levels[x.background] > 0 &&
        list(x.unlocked, bool, 4) &&
        list(x.wear, (i) => int(i, 0, 3) && x.unlocked[i], 3)
    )
    check(
      list(x.owners, range(0, 3), 7) &&
        list(x.governors, (g, p) => int(g, -1, 2) && (g === -1 || x.owners[p] === 3), 7) &&
        int(x.commission, -1, 2)
    )
    const w = x.war
    check(
      w === null ||
        (place(w.blocked) &&
          int(w.end, s.day) &&
          int(w.attack, 0, 2) &&
          w.defence === x.owners[w.blocked] &&
          w.attack !== w.defence &&
          int(w.aid, 0, 2) &&
          bool(w.sortie))
    )
    check(
      list(
        x.rivals,
        (r) =>
          place(r.to) &&
          fields(r, 'gold hate beaten stolen broken wins') &&
          int(r.rank, 0, 3) &&
          ['free', 'friend', 'crew', 'captive', 'pact'].includes(r.status),
        3
      )
    )
    check(x.order === null || validOrder(x.order))
    const c = x.chart
    check(
      c === null ||
        (!x.legend &&
          list(c.tiles, range(0, 4), 16) &&
          c.tiles.filter((t) => t === 4).length === 1 &&
          int(c.site, 0, 2) &&
          str(c.note) &&
          list(c.seen, (i) => int(i, 0, 15) && c.tiles[i] !== 4) &&
          c.seen.length &&
          c.seen[0] >= 12 &&
          c.tiles.indexOf(4) < 4 &&
          c.seen.every((v, i) => !i || c.seen.slice(0, i).some((a) => adjacent(a, v))) &&
          new Set(c.seen).size === c.seen.length)
    )
    check(
      x.legend === null ||
        (['ghost', 'serpent'].includes(x.legend.kind) && place(x.legend.to) && str(x.legend.note))
    )
    check(
      [x.curse, x.settlement, x.unrest].every(bool) &&
        int(x.partner, -1, 2) &&
        list(x.dates, range(0, 3), 3) &&
        list(x.rapport, range(-3, 3), 6)
    )
    check(
      list(
        x.bonds,
        (b) => int(b.trust, 0, 100) && str(b.ship) && int(b.estate, -1, 6) && bool(b.dream),
        4
      )
    )
  }
  return {
    requests,
    letters,
    init,
    validate,
    careers,
    skills,
    equipment,
    names,
    motives,
    governors,
    sites,
    ambitions,
    pairs,
    dates,
    flag,
    banner,
    lvl,
    points,
    power,
    risk,
    create,
    learn,
    equip,
    daily,
    intercept,
    treaty,
    commission,
    aid,
    appoint,
    canInvade,
    route,
    order,
    encounter,
    enemy,
    fleet,
    reward,
    fragments,
    reachable,
    clue,
    map,
    survey,
    village,
    fulfilled,
    gift,
    mediate,
    date,
    deserter,
    settle,
    land,
  }
}
if (typeof module !== 'undefined') module.exports = createLiving
