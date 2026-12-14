// Selection is local to the review sheet. Reprice all goods from the current
// port before committing a sale. No pending trade is saved or replayed.
const Ledger = (() => {
  let excluded = [],
    receipt = null
  const amount = (n) => (n > 0 ? '+' : n < 0 ? '−' : '') + money(Math.abs(n))
  const tone = (n) => (n >= 0 ? 'positive' : 'negative')
  const reservations = (jobs) =>
    jobs
      .map(([why, n, to, day]) => why + ' · ' + n + ' for ' + port(to) + (day ? ' by day ' + day : ''))
      .join('<br>')
  function holdLink() {
    if (!G.hold(s) || tutorial.step()) return ''
    const m = C.manifest(s)
    return button(
      'manifest',
      art(1) +
        '<span><b>Cargo hold</b><small>' +
        (m.count
          ? plural(m.count, 'profitable crate') + ' to sell'
          : plural(G.hold(s), 'crate') + ' aboard') +
        '</small></span>' +
        (m.count ? '<strong>' + amount(m.profit) + '</strong>' : '') +
        icon('chevron-right', 18),
      'hold-link'
    )
  }
  function opening() {
    excluded = []
    receipt = null
  }
  function toggle(i) {
    if (!C.manifest(s).lines.some((l) => l.i === i && l.eligible)) return
    receipt = null
    excluded = excluded.includes(i) ? excluded.filter((j) => j !== i) : [...excluded, i]
  }
  function sell() {
    receipt = C.sellSurplus(s, excluded)
    return receipt?.count ? '' : 'No profitable surplus.'
  }
  function tally(m) {
    return `<div class="cargo-total"><div>${art(0)}<span>${receipt ? 'Sold' : 'Selected'} · ${plural(m.count, 'crate')}<b>${money(m.value)}</b></span></div><span>Net profit<b>${amount(m.profit)}</b></span></div>`
  }
  function manifest() {
    const m = C.manifest(s, null, excluded)
    const rows = m.lines
      .map((l) => {
        const i = l.i,
          selected = l.eligible && !excluded.includes(i)
        const label = !l.qty
          ? 'Reserved'
          : l.barred
            ? 'Embargo'
            : !l.basis || i >= 6
              ? 'Manual sale'
              : l.profit === 0
                ? 'Break even'
                : amount(l.profit)
        const body =
          Guild.image(i) +
          `<span><b>${goods[i][0]} · ${l.held}</b><small>${l.qty && !l.barred ? l.qty + ' for ' + money(l.value) : l.qty ? 'Local trade banned' : 'Keep all aboard'}</small></span>
 <strong class="${l.qty && !l.barred && l.basis && i < 6 ? tone(l.profit) : ''}">${label}</strong>`
        return `<div class="lot">${l.eligible ? `<button class="lot-line" data-do="picklot ${i}" aria-pressed="${selected}">${body}<i class="tick">${selected ? icon('check', 17) : ''}</i></button>` : '<div class="lot-line">' + body + '</div>'}${l.jobs.length ? '<small class="earmark">' + reservations(l.jobs) + '</small>' : ''}</div>`
      })
      .join('')
    return frame(
      'Cargo hold',
      `<div class="summary">${port(s.port)} · ${G.free(s)} free ${gold()}</div>
 ${tally(receipt || m)}
 <p>${receipt ? 'Sale complete. ' : ''}${money((receipt || m).fees)} customs already deducted.${!receipt && m.count ? ' Cost of goods · ' + money(m.cost) + '.' : ''}</p>
 ${m.lines.some((l) => l.eligible) ? '<small>' + (receipt ? 'Your unticked cargo is still aboard.' : 'Untick any goods you want to keep.') + '</small>' : ''}${rows || '<p>The hold is empty.</p>'}
 ${rows ? '<small>Only profitable staples are selected. Deliveries stay aboard. Sell other goods at the market.</small>' : ''}`,
      'manifest',
      'market',
      button('market', 'Market') +
        (m.lines.some((l) => l.eligible)
          ? button(
              'unload',
              m.count ? 'Sell ' + plural(m.count, 'crate') + ' · ' + money(m.value) : 'Select cargo',
              'gold',
              !m.count
            )
          : button('chart', 'Plan voyage', 'gold'))
    )
  }
  function forecast(t) {
    if (!G.hold(s) || tutorial.step()) return ''
    const m = C.manifest(s, t)
    const title = m.count
      ? 'Voyage profit'
      : m.kept === G.hold(s)
        ? 'All cargo reserved'
        : 'No profitable surplus'
    const total = m.count ? '≈ ' + amount(m.profit) : plural(G.hold(s), 'crate')
    const lines = m.lines
      .map(
        (l) =>
          `<div class="ledger-line">${Guild.image(l.i)}<span><b>${l.qty || l.held} ${good(l.i)}</b><small>${l.jobs.length ? reservations(l.jobs) : l.source || 'Estimated bid'}</small></span><strong>${!l.qty ? 'Reserved' : l.barred ? 'Embargo' : !l.basis || l.i >= 6 ? 'Manual sale' : !l.eligible ? 'Keep aboard' : (l.source ? '' : '≈ ') + amount(l.profit)}</strong></div>`
      )
      .join('')
    return `<details class="crossing-ledger"><summary>${title} <b class="${m.count ? tone(m.profit) : ''}">${total}</b></summary>
 ${lines}
 ${m.count ? row('Expected sales', money(m.value)) + row('Paid for goods', '−' + money(m.cost)) + row('Wages & provisions', '−' + money(t.bill)) : ''}
 <small>Only profitable surplus staples count towards the estimate. Includes customs. Excludes quest rewards, damage and cargo losses.</small></details>`
  }
  function alerts(t) {
    const arrives = s.day + t.days,
      notes = []
    const w = s.seas?.war
    for (const [j, label] of [
      [s.job, 'Freight'],
      [s.world.job, 'Side job'],
      [w && { to: w.blocked, end: w.end }, 'Siege'],
    ]) {
      if (j?.to !== t.to || j.end < s.day) continue
      const late = arrives - j.end
      notes.push(
        `<b class="${late > 0 ? 'negative' : ''}">${label} · ${late > 0 ? plural(late, 'day') + ' late' : late === 0 ? 'last day' : 'due day ' + j.end}</b>`
      )
    }
    const ev = G.news(s)
    if (ev.p === t.to && s.cargo[ev.item] && arrives > ev.end)
      notes.push('<b class="negative">The ' + good(ev.item) + ' surge ends before arrival.</b>')
    return notes.join('')
  }
  return { holdLink, manifest, forecast, opening, toggle, sell, alerts }
})()
