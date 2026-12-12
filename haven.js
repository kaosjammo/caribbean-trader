function createHaven({
  D,
  E,
  F,
  W,
  C,
  ports,
  advance,
  log,
  remove,
  convoy,
  officers,
  random,
  free,
  hulls,
}) {
  const names = [
    'Great Hall',
    'Sea fort',
    'Storehouse',
    'Copper still',
    'Smuggler’s den',
    'Careening beach',
    'Treasure vault',
    'Beacon tower',
    'Coconut grove',
    'Shell fountain',
    'Watchtower',
    'Bazaar',
    'Trader’s camp',
    'Bougainvillea',
    'Skull rock',
    'Signal fire',
    'Banquet table',
    'Velvet divan',
    'Gilded throne',
    'Oak bar',
    'Treasure hoard',
    'Brazier',
    'Chart desk',
    'Fan palm',
    'Sailcloth hammock',
    'Persian rug',
    'Cask stand',
    'Library',
    'Kraken trophy',
    'Pip the macaw',
    'Marmalade',
    'Bosun the monkey',
    'Harpsichord',
    'Mermaid harp',
    'Fiddler’s corner',
    'Island drums',
    'Wedding cake',
    'Siren fountain',
    'Navigator’s globe',
    'Chess table',
    'Green baize',
    'Darts board',
    'Ruby armchair',
    'Telescope',
    'Canopy bed',
    'Bird of paradise',
    'Grand clock',
    'Map cabinet',
    'Rum decanter',
    'Velvet bolts',
    'Coffee baskets',
    'Timber stack',
    'Perfume bottle',
    'Ledger trophy',
    'Tonic jar',
    'Framed chart',
    'Deep ink',
    'Gilded chest',
    'Reserve barrel',
    'Golden idol',
    'Silk cushions',
    'Star dial',
    'Violin',
    'Pearl shell',
    'Amara’s portrait',
    'Kit’s portrait',
    'Tomás’s portrait',
    'Elias’s portrait',
    'Corsair portrait',
    'Admiral portrait',
    'House colours',
    'Marlin pennant',
  ]
  const palettes = ['Lagoon', 'Autumn cay', 'Jade coast', 'Amethyst reef']
  const styles = ['Admiralty', 'Ivory arches', 'Midnight oak', 'Palace of silk']
  const lights = ['Sunlit', 'Golden hour', 'Moonlit', 'Lanterns']
  const available = (s) =>
    !!(s.home || s.world.expeditions || s.admiralty.cleared || s.stage >= 3 || s.stats.voyages >= 8)
  const validName = (n) =>
    typeof n === 'string' && /^[\p{L}\p{N} ’'.-]{2,24}$/u.test(n) && n.trim() === n
  const blank = (id, room, x, y) => ({ id, room, x, y, angle: 0, flip: false, size: 100 })
  function found(s, name) {
    if (s.home || !available(s) || s.gold < 950 || !validName(name)) return false
    D.unlock(s)
    s.gold -= 950
    s.home = {
      name,
      away: false,
      store: D.extended(),
      vault: 0,
      room: 0,
      snap: false,
      mood: 0,
      biome: 0,
      style: 0,
      flag: [0, 0, 0],
      skins: [0],
      items: [
        blank(0, 0, 600, 270),
        blank(2, 0, 392, 370),
        blank(70, 0, 736, 295),
        blank(23, 1, 165, 325),
      ],
      party: null,
    }
    log(s, 'Founded ' + name + ' on the eighth island.')
    return true
  }
  const fare = (s) =>
    E.wages(s, 2) +
    4 * Math.max(0, 2 * Math.ceil(convoy(s).reduce((n, b) => n + hulls[b.type].hands, 0) / 8) - s.food)
  function visit(s) {
    if (!s.home || s.home.away || s.gold < fare(s) || s.battle || s.world.event !== null) return false
    s.gold -= fare(s)
    s.food = Math.max(
      0,
      s.food - 2 * Math.ceil(convoy(s).reduce((n, b) => n + hulls[b.type].hands, 0) / 8)
    )
    advance(s, 1, true)
    s.home.away = true
    log(s, 'Reached ' + s.home.name + ' by the secret passage.')
    return true
  }
  function leave(s) {
    if (!s.home?.away || s.club?.game) return false
    s.home.away = false
    s.home.party = null
    advance(s, 1, true)
    log(s, 'Returned to ' + ports[s.port][0] + '.')
    return true
  }
  const installed = (s, id) => !!s.home?.items.some((o) => o.id === id && o.room >= 0)
  const prestige = (s) =>
    s.home
      ? new Set(s.home.items.filter((o) => o.room >= 0).map((o) => o.id)).size +
        Math.min(10, Math.floor(s.home.vault / 1000))
      : 0
  const price = (id) => [0, 1250, 220, 360, 480, 500, 680, 620][id] ?? 65 + ((id * 47) % 260)
  const ingredient = (id) =>
    id === 17
      ? 7
      : id === 18
        ? 18
        : id === 27
          ? 9
          : id === 32
            ? 20
            : id === 33
              ? 21
              : id === 44
                ? 7
                : id >= 48 && id <= 63 && id !== 53
                  ? id - 42
                  : null
  const amount = (s, i) => (s.home?.store[i] || 0) + (s.cargo[i] || 0)
  function spend(s, i, n) {
    const stored = Math.min(n, s.home?.store[i] || 0)
    if (stored) s.home.store[i] -= stored
    if (n > stored) remove(s, i, n - stored)
  }
  function gate(s, id) {
    if (!names[id] || !s.home) return 'Island required'
    if (s.home.items.length >= 180) return 'Store full'
    if ([0, 1, 4, 5, 6, 28, 29, 30, 31, 53].includes(id) && s.home.items.some((o) => o.id === id))
      return 'Owned'
    if (id === 28 && !s.admiralty.krakens) return 'Defeat the Kraken'
    if (id === 53 && !s.admiralty.cleared) return 'Win a bounty'
    if ([14, 31, 38, 43, 68].includes(id) && !s.world.expeditions) return 'Finish an expedition'
    if ([40, 41, 45, 71].includes(id) && !s.club?.wins) return 'Win a wager'
    if (id >= 64 && id <= 67 && !s.staff.includes(id - 64)) return 'Hire this officer'
    if (id === 69 && s.stage < 7) return 'Finish the campaign'
    const i = ingredient(id)
    if (i !== null && !amount(s, i)) return 'Need ' + D.catalogue[i][0]
    return s.gold < price(id) ? 'Need gold' : ''
  }
  function place(s, id, x, y, stored = -1) {
    const h = s.home
    if (!h?.away || !Number.isFinite(x) || !Number.isFinite(y)) return false
    let o
    if (stored >= 0) {
      o = h.items[stored]
      if (!o || o.id !== id || o.room !== -1) return false
    } else {
      if (gate(s, id)) return false
      s.gold -= price(id)
      const i = ingredient(id)
      if (i !== null) spend(s, i, 1)
      o = blank(id, h.room, x, y)
      h.items.push(o)
    }
    o.room = h.room
    move(s, o, x, y)
    return true
  }
  function move(s, o, x, y) {
    if (!s.home.items.includes(o) || !Number.isFinite(x) || !Number.isFinite(y)) return false
    const unit = s.home.snap ? 40 : 1
    o.x = Math.max(60, Math.min(1140, Math.round(x / unit) * unit))
    o.y = Math.max(
      o.room === 1 ? 245 : 100,
      Math.min(o.room === 1 ? 745 : 694, Math.round(y / unit) * unit)
    )
    return true
  }
  function style(s, key, n) {
    const h = s.home
    if (!h?.away || !['mood', 'biome', 'style'].includes(key) || !Number.isInteger(n) || n < 0 || n > 3)
      return false
    const cost = key === 'biome' ? 14 : 18
    if (key !== 'mood' && n === 3 && !h.skins.includes(cost)) {
      if (!amount(s, cost)) return false
      spend(s, cost, 1)
      h.skins.push(cost)
    }
    h[key] = n
    return true
  }
  function bank(s, n) {
    if (!s.home?.away || !installed(s, 6) || !Number.isSafeInteger(n) || n > s.gold || -n > s.home.vault)
      return false
    s.gold -= n
    s.home.vault += n
    return true
  }
  function service(s, id) {
    if (!s.home?.away || !installed(s, id)) return false
    if (id === 5 && F.repairBill(s)) {
      advance(s, 1)
      F.restoreHull(s, 60)
      return true
    }
    if (id === 4 && s.cargo[5]) {
      const n = Math.min(5, s.cargo[5])
      const gold = Math.round(E.lot(s, 5, n, false).value * 1.42)
      E.record(s, 5, n, false)
      remove(s, 5, n)
      s.gold += gold
      log(s, 'Fenced ' + n + ' silk for ' + gold + ' gold without raising your wanted level.')
      return true
    }
    return false
  }
  const events = [
    ['Crew rum night', [[2, 4]], 12, 2],
    [
      'Grand banquet',
      [
        [0, 6],
        [8, 2],
        [6, 2],
      ],
      24,
      5,
    ],
    [
      'Velvet gala',
      [
        [7, 2],
        [6, 2],
        [10, 1],
        [16, 1],
      ],
      35,
      9,
    ],
    [
      'Victory toast',
      [
        [2, 3],
        [3, 3],
      ],
      20,
      4,
    ],
  ]
  const ownsHouse = (s) => s.world.branches.some((b) => b.assets.includes(5))
  function club(s) {
    return (s.club ??= {
      renown: 0,
      wins: 0,
      charmed: 0,
      glass: 0,
      attempt: 0,
      met: 0,
      lastParty: 0,
      toast: 0,
      game: null,
      lost: null,
      result: null,
    })
  }
  const charisma = (s) =>
    Math.min(
      100,
      10 +
        Math.floor((s.club?.renown || 0) / 2) +
        prestige(s) +
        (installed(s, 17) ? 8 : 0) +
        (s.club?.glass >= s.day ? 12 : 0) +
        (s.club?.charmed >= s.day ? 6 : 0)
    )
  function partyGate(s, i) {
    if (!s.home?.away || !events[i]) return 'Visit the hall'
    if (s.club?.lastParty === s.day) return 'One gathering per day'
    if (i === 2 && !ownsHouse(s)) return 'Own a waterfront brothel'
    if (i === 3 && s.stats.victories <= (s.club?.toast || 0)) return 'Win a new battle'
    return events[i][1].every(([j, n]) => amount(s, j) >= n) ? '' : 'Gather supplies'
  }
  function host(s, i) {
    if (partyGate(s, i)) return false
    const [, needs, morale, fame] = events[i],
      c = club(s)
    for (const [j, n] of needs) spend(s, j, n)
    c.lastParty = s.day
    if (i === 3) c.toast = s.stats.victories
    c.renown += fame
    W.loyalty(s, morale)
    s.home.party = i
    s.home.room = 1
    log(s, events[i][0] + ' · +' + fame + ' renown.')
    return true
  }
  const companions = [
    ['Inez', 'I collect good stories. Make me laugh.', 2],
    ['Ruby', 'Tell me the boldest thing you’ve done.', 1],
    ['Celeste', 'I prefer a quiet word to a tall tale.', 0],
  ]
  const companion = (s) => (s.day + s.port) % 3
  function chance(s, approach) {
    const match = approach === companions[companion(s)][2]
    return Math.min(98, (match ? 58 : 8) + charisma(s) * 0.65)
  }
  function converse(s, approach) {
    if (
      !(s.home?.away ? s.home.party === 2 : W.owned(s, 5)) ||
      !Number.isInteger(approach) ||
      approach < 0 ||
      approach > 4
    )
      return false
    const c = club(s)
    if (c.met === s.day) return false
    if (approach === 4) {
      if (c.glass >= s.day || !(s.home?.away ? amount(s, 6) : s.cargo[6])) return false
      if (s.home?.away) spend(s, 6, 1)
      else remove(s, 6, 1)
      c.glass = s.day
      return 'Shared a glass · +12 charisma today.'
    }
    const paid = approach === 3
    if (paid) {
      if (s.gold < 85) return false
      s.gold -= 85
    } else {
      if (c.attempt === s.day) return false
      c.attempt = s.day
      if (random(s) * 100 >= chance(s, approach)) return '“Try that line on your parrot, Captain.”'
    }
    c.met = s.day
    c.charmed = s.day + 3
    c.renown += paid ? 1 : 3
    W.loyalty(s, paid ? 8 : 15)
    if (s.heat) {
      s.heat = Math.max(0, s.heat - 2)
      return 'A name disappears from the harbour ledger. Wanted level down by two.'
    }
    W.listen(s)
    return '“The silver convoy passes ' + ports[W.state(s.day).convoy][0] + '. Check your rumour book.”'
  }
  function validate(s, check, int, list) {
    const h = s.home
    if (h === undefined) return
    check(
      h && s.industry && validName(h.name) && typeof h.away === 'boolean' && typeof h.snap === 'boolean'
    )
    check(!h.away || (!s.battle && !s.prize && s.world.event === null))
    check(int(h.vault) && list(h.store, (n) => int(n, 0, 300), D.catalogue.length) && roomValid(s))
    check(
      int(h.room, 0, 1) &&
        ['biome', 'style', 'mood'].every((k) => int(h[k], 0, 3)) &&
        list(h.flag, (n) => int(n, 0, 5), 3) &&
        list(h.skins, (n) => [0, 14, 18].includes(n)) &&
        (h.party === null || int(h.party, 0, 3))
    )
    check(
      list(
        h.items,
        (o) =>
          int(o.id, 0, names.length - 1) &&
          int(o.room, -1, 1) &&
          int(o.x, 0, 1200) &&
          int(o.y, 0, 800) &&
          int(o.angle, 0, 23) &&
          typeof o.flip === 'boolean' &&
          int(o.size, 50, 170)
      ) && h.items.length <= 180
    )
  }
  const roomValid = (s) => D.room(s, 7) >= 0 && s.home.store.every((n, i) => !n || D.valid(s, i))
  return {
    names,
    lights,
    styles,
    palettes,
    available,
    validName,
    found,
    fare,
    visit,
    leave,
    installed,
    prestige,
    price,
    ingredient,
    amount,
    gate,
    place,
    move,
    style,
    bank,
    service,
    club,
    events,
    ownsHouse,
    charisma,
    partyGate,
    host,
    companions,
    companion,
    chance,
    converse,
    validate,
  }
}
if (typeof module !== 'undefined') module.exports = createHaven
