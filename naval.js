// Fleet rules are independent of the renderer. Positions are derived from the
// sailing order, so changes to the formation also survive a save and reload.
function createNaval({ getGame, living, W, ports, hulls, convoy, has, log, random }) {
  const hunts = [
    ['Jack Brine', 'Intercept the salt thieves before the next convoy leaves.', 1, 74, 0, 490],
    [
      'The Widow',
      'Break the curse on the eastern wharves. A tender restores the lead ship.',
      4,
      98,
      1,
      820,
    ],
    ['Captain Glass', 'The stolen customs chest is aboard a guarded brig.', 2, 132, 2, 1260],
    ['The Choir', 'Three ships. The cutter rallies the others during heavy assaults.', 5, 166, 3, 1850],
    [
      'The Regent',
      'Unseat the self-styled king of the narrows. Expect a guard and a tender.',
      3,
      200,
      4,
      2700,
    ],
    [
      'Mother Tempest',
      'The last captain of the old alliance is waiting beyond the reef.',
      6,
      268,
      5,
      4000,
    ],
  ]
  const cannons = [
    ['Deck cannons', 0, 0, 0],
    ['Bronze cannons', 380, 0, 5],
    ['Tempest cannons', 950, 2, 11],
    ['Sovereign cannons', 2000, 5, 20],
  ]
  const init = () => ({ cleared: 0, salvage: 0, to: null, krakens: 0, lure: false })
  const deep = (s) => convoy(s).length >= 3 && (s.stats.voyages >= 20 || s.admiralty.cleared >= 6)
  function lure(s) {
    const a = s.admiralty
    if (s.battle || (!a.lure && (!deep(s) || a.salvage < 5))) return false
    a.lure = !a.lure
    log(s, a.lure ? 'Kraken hunt ready. Take an unclaimed direct crossing.' : 'Kraken hunt cancelled.')
    return true
  }
  const hunt = (s) => {
    const { cleared, to } = s.admiralty
    const [name, story, dest, hp, kind, price] = hunts[cleared % hunts.length]
    const cycle = Math.floor(cleared / hunts.length)
    return {
      name,
      story,
      to: to ?? (dest === s.port ? (dest + 1) % ports.length : dest),
      hp: hp + Math.min(cycle, 10) * 40,
      kind,
      price: price + Math.min(cycle, 10) * 250 + (s.world.career === 1 ? 140 : 0),
      cycle,
    }
  }
  function track(s) {
    if (s.battle) return false
    const h = hunt(s)
    const dropping = s.admiralty.to !== null
    s.admiralty.to = dropping ? null : h.to
    log(s, dropping ? 'Bounty set aside.' : 'Tracking ' + h.name + ' off ' + ports[h.to][0] + '.')
    return true
  }
  // The existing save's hp belongs to the flagship. An unmarked escort is sound.
  const hp = (s, v) => (v === s.ships[0] ? s.hp : (v.hull ?? 100))
  function set(s, v, n) {
    n = Math.max(0, Math.min(100, n))
    if (v === s.ships[0]) s.hp = n
    else v.hull = n
  }
  const repairBill = (s) => convoy(s).reduce((bill, v) => bill + 2 * (100 - hp(s, v)), 0)
  function restoreHull(s, amount) {
    for (const v of convoy(s)) if (hp(s, v) < 100) set(s, v, hp(s, v) + amount)
  }
  function lead(s, id, escort = false) {
    const i = s.ships.findIndex((v) => v.id === id && !v.route && !v.duty && v.laidUp === undefined)
    if (s.battle || i <= 0 || !hp(s, s.ships[i])) return false
    const v = s.ships[i]
    if (!escort) {
      s.ships[0].hull = s.hp
      s.hp = v.hull ?? 100
      delete v.hull
    }
    s.ships.splice(i, 1)
    s.ships.splice(escort ? 1 : 0, 0, v)
    return true
  }
  function upgrade(s, id) {
    const v = s.ships.find((b) => b.id === id)
    if (!v || s.battle || v.route || v.duty || v.laidUp !== undefined) return false
    const tier = (v.cannons || 0) + 1
    const next = cannons[tier]
    if (!next || next[1] > s.gold || next[2] > s.admiralty.salvage) return false
    s.gold -= next[1]
    s.admiralty.salvage -= next[2]
    v.cannons = tier
    s.world.improved++
    log(s, v.name + ' acquired ' + next[0] + '.')
    return true
  }
  const active = (s) => convoy(s).filter((v) => hp(s, v) > 0)
  const line = (s) => active(s).slice(0, 3)
  const strength = (v) =>
    hulls[v.type].power + (v.master ? 8 : 0) + cannons[v.cannons || 0][3] + (v.miles >= 10 ? 3 : 0)
  const support = (s) =>
    Math.floor(
      active(s)
        .slice(3)
        .reduce((n, v) => n + strength(v), 0) / 4
    )
  function power(s) {
    return (
      12 +
      line(s).reduce((n, v) => n + strength(v), 0) +
      support(s) +
      (has(s, 3) ? 6 : 0) +
      W.crewBonus(s) +
      living().power(s) +
      (s.empire
        ? getGame().X.crew.power(s) +
          getGame().X.legacy.power(s) +
          (s.battle?.trip.boss && s.stage === 6 ? getGame().X.legacy.finale(s) : 0)
        : 0)
    )
  }
  // Formations are orders, never properties of a ship. They can be changed
  // before committing a turn. The forecast and the exchange use the same order.
  const formations = {
    line: ['Line ahead', 'Concentrate fire. Volley through half a guard’s protection.'],
    circle: ['Defensive circle', 'Take 35% less damage. Shield the pilot. Lose 30% firepower.'],
    pursuit: ['Pursuit', 'Cut off couriers. Add 15 points to boarding. Lose 15% firepower.'],
    broadside: ['Broadside', 'Deal 35% more damage but take 50% more in return.'],
    scatter: ['Scatter', 'Add 30 points to Escape. Lose half your firepower.'],
  }
  const validForm = (name) => typeof name === 'string' && Object.hasOwn(formations, name)
  function formation(s, name) {
    if (!s.empire || !s.battle || s.prize || !validForm(name)) return false
    s.battle.form = name
    return true
  }
  const escapeBonus = (s) => (s.battle?.form === 'scatter' ? 30 : 0)
  // Never let a side objective replace a scripted ending, a deed or a monster.
  function objective(b) {
    if (!b?.form || b.trip.boss || b.trip.pursuit || b.trip.mission || b.trip.kraken) return ''
    if (b.raid) return 'dispatch'
    if (b.trip.hunt) return 'vanguard'
    if (b.patrol || b.trip.level >= 2) return 'escape'
    return 'pilot'
  }
  function escapeReport(s) {
    if (objective(s.battle) !== 'escape') return 'You slipped clear with your cargo.'
    s.heat = Math.max(0, s.heat - 2)
    s.gold += 230
    return 'You drew the hunters away from a relief convoy. Its captain paid 230 gold and cleared up to 2 Wanted.'
  }
  const pilotFee = 360
  function relief(s) {
    const b = s.battle
    if (objective(b) !== 'pilot' || !b.pilot || b.round <= 6 || !line(s).length) return false
    s.gold += pilotFee
    return true
  }
  function result(b) {
    switch (objective(b)) {
      case 'dispatch':
        return b.dispatch === 'taken' ? [520, 'Dispatches captured'] : [0, 'Dispatches lost']
      case 'vanguard':
        return b.late ? [0, 'Reinforcements reached the flagship'] : [280, 'Flagship stopped in time']
      case 'pilot':
        return b.pilot ? [pilotFee, 'Pilot rescued'] : [0, 'The pilot boat was lost']
      case 'escape':
        return [0, 'You fought instead of drawing the hunters away']
      default:
        return null
    }
  }
  function debrief(s) {
    const reward = result(s.battle)
    return reward ? ' ' + reward[1] + (reward[0] ? ' · +' + reward[0] + ' gold.' : '.') : ''
  }
  function ordersAfterExchange(b, loss, order) {
    switch (objective(b)) {
      case 'dispatch':
        if (
          b.dispatch === 'aboard' &&
          (!b.foes[0].hp || (b.round >= 5 && b.form !== 'pursuit' && !b.foes[0].chain))
        )
          b.dispatch = 'lost'
        break
      case 'pilot':
        if (b.pilot && loss && b.round <= 6) {
          const hit = b.form === 'circle' ? 1 : order === 'brace' ? 5 : 10
          b.pilot = Math.max(0, b.pilot - hit)
        }
        break
      case 'vanguard':
        if (b.round === 4 && b.foes[0].hp) b.late = true
        break
    }
  }
  const foe = (name, type, hp, role = 'Leader') => ({ name, type, hp, max: hp, role })
  function begin(s) {
    const b = s.battle,
      contract = b.trip.hunt ? hunt(s) : null
    const kind = contract?.kind
    const n = active(s).length
    const boss = b.trip.boss
    const extra = contract
      ? Math.min(2, kind)
      : boss
        ? s.stage === 6
          ? 2
          : 0
        : Math.max(b.trip.watch || 0, Math.min(2, n - 1))
    const big = boss || (!!contract && kind >= 3)
    const type =
      b.raid && b.trip.convoy
        ? 5
        : b.patrol || kind === 3
          ? 4
          : kind === 0
            ? 3
            : big
              ? 2
              : b.raid || contract
                ? 1
                : 0
    const flagship = foe(b.name, b.trip.pursuit ? s.club.lost.ship.type : type, contract?.hp ?? b.hp)
    b.foes = [flagship]
    if (extra) {
      const medic = kind === 1 || kind === 5
      b.foes.push(
        foe(
          medic ? 'Gull' : 'Iron Wake',
          medic ? 1 : 0,
          contract ? 32 + kind * 5 : 32,
          medic ? 'Tender' : 'Guard'
        )
      )
    }
    if (extra === 2)
      b.foes.push(
        foe(
          kind === 4 ? 'Mercy' : 'Scourge',
          kind === 4 ? 1 : 3,
          contract ? 54 : 38,
          kind === 4 ? 'Tender' : 'Cutter'
        )
      )
    if (b.trip.watch) {
      b.foes[1] = foe('Iron Wake', 1, 60 + 10 * b.trip.watch, 'Guard')
      if (b.trip.watch === 2) b.foes[2] = foe('Scourge', 3, 55, 'Cutter')
    }
    // Hunters only join ordinary encounters. The campaign, raids and bounty
    // fleet compositions remain authored encounters, independent of wealth.
    const rank = b.trip.level || 0
    if (rank && !b.trip.kraken && !b.trip.boss && !contract && !b.raid) {
      flagship.type = rank >= 3 ? 4 : rank >= 2 ? 2 : 1
      while (b.foes.length < Math.min(3, 1 + rank)) {
        b.foes.push(
          b.foes.length === 1 ? foe('Iron Wake', 1, 32, 'Guard') : foe('Scourge', 3, 38, 'Cutter')
        )
      }
      for (const [i, v] of b.foes.entries()) {
        if (i === 1) v.type = rank >= 3 ? 4 : 1
        v.max += rank * (i === 0 ? 30 : 14)
        v.hp = v.max
      }
    }
    if (b.trip.kraken) {
      b.foes = [
        foe('Kraken', 2, 360 + Math.min(10, s.admiralty.krakens) * 40),
        foe('Coil', 0, 95, 'Coil'),
        foe('Lash', 0, 95, 'Lash'),
      ]
    }
    if (b.trip.mission) {
      if (b.trip.kraken) {
        b.foes[0].name = 'Leviathan'
        b.foes[0].max = b.foes[0].hp = 410
      } else b.foes = living().fleet(b.trip.mission)
    }
    b.max = b.hp = b.foes.reduce((sum, f) => sum + f.hp, 0)
    b.kits = 1 + Math.min(2, active(s).filter((v) => W.gear(v, 4)).length)
    b.mark = 0
    if (s.empire) {
      b.form = 'line'
      if (objective(b) === 'dispatch') b.dispatch = 'aboard'
      if (objective(b) === 'pilot') b.pilot = 42
    }
    b.record = b.trip.kraken
      ? b.trip.mission
        ? 'Brace against heavy orders or lose 8 morale.'
        : 'Defeat the head to win. Each arm grants a bonus.'
      : b.foes.length > 1
        ? 'Tap an enemy ship to choose your target.'
        : 'Watch the next order. Brace against a heavy assault.'
  }
  const live = (b) => b.foes.filter((f) => f.hp > 0)
  const intent = (b) => (b.round - 1) % 3
  const shots = ['round', 'chain', 'grape']
  const payloads = (s) => (s.empire ? [...shots, 'heated'] : shots)
  function ammo(s, shot) {
    if (!s.battle || s.prize || s.battle.trip.kraken || !payloads(s).includes(shot)) return false
    s.battle.shot = shot
    return true
  }
  function volley(s, roll = 0) {
    const b = s.battle
    const damage = forecast(s).damage + roll
    if (b.shot === 'grape') return Math.min(b.foes[b.mark].hp - 1, Math.ceil(damage * 0.45))
    if (b.shot === 'heated') return Math.ceil(damage * 0.6)
    if (b.shot === 'chain') return Math.ceil(damage * 0.65)
    return damage
  }
  function boarding(s) {
    const b = s.battle
    if (!b || s.prize || b.trip.kraken) return 0
    const v = b.foes[b.mark]
    const left = Math.ceil((v.hp * 100) / v.max)
    if (!v.hp || left > (v.grape ? 55 : 30)) return 0
    const crew = line(s).reduce((sum, v) => sum + strength(v), 0)
    return Math.max(
      20,
      Math.min(
        95,
        52 +
          Math.floor(crew / 3) +
          Math.floor(s.world.morale * 0.4) -
          left +
          (v.grape ? 28 : 0) +
          (b.form === 'pursuit' ? 15 : 0)
      )
    )
  }
  const ransom = (type) => Math.floor(hulls[type].price * 0.24)
  function forecast(s) {
    const b = s.battle,
      crew = line(s),
      enemies = live(b)
    const attacker = enemies[(b.round - 1) % enemies.length]
    const target = crew.find((v) => v.id === b.cover) || crew[(b.round - 1) % crew.length]
    const threat = intent(b)
    const rage = !!b.trip.kraken && b.foes[0].hp <= b.foes[0].max / 2
    let incoming =
      (b.trip.kraken
        ? [24, 46, 12][threat] + (rage ? 12 : 0) + (enemies.some((f) => f.role === 'Lash') ? 9 : 0)
        : [12, 29, 5][threat]) +
      (!b.trip.kraken ? (b.trip.level || 0) * 3 : 0) +
      (b.trip.mission?.rank || 0) * 3 +
      (b.trip.watch || 0) * 3 +
      (b.trip.boss ? 6 : 0) +
      (b.trip.hunt ? 3 + 2 * hunt(s).kind : 0) +
      3 * (enemies.length - 1) +
      (threat === 1 && enemies.some((v) => v.role === 'Cutter' && !v.chain) ? 9 : 0)
    if (threat === 1 && attacker.chain) incoming = Math.ceil(incoming * 0.4)
    if (attacker.grape) incoming = Math.ceil(incoming * 0.5)
    if (b.late && b.foes[0].hp) incoming += 12
    if (b.form === 'circle') incoming = Math.ceil(incoming * 0.65)
    if (b.form === 'broadside') incoming = Math.ceil(incoming * 1.5)
    const guard =
      b.mark !== 0
        ? 0
        : enemies.some((v) => v.role === 'Coil')
          ? 24
          : enemies.some((v) => v.role === 'Guard')
            ? b.form === 'line'
              ? 4
              : 8
            : 0
    const multiplier = { circle: 0.7, pursuit: 0.85, broadside: 1.35, scatter: 0.5 }[b.form] ?? 1
    const damage = Math.max(1, Math.floor((power(s) + b.focus) * multiplier) - guard)
    const armour = (W.gear(target, 1) ? 3 : 0) + (hulls[target.type].armour ?? target.type * 2)
    return { attacker, target, incoming, armour, threat, damage, guard, rage }
  }
  function select(s, i) {
    if (!s.battle || !Number.isInteger(i) || !s.battle.foes[i]?.hp) return false
    s.battle.mark = i
    return true
  }
  function allowed(s, order) {
    const b = s.battle
    if (!b || s.prize) return false
    if (order === 'board') return boarding(s) > 0
    if (order === 'press' && b.shot === 'grape' && b.foes[b.mark].hp === 1) return false
    if (order === 'surge') return b.focus >= 14
    if (order === 'patch') return b.kits > 0 && line(s).some((v) => hp(s, v) < 100)
    return ['press', 'brace', 'flee', 'yield'].includes(order)
  }
  function round(s, order) {
    const b = s.battle
    const prediction = forecast(s)
    const { attacker, target, armour, damage } = prediction
    let { incoming } = prediction
    const primary = b.foes[b.mark]
    const surge = order === 'surge'
    let action = ''
    if (order === 'board') {
      if (random(s) * 100 < boarding(s)) {
        const titles = [
          'Sea Phantom',
          'Widow’s Kiss',
          'Sunken Crown',
          'Storm Finch',
          'Iron Tempest',
          'Golden Leviathan',
        ]
        const title = titles[primary.type]
        const name = s.ships.some((v) => v.name === title) ? title + ' ' + (s.next + 1) : title
        if (b.dispatch === 'aboard' && b.mark === 0) b.dispatch = 'taken'
        if (b.trip.mission?.kind === 'rival' && b.mark === 0) b.trip.taken = true
        s.prize =
          b.trip.pursuit && b.mark === 0 && s.club?.lost
            ? { type: primary.type, name: s.club.lost.ship.name, deed: true }
            : { type: primary.type, name }
        b.hp -= primary.hp
        primary.hp = 0
        action = 'Prize secured.'
        if (!b.hp) return
        b.mark = b.foes.findIndex((f) => f.hp)
      } else {
        W.loyalty(s, -4)
        action = 'Repelled. −4 morale.'
      }
    } else if (order === 'press' || surge) {
      const roll = Math.floor(random(s) * 6)
      const hit = surge ? damage + roll + 8 : volley(s, roll)
      if (!surge && (b.shot === 'chain' || b.shot === 'grape')) {
        primary[b.shot] = 3
        incoming = forecast(s).incoming
      }
      const before = b.hp
      for (const v of live(b)) {
        const dealt = v === primary ? hit : surge ? Math.ceil(hit * 0.45) : 0
        b.hp -= Math.min(v.hp, dealt)
        v.hp = Math.max(0, v.hp - dealt)
      }
      if (b.trip.kraken && !b.foes[0].hp) {
        for (const f of b.foes) f.hp = 0
        b.hp = 0
      }
      b.focus = 0
      action = (surge ? 'Fleet surge' : 'Volley') + ' · ' + (before - b.hp) + ' damage.'
      if (!b.hp) return
      if (!primary.hp) b.mark = b.foes.findIndex((v) => v.hp)
    } else if (order === 'brace') {
      b.focus = Math.min(28, b.focus + 14)
      action = 'Braced. Fleet surge ready.'
    } else if (order === 'patch') {
      b.kits--
      for (const v of line(s)) set(s, v, hp(s, v) + 32)
      action = 'Patched the line.'
    } else action = 'Escape blocked.'
    // A heated ball ignites the target. On its next two orders the crew
    // fights the fire instead of receiving help from a tender.
    let burn = 0
    for (const v of live(b)) {
      if (!v.fire) continue
      const hit = Math.min(v.hp, 8)
      v.hp -= hit
      b.hp -= hit
      burn += hit
    }
    if (order === 'press' && b.shot === 'heated' && primary.hp) primary.fire = 3
    if (!b.hp) return
    if (!b.foes[b.mark].hp) b.mark = b.foes.findIndex((v) => v.hp)
    if (burn) action += ' Fire −' + burn + '.'
    const loss = attacker.hp
      ? Math.max(
          1,
          Math.ceil((incoming + Math.floor(random(s) * 4)) * (order === 'brace' ? 0.15 : 1)) - armour
        )
      : 0
    set(s, target, hp(s, target) - loss)
    ordersAfterExchange(b, loss, order)
    const roar =
      b.trip.mission?.kind === 'serpent' && prediction.threat === 1 && order !== 'brace' && loss > 0
    if (roar) W.loyalty(s, -8)
    const lead = b.foes[0]
    const restored =
      lead.hp && !lead.fire && live(b).some((v) => v.role === 'Tender' && !v.fire)
        ? Math.min(8, lead.max - lead.hp)
        : 0
    b.hp += restored
    lead.hp += restored
    b.record =
      action +
      ' ' +
      (loss
        ? target.name + (hp(s, target) ? ' −' + loss + ' hull.' : ' disabled.')
        : 'Enemy order interrupted.') +
      (restored ? ' Tender +' + restored + '.' : '') +
      (roar ? ' Roar · −8 morale.' : '')
    for (const v of b.foes) {
      for (const key of ['chain', 'grape', 'fire']) {
        if (v[key] === 1) delete v[key]
        else if (v[key]) v[key]--
      }
    }
    delete b.cover
    b.round++
  }
  function prize(s) {
    const b = s.battle
    if (b.trip.kraken && !b.trip.mission) {
      s.admiralty.krakens++
      for (const v of line(s)) v.krakenBane = true
    }
    const reward = result(b)
    if (reward) s.gold += reward[0]
    const count = b.trip.kraken ? 12 : b.foes.length + (b.trip.boss ? 2 : 0) + (b.trip.hunt ? 1 : 0)
    s.admiralty.salvage += count
    if (b.trip.hunt) {
      s.admiralty.cleared++
      s.admiralty.to = null
    }
    return count
  }
  function land(s) {
    for (const v of convoy(s)) if (hp(s, v) === 0) set(s, v, 15)
  }
  // Return control to the player when the whole line is in danger.
  function auto(s) {
    const b = s.battle
    if (!b || s.prize) return null
    const [best] = line(s).sort((a, b) => hp(s, b) - hp(s, a))
    if (hp(s, best) < 32) return null
    // Leave the captain a chance to board before Auto destroys the papers.
    if (b.dispatch === 'aboard') {
      b.form = 'pursuit'
      b.mark = 0
      b.cover = best.id
      b.shot = 'grape'
      if (boarding(s)) return null
      return intent(b) === 1 ? 'brace' : 'press'
    }
    if (objective(b) === 'escape') {
      b.form = 'scatter'
      return 'flee'
    }
    // A prize decision always belongs to the player. Auto aims for victory.
    if (!b.trip.kraken) b.shot = 'round'
    b.cover = best.id
    const { attacker, threat } = forecast(s)
    const enemies = live(b)
    const support = enemies.filter((f) => f.role !== 'Leader').sort((a, b) => a.hp - b.hp)
    b.mark = b.foes.indexOf(support[0] || enemies[0])
    const { damage } = forecast(s)
    if (attacker.hp <= damage && attacker.role !== 'Leader') b.mark = b.foes.indexOf(attacker)
    if (b.focus >= 14) return 'surge'
    if (b.foes[b.mark] === attacker && attacker.hp <= forecast(s).damage) return 'press'
    if (threat === 1) return 'brace'
    if (b.kits && line(s).some((v) => hp(s, v) < 55) && threat === 2) return 'patch'
    return 'press'
  }
  function validate(s, check, int, str) {
    if (s.admiralty === undefined) s.admiralty = init()
    const a = s.admiralty
    if (a.krakens === undefined) a.krakens = 0
    if (a.lure === undefined) a.lure = false
    check(int(a.krakens) && typeof a.lure === 'boolean')
    check(int(a.cleared) && int(a.salvage) && (a.to === null || int(a.to, 0, ports.length - 1)))
    for (const v of s.ships) {
      check(v.cannons === undefined || int(v.cannons, 0, 3))
      check(
        v.hull === undefined ||
          (v !== s.ships[0] &&
            int(v.hull, s.battle && !v.route && !v.duty && v.laidUp === undefined ? 0 : 1, 100))
      )
    }
    const b = s.battle
    if (!b) return
    check(line(s).length > 0)
    check(b.shot === undefined || (!b.trip.kraken && payloads(s).includes(b.shot)))
    check(b.trip.conversion === undefined || str(b.trip.conversion))
    check(b.cover === undefined || line(s).some((v) => v.id === b.cover))
    check(b.trip.hunt === undefined || typeof b.trip.hunt === 'boolean')
    check(b.trip.kraken === undefined || typeof b.trip.kraken === 'boolean')
    if (b.trip.kraken)
      check(!b.trip.hunt && !b.trip.boss && !b.raid && !b.patrol && b.trip.mode === 'trade')
    if (b.trip.hunt) check(!b.trip.boss && !b.raid && !b.patrol && b.trip.to === a.to)
    // Preserve health, charge, destination and round of pre-2.2 encounters.
    if (b.foes === undefined) {
      check(!b.trip.hunt && !b.trip.kraken)
      b.foes = [{ ...foe(b.name, b.trip.boss ? 2 : b.raid || b.patrol ? 1 : 0, b.max), hp: b.hp }]
      b.mark = 0
      b.kits = 1
    }
    check(
      Array.isArray(b.foes) &&
        int(b.foes.length, 1, 3) &&
        int(b.mark, 0, b.foes.length - 1) &&
        int(b.kits, 0, 3)
    )
    check(s.empire ? validForm(b.form) : b.form === undefined)
    check(
      objective(b) === 'dispatch'
        ? ['aboard', 'taken', 'lost'].includes(b.dispatch) &&
            (b.dispatch === 'aboard' ? !!b.foes[0].hp : b.dispatch !== 'taken' || !b.foes[0].hp)
        : b.dispatch === undefined
    )
    check(
      objective(b) === 'pilot'
        ? int(b.pilot, 0, 42) && (!b.pilot || b.round <= 6)
        : b.pilot === undefined
    )
    check(b.late === undefined || (objective(b) === 'vanguard' && b.late === true && b.round > 4))
    if (b.trip.kraken)
      check(
        b.foes.length === 3 && b.foes[0].hp > 0 && b.foes[1].role === 'Coil' && b.foes[2].role === 'Lash'
      )
    check(
      b.foes.every(
        (f, i) =>
          (i === 0) === (f.role === 'Leader') &&
          str(f.name) &&
          int(f.type, 0, hulls.length - 1) &&
          (f.fire === undefined || (s.empire && !b.trip.kraken && int(f.fire, 1, 2))) &&
          [f.chain, f.grape].every((n) => n === undefined || (!b.trip.kraken && int(n, 1, 2))) &&
          int(f.max, 1) &&
          int(f.hp, 0, f.max) &&
          (b.trip.kraken
            ? ['Leader', 'Coil', 'Lash']
            : ['Leader', 'Tender', 'Guard', 'Cutter']
          ).includes(f.role)
      )
    )
    check(
      b.foes[b.mark].hp > 0 && ['hp', 'max'].every((k) => b[k] === b.foes.reduce((n, v) => n + v[k], 0))
    )
  }
  return {
    init,
    formation,
    formations,
    objective,
    escapeBonus,
    escapeReport,
    relief,
    debrief,
    payloads,
    ammo,
    shots,
    boarding,
    ransom,
    volley,
    auto,
    deep,
    lure,
    hunt,
    hunts,
    track,
    hp,
    repairBill,
    restoreHull,
    lead,
    cannons,
    upgrade,
    line,
    strength,
    support,
    power,
    begin,
    live,
    intent,
    forecast,
    select,
    allowed,
    round,
    prize,
    land,
    validate,
  }
}
if (typeof module !== 'undefined') module.exports = createNaval
