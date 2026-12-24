// Orders stay on the ship. Recalling one cancels its unfinished circuit,
// so a ship can never earn a fee and fight in the line at the same time.
function createFleets(G) {
  const { W, D, F, ports } = G
  const roles = [
    ['patrol', 'Patrol', 120],
    ['merchant', 'Merchant convoy', 180],
    ['privateer', 'Privateer squadron', 240],
    ['scout', 'Exploration fleet', 150],
    ['smuggle', 'Smuggling run', 190],
    ['supply', 'Supply fleet', 100],
    ['reserve', 'Emergency reserve', 90],
  ]
  const role = (kind) => roles.find(([key]) => key === kind)
  const label = (b) => role(b.duty?.kind)?.[1] || ''
  const init = () => ({ earnings: 0, delivered: 0, rescues: 0 })
  const place = (p) => Number.isInteger(p) && p >= 0 && p < ports.length
  const stationed = (kind) => kind === 'patrol' || kind === 'reserve'
  const fit = (s, b) => F.hp(s, b) >= 40
  const period = (b, d) => (stationed(d.kind) ? 0 : 2 * G.routeDays(b, d.from, d.to, 0))
  const capacity = (b) => Math.min(24, Math.floor(W.capacity(b) / 3))
  const defence = (b) => Math.min(25, 6 + Math.floor(F.strength(b) / 2))
  const repair = (b) => Math.min(45, 12 + Math.floor(W.capacity(b) / 4))
  const available = (s, b) => b && b !== s.ships[0] && !b.route && !b.duty && b.laidUp === undefined
  const inPort = (s) =>
    s.empire && !s.battle && !s.prize && !s.home?.away && !s.club?.game && s.world.event === null
  function target(s, to) {
    return s.empire.firms.houses.some(
      (h, i) => h.cash && h.branches.includes(to) && !G.X.firms.allied(s, i)
    )
  }
  const charted = (s, d) => d.kind === 'scout' && s.empire.atlas.sites[d.to].depth === 2
  function reason(s, b, d) {
    if (!available(s, b)) return 'Choose a spare ship sailing with you.'
    if (!fit(s, b)) return 'Repair this ship to at least 40 hull.'
    if (G.free(s) < W.capacity(b)) return 'Unload ' + (W.capacity(b) - G.free(s)) + ' crates first.'
    if (!role(d.kind) || !place(d.to) || d.to === s.port) return 'Choose another port.'
    if (charted(s, d)) return 'Already charted. Choose another coast.'
    if (d.kind === 'privateer' && !target(s, d.to)) return 'No hostile company has an office here.'
    if (d.kind === 'patrol' && guard(s, d.from, d.to) >= 30)
      return 'Patrol cover is already at its limit.'
    if (d.kind === 'supply') {
      if (!D.warehouse(s, s.port) || !D.warehouse(s, d.to))
        return 'Open a warehouse at both ends of the route.'
      if (!D.valid(s, d.good)) return 'Choose a known cargo.'
    }
    if (s.gold < role(d.kind)[2]) return 'You need more gold for dispatch.'
    return ''
  }
  function dispatch(s, id, kind, to, good = ports[s.port][4]) {
    const b = s.ships.find((v) => v.id === id)
    const d = { kind, from: s.port, to, good: kind === 'supply' ? good : ports[s.port][4] }
    if (!inPort(s) || reason(s, b, d)) return false
    s.gold -= role(kind)[2]
    b.duty = { ...d, days: period(b, d), runs: 0, earned: 0, last: '' }
    G.log(s, b.name + ' · ' + label(b) + ' to ' + ports[to][0] + '.')
    return true
  }
  function recall(s, id) {
    const b = s.ships.find((v) => v.id === id)
    if (!inPort(s) || !b?.duty) return false
    delete b.duty
    G.log(s, b.name + ' recalled to the convoy.')
    return true
  }
  function guard(s, from, to) {
    if (!s.empire) return 0
    let n = 0
    for (const b of s.ships) {
      const d = b.duty
      if (d?.kind === 'patrol' && ((d.to === to && d.from === from) || (d.from === to && d.to === from)))
        n += defence(b)
    }
    return Math.min(30, n)
  }
  const risk = (s, p) => guard(s, s.port, p)
  const protection = (s, from, to) => guard(s, from, to) / 40
  function report(s, b, text) {
    b.duty.last = 'Day ' + s.day + ' · ' + text
    G.log(s, b.name + ' · ' + text)
  }
  // Each reserve ship can save one badly damaged hull per arrival.
  function land(s) {
    if (!s.empire) return
    const waiting = G.convoy(s)
      .filter((b) => F.hp(s, b) < 50)
      .sort((a, b) => F.hp(s, a) - F.hp(s, b))
    for (const b of s.ships) {
      if (!waiting.length) break
      if (b.duty?.kind !== 'reserve' || b.duty.to !== s.port) continue
      const v = waiting.shift(),
        n = repair(b)
      if (v === s.ships[0]) s.hp += n
      else v.hull += n
      b.duty.runs++
      s.empire.fleets.rescues++
      report(s, b, 'Repaired ' + v.name + ' by ' + n + ' hull.')
    }
  }
  function pay(s, b, gold) {
    s.gold += gold
    s.empire.fleets.earnings += gold
    b.duty.earned += gold
    return gold + ' gold'
  }
  function chance(s, b, d) {
    const danger = ports[d.to][6]
    if (d.kind === 'smuggle')
      return Math.max(
        35,
        Math.min(90, 88 - Math.floor(danger / 2) - 3 * s.heat + (b.type === 3 ? 15 : 0))
      )
    return Math.min(95, 60 + F.strength(b) - Math.floor(danger / 2))
  }
  function run(s, b, transfers) {
    const d = b.duty,
      { kind, from, to, good } = d
    const destination = ports[to][0]
    if (kind === 'scout') {
      const found = G.X.atlas.scout(s, to)
      return found || 'Waters charted. Recall to explore elsewhere.'
    }
    if (kind === 'supply') {
      const reserved = transfers.reduce((n, t) => n + (t.to === to ? t.qty : 0), 0)
      const src = D.bay(s, from).store
      const qty = Math.min(capacity(b), src[good], D.room(s, to) - reserved)
      if (!qty)
        return src[good] ? 'Destination warehouse full.' : 'Waiting for stock in ' + ports[from][0] + '.'
      src[good] -= qty
      transfers.push({ to, good, qty })
      s.empire.fleets.delivered += qty
      return qty + ' ' + D.catalogue[good][0].toLowerCase() + ' delivered to ' + destination + '.'
    }
    if (kind === 'merchant') {
      if (W.embargo(s, from, good, b) || W.embargo(s, to, good, b))
        return 'Embargo in force. Waiting for clearance.'
      const margin = G.quote(s, good, to, true).sell - G.quote(s, good, from, true).buy
      const qty = Math.min(capacity(b), s.stock[from][good] - 6, 240 - s.stock[to][good])
      if (qty <= 0 || margin <= 0) return 'No profitable load for ' + destination + '.'
      s.stock[from][good] -= qty
      s.stock[to][good] += qty
      const fee = Math.ceil(qty * margin * 0.4)
      return 'Landed ' + qty + ' ' + G.goods[good][0].toLowerCase() + ' for ' + pay(s, b, fee) + '.'
    }
    // Keep assignment rolls separate from the flagship's encounter rolls.
    const roll =
      ((Math.imul(s.seed ^ Math.imul(s.day, 109) ^ Math.imul(b.id, 163), 2654435761) >>> 0) /
        4294967296) *
      100
    const won = roll < chance(s, b, d)
    if (kind === 'privateer' && !target(s, to)) return 'No hostile company off ' + destination + '.'
    if (kind === 'smuggle') {
      const region = W.state(s.day, s)
      const blockade = region.war && region.blocked === to
      const cargo = blockade ? region.ban : 5
      const qty = Math.min(capacity(b), s.stock[from][cargo] - 6, 240 - s.stock[to][cargo])
      if (qty <= 0) return 'No contraband shipment for ' + destination + '.'
      s.stock[from][cargo] -= qty
      if (won) {
        s.stock[to][cargo] += qty
        const fee = qty * 9 + ports[to][6] + (blockade ? 80 : 0)
        return (
          qty +
          ' ' +
          G.goods[cargo][0].toLowerCase() +
          ' smuggled into ' +
          destination +
          ' for ' +
          pay(s, b, fee) +
          '.'
        )
      }
      W.rep(s, -2, to)
      s.heat = Math.min(10, s.heat + 2)
    } else if (won) {
      const result = G.X.firms.raid(s, to, F.strength(b))
      if (!result) return 'No hostile company off ' + destination + '.'
      s.admiralty.salvage++
      return result + ' Prize share of ' + pay(s, b, 80 + 4 * F.strength(b)) + ' and 1 salvage.'
    }
    b.hull = F.hp(s, b) - 18
    return (
      (kind === 'smuggle' ? 'Seized · +2 wanted, −2 standing.' : 'Repelled.') +
      ' Lost 18 hull.' +
      (!fit(s, b) ? ' Recall for repairs.' : '')
    )
  }
  function daily(s) {
    if (!s.empire) return
    const transfers = []
    for (const b of s.ships) {
      const d = b.duty
      if (!d || stationed(d.kind) || charted(s, d) || !fit(s, b) || --d.days > 0) continue
      d.days = period(b, d)
      b.miles = (b.miles || 0) + 1
      d.runs++
      report(s, b, run(s, b, transfers))
    }
    // Hold deliveries until all ships have collected their cargo.
    for (const { to, good, qty } of transfers) D.bay(s, to).store[good] += qty
  }
  function validate(s, check, int, list, isPort, str) {
    const f = s.empire.fleets
    check(f && ['earnings', 'delivered', 'rescues'].every((k) => int(f[k])))
    for (const b of s.ships) {
      const d = b.duty
      if (d === undefined) continue
      check(
        d &&
          b !== s.ships[0] &&
          !b.route &&
          b.laidUp === undefined &&
          role(d.kind) &&
          isPort(d.from) &&
          isPort(d.to) &&
          d.from !== d.to &&
          int(d.runs) &&
          int(d.earned) &&
          str(d.last) &&
          (d.kind === 'supply'
            ? D.valid(s, d.good) && D.warehouse(s, d.from) && D.warehouse(s, d.to)
            : d.good === ports[d.from][4]) &&
          (stationed(d.kind) ? d.days === 0 && fit(s, b) : int(d.days, 1, period(b, d))) &&
          F.hp(s, b) >= 22
      )
    }
  }
  // Unsigned orders belong only to this in-memory voyage and never to the save.
  const drafts = new WeakMap()
  const draft = (s) => {
    const d = drafts.get(s)
    const b = s.ships.find((v) => v.id === d?.id)
    return d?.from === s.port && available(s, b) ? d : null
  }
  function act(s, command, arg) {
    if (!inPort(s)) return 'Return to port first.'
    const n = Number(arg)
    if (
      command === 'select' &&
      available(
        s,
        s.ships.find((v) => v.id === n)
      )
    ) {
      drafts.set(s, {
        id: n,
        from: s.port,
        to: (s.port + 1) % ports.length,
        kind: 'patrol',
        good: ports[s.port][4],
      })
      return { next: 'xfleets', msg: '' }
    }
    if (command === 'recall' && recall(s, n))
      return 'Ship recalled. The dispatch fee stays with the crew.'
    const d = draft(s)
    if (!d) return 'Choose a spare ship first.'
    if (command === 'cancel') drafts.delete(s)
    else if (command === 'role' && role(arg)) d.kind = arg
    else if (command === 'to' && place(n) && n !== s.port) d.to = n
    else if (command === 'good' && D.valid(s, n)) d.good = n
    else if (command === 'dispatch') {
      if (dispatch(s, d.id, d.kind, d.to, d.good)) {
        drafts.delete(s)
        return role(d.kind)[1] + ' bound for ' + ports[d.to][0] + '.'
      }
      return reason(
        s,
        s.ships.find((v) => v.id === d.id),
        d
      )
    } else return 'Check the orders and try again.'
    return ''
  }
  function briefing(s, b, d) {
    const route = guard(s, d.from, d.to)
    const gain = Math.min(30 - route, defence(b))
    switch (d.kind) {
      case 'patrol':
        return `Both ways · Encounter risk −${gain} points. Captains avoid ${gain * 2.5}% more pirate attacks. Total patrol cover ${gain + route}/30.`
      case 'merchant':
        return `Escort up to ${capacity(b)} ${good(ports[d.from][4])} for local merchants. Keep 40% of the margin. Embargoes stop trade.`
      case 'privateer':
        return `Hunt rival shipping. ${chance(s, b, d)}% chance of victory for ${money(80 + 4 * F.strength(b))} and 1 salvage. Defeat costs 18 hull.`
      case 'scout':
        return 'Chart a secret passage. Each circuit adds one sounding. Two reveal the route in Hidden passages.'
      case 'smuggle':
        return `Run silk, or banned goods during a blockade. ${chance(s, b, d)}% success now. Earn 9 gold per crate plus danger pay, with 80 extra for blockades. Seizure costs 18 hull, +2 wanted and −2 standing.`
      case 'supply':
        return `Move up to ${capacity(b)} crates between your warehouses. Leave stock ashore for the crew to collect.`
      case 'reserve':
        return `On each arrival in ${port(d.to)}, repair the weakest convoy ship below 50 hull by ${repair(b)} points.`
    }
  }
  const choose = (cmd, text, on) =>
    `<button data-do="dofleets ${cmd}" class="${on ? 'active' : ''}" aria-pressed="${on}">${text}</button>`
  const shipButton = (b, cmd, text) =>
    `<button data-do="dofleets ${cmd} ${b.id}" class="${cmd === 'select' ? 'gold' : ''}" aria-label="${text} · ${esc(b.name)}">${text}</button>`
  function editor(s, d) {
    const b = s.ships.find((v) => v.id === d.id)
    const why = reason(s, b, d)
    const cargo =
      d.kind === 'supply' && D.warehouse(s, s.port)
        ? '<h3>Cargo ashore</h3><div class="actions">' +
          D.indices(s)
            .map((i) =>
              choose('good ' + i, D.catalogue[i][0] + ' · ' + D.bay(s, s.port).store[i], d.good === i)
            )
            .join('') +
          '</div>'
        : ''
    const heading = `<b>${esc(b.name)}</b> · ${G.hulls[b.type].name}<br>${F.hp(s, b)} hull · ${F.strength(b)} power`
    const duration = stationed(d.kind)
      ? 'On station until recalled.'
      : 'Circuit every ' + period(b, d) + ' days.'
    return `${row(heading, button('dofleets cancel', 'Cancel', 'link'))}
      <h3>Orders</h3><div class="actions">${roles.map(([k, t]) => choose('role ' + k, t, d.kind === k)).join('')}</div>
      <h3>From ${port(s.port)}</h3><div class="actions">${ports.map(([name], p) => (p === s.port ? '' : choose('to ' + p, name, d.to === p))).join('')}</div>
      ${cargo}
      <div class="inset" aria-live="polite">
        <b>${role(d.kind)[1]} · ${port(d.to)}</b>
        <p>${briefing(s, b, d)}</p>
        <p>${duration} Your convoy loses ${W.capacity(b)} cargo spaces and this ship’s guns until recall.</p>
        ${why ? '<p class="warning">' + why + '</p>' : ''}
        ${button('dofleets dispatch', 'Dispatch · ' + money(role(d.kind)[2]), 'gold', !!why)}
        <small>One-off fee. Recall cancels a circuit without a refund.</small>
      </div>`
  }
  function assigned(s, b) {
    const d = b.duty
    const status = charted(s, d)
      ? 'Chart complete · recall ship'
      : !fit(s, b)
        ? 'Recall for repairs'
        : d.days
          ? 'Next circuit in ' + plural(d.days, 'day')
          : 'On station'
    const info = d.kind === 'supply' ? ' · ' + good(d.good) : d.earned ? ' · ' + money(d.earned) : ''
    return row(
      `<b>${esc(b.name)}</b> · ${label(b)}<br>${port(d.from)} → ${port(d.to)}
       <small>${status} · ${F.hp(s, b)} hull${info}</small>
       ${d.last ? '<small>' + esc(d.last) + '</small>' : ''}`,
      shipButton(b, 'recall', 'Recall')
    )
  }
  function view(s) {
    const f = s.empire.fleets
    const active = s.ships.filter((b) => b.duty)
    const spare = s.ships.filter((b) => available(s, b))
    const summary = `<div class="summary">${active.length} detached · ${G.free(s)} free spaces ${gold()}</div>`
    const d = draft(s)
    if (d) return summary + editor(s, d)
    const underway = active.length
      ? '<p>Recall cancels an unfinished circuit. Dispatch fees stay with the crew.</p>' +
        active.map((b) => assigned(s, b)).join('')
      : ''
    const totals =
      f.earnings || f.delivered || f.rescues
        ? `<p>To date · ${money(f.earnings)} earned · ${f.delivered} crates supplied · ${f.rescues} rescues</p>`
        : ''
    const roster = spare.length
      ? spare
          .map((b) =>
            row(
              `<b>${esc(b.name)}</b> · ${G.hulls[b.type].name}<small>${F.hp(s, b)} hull · ${F.strength(b)} power · ${W.capacity(b)} cargo</small>`,
              shipButton(b, 'select', 'Orders')
            )
          )
          .join('')
      : '<p>Bring a spare ship into the convoy to issue orders. Your flagship stays with you.</p>'
    return `${summary}${underway}${totals}
      <h3>Ships available in ${port(s.port)}</h3>${roster}
      <div class="actions">${button('yard', 'Shipyard')}${button('fleet', 'Fleet')}</div>`
  }
  return { init, validate, dispatch, recall, daily, land, risk, protection, label, view, act }
}
if (typeof module !== 'undefined') module.exports = createFleets
