// A match locks navigation. The stake stays in its original place until
// settlement, so loading a game cannot pay the pot or charge a stake twice.
function createTables({ H, D, W, C, ports, officers, hulls, yard, recall, log, random }) {
  const rivals = ['Red Nell', 'Marlin skipper', 'Jack Brine', 'Captain Glass', 'The Regent']
  const games = ['Pirate darts', 'Liar’s dice', 'Rum contest']
  function rivalsFor(s) {
    return rivals.filter(
      (_, i) => i === 0 || (s.home?.away && (i === 1 || s.admiralty.cleared >= (i - 2) * 2 + 1))
    )
  }
  function stakes(s, kind) {
    const rows = []
    const add = (key, label, worth) => rows.push({ key, label, worth })
    for (const n of [20, 100, 500, 2000])
      if (s.gold >= n && (n <= 100 || s.home?.away)) add('g' + n, n + ' gold', n)
    if (!s.home?.away || kind === 2) return rows
    if (!s.club?.lost)
      for (const v of s.ships.slice(1)) {
        const offer = yard(s, v.id)
        if (!offer.reason && v.laidUp === undefined) add('s' + v.id, 'Deed · ' + v.name, offer.price)
      }
    for (const [p, b] of [...s.world.branches, s.home].entries()) {
      for (const [i, n] of b.store.entries())
        if (n) {
          const qty = Math.min(5, n)
          add(
            'w' + p + '-' + i,
            D.location(s, p) + ' · ' + qty + ' ' + D.catalogue[i][0],
            Math.round(qty * D.catalogue[i][1] * 0.8)
          )
        }
      if (p < 7)
        for (const i of b.assets)
          if ([1, 4, 5, 6, 7].includes(i))
            add(
              'p' + p + '-' + i,
              ports[p][0] + ' · ' + W.offices[i][0],
              Math.floor(W.offices[i][1] * 0.7)
            )
    }
    for (const b of s.ships)
      if (b.route) add('r' + b.id, 'Contract · Capt. ' + b.route.captain + ' on ' + b.name, 180)
    for (const i of s.staff) add('o' + i, 'Contract · ' + officers[i][0], officers[i][2])
    for (const [i, [key, name, , cost]] of C.staff.entries())
      if (C.hired(s, key)) add('c' + i, 'Contract · ' + name, cost)
    return rows
  }
  function roll(s) {
    const g = s.club.game
    g.mine = Array.from({ length: 5 }, () => 1 + Math.floor(random(s) * 6))
    g.theirs = g.mine.map(() => 1 + Math.floor(random(s) * 6))
    g.bid = null
  }
  function start(s, kind, rival, key) {
    const c = H.club(s)
    if (
      c.game ||
      s.battle ||
      s.prize ||
      s.world.event !== null ||
      !games[kind] ||
      !Number.isInteger(kind) ||
      !Number.isInteger(rival) ||
      !rivalsFor(s)[rival]
    )
      return false
    if (c.playedDay !== s.day) {
      c.playedDay = s.day
      c.played = 0
    }
    if (c.played >= 3 || !stakes(s, kind).some((v) => v.key === key)) return false
    c.played++
    c.result = null
    c.game = {
      kind,
      key,
      rival,
      us: 0,
      them: 0,
      round: 1,
      note: '',
      drank: kind === 2 || s.world.round === s.day || c.glass === s.day,
    }
    if (kind === 1) roll(s)
    return true
  }
  function finish(s, won) {
    const c = s.club,
      g = c?.game
    if (!g) return false
    const a = stakes(s, g.kind).find((v) => v.key === g.key)
    if (!a) return false
    const [i, j] = g.key.slice(1).split('-').map(Number)
    const prize = payout(a.worth, g.rival)
    if (won) {
      s.gold += prize
      c.wins++
      c.renown += 2
    } else
      switch (g.key[0]) {
        case 'g':
          s.gold -= i
          break
        case 's': {
          const [ship] = s.ships.splice(
            s.ships.findIndex((v) => v.id === i),
            1
          )
          c.lost = { ship, rival: g.rival, to: (s.port + 2) % 7, track: false }
          break
        }
        case 'w': {
          const b = D.bay(s, i)
          b.store[j] = Math.max(0, b.store[j] - 5)
          break
        }
        case 'p': {
          const b = s.world.branches[i]
          b.assets = b.assets.filter((v) => v !== j)
          // Both policies require every title, including during the 30-day waiting period.
          const estates = s.empire?.estates
          if (estates?.policy || estates?.next) {
            estates.policy = 0
            estates.next = 0
            log(s, 'Your passage policy has ended. Buy back the property to set a new policy.')
          }
          break
        }
        case 'r':
          recall(s, i)
          break
        case 'o':
          s.staff = s.staff.filter((v) => v !== i)
          break
        case 'c':
          delete s.company.duties[C.staff[i][0]]
          break
      }
    const title = won
      ? 'Won ' + prize + ' gold and kept ' + a.label
      : 'Lost ' + a.label + ' to ' + rivals[g.rival]
    c.result = { title, won, note: g.note, us: g.us, them: g.them }
    c.game = null
    log(s, title + '.')
    return true
  }
  const payout = (worth, rival) => Math.floor(Math.min(2600, worth) * (0.7 + 0.075 * rival))
  function play(s, value) {
    const g = s.club?.game
    if (!g || g.kind === 1 || !Number.isFinite(value) || value < 0 || value > 2) return false
    const score =
      g.kind === 0
        ? value < 0.095
          ? g.drank
            ? 65
            : 50
          : value < 0.25
            ? 36
            : value < 0.48
              ? 22
              : value < 0.82
                ? 12
                : value <= 1
                  ? 5
                  : 0
        : Math.max(0, Math.round(40 - 80 * value))
    const other = Math.floor((g.kind === 0 ? 11 : 13) + random(s) * 24 + 3 * g.rival)
    g.us += score
    g.them += other
    g.note =
      (g.kind === 0 && value < 0.095 ? 'Bullseye! ' : '') +
      'Round ' +
      g.round +
      ' · ' +
      score +
      ' against ' +
      other +
      '.'
    if (g.round === 3) return finish(s, g.us > g.them)
    g.round++
    return true
  }
  const matches = (a, face) => a.filter((n) => n === 1 || n === face).length
  const higher = (bid, n, f) => !bid || n > bid[0] || (n === bid[0] && f > bid[1])
  function dice(s, n, f) {
    const g = s.club?.game
    if (!g || g.kind !== 1) return false
    function reveal([qty, face], theirs) {
      const total = matches(g.mine, face) + matches(g.theirs, face)
      const win = theirs ? total < qty : total >= qty
      g.note =
        (theirs ? 'You' : 'They') +
        ' called on ' +
        qty +
        ' × ' +
        face +
        '. Their dice · ' +
        g.theirs.join(' ') +
        ' · ' +
        total +
        ' matches. ' +
        (win ? 'You win.' : 'They win.')
      if (win) g.us++
      else g.them++
      if (g.us === 2 || g.them === 2) return finish(s, win)
      g.round++
      roll(s)
      return true
    }
    if (n === 0) return !!g.bid && reveal(g.bid, true)
    if (
      !Number.isInteger(n) ||
      !Number.isInteger(f) ||
      n < 1 ||
      n > 10 ||
      f < 2 ||
      f > 6 ||
      !higher(g.bid, n, f)
    )
      return false
    // The opponent sees only their own cup.
    const support = matches(g.theirs, f)
    if (n > support + 2.8 - g.rival * 0.14 + random(s) * 1.6 || (n === 10 && f === 6))
      return reveal([n, f], false)
    const options = [2, 3, 4, 5, 6]
      .map((face) => ({ face, q: n + (face <= f ? 1 : 0), power: matches(g.theirs, face) + random(s) }))
      .filter((v) => v.q <= 10)
    const next = options.sort((a, b) => b.power - b.q - (a.power - a.q))[0]
    if (next.q > next.power + 3.5) return reveal([n, f], false)
    g.bid = [next.q, next.face]
    g.note = 'You bid ' + n + ' × ' + f + '. ' + rivals[g.rival] + ' raised.'
    return true
  }
  function validate(s, check, int, list, str) {
    const c = s.club
    if (c === undefined) return
    check(
      c &&
        ['renown', 'wins', 'charmed', 'glass', 'attempt', 'met', 'lastParty', 'toast'].every((k) =>
          int(c[k])
        )
    )
    check(c.playedDay === undefined || (int(c.playedDay, 1, s.day) && int(c.played, 0, 3)))
    if (c.result !== null)
      check(
        str(c.result.title) &&
          str(c.result.note) &&
          int(c.result.us) &&
          int(c.result.them) &&
          typeof c.result.won === 'boolean'
      )
    if (c.lost !== null) {
      const { ship: v, rival, to, track } = c.lost
      check(
        int(rival, 0, 4) &&
          int(to, 0, 6) &&
          typeof track === 'boolean' &&
          int(v.id, 0, s.next - 1) &&
          !s.ships.some((b) => b.id === v.id) &&
          str(v.name) &&
          v.name.length <= 24 &&
          int(v.type, 0, 5)
      )
      check(
        Object.keys(v).every((k) =>
          [
            'id',
            'type',
            'name',
            'hull',
            'cannons',
            'gear',
            'colour',
            'master',
            'prize',
            'krakenBane',
            'miles',
          ].includes(k)
        )
      )
      check(
        (v.hull === undefined || int(v.hull, 1, 100)) &&
          (v.gear === undefined || list(v.gear, (n) => int(n, 0, W.fittings.length - 1))) &&
          (v.cannons === undefined || int(v.cannons, 0, 3)) &&
          (v.colour === undefined || int(v.colour, 0, 3)) &&
          (v.miles === undefined || int(v.miles)) &&
          ['master', 'prize', 'krakenBane'].every((k) => v[k] === undefined || typeof v[k] === 'boolean')
      )
    }
    if (s.prize?.deed) check(c.lost && s.prize.type === c.lost.ship.type)
    const g = c.game
    if (g === null) return
    check(
      !s.battle &&
        !s.prize &&
        s.world.event === null &&
        int(g.kind, 0, 2) &&
        int(g.rival, 0, rivalsFor(s).length - 1) &&
        int(g.round, 1, 3) &&
        int(g.us, 0, 200) &&
        int(g.them, 0, 200) &&
        typeof g.drank === 'boolean' &&
        str(g.note)
    )
    check(stakes(s, g.kind).some((a) => a.key === g.key))
    if (g.kind === 1)
      check(
        [g.mine, g.theirs].every((a) => list(a, (n) => int(n, 1, 6), 5)) &&
          (g.bid === null || (Array.isArray(g.bid) && int(g.bid[0], 1, 10) && int(g.bid[1], 2, 6)))
      )
  }
  return {
    games,
    rivals,
    rivalsFor,
    stakes,
    start,
    play,
    dice,
    higher,
    payout,
    forfeit: (s) => finish(s, false),
    validate,
  }
}
if (typeof module !== 'undefined') module.exports = createTables
