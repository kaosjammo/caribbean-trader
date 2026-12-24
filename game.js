'use strict'
const G = Trader
const W = G.W
const F = G.F
const C = G.C
const E = G.E
const { ports, catalogue: goods, weather, hulls, story } = G
const game = document.querySelector('#game')
const panel = document.querySelector('#panel')
const file = document.querySelector('#import')
const number = (n) => n.toLocaleString('en-AU')
const esc = (str) =>
  String(str ?? '').replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]
  )
const money = (n) => number(n) + ' gold'
const icon = (id, size = 20) =>
  `<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${icons[id]}</svg>`
const art = (i) =>
  `<i class="art" aria-hidden="true" style="background-position:${((i % 4) * 100) / 3}% ${(Math.floor(i / 4) * 100) / 3}%"></i>`
const face = (i) =>
  `<i class="face" aria-hidden="true" style="background-position:${(i % 3) * 50}% ${[0, 46, 95][Math.floor(i / 3)]}%"></i>`
const button = (act, text, cls = '', disabled = false) =>
  `<button data-do="${act}" class="${cls}" ${disabled ? 'disabled' : ''}>${text}</button>`
const tool = (act, name, id) =>
  `<button data-do="${act}" class="tool" title="${name}" aria-label="${name}">${icon(id, 23)}</button>`
const bar = (hp, enemy = false) =>
  `<div class="bar ${enemy ? 'enemy' : ''}"><i style="width:${hp}%"></i></div>`
const row = (a, b) => `<div class="row"><div>${a}</div><strong>${b}</strong></div>`
const port = (p) => ports[p][0]
const good = (i) => goods[i][0].toLowerCase()
const plural = (n, x) => number(n) + ' ' + x + (n === 1 ? '' : 's')
const gold = () => `<b class="cash">${art(0)}${money(s.gold)}</b>`
const date = () =>
  new Date(Date.UTC(1690, 0, s.day)).toLocaleDateString('en-AU', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  })
let s = G.start(),
  screen = '',
  target = 1,
  mode = 'trade',
  item = 2,
  qty = 1,
  selected,
  sound = true,
  saved = true,
  activeCorrupt = false,
  pending,
  importTarget = Saves.active(),
  slotAction = null
let timer, lastFocus, focusedCommand
try {
  const loaded = Saves.load()
  if (loaded.ok) s = loaded.state
  else if (loaded.corrupt) activeCorrupt = true
  else if (loaded.unavailable) saved = false
  sound = localStorage.getItem('caribbean-sound') !== 'off'
} catch {
  saved = false
}
function isUntouchedState() {
  return (
    tutorial.fresh() &&
    !s.dismissedLesson &&
    E.mode(s) === 'captain' &&
    s.world.mode === 'classic' &&
    !s.lesson
  )
}
function isBlankStart() {
  return (activeCorrupt || !Saves.hasData()) && isUntouchedState()
}
function slotOpts() {
  return { started: !isBlankStart(), corrupt: activeCorrupt }
}
function slotCountLabel() {
  const c = Saves.savedCount(s, slotOpts())
  return c ? ' (' + c + ' saved)' : ''
}
function saveBarSub() {
  if (activeCorrupt)
    return 'Slot ' + (Saves.active() + 1) + ' could not be read · Open to recover or clear'
  if (!saved) return 'Browser storage blocked · Download a save file to keep progress'
  return 'Auto-saves in this browser · Download a save file anytime'
}
function saveCurrentIfStarted() {
  if (tutorial.practising || isBlankStart()) return true
  const ok = Saves.write(s)
  if (!ok) saved = false
  return ok
}
function save() {
  try {
    if (!tutorial.practising && !isBlankStart()) {
      saved = Saves.write(s)
      if (saved) activeCorrupt = false
    }
    localStorage.setItem('caribbean-sound', sound ? 'on' : 'off')
    music.save()
  } catch {
    saved = false
  }
}
function note(text) {
  const el = document.querySelector('#toast')
  clearTimeout(timer)
  if (!text) {
    el.hidden = true
    return
  }
  ;(panel.open ? panel : document.body).append(el)
  el.hidden = false
  el.textContent = text
  timer = setTimeout(() => (el.hidden = true), 2500)
}
function syncAudio(view) {
  music.sync(s, view, sound, G.forecast(s, s.port), view === 'chart' ? G.plan(s, target, mode) : null)
}
function wakeAudio() {
  if (!sound || !music.needsWake) return
  music.consumeWake()
  syncAudio(screen)
}
function mixer(id, label, value) {
  return `<div class="audio-controls"><label for="${id}">${label}</label><input id="${id}" type="range" min="0" max="100" value="${value}"><output for="${id}">${value}%</output></div>`
}
function campaignReady() {
  return G.ready(s)
}
function jobReady() {
  return s.job && s.day <= s.job.end && s.port === s.job.to && s.cargo[s.job.i] >= s.job.qty
}
function speaker() {
  return tool('audio', sound ? 'Mute all audio' : 'Enable audio', sound ? 'volume-2' : 'volume-x')
}
function harbour() {
  const p = ports[s.port],
    w = G.forecast(s, s.port),
    flagship = s.ships[0]
  const early = !Adventure.unlocked('fleet') && !tutorial.step()
  const showYard = Adventure.unlocked('yard')
  const showGov = Adventure.unlocked('governor')
  const compact = (n) =>
    n >= 10000 ? n.toLocaleString('en-AU', { notation: 'compact', maximumFractionDigits: 1 }) : number(n)
  const stat = (i, n, label, act, brief = n) =>
    `<button data-do="${act}" class="stat" aria-label="${label} · ${n}">${art(i)}<span><b>${n}</b><b class="brief">${brief}</b><small>${label}</small></span></button>`
  const pin = (action, label, i) =>
    button(action, `<span>${art(i)}</span><b>${label}</b>`, 'pin ' + action)
  const nav = (act, label, i, badge = '') =>
    button(act, art(i) + label + (badge ? `<b class="badge">${badge}</b>` : ''), 'nav')
  const quests =
    Number(s.stage < story.length && s.world.mode !== 'free') +
    Number(!!s.job) +
    Number(s.admiralty.to !== null)
  const intro = tutorial.offer()
  if (intro) {
    game.innerHTML = intro
    return
  }
  game.innerHTML = `<header>
    <div class="stats">
      ${stat(0, number(s.gold), 'Gold', 'market', compact(s.gold))}
      ${stat(1, number(G.hold(s)) + ' / ' + number(G.total(s, 'space')), 'Cargo', 'market', G.hold(s) + '/' + G.total(s, 'space'))}
      ${stat(2, number(s.food), 'Provisions', 'supply', compact(s.food))}
      ${stat(3, 'Day ' + s.day, date(), 'log', 'Day ' + compact(s.day))}
    </div>
    <div class="tools">${speaker()}${tool('settings', 'Game menu', 'settings')}</div>
  </header>
  <section class="scene ${p[7]}" aria-label="Harbour">
    <div class="location">
      <div class="island">${icon('anchor', 16)}${p[1]}</div><h1>${p[0]}</h1>
      <div class="weather">${icon(weather[w][1], 20)}${weather[w][0]}${s.heat ? ' · Wanted ' + s.heat + '/10' : ''}</div>
    </div>
    <div class="quay">
      ${showYard ? pin('yard', 'Shipyard', 8) : ''}${showGov ? pin('governor', 'Governor', 11) : ''}
      ${pin('market', 'Market', 9)}${pin('tavern', 'Tavern', 10)}
    </div>
    ${saved ? saveGuide() : '<div class="warning">Autosave unavailable. Open Game menu to download a save file.</div>'}
  </section>
  <footer>
    ${button(
      'fleet',
      (flagship.type < 3
        ? face(flagship.type)
        : '<i class="face flagship-art">' + Sea.sprite(flagship.type) + '</i>') +
        `<span><b>${flagship.colour != null ? Adventure.pennant(flagship) : ''}${flagship.name}</b><small>${hulls[flagship.type].name} · ${G.total(s, 'hands')} crew</small>
        <span class="hull">Hull ${bar(s.hp, s.hp < 30)} ${s.hp}%</span></span>`,
      'flagship'
    )}
    <nav aria-label="Ship commands">
      ${early ? nav('supply', 'Supplies', 2) + nav('tavern', 'Rumours', 10) : nav('fleet', 'Fleet', 4, s.club?.lost ? '!' : Guild.stock() || Guild.charter() ? '•' : '') + nav('crew', 'Crew', 5)}
      ${button('chart', '<span>' + art(15) + '</span><b>Set sail</b>', 'set-sail')}
      ${nav('quests', 'Quests', 6, campaignReady() || jobReady() ? '!' : quests || '')}
      ${nav('log', 'Logbook', 7)}
    </nav>
    ${Adventure.objective()}
  </footer>`
}
// Keep return points inside a single visit ashore. A voyage or save change
// clears them so a back arrow can never reopen a spent reward or encounter.
const trail = []
const pageArt = {
  market: 9,
  supply: 2,
  fleet: 4,
  crew: 5,
  tavern: 10,
  quests: 6,
  governor: 11,
  yard: 8,
  chart: 13,
  log: 7,
  tale: 6,
  planner: 14,
  outfit: 4,
  route: 13,
  battle: 4,
  arrival: 8,
  advice: 7,
  record: 7,
  jobs: 6,
  company: 0,
  branch: 9,
  storage: 1,
  survey: 13,
}
function frame(title, body, cls = '', back = '', foot = '') {
  const parent = s.club?.game ? '' : trail.length ? 'back' : back
  const badge = pageArt[screen]
  return `<div class="frame ${cls}" data-view="${screen}"><div class="title">
  ${parent && !tutorial.step() && cls !== 'passage' ? tool(parent, 'Back', 'arrow-left') : badge == null ? '' : art(badge)}<h2 id="panel-title">${title}</h2>
  ${cls === 'passage' || s.prize ? '' : speaker()}${s.battle || s.prize || s.club?.game || cls === 'incident' || cls === 'passage' ? '' : tool('close', 'Close', 'x')}</div><div class="body">${s.home?.away || s.club?.game || cls === 'passage' ? '' : Adventure.coaching()}${body}</div>${foot ? `<div class="controls">${foot}</div>` : ''}</div>`
}
const eventLabels = ['fair', 'wharf order', 'festival', 'coffee boom', 'dyers’ order', 'royal wedding']
function eventTag(ev) {
  return port(ev.p) + ' ' + (eventLabels[ev.item] || 'surge')
}
function marketPreview(max, banned) {
  if (banned || !max) return ''
  const ev = G.news(s)
  if (s.world.mode !== 'free' && s.stage === 0 && s.port === 0 && item === 2) {
    const t = G.plan(s, 1, 'safe')
    const est = E.estimate(s, 1, 2, t, G.limit)
    const bid = est.bid || G.quote(s, 2, 1).sell
    const onTime = ev.p === 1 && ev.item === 2 && s.day + t.days <= ev.end
    const extra = Math.max(0, qty - 4)
    if (qty >= 4) {
      return `<strong>Havana ${onTime ? 'festival' : 'run'} · ~${bid}g on arrival</strong><span>Keep 4 for the pilot’s chart${extra ? ' · sell ' + extra + ' for ~' + money(extra * bid) : ' · tap Max buy (' + max + ') to sell ' + Math.max(0, max - 4) + ' extra'}</span>`
    }
    return `<strong>Havana ${onTime ? 'festival' : 'run'} · ~${bid}g on arrival</strong><span>Buy 4 for the pilot — or tap Max buy (${max}) to sell ${Math.max(0, max - 4)} extra for ~${money(Math.max(0, max - 4) * bid)}</span>`
  }
  if (qty > 0 && ev.item === item && ev.p !== s.port && s.day <= ev.end) {
    const t = G.plan(s, ev.p, 'safe')
    if (s.day + t.days <= ev.end) {
      const est = E.estimate(s, ev.p, item, t, G.limit)
      const q = E.lot(s, item, qty, true)
      if (est.bid && est.bid > q.average) {
        return `<strong>${eventTag(ev)} · ~${est.bid}g on arrival</strong><span>${qty} ${good(item)} could bring ~${money(Math.round(qty * est.bid))} (until day ${ev.end})</span>`
      }
    }
  }
  return ''
}
function market() {
  const held = s.cargo[item]
  const max = G.limit(s, item, true)
  const sell = G.limit(s, item, false)
  const available = Math.max(max, sell)
  const delivery =
    campaignReady() && (s.stage === 0 || s.stage === 3) && item === (s.stage === 0 ? 2 : 1)
  const firstHaul =
    s.stats.voyages === 1 &&
    s.port === 1 &&
    s.stage === 1 &&
    !s.cargo[2] &&
    !G.has(s, 0) &&
    s.gold >= 1300
  const proceeds = E.lot(s, item, held, false)
  const ev = G.news(s)
  const top = ports
    .map((_, p) => [p, W.embargo(s, p, item) ? 0 : G.quote(s, item, p).sell])
    .sort((a, b) => b[1] - a[1])[0]
  const banned = W.embargo(s, s.port, item)
  const evHere = ev.item === item && ev.p !== s.port && s.day <= ev.end
  const evEst = evHere ? E.estimate(s, ev.p, item, G.plan(s, ev.p, 'safe'), G.limit) : null
  const preview = marketPreview(max, banned)
  const dutiesLine =
    proceeds.rate || E.wages(s) ? `${proceeds.rate}% customs · ${money(E.wages(s))}/day wages<br>` : ''
  const bidLine =
    evHere && evEst?.bid
      ? `${eventTag(ev)} · ${G.quote(s, item, ev.p).sell}g today, ~${evEst.bid}g on arrival (until day ${ev.end}).`
      : `Best single bid today · ${port(top[0])} pays ${top[1]}.`
  const stepper = (act, label, id, disabled) =>
    `<button data-do="${act}" aria-label="${label}" ${disabled ? 'disabled' : ''}>${icon(id)}</button>`
  return frame(
    'Market',
    `<div class="summary"><span>${port(s.port)} · ${G.free(s)} free spaces</span>${gold()}</div>
    ${delivery ? button('quests', icon('scroll-text', 20) + 'Deliver ' + (s.stage === 0 ? 4 : 16) + ' ' + good(item) + ' for ' + money(story[s.stage][3]) + ' before selling', 'delivery') : ''}
    ${firstHaul ? `<div class="profit-banner"><div><strong>First voyage haul · +${money(s.gold - 850)}</strong><span>Started with 850 gold — now ${money(s.gold)} in your purse.</span></div>${button('crew', 'Hire Amara · 360 gold', 'gold')}</div>` : ''}
    ${Guild.tabs()}<div class="tradegrid"><div class="stock">
      ${Guild.list()
        .map((i) => {
          const name = goods[i][0]
          const q = G.quote(s, i)
          const banned = W.embargo(s, s.port, i)
          const boosted = ev.item === i && ev.p !== s.port && s.day <= ev.end
          return `<button data-do="item ${i}" class="commodity ${i === item ? 'active' : ''}" aria-pressed="${i === item}">
          ${Guild.image(i)}
          <b>${name}</b>${s.cargo[i] ? `<em>${s.cargo[i]}<span class="sr"> aboard</span></em>` : ''}
          ${boosted ? `<span class="festival-tag">${eventTag(ev)}</span>` : ''}
          <small>${banned ? 'Embargo' : `Buy ${q.buy} · Sell ${q.sell}`}</small></button>`
        })
        .join('')}
    </div><div class="order">
      <div class="summary"><h3>${goods[item][0]}</h3><span>${s.stock[s.port][item]} in stock · ${held} aboard</span></div>
      ${held ? `<small>Paid ${(s.cost[item] / held).toFixed(1)} each · ${banned ? 'Local trade banned' : (proceeds.value >= s.cost[item] ? 'Gain ' : 'Loss ') + money(Math.abs(proceeds.value - s.cost[item])) + ' on all'} </small>` : ''}
      <div class="qty">${stepper('less', 'Decrease quantity', 'minus', qty <= 1)}
      <input aria-label="Quantity" type="number" inputmode="numeric" min="1" max="9999" value="${qty}">
      <input type="range" aria-label="Adjust cargo load" min="1" max="${Math.max(available, 1)}" value="${qty}" ${available < 2 ? 'disabled' : ''}>
      ${stepper('more', 'Increase quantity', 'plus', qty >= available)}</div>
      <div class="limits">${button('maxbuy', 'Max buy · ' + max, 'link', !max)}${button('maxsell', 'Max sell · ' + G.limit(s, item, false), 'link', !G.limit(s, item, false))}</div>
      <div id="prices" data-buy="${max}" data-sell="${sell}">${tradeButtons(max, sell)}</div>
      <div class="trade-preview"${preview ? '' : ' hidden'}>${preview}</div>
      <p class="hint"><strong class="depth">${marketDepth(proceeds)}</strong>${dutiesLine}${item >= 6 ? 'Collectors · ' + port(G.D.recipes[item - 6][2]) + '. ' : ''}${G.D.festival(s, s.port, item) ? 'Festival · ' : ''}${banned ? 'Local embargo. ' : ''}${bidLine}</p>
    </div></div>${Ledger.holdLink()}${s.empire ? row(G.X.markets.headline(s), button('xmarkets', 'Living markets')) : ''}${bulletin()}`,
    'wide exchange',
    '',
    (Adventure.unlocked('planner') ? button('planner', 'Compare ports') : '') +
      button('supply', 'Supplies') +
      button('chart', 'Plan voyage ' + icon('arrow-right', 17), 'gold')
  )
}
function marketDepth(q) {
  if (q.flooded) return 'Flooded · wait for demand to recover'
  if (q.demand !== null && qty > q.demand && s.cargo[item])
    return 'Lower bids after ' + plural(q.demand, 'crate')
  if (q.thin) return 'Thin supply · larger orders cost more'
  return q.demand !== null && s.cargo[item] ? 'Full price for ' + plural(q.demand, 'crate') : ''
}
function offer(buy, limit) {
  const q = E.lot(s, item, qty, buy)
  return {
    title: (buy ? 'Buy ' : 'Sell ') + qty + ' · ' + money(q.value),
    detail:
      'Avg ' +
      q.average.toFixed(2) +
      (buy ? ' each' : q.fees ? ' · ' + number(q.fees) + ' tax' : ' net'),
    disabled: qty < 1 || qty > limit,
    q,
  }
}
function tradeButtons(max, sell) {
  return [true, false]
    .map((buy) => {
      const a = offer(buy, buy ? max : sell)
      return button(
        buy ? 'buy' : 'sell',
        '<span>' + a.title + '</span><small>' + a.detail + '</small>',
        buy ? 'gold' : '',
        a.disabled
      )
    })
    .join('')
}
function updateQuantity(source) {
  const prices = panel.querySelector('#prices')
  const { buy, sell } = prices.dataset
  for (const input of panel.querySelectorAll('.qty input')) if (input !== source) input.value = qty
  panel.querySelector('[data-do=less]').disabled = qty <= 1
  panel.querySelector('[data-do=more]').disabled = qty >= Math.max(+buy, +sell)
  for (const b of prices.children) {
    const buying = b.dataset.do === 'buy'
    const a = offer(buying, buying ? +buy : +sell)
    b.disabled = a.disabled
    b.firstElementChild.textContent = a.title
    b.lastElementChild.textContent = a.detail
    if (!buying) panel.querySelector('.depth').textContent = marketDepth(a.q)
  }
  const previewEl = panel.querySelector('.trade-preview')
  if (previewEl) {
    const html = marketPreview(+buy, W.embargo(s, s.port, item))
    previewEl.innerHTML = html
    previewEl.hidden = !html
  }
  Adventure.spotlight()
}
function supply() {
  return frame(
    'Ship supplies',
    `<div class="summary">${G.total(s, 'hands')} hands · ${Math.ceil(G.total(s, 'hands') / 8)} provisions daily ${gold()}</div>
  ${row('Provisions aboard · ' + s.food, button('food', 'Buy 5 · 20 gold', '', s.gold < 20))}
  ${repair()}
  <p>Missing provisions are bought at departure for 4 gold each. Convoy wages today are ${money(E.wages(s))}. Dock work covers the crew’s pay.</p>
  ${dockWork()}<div class="actions end">${button('market', 'Market')}${button('chart', 'Plan voyage', 'gold')}</div>`
  )
}
function repair() {
  const cost = F.repairBill(s)
  return row(
    G.convoy(s).length > 1 ? 'Convoy · ' + cost / 2 + ' hull lost' : 'Flagship · ' + s.hp + '%',
    button('repair', cost ? 'Repair · ' + money(cost) : 'Fully repaired', '', !cost || s.gold < cost)
  )
}
function dockWork() {
  return `<div class="inset">${row('Earn 35 gold, 2 provisions and 6 hull. Crew pay covered.', button('work', 'Work a day'))}</div>`
}
function yard() {
  return frame(
    'Shipyard',
    `<div class="summary">${plural(s.ships.length, 'ship')} · ${G.free(s)} free spaces ${gold()}</div>
    ${Cast.line('foreman', repair(), 'cast-small')}<div class="actions">${button('outfit', 'Refit flagship', 'gold')}${button('fleet', 'Refit another ship')}${button('hunts', 'Bounty board')}</div><small>${s.admiralty.salvage} salvage · Upgrade cannons and fit specialist equipment in Ship’s papers.</small>${hulls.map((h, i) => `<div class="person">${Sea.sprite(i)}<div><h3>${h.name}</h3>${h.space} cargo · ${h.hands} crew · +${h.power} strength${h.role ? '<small>' + h.role + '</small>' : ''}</div>${button('ship ' + i, 'Buy · ' + money(h.price), 'gold', s.gold < h.price || s.ships.length >= 60)}</div>`).join('')}
    <p>Ships join your convoy immediately. Hire a captain in Fleet to send a spare ship out trading. Your charter covers up to 60 ships.</p>
    <div class="actions end">${button('supply', 'Supplies')}${button('fleet', 'Manage fleet')}</div>`
  )
}
function crew() {
  const crewActions = [
    s.empire ? button('xcrew', 'Officer stories') : '',
    Adventure.unlocked('specialists') ? button('specialists', 'Hire specialists', 'gold') : '',
    Adventure.unlocked('company') ? button('company', 'Company') : '',
  ]
    .filter(Boolean)
    .join('')
  return frame(
    screen === 'crew' ? 'Crew' : 'The Salted Gull',
    `<div class="summary">${G.total(s, 'hands')} sailors · ${s.staff.length} officers ${gold()}</div>
    ${row('Morale · ' + s.world.morale + '/100', button('feast', 'Crew feast · 60 gold', '', s.gold < 60 || s.world.morale >= 100))}
    <small>A feast adds 15 morale. At 85 or more, gain 4 strength. Below 35, lose 3.</small>
    ${crewActions ? `<div class="actions">${crewActions}</div>` : ''}
    ${s.seas ? button('bonds', s.seas.unrest ? 'Mutiny · hear grievances' : 'Loyalty & companions', 'gold') : ''}
    ${Adventure.crewNotes()}${G.officers.map(([name, role, cost, desc], i) => `<div class="person">${face(i + 3)}<div><h3>${name}</h3><b>${role}</b> · ${desc}</div>${G.has(s, i) ? '<strong>Aboard</strong>' : button('hire ' + i, 'Hire · ' + money(cost), 'gold', s.gold < cost)}</div>`).join('')}
    ${bulletin()}${dockWork()}<div class="actions end">${button('fleet', 'Trading captains')}</div>`
  )
}
function mooring() {
  const { v, stored, price, rate, reason } = G.yard(s, selected)
  return frame(
    'Manage ship',
    `<div class="wanted">${Sea.sprite(v.type)}<div><h3>${v.name}</h3>${hulls[v.type].name} · ${F.hp(s, v)}% hull<br>${stored ? 'Laid up in ' + port(v.laidUp) : port(s.port)}</div></div>
    ${reason ? '<p class="danger">' + reason + '</p>' : ''}
    ${v === s.ships[0] && !reason ? '<p>' + G.convoy(s)[1].name + ' will become your flagship.</p>' : ''}
    <p>Ships laid up here keep their fittings. They use no provisions and carry no cargo. Return to this port to launch them for free.</p>
    <div class="actions">${button((stored ? 'launch ' : 'layup ') + v.id, stored ? 'Launch ship' : 'Lay up ship', 'gold', !!reason)}</div>
    <h3>Sell ship</h3><p>The yard pays ${rate}% of the ${v.prize ? 'prize ' : ''}hull price and 60% of fitting and cannon costs. A sale is permanent.</p>
    <div class="actions">${button('sellship ' + v.id, 'Sell ship · ' + money(price), '', !!reason)}${button('fleet', 'Keep ship')}</div>`,
    '',
    'fleet'
  )
}
let fleetGroup = 'all'
function fleet() {
  const convoy = G.convoy(s),
    traders = s.ships.filter((v) => v.route).sort((a, b) => a.route.days - b.route.days),
    stored = s.ships.filter((v) => v.laidUp !== undefined)
  const away = s.ships.filter((b) => b.duty)
  const groups = { all: s.ships, convoy, traders, stored, away }
  const large = s.ships.length >= 4 || !!stored.length
  if (!large || !groups[fleetGroup]?.length) fleetGroup = 'all'
  const ships = groups[fleetGroup]
  const filters = large
    ? `<div class="fleet-groups" role="group" aria-label="Show ships">${Object.entries({
        all: 'All',
        convoy: 'Sailing',
        traders: 'Trading',
        stored: 'Laid up',
        ...(away.length ? { away: 'On orders' } : {}),
      })
        .map(
          ([k, n]) =>
            `<button class="${fleetGroup === k ? 'active' : ''}" data-do="fleetgroup ${k}" aria-pressed="${fleetGroup === k}" ${!groups[k].length ? 'disabled' : ''}>${n}<b>${groups[k].length}</b></button>`
        )
        .join('')}</div>`
    : ''
  const orders =
    button('yard', 'Buy ships') + button('wait', 'Wait 3 days', 'gold', !traders.length && !away.length)
  const empireBar = Adventure.unlocked('empire')
    ? `<div class="actions">${button('empire', 'Empire', 'gold')}${s.empire ? button('xfleets', 'Fleet orders') : ''}</div>`
    : ''
  const fleetLinks = [
    Adventure.unlocked('company') ? button('company', 'Your company') : '',
    Adventure.unlocked('expeditions') ? button('survey', 'Expeditions') : '',
    Adventure.unlocked('bounties') ? button('hunts', 'Bounty board') : '',
    Adventure.unlocked('stronghold') ? button('passage', 'Stronghold') : '',
  ]
    .filter(Boolean)
    .join('')
  return frame(
    'Your fleet',
    `<div class="summary">${plural(s.ships.length, 'ship')} · ${G.free(s)} free spaces ${gold()}</div>
    ${empireBar}
    ${Adventure.unlocked('cabin') ? Cabin.entry() : ''}
    <div class="fleet-stats"><div>${icon('shield', 17)}<b>${F.power(s)}</b><small>Strength</small></div><div>${icon('users', 17)}<b>${G.total(s, 'hands')}</b><small>Crew</small></div><div>${icon('coins', 17)}<b>${number(E.wages(s))}</b><small>Daily wages</small></div></div>
    ${fleetLinks ? `<div class="actions">${fleetLinks}</div>` : ''}${Island.chase()}${Guild.notices()}
    ${s.industry?.known.includes(19) ? row('Masterwork flagship · +8 power', s.ships[0].master ? 'Fitted' : button('masterfit', '1 astrolabe + 2 brass', '', !s.cargo[19] || s.cargo[11] < 2)) : ''}
    ${traders.length ? row('Trading profit · ' + money(s.stats.profit), 'Next in ' + plural(traders[0].route.days, 'day')) : ''}
    ${F.repairBill(s) ? repair() : ''}
    ${filters}
    ${['all', 'convoy'].includes(fleetGroup) && (s.ships.length > 1 || !s.world.mentor) ? '<small>Three ships fight at once. Reserves add ' + F.support(s) + ' power. Trading captains sail separately.</small>' : ''}
    ${ships
      .map((b) => {
        const i = s.ships.indexOf(b)
        const r = b.route,
          h = hulls[b.type]
        const stored = b.laidUp !== undefined
        if (b.duty)
          return `<div class="person ship-entry">${Sea.sprite(b.type)}<div><h3>${b.name}</h3>${G.X.fleets.label(b)} · ${port(b.duty.to)}</div>${button('xfleets', 'Fleet orders')}</div>`
        const honours = [
          b.miles >= 10 ? 'Veteran' : '',
          b.prize ? 'Prize' : '',
          b.krakenBane ? 'Kraken-Bane' : '',
        ].filter(Boolean)
        return `<div class="person ship-entry">${Sea.sprite(b.type)}<div><h3>${Adventure.pennant(b)} ${b.name}</h3>${honours.length ? '<small class="honours">' + icon('trophy', 15) + ' ' + honours.join(' · ') + '</small>' : ''}${h.name} · ${W.capacity(b)} cargo${stored ? ' · Laid up in ' + port(b.laidUp) : r ? '' : i === 0 ? ' · Flagship' : F.line(s).includes(b) ? ' · Escort' : ' · Reserve'}<br>${F.strength(b)} power · ${F.cannons[b.cannons || 0][0]}<div class="hull ship-health">${bar(F.hp(s, b), F.hp(s, b) < 35)} ${F.hp(s, b)}% hull</div>
      ${r ? `${Cast.line(r.captain, 'Capt. ' + r.captain + ' · ' + port(r.from) + ' → ' + port(r.to), 'cast-tiny')}${r.qty} ${good(r.good)} · ${plural(r.days, 'day')} left · ${money(r.profit)} earned${traffic(r.from, r.to, b)}` : ''}</div>
      <div class="stack">${stored ? '' : button('outfit ' + b.id, 'Refit & rename', 'link')}${r ? button('recall ' + b.id, 'Recall') : stored ? (b.laidUp === s.port ? '' : button('dest ' + b.laidUp, 'Plot course')) : i ? (s.empire ? button('dofleets select ' + b.id, 'Give orders') : '') + button('route ' + b.id, 'Trade route') + button('lead ' + b.id, 'Make flagship', 'link') + (!F.line(s).includes(b) ? button('escort ' + b.id, 'Make escort') : '') : button('yard', 'Shipyard')}${!r ? button('mooring ' + b.id, stored ? 'Launch or sell' : 'Lay up or sell', 'link') : ''}</div></div>`
      })
      .join('')}
    ${s.ships.length === 1 ? '<p>Buy a second ship to hire a captain and run a trade route.</p>' : ''}
    ${large ? '' : '<div class="actions end">' + orders + '</div>'}`,
    'fleet-roll',
    '',
    large ? orders : ''
  )
}
function traffic(from, to, ship) {
  const rate = C.routeRate(s, from, to, ship)
  return rate < 100 ? `<small>Shared route · ${rate}% of margin</small>` : ''
}
function route() {
  const b = s.ships.find((b) => b.id === selected),
    bond = G.bond(b)
  return frame(
    'Trade route',
    `<div class="summary">${b.name} · ${port(s.port)} ${gold()}</div>
    ${Cast.line(G.routeCaptain(b.id), `<small>Trading captain</small><h3>Capt. ${G.routeCaptain(b.id)}</h3>`)}
    ${Adventure.orders()}${C.active(s, 'routes') && Adventure.order < 0 ? '<p>Isaac picks a new destination after the first delivery. Choose fixed cargo to keep this route.</p>' : ''}<p>Hire a captain for 180 gold and set aside a refundable ${money(bond)} for cargo. Your share is ${(Adventure.style === 2 ? 75 : 65) + (G.L.lvl(s, 0) >= 2 ? 5 : 0) + (W.gear(b, 5) ? 8 : 0) + (s.world.service[2] >= 5 ? 5 : 0) + (s.empire ? Math.round(100 * G.X.legacy.route(s)) : 0)}% of the margin less 5 gold. Pirates or embargoes can wipe out a run’s profits.${E.rules(s).depth ? ' Ships between the same two ports share demand. The margin falls in both directions.' : ''}</p>
    ${G.free(s) < W.capacity(b) ? '<p class="danger">Sell cargo to free ' + (W.capacity(b) - G.free(s)) + ' more spaces first.</p>' : ''}
    ${ports.map((p, i) => (i === s.port ? '' : row(`<b>${p[0]}</b> · ${good(Adventure.order < 0 ? G.best(s, s.port, i).i : Adventure.order)} · ${plural(G.routeDays(b, s.port, i, Adventure.style), 'day')} each way${traffic(s.port, i, b)}`, button('assign ' + i, 'Hire · ' + money(bond + 180), '', s.gold < bond + 180 || G.free(s) < W.capacity(b))))).join('')}
    <p>Recall returns your bond and cancels the current run.</p>`,
    '',
    'fleet'
  )
}
function quests() {
  const c = s.world.mode === 'free' ? null : story[s.stage],
    j = s.job || G.contract(s),
    expired = s.day > j.end
  const targetPort = [1, 2, 3, 4, null, 0, 6][s.stage]
  const progress = [
    s.cargo[2] + ' of 4 rum aboard',
    G.has(s, 0) ? 'Amara is aboard' : 'Amara is at the tavern',
    s.bossWin ? 'The passage is clear' : 'The Shrike awaits',
    s.cargo[1] + ' of 16 timber aboard',
    plural(s.stats.routes, 'profitable run'),
    s.visited.length + ' of 7 visited',
    s.ships.filter((v) => v.laidUp === undefined).length + ' of 5 ships in service',
  ]
  return frame(
    screen === 'quests' ? 'Quests' : 'Governor’s office',
    `<div class="summary">Day ${s.day} · ${port(s.port)} ${gold()}</div>
    ${screen === 'governor' ? Cast.line(Cast.governor(s, s.port), '<small>Governor of ' + port(s.port) + '</small><h3>' + G.L.banner(s, s.port) + '</h3>') : ''}
    ${
      s.world.mode === 'free'
        ? '<h3>Free play</h3><p>Choose a contract or follow a tip from the tavern.</p>'
        : G.P.active(s)
          ? Cast.line(
              Cast.episodes[Math.floor(s.passage.step / 3)],
              '<h3>' + G.P.episode(s.passage)[0] + '</h3>'
            ) + button(s.world.decisions.length <= s.stage ? 'tale' : 'brief', 'Continue story', 'gold')
          : c
            ? `<div class="person intro">${screen === 'governor' && Cast.governor(s, s.port) === Cast.objectives[s.stage] ? '' : Cast.portrait(Cast.objectives[s.stage])}<div><small>The Free Sea · Chapter ${s.stage + 1} of 7</small><h3>${c[0]}</h3></div></div>
      <p>${c[1]}</p>${s.passage && s.world.mentor && [2, 6].includes(s.stage) && !s.bossWin ? '<p>Amara · Repair before sailing in. Recall your captains for extra support. Brace when you see a heavy attack coming and use Surge when it’s ready.</p>' : ''}${s.world.mode === 'story' ? button('tale', s.world.decisions.length <= s.stage ? 'Make a decision' : 'Read chapter') : ''}<div class="inset"><strong>${c[2]}</strong><br>${progress[s.stage]} · Reward ${money(c[3])}
      <div class="actions end">${campaignReady() && s.world.mode === 'story' && s.world.decisions.length <= s.stage ? button('tale', 'Continue story', 'gold') : campaignReady() ? button('complete', 'Claim reward', 'gold') : targetPort != null && s.port !== targetPort ? button('dest ' + targetPort, 'Plot course') : s.stage === 4 || s.stage === 6 ? button('fleet', 'Fleet') : s.stage === 1 ? button('crew', 'Crew') : button('market', 'Market')}</div></div>`
            : s.world.mode === 'story'
              ? button('tale', 'Read your ending', 'gold')
              : `<h3>${icon('trophy')} The Free Sea</h3><p>The charter bears all seven seals. Pilots keep the beacons lit from Cartagena to Nassau. Your company sails on under its own flag.</p>`
    }
    ${(() => {
      const links = [
        s.seas
          ? button('colours', s.seas.war ? 'War · ' + port(s.seas.war.blocked) : 'War & governors')
          : '',
        Adventure.unlocked('jobs') ? button('jobs', 'Side jobs') : '',
        Adventure.unlocked('bounties')
          ? button('hunts', s.admiralty.to === null ? 'Bounty board' : 'Tracked bounty')
          : '',
        Adventure.unlocked('company') ? button('company', 'Company & standing') : '',
      ]
        .filter(Boolean)
        .join('')
      return links ? `<div class="actions">${links}</div>` : ''
    })()}
    ${s.empire && s.world.mode === 'story' ? button('xlegacy', s.stage === 6 ? 'Prepare for Voss' : 'Amara’s ledger') : ''}
    <h3>${s.job ? (expired ? 'Expired contract' : 'Active contract') : 'Contract board'}</h3>
    <p>Deliver ${j.qty} ${good(j.i)} to ${port(j.to)} by day ${j.end} for ${money(j.reward)}. Claim payment in Quests at the destination.</p>
    <div class="actions end">${s.job ? button('canceljob', expired ? 'Clear contract' : 'Abandon') + (jobReady() ? button('claim', 'Deliver goods', 'gold') : !expired && s.port !== j.to ? button('dest ' + j.to, 'Plot course') : '') : button('accept', 'Accept contract', 'gold')}</div>
    ${s.heat ? row('Wanted level · ' + s.heat + '/10', button('pardon', 'Pardon · ' + money(s.heat * 55), '', s.gold < s.heat * 55)) : ''}`
  )
}
function journal() {
  return frame(
    'Captain’s log',
    `<div class="summary">${date()} · Day ${s.day} ${gold()}</div>
    ${Adventure.unlocked('cabin') ? Cabin.entry() : ''}
    ${s.seas ? row(port(s.port), G.L.banner(s, s.port)) : ''}
    <p>${s.stats.voyages} voyages · ${s.stats.victories} victories · ${s.stats.raids} raids · ${s.stats.contracts} contracts</p>
    <div class="actions">${Adventure.unlocked('empire') ? button('empire', 'Empire', 'gold') : ''}${button('record', 'Rumour book')}${Adventure.unlocked('company') ? button('company', 'Company') : ''}${s.world.mode === 'story' ? button('tale', 'Story') : ''}</div>${bulletin()}<p>Visited ${s.visited.map(port).join(', ')}.</p>
    ${s.log.map((x) => `<div class="entry"><b>Day ${x.day}</b><span>${x.msg}</span></div>`).join('')}`
  )
}
function chart() {
  const a = ports[s.port],
    b = ports[target],
    t = G.plan(s, target, mode),
    w = weather[t.w]
  const duty = E.tariff({ ...s, day: s.day + t.days }, target)
  const stop = s.seas?.unrest
    ? 'Mutiny on deck'
    : s.gold < t.bill
      ? 'You need ' + money(t.bill - s.gold) + ' more to depart.'
      : s.hp <= t.damage + 10
        ? 'Repair your hull before sailing.'
        : ''
  const options = [
    ['trade', 'Direct'],
    ['safe', 'Cautious'],
    ['raid', 'Raid'],
  ]
  return frame(
    'Set sail',
    `<div class="voyage">
    <div><div class="map">${Adventure.islands()}<svg viewBox="0 0 100 100" preserveAspectRatio="none"><path d="M${a[2]} ${a[3]} L${b[2]} ${b[3]}" fill="none" stroke="#7c251f" stroke-width=".64" stroke-dasharray="1.3 1"/></svg>
      ${ports.map((p, i) => `<button class="marker ${i === s.port ? 'here' : i === target ? 'chosen' : ''}" style="left:${p[2]}%;top:${p[3]}%" data-do="dest ${i}" ${i === s.port ? 'disabled' : ''}>${i === s.port ? icon('anchor', 14) : ''}${p[0]}</button>`).join('')}</div>
      <div class="summary"><b>${port(target)}</b>${gold()}</div>
      <div class="cargo-note">Exports ${good(b[4])} · Wants ${good(b[5])}${G.hold(s) ? '' : ' · Empty hold'}</div>
    </div><div class="plan">
      <div class="modes">${options.map(([k, name]) => button('mode ' + k, name, k === mode ? 'active' : '')).join('')}</div>
      ${t.mission ? `<p class="encounter">${G.L.enemy(t.mission)} · ${money(G.L.reward(t.mission))}<small>Choose Cautious to avoid this battle.</small></p>` : ''}
      ${row('Encounter risk' + (t.bonus ? ' · cargo +' + t.bonus + '%' : ''), t.risk + '%')}
      ${s.empire ? G.X.atlas.notice(s, target, mode) : ''}
      ${Ledger.alerts(t)}
      ${Ledger.forecast(t)}
      ${row(icon(w[1], 17) + ' ' + w[0], plural(t.days, 'day') + ' · Day ' + (s.day + t.days))}
      ${row('Hull · ' + s.hp + '%', t.damage ? '−' + t.damage + ' in weather' : 'No storm loss')}
      ${row('Provisions · ' + s.food + ' aboard', t.food + ' needed')}
      ${t.wages || duty || s.day > 10 || !s.world.mentor ? row('Wages · ' + money(t.wages), duty + '% customs on arrival') : ''}
      ${t.level >= 2 ? '<strong>Hunter squadron possible</strong>' : ''}
      ${t.stormRisk ? '<strong>Storm · ' + t.stormRisk + '% chance of lost cargo</strong>' : ''}
      ${t.blockade ? '<strong>Blockade · elevated danger</strong>' : ''}${t.watch ? '<strong>' + (t.convoy ? 'Silver convoy · +220 gold' : 'Wanted · Merchant escort') + ' · ' + (1 + Math.max(t.watch, Math.min(2, F.line(s).length - 1))) + ' ships</strong>' : t.convoy && mode === 'raid' && !t.boss ? '<strong>Silver convoy · 220 extra gold on victory</strong>' : ''}
      ${s.seas?.unrest ? button('bonds', 'Settle mutiny', 'gold') : ''}
      <p>${t.mission ? '' : t.pursuit ? 'Lost deed · board the lead ship to recover ' + s.club.lost.ship.name + '.' : t.bait ? 'Kraken hunt · uses 5 salvage.' : t.deep ? 'Includes a 2% chance of the Kraken. Choose Cautious to avoid it.' : t.hunt ? 'Bounty · ' + F.hunt(s).name + ' awaits. Reward ' + money(F.hunt(s).price) + '.' : t.boss ? 'A campaign battle lies ahead.' : mode === 'raid' ? 'Challenge a merchant escort. Wanted level rises by 4.' : mode === 'safe' ? 'Two extra days reduce storm damage and encounter risk.' : 'The fastest route. Pirates or patrols may intercept you.'}</p>
      <div class="chart-tools">${G.H.available(s) ? button('passage', 'Stronghold', 'gold') : ''}${s.empire ? button('xatlas', 'Hidden passages') : ''}${button('market', 'Market')}${button('supply', 'Supplies')}${button('rest', 'Wait a day' + (E.wages(s) ? ' · ' + money(E.wages(s)) : ''))}${Adventure.unlocked('planner') ? button('planner', 'Compare cargo') : ''}${s.world.found.length ? button('survey', icon('star', 16) + 'Expeditions', 'island-list') : ''}</div>
    </div></div>`,
    'chart',
    '',
    `<span>${stop || (t.bill ? 'Departure · ' + money(t.bill) : 'Fully provisioned')}</span>${button('sail', icon('ship-wheel', 23) + ' Depart for ' + port(target), 'gold depart', !!stop)}`
  )
}
function nextHorizon() {
  if (s.seas?.unrest || s.empire?.since === s.day || (!s.seas && s.stats.voyages === 5)) return ''
  if (!s.home && G.H.available(s) && s.stats.voyages === 8)
    return 'A break in the reef — you’ve found the uncharted eighth island! Open Stronghold in Fleet to claim it.'
  if (!s.empire && s.empirePending && s.stats.voyages === 8)
    return 'Next horizon · One more crossing until the five rival trading houses open the Empire ledger.'
  if (!s.seas && s.stats.voyages === 4)
    return 'Next horizon · One more crossing to sign your Captain’s Papers and unlock skills, rivals and treasure charts.'
  if (s.ships.length === 1 && s.gold >= 500 && s.gold < 1100 && s.stats.voyages >= 2)
    return (
      'Next horizon · ' +
      money(1100 - s.gold) +
      ' more to buy a second ship and hire your first trading captain.'
    )
  if (s.ships.length === 1 && s.gold >= 1100 && s.stats.voyages >= 2)
    return 'Next horizon · Enough coin for a second ship at the Shipyard — send a captain to earn gold while you sail.'
  if (s.world.fragments % 2 === 1 && s.world.found.length < 3)
    return 'Next horizon · One more chart fragment reveals an uncharted island.'
  if (!s.home && !G.H.available(s) && s.stats.voyages >= 6 && s.stats.voyages < 8)
    return (
      'Next horizon · ' +
      plural(8 - s.stats.voyages, 'more crossing') +
      ' to uncover a hidden eighth island.'
    )
  return ''
}
function graceNotice(t) {
  if (s.ships.length !== 1 || s.ships[0].type !== 0 || !E.rules(s).duty) return ''
  if (s.day >= 8 && s.day <= 10)
    return `<p class="grace-notice"><b>Harbour notice</b> · Your rookie grace period ends after day 10. Crew wages and ${E.rules(s).duty}% local customs begin on day 11 — keep coin in reserve, or build a trading house later to waive dues.</p>`
  if (s.day > 10 && s.day - (t?.days || 1) <= 10)
    return `<p class="grace-notice"><b>Harbour notice</b> · Day ${s.day}: crew wages and local customs now apply. Build a trading house or earn +8 local standing to waive customs.</p>`
  return ''
}
function arrival() {
  const { title, detail, trip: t } = s.report
  const ev = G.news(s)
  const firstLandfall =
    s.world.mode !== 'free' && s.stats.voyages === 1 && s.port === 1 && s.stage === 0 && s.cargo[2] >= 4
  const havanaFestival = ev.p === 1 && ev.item === 2 && s.day <= ev.end
  const extraRum = s.cargo[2] - 4
  const landfallBanner = firstLandfall
    ? `<div class="profit-banner"><div><strong>${havanaFestival ? 'Made Havana in time!' : 'Docked in Havana!'}</strong><span>Claim the pilot’s 280 gold reward first (4 casks)${extraRum > 0 ? (havanaFestival ? ', then sell the remaining ' + extraRum + ' at Market while festival bids hold.' : ', then check Market for the remaining ' + extraRum + '.') : ' to unlock the next clue.'}</span></div></div>`
    : ''
  const horizon = nextHorizon()
  return frame(
    title,
    `<div class="landfall ${ports[s.port][7]}"><span class="port-seal" aria-hidden="true">${icon(title === 'Victory' ? 'trophy' : 'anchor', 26)}</span><h3>${port(s.port)} · Day ${s.day}</h3></div>
    <p>${detail}</p>
    ${landfallBanner}
    ${s.seas?.unrest ? button('bonds', 'Settle mutiny', 'gold') : t.mission ? button({ siege: 'colours', commission: 'colours', rival: 'nemeses' }[t.mission.kind] || 'treasure', 'Review ' + G.L.enemy(t.mission)) : !s.seas && s.stats.voyages === 5 ? `<div class="inset horizon-unlock"><h3>Sign your Captain’s Papers</h3><p>Word of your flag is spreading. Name your captain to unlock skills, rival captains, island wars and treasure charts.</p>${Cabin.entry()}</div>` : s.seas?.war?.blocked === s.port ? button('colours', 'Siege · deliver relief') : ''}
    ${s.empire ? (s.empire.since === s.day ? `<div class="inset horizon-unlock"><h3>Five houses put your name on the board</h3><p>The great trading companies have noticed your fleet. Living markets, rival takeovers and fleet orders are now open.</p>${button('empire', 'Explore Empire', 'gold')}</div>` : row(G.X.markets.headline(s), button('xmarkets', 'Living markets'))) : ''}
    ${t.earnings ? `<div class="profit-banner"><div><strong>Trading captain payout · +${money(t.earnings)}</strong><span>Your hired captain earned coin while you were at sea.</span></div></div>` : ''}
    ${graceNotice(t)}
    ${horizon ? `<p class="horizon-teaser">${horizon}</p>` : ''}
    ${Ledger.holdLink()}
    ${row(weather[t.w][0] + ' · ' + plural(t.days, 'day'), t.food + ' provisions used')}
    ${s.seas ? row('Captain ' + s.seas.name, '+' + (title === 'Victory' ? 3 : 1) + ' XP' + (s.stats.voyages % 3 === 0 ? ' · +1 fragment' : '')) : ''}
    ${t.wages === undefined || (!t.wages && !E.tariff(s) && s.day <= 10) ? '' : row('Crew wages · ' + money(t.wages), E.tariff(s) + '% local customs')}
    ${t.spoiled ? row('Storm losses', t.spoiled.n + ' ' + good(t.spoiled.i)) : ''}
    ${t.propertyIncome ? row('Island income', money(t.propertyIncome)) : ''}
    ${F.repairBill(s) ? repair() : row('Flagship hull', s.hp + '%')}
    ${t.hunt ? button('hunts', title === 'Victory' ? 'Next bounty' : 'Bounty board') : ''}
    `,
    '',
    '',
    button('close', 'Go ashore') +
      (campaignReady() || jobReady()
        ? button('quests', 'Collect rewards', 'gold')
        : G.P.active(s) &&
            (G.P.progress(s).done || G.P.current(s.passage).orders?.some(([to]) => to === s.port))
          ? button('brief', 'Voyage journal', 'gold')
          : button('market', 'Visit market', 'gold'))
  )
}
function difficulty() {
  const descriptions = {
    relaxed: 'Original prices, no wages or tariffs, and familiar pirate fleets.',
    captain: 'Prices move with volume. Pay crew wages and 6% customs. Valuable cargo attracts hunters.',
    cutthroat:
      'Thinner markets, 10% customs and higher wages. Expect fiercer rivals, harsher storms and heavier losses.',
  }
  return frame(
    'Difficulty',
    `<div class="levels">${Object.entries(E.modes)
      .map(
        ([key, d]) =>
          `<button data-do="level ${key}" aria-pressed="${E.mode(s) === key}"><b>${d.name}</b>${E.mode(s) === key ? icon('check') : ''}<small>${descriptions[key]}</small></button>`
      )
      .join('')}</div>
 <p>Change this any time in port. The tutorial always uses Relaxed rules. Your first six crew work for free through day 10.</p>`
  )
}
function saveGuide() {
  if (Saves.guided() || tutorial.step() || s.stats.voyages !== 1) return ''
  return `<aside class="save-guide" role="region" aria-label="How saving works">
    <div>
      <strong>Auto-saving · Slot ${Saves.active() + 1} of ${Saves.count}</strong>
      <span>Saves in this browser. Open <b>Save slots</b> anytime to keep 3 voyages or download a backup file.</span>
    </div>
    <div class="save-guide-actions">${button('slots', 'Save slots')}${button('dismissguide', 'Got it', 'gold')}</div>
  </aside>`
}
function slotState(i) {
  if (i === Saves.active()) return isBlankStart() ? null : s
  const res = Saves.load(i)
  return res.ok ? res.state : null
}
function downloadSave(state, slotIdx) {
  const name = Saves.filename(state, slotIdx)
  const link = document.createElement('a')
  link.download = name
  link.href = URL.createObjectURL(new Blob([JSON.stringify(state)], { type: 'application/json' }))
  document.body.append(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(link.href), 10000)
  Saves.markBackedUp(slotIdx)
  return name
}
async function shareSave(state, slotIdx) {
  const name = Saves.filename(state, slotIdx)
  try {
    const backup = new File([JSON.stringify(state)], name, { type: 'application/json' })
    await navigator.share({ files: [backup] })
    Saves.markBackedUp(slotIdx)
    if (['slots', 'settings', 'slotconfirm'].includes(screen)) draw(screen, 'Backup file shared.')
    else note('Backup file shared.')
  } catch (err) {
    if (err?.name === 'AbortError') return
    try {
      downloadSave(state, slotIdx)
      const msg = 'Share unavailable — started download. If nothing saved, tap Download file.'
      if (['slots', 'settings', 'slotconfirm'].includes(screen)) draw(screen, msg)
      else note(msg)
    } catch {
      note('Share unavailable. Tap Download file instead.')
    }
  }
}
function slotMetaLine(slot) {
  const parts = []
  if (slot.updated) parts.push('Saved ' + Saves.formatTime(slot.updated))
  else if (slot.active && !saved) parts.push('Not saved in browser')
  parts.push(slot.backedUp ? 'File backup ' + Saves.formatTime(slot.backedUp) : 'No file backup yet')
  return parts.join(' · ')
}
function slotsView() {
  const opts = slotOpts()
  const slots = Saves.list(s, opts)
  const canCopy = !isBlankStart()
  const shareable = Saves.canShare()
  const cards = slots
    .map((slot) => {
      const n = slot.slot + 1
      const badge = slot.corrupt
        ? '<span class="slot-badge warn">' +
          (slot.active ? 'Active · Unreadable' : 'Unreadable') +
          '</span>'
        : slot.active
          ? saved
            ? '<span class="slot-badge active">Active · Auto-saving</span>'
            : '<span class="slot-badge warn">Active · Local save off</span>'
          : slot.empty
            ? '<span class="slot-badge">Empty</span>'
            : '<span class="slot-badge saved">Saved</span>'
      let detail, actions
      if (slot.corrupt) {
        detail =
          '<small>This slot’s local data could not be read. You can clear it or load a save file here.</small>'
        actions = [
          button('importslot ' + slot.slot, icon('upload') + ' Load file here', 'gold'),
          button('deleteslot ' + slot.slot, 'Clear slot'),
        ].join('')
      } else if (slot.empty) {
        detail = slot.active
          ? '<small>New voyage — choose Story mode, Free play or Classic on the title screen to start saving here.</small>'
          : '<small>Empty slot — start a separate voyage or save a checkpoint copy here.</small>'
        actions = slot.active
          ? button('importslot ' + slot.slot, icon('upload') + ' Load file here')
          : [
              button('newslot ' + slot.slot, 'Start new', 'gold'),
              button('copyslot ' + slot.slot, 'Save copy here', '', !canCopy),
              button('importslot ' + slot.slot, icon('upload') + ' Load file'),
            ].join('')
      } else {
        detail = `<div class="slot-summary"><strong>${esc(slot.ship)}</strong> · ${esc(slot.port)} · Day ${slot.day}</div>
          <small>${money(slot.gold)} · ${plural(slot.ships, 'ship')} · ${slot.mode} · ${slot.difficulty}</small>
          <small class="slot-meta">${slotMetaLine(slot)}</small>`
        actions = slot.active
          ? [
              button('exportslot ' + slot.slot, icon('download') + ' Download file', 'gold'),
              shareable
                ? button('shareslot ' + slot.slot, icon('upload') + ' Share / Save to Files')
                : '',
              button('deleteslot ' + slot.slot, 'Clear slot'),
            ].join('')
          : [
              button('loadslot ' + slot.slot, 'Load', 'gold'),
              button('copyslot ' + slot.slot, 'Overwrite', '', !canCopy),
              button('exportslot ' + slot.slot, icon('download') + ' Download'),
              shareable ? button('shareslot ' + slot.slot, icon('upload') + ' Share') : '',
              button('deleteslot ' + slot.slot, 'Delete'),
            ].join('')
      }
      return `<div class="slot-card ${slot.active ? 'active' : ''}">
        <div class="slot-head"><h3>Slot ${n}</h3>${badge}</div>
        ${detail}
        <div class="actions slot-actions">${actions}</div>
      </div>`
    })
    .join('')
  return frame(
    'Save slots & backups',
    `<div class="inset save-explainer">
      <h3>How saving works</h3>
      <p><b>Auto-save:</b> Your active slot saves automatically in this browser after every turn. Use <b>3 slots</b> to keep separate voyages or save a checkpoint copy.</p>
      <p><b>Keep a backup file:</b> Browser saves stay on this device (and iPhone Safari may clear sites left unopened for 7+ days). Download or share a <code>.json</code> save file anytime to protect your progress or move to another device.</p>
      ${saved ? '' : '<p><b>Notice:</b> Local browser storage is blocked right now. Use Download file to keep your progress.</p>'}
    </div>
    <div class="save-slots">${cards}</div>
    <div class="inset save-import-box">
      <h3>Load a save file</h3>
      <p>Pick any Caribbean Trader <code>.json</code> backup file from your phone or computer and choose which slot to load it into.</p>
      <div class="actions">${button('import', icon('upload') + ' Load save file', 'gold')}</div>
    </div>`
  )
}
function slotConfirmView() {
  if (!slotAction || !Saves.valid(slotAction.slot)) return slotsView()
  const i = slotAction.slot
  const n = i + 1
  const info = Saves.summary(i, s, slotOpts())
  const deleting = slotAction.kind === 'delete'
  const details =
    info && !info.empty && !info.corrupt
      ? `<div class="inset"><strong>Slot ${n} · ${esc(info.ship)}</strong><br>${esc(info.port)} · Day ${info.day} · ${money(info.gold)} · ${info.mode} · ${info.difficulty}</div>`
      : ''
  const title = deleting
    ? info?.active
      ? 'Clear Slot ' + n + '?'
      : 'Delete Slot ' + n + '?'
    : 'Overwrite Slot ' + n + '?'
  const prompt = deleting
    ? info?.active
      ? 'This clears your current voyage in Slot ' +
        n +
        ' and returns to the title screen. Your other slots stay untouched.'
      : 'This permanently deletes the saved voyage in Slot ' + n + '.'
    : 'This replaces Slot ' +
      n +
      ' with a copy of your current voyage (' +
      esc(s.ships[0].name) +
      ' · Day ' +
      s.day +
      ').'
  const canDownload = info && !info.empty && !info.corrupt
  return frame(
    title,
    `<p>${prompt}</p>${details}
    <div class="actions">
      ${button('slots', 'Cancel')}
      ${canDownload ? button('exportslot ' + i, icon('download') + ' Download Slot ' + n + ' first') : ''}
      ${button((deleting ? 'confirmdelete ' : 'confirmcopy ') + i, deleting ? 'Delete Slot ' + n : 'Overwrite Slot ' + n, 'gold')}
    </div>`
  )
}
function settings() {
  const active = Saves.active()
  const opts = slotOpts()
  const count = Saves.savedCount(s, opts)
  const backed = Saves.backedUpAt(active)
  const shareable = Saves.canShare()
  const blank = isBlankStart()
  return frame(
    'Game menu',
    `<h3>Slot ${active + 1} · ${esc(s.ships[0].name)} · Day ${s.day}</h3>
    <p>${activeCorrupt ? 'Slot ' + (active + 1) + ' could not be read. Open Save slots to recover or clear it.' : saved ? 'Progress auto-saves to Slot ' + (active + 1) + ' in this browser.' : 'Local saves are unavailable.'} ${backed ? 'Last file backup: ' + Saves.formatTime(backed) + '.' : 'Download a backup file anytime to protect your voyage or move devices.'}</p>
    ${row('Save slots · ' + count + ' of ' + Saves.count + ' used', button('slots', 'Save slots & backups', 'gold'))}
    <div class="actions">${button('export', icon('download') + ' Export save', '', blank)}${shareable ? button('shareslot ' + active, icon('upload') + ' Share file', '', blank) : ''}${button('import', icon('upload') + ' Import save')}${button('reset', 'New game')}${document.fullscreenEnabled ? button('fullscreen', document.fullscreenElement ? 'Exit full screen' : 'Full screen') : ''}</div>
    ${row('Difficulty', button('difficulty', E.modes[E.mode(s)].name + ' · Change'))}
    <div class="actions">${button('prologue', icon('sailboat') + ' Watch introduction')}${button('credits', 'Credits & licences')}${button('changes', 'What’s new · ' + Updates.version)}</div>
    <h3>Audio</h3>
    ${mixer('volume', 'Music', music.volume)}
    ${mixer('fx', 'Effects', audioFX.level)}
    ${mixer('ambience', 'Ambience', audioFX.atmos)}
    <div class="mixer-switch">${button('effects', 'Effects ' + (music.effects ? 'on' : 'off'))}<small>Includes taps and ambience</small></div>
    ${sound ? '' : '<small>All audio is muted. Use the speaker above to turn it back on.</small>'}
    ${Adventure.songs()}
    ${Adventure.unlocked('cabin') ? Cabin.entry() : ''}
    <h3>Captain’s guide</h3>
    <div class="actions">${s.world.mode === 'free' ? '' : button('coach', s.passage && s.stage > 0 ? (s.world.mentor ? 'Hide hints' : 'Show hints') : s.world.mentor ? 'Pause lessons' : 'Enable Amara’s lessons')}${button('advice', s.passage && s.stage > 0 ? 'Voyage journal' : 'Syllabus')}</div>
    ${button('tutorial', icon('book-open') + (tutorial.fresh() && s.world.mode === 'classic' ? ' Start tutorial' : ' Practise your first voyage'), 'gold')}
    ${tutorial.fresh() && s.world.mode === 'classic' ? '' : '<small>Practice keeps your current game safe. Return to it at any time.</small>'}
    <p>Buy rum at the market in Port Royal. Choose Set Sail, select Havana on the chart, then depart. Keep four casks for the Havana pilot’s chart and sell the rest. Open Quests to collect your reward.</p>
    <p>Each port sells a local export cheaply. Prices change every three days. Check the forecast and stock up before you leave. If you run short, work a day at the tavern.</p>
    <p>Bulk orders move prices on Captain and Cutthroat. Mix cargo or store surplus until demand recovers. The trade planner keeps voyage costs aside. A trading house or +8 standing waives local customs. Lay up unused ships to save wages. Dock work covers the day’s wages.</p>
    <p>Buy ships at the shipyard. The flagship and first two escorts fight with their own hulls. Further ships contribute reserve power. Choose Refit & rename for cannons and specialist equipment. Find bounties in Quests. In Fleet, assign spare ships to trade routes. Captains trade while you travel, work or wait.</p>
    <p>Raid to take on merchant escorts. At wanted level 3, Crown patrols will pursue you. Pay for a pardon at the governor’s office or let your notoriety fade by one every five days.</p>`
  )
}
function confirmChange() {
  if (pending) {
    const dest = Saves.valid(importTarget) ? importTarget : Saves.active()
    const incoming = Saves.describe(pending, dest)
    const slots = Saves.list(s, slotOpts())
    const targetInfo = slots[dest]
    const picker = slots
      .map((slot) => {
        const sub = slot.corrupt
          ? 'Unreadable'
          : slot.empty
            ? 'Empty'
            : esc(slot.ship) + ' · Day ' + slot.day
        return `<button data-do="importtarget ${slot.slot}" aria-pressed="${slot.slot === dest}"><b>Slot ${slot.slot + 1}${slot.active ? ' (Active)' : ''}</b>${slot.slot === dest ? icon('check') : ''}<small>${sub}</small></button>`
      })
      .join('')
    return frame(
      'Load save file',
      `<div class="inset"><strong>${esc(incoming.ship)}</strong> · ${esc(incoming.port)} · Day ${incoming.day}<br>${money(incoming.gold)} · ${plural(incoming.ships, 'ship')} · ${incoming.mode} · ${incoming.difficulty}</div>
      <h3>Choose destination slot</h3>
      <div class="levels">${picker}</div>
      <p>${targetInfo && !targetInfo.empty ? 'Loading into Slot ' + (dest + 1) + ' will replace its current voyage. Download a copy first if you want to keep it.' : 'This will load the save file into empty Slot ' + (dest + 1) + ' without touching your other slots.'}</p>
      <div class="actions">${button('slots', 'Cancel')}${targetInfo && !targetInfo.empty && !targetInfo.corrupt ? button('exportslot ' + dest, icon('download') + ' Download Slot ' + (dest + 1)) : ''}${button('replace', targetInfo && !targetInfo.empty ? 'Replace Slot ' + (dest + 1) : 'Load into Slot ' + (dest + 1), 'gold')}</div>`
    )
  }
  const active = Saves.active() + 1
  return frame(
    'Replace this game?',
    `<p>Start again in Port Royal in Slot ${active} and replace your current progress. Your other save slots stay untouched. Export a copy first if you want to keep it.</p>
    <div class="actions">${button('settings', 'Cancel')}${isBlankStart() ? '' : button('export', 'Export save')}${button('replace', 'Replace game', 'gold')}</div>`
  )
}
const views = {
  ...empireViews(G.X),
  manifest: Ledger.manifest,
  market,
  supply,
  yard,
  crew,
  ...Adventure.views,
  ...Guild.views,
  ...Island.views,
  ...Salon.views,
  ...Cabin.views,
  quests,
  governor: quests,
  fleet,
  route,
  log: journal,
  chart,
  battle: Sea.view,
  prize: Sea.prize,
  mooring,
  hunts: Sea.board,
  arrival,
  settings,
  slots: slotsView,
  slotconfirm: slotConfirmView,
  credits,
  difficulty,
  reset: confirmChange,
}
// WebKit can keep the document inert until the closing dialog has left
// the top layer. Retry once without taking focus from a later interaction.
function focusControl(el) {
  if (!el) return
  el.focus({ preventScroll: true })
  if (document.activeElement !== el)
    requestAnimationFrame(() => {
      if (el.isConnected && document.activeElement === document.body) el.focus({ preventScroll: true })
    })
}
function draw(next = '', message = '') {
  Cove.unmount()
  Salon.unmount()
  Sea.cancel()
  Atmosphere.clear()
  Cinema.clear()
  const old = screen
  const choosingOrder = panel.querySelector('[data-view=route] details')?.open
  const focus = focusedCommand || document.activeElement?.dataset.do
  focusedCommand = null
  const scroll = panel.querySelector('.body')?.scrollTop || 0
  if (!G.D.valid(s, item)) item = ports[s.port][4]
  if (s.club?.game && next !== 'concession') next = 'match'
  if (s.home?.away && !next) next = 'cove'
  screen = s.prize ? 'prize' : s.battle ? 'battle' : s.world.event !== null ? 'incident' : next

  let returning
  if (
    !screen ||
    screen === 'cove' ||
    s.club?.game ||
    old === 'match' ||
    old === 'concession' ||
    tutorial.step() ||
    ['arrival', 'battle', 'prize', 'incident', 'reset', 'slotconfirm'].includes(screen)
  )
    trail.length = 0
  else if (old !== screen) {
    const found = trail.findIndex((v) => v.page === screen)
    if (found !== -1) returning = trail.splice(found)[0]
    else if (old && !['arrival', 'battle', 'incident', 'reset', 'slotconfirm', 'route'].includes(old))
      trail.push({ page: old, scroll, focus })
  }
  if (!panel.open && screen) lastFocus = focus
  document.body.append(document.querySelector('#toast'))
  harbour()
  if (screen) {
    panel.innerHTML = views[screen]()
    if (!panel.open) panel.showModal()
    const body = panel.querySelector('.body, .ocean')
    const prior =
      (old === screen || returning) &&
      (returning?.focus || focus) &&
      [...panel.querySelectorAll('button')].find(
        (b) => b.dataset.do === (returning?.focus || focus) && !b.disabled
      )
    ;(prior || panel.querySelector('.captain-bar h2,button:not(:disabled)'))?.focus({
      preventScroll: true,
    })
    if (
      screen === 'route' &&
      old === screen &&
      (focus?.startsWith('style ') || focus?.startsWith('order ') || choosingOrder)
    )
      body.querySelector('details').open = true
    body.scrollTop = old === screen ? scroll : returning?.scroll || 0
    if (
      old === screen &&
      (focus?.startsWith('shelf ') || focus?.startsWith('browse ') || focus?.startsWith('contest '))
    )
      body.scrollTop = 0
    if (/^do(firms (inspect|list)|fleets (select|dispatch|recall|cancel)|atlas select)/.test(focus))
      body.scrollTop = 0
    if (screen === 'brief' && focus === 'nextbrief') body.scrollTop = 0
    if (screen === 'manifest' && focus === 'unload') body.scrollTop = 0
    if (screen === 'fleet' && focus?.startsWith('fleetgroup '))
      panel.querySelector('.fleet-groups')?.scrollIntoView({ block: 'nearest' })
    Island.mount()
    Salon.mount()
  } else {
    panel.close()
    panel.replaceChildren()
    const restore = lastFocus || focus
    if (restore && !tutorial.step())
      focusControl([...game.querySelectorAll('button')].find((b) => b.dataset.do === restore))
    lastFocus = null
  }
  tutorial.show()
  Adventure.spotlight()
  window.Portable?.paint()
  if (screen === 'prologue') Cinema.mount(old !== 'prologue')
  if (screen === 'tale') Cinema.mount(old !== 'tale' && s.world.decisions[s.stage] === undefined)
  if (!screen) Atmosphere.mount(game.querySelector('.scene'), G.forecast(s, s.port))
  if (screen === 'battle') Atmosphere.mount(panel.querySelector('.ocean'), s.battle.trip.w)
  if (screen === 'arrival') {
    const shore = panel.querySelector('.landfall')
    Atmosphere.mount(shore, s.report.trip.w)
    if (old !== 'arrival') {
      shore.classList.add('making-port')
      if (old === 'battle' || old === 'chart' || old === 'incident')
        audioFX.cue(
          s.report.title === 'Victory'
            ? 'victory'
            : ['Terms accepted', 'Towed to shore'].includes(s.report.title)
              ? 'defeat'
              : 'shore'
        )
    }
  }
  note(tutorial.step() ? '' : message)
}
function bulletin() {
  const news = G.news(s)
  return `<p class="bulletin">${icon('flag', 16)} ${news.reason} in ${port(news.p)} is pushing up ${good(news.item)} prices through day ${news.end}.</p>`
}

// Resolve and persist the voyage before showing its short, skippable passage.
let crossing
function passage(from, next, message = '') {
  const trip = (s.battle || s.report).trip
  const a = ports[from],
    b = ports[trip.to]
  const map = panel.querySelector('.map')
  map.querySelectorAll('button').forEach((el) => el.remove())
  const fleet = F.line(s)
    .map(
      (v, i) =>
        `<div class="outbound ship-${i}"><span class="afloat"><i class="foam"></i>${Sea.sprite(v.type)}</span></div>`
    )
    .reverse()
    .join('')
  panel.innerHTML = frame(
    'Bound for ' + b[0],
    `<div class="underway" aria-hidden="true">${fleet}</div>${map.outerHTML}`,
    'passage',
    '',
    `<span>${icon(weather[trip.w][1])} ${weather[trip.w][0]} · ${plural(trip.days, 'day')} at sea</span>${button('skip', 'Skip')}`
  )
  window.Portable?.paint()
  Atmosphere.mount(panel.querySelector('.underway'), trip.w)
  const token = document.createElement('span')
  token.className = 'token'
  token.innerHTML = icon('sailboat', 28)
  panel.querySelector('.map').append(token)
  token.animate(
    [a, b].map((p) => ({ left: p[2] + '%', top: p[3] + '%' })),
    { duration: 1350, easing: 'ease-in-out', fill: 'both' }
  )
  const motion = matchMedia('(prefers-reduced-motion: reduce)')
  const skip = () => crossing?.()
  motion.addEventListener('change', skip)
  const timeout = setTimeout(skip, 1450)
  crossing = () => {
    clearTimeout(timeout)
    motion.removeEventListener('change', skip)
    crossing = null
    syncAudio(next)
    draw(next, message)
  }
  panel.querySelector('[data-do=skip]').focus({ preventScroll: true })
}
// Automatic orders use the same turn, save and replay path as manual orders.
// Auto never resumes from a save or carries over to another encounter.
let delegating = false,
  orderTimer
function stopOrders() {
  clearTimeout(orderTimer)
  delegating = false
  const toggle = panel.querySelector('.command')
  if (toggle) toggle.textContent = 'Auto'
}
function nextOrder() {
  if (!delegating || !s.battle) return stopOrders()
  orderTimer = setTimeout(() => {
    if (!s.battle || !delegating) return stopOrders()
    const order = F.auto(s)
    if (!order) {
      stopOrders()
      if (s.battle.dispatch === 'aboard') {
        save()
        draw('battle')
      }
      note(
        s.battle.dispatch === 'aboard' && F.boarding(s)
          ? 'Ana has brought you alongside. Board the captain to take the dispatches.'
          : 'Ana needs your orders. All ships in the line are below 32 hull.'
      )
      return
    }
    draw('battle')
    action('turn ' + order, true)
  }, 450)
}
function action(command, automatic = false) {
  if (command === 'changes') {
    wakeAudio()
    return Updates.show()
  }
  // Muting while a volley is playing must leave its animation and orders intact.
  if (command === 'audio' && (Sea.playing || delegating || s.prize)) {
    if (!(sound && music.consumeSpeakerRetry())) sound = !sound
    syncAudio(screen)
    const el = panel.querySelector('[data-do=audio]')
    if (el) el.outerHTML = speaker()
    save()
    return
  }
  if (command === 'auto' || (s.battle && command === 'brief')) {
    syncAudio(screen)
    audioFX.cue('toggle')
  }
  if (command === 'auto' && delegating) return stopOrders()
  if (Sea.playing) return
  if (!automatic) stopOrders()
  if (command === 'auto' && s.battle && C.active(s, 'command')) {
    delegating = true
    panel.querySelector('.command').textContent = 'Stop'
    nextOrder()
    return
  }
  if (crossing) {
    crossing()
    return
  }
  const from = s.port
  const [act, arg] = command.split(' '),
    i = Number(arg)
  let next = screen,
    msg = ''
  let prev,
    skipSave = false
  if (s.prize && act !== 'settle') return
  if (s.battle && act === 'brief') {
    Sea.guide()
    return
  }
  if (s.battle && !['turn', 'ammo', 'form', 'settle', 'mark', 'cover', 'audio'].includes(act)) return
  if (s.world.event !== null && !['audio', 'resolve'].includes(act)) return
  const lesson = tutorial.step()
  if (lesson && !s.battle && !['audio', 'endlesson'].includes(act) && lesson[1] !== command) return
  const balance = s.gold
  const contest = s.club?.game?.kind
  if (['fullscreen', 'export', 'exportslot', 'shareslot', 'import', 'importslot'].includes(act)) {
    syncAudio(screen)
    audioFX.cue(act.startsWith('import') ? 'import' : act === 'fullscreen' ? 'fullscreen' : 'export')
  }
  if (act in views) {
    next = act
    if (act === 'slots') {
      Saves.markGuided()
      slotAction = null
      pending = null
      skipSave = true
    }
    if (act === 'settings') {
      pending = null
      skipSave = true
    }
    if (act === 'companynight') Salon.reset()
    Cabin.open(act, i)
    Adventure.open(act, i)
    if (act === 'fleet') fleetGroup = 'all'
    if (act === 'manifest') Ledger.opening()
    if (act === 'market') {
      item = s.cargo.findIndex((n) => n > 0)
      if (item < 0) item = ports[s.port][4]
      qty = 1
    }
    if (act === 'chart') {
      if (s.port === target) target = (s.port + 1) % 7
      if (!['planner', 'market'].includes(screen) || mode === 'raid') mode = 'trade'
    }
    if (act === 'reset') {
      pending = null
      importTarget = Saves.active()
    }
    if (act === 'route' || act === 'mooring') selected = i
  } else
    switch (act) {
      case 'fullscreen':
        ;(document.fullscreenElement
          ? document.exitFullscreen()
          : document.documentElement.requestFullscreen()
        ).catch(() => note('Full screen is unavailable in this browser.'))
        return
      case 'back':
        next = trail.at(-1)?.page || ''
        if (next === 'tavern') W.listen(s)
        if (next === 'manifest') Ledger.opening()
        break
      case 'close':
        pending = null
        slotAction = null
        next = ''
        skipSave = !s.report
        break
      case 'listen':
        if (screen === 'credits') music.listen(i)
        break
      case 'audio':
        if (!(sound && music.consumeSpeakerRetry())) sound = !sound
        break
      case 'effects':
        music.toggleEffects()
        break
      case 'level':
        if (E.change(s, arg)) next = trail.at(-1)?.page || ''
        break
      case 'dismiss':
        s.dismissedLesson = true
        break
      case 'tutorial':
        next = tutorial.begin()
        break
      case 'endlesson':
        next = tutorial.end(false)
        break
      case 'finish':
        next = tutorial.end(true)
        break
      case 'fleetgroup':
        fleetGroup = arg
        break
      case 'picklot':
        Ledger.toggle(i)
        break
      case 'unload':
        if (screen !== 'manifest') return
        msg = Ledger.sell()
        break
      case 'item':
        item = i
        qty = 1
        break
      case 'less':
        qty = Math.max(1, qty - 1)
        break
      case 'more':
        qty++
        break
      case 'maxbuy':
      case 'maxsell':
        qty = G.limit(s, item, act === 'maxbuy')
        break
      case 'buy':
      case 'sell':
        if (G.trade(s, item, qty, act === 'buy')) msg = s.log[0].msg
        qty = 1
        break
      case 'food':
      case 'repair':
        G.supply(s, act)
        break
      case 'work':
        G.work(s)
        if (screen === 'tavern') W.listen(s)
        msg = s.log[0].msg
        break
      case 'hire':
        if (G.hire(s, i)) msg = s.log[0].msg
        break
      case 'ship':
        if (G.purchase(s, i)) msg = s.log[0].msg
        break
      case 'lead':
      case 'escort':
        if (F.lead(s, i, act === 'escort')) msg = 'Sailing order updated.'
        break
      case 'lure':
        if (F.lure(s)) msg = s.log[0].msg
        break
      case 'track':
        F.track(s)
        msg = s.log[0].msg
        break
      case 'cannons':
        if (F.upgrade(s, i)) msg = s.log[0].msg
        break
      case 'assign':
        if (G.assign(s, selected, i, Adventure.style, Adventure.order)) {
          next = 'fleet'
          msg = s.log[0].msg
        }
        break
      case 'recall':
        if (G.recall(s, i)) msg = s.log[0].msg
        break
      case 'wait': {
        const before = s.gold
        G.advance(s, 3)
        msg =
          'Three days passed · ' +
          money(Math.abs(s.gold - before)) +
          (s.gold < before ? ' spent' : ' earned')
        break
      }
      case 'accept':
        s.job = G.contract(s)
        msg = 'Contract accepted'
        break
      case 'canceljob':
        s.job = null
        break
      case 'claim':
        if (G.claim(s)) msg = s.log[0].msg
        break
      case 'complete':
        if (G.complete(s)) {
          msg = s.log[0].msg
          if (s.world.mode === 'story' && !lesson) next = 'tale'
        }
        break
      case 'pardon':
        s.gold -= s.heat * 55
        s.heat = 0
        msg = 'Your name has been cleared.'
        break
      case 'dest':
        if (i === s.port) {
          msg = 'You are already in ' + port(i) + '.'
          break
        }
        if (screen !== 'chart') mode = 'trade'
        target = i
        next = 'chart'
        break
      case 'mode':
        mode = arg
        break
      case 'rest':
        G.advance(s, 1)
        msg = 'Day ' + s.day + ' · Forecast updated'
        break
      case 'sail':
        if (G.sail(s, target, mode)) {
          next = s.battle ? 'battle' : s.world.event !== null ? 'incident' : 'arrival'
          if (next === 'arrival' && s.stats.voyages === 1 && saved && !Saves.guided())
            msg = 'Voyage auto-saved to Slot ' + (Saves.active() + 1) + '.'
        }
        break
      case 'layup':
      case 'launch':
      case 'sellship':
        if (G.manage(s, i, act === 'sellship' ? 'sell' : act)) {
          msg = s.log[0].msg
          next = 'fleet'
        }
        break
      case 'settle':
        if (!G.settle(s, arg)) return
        msg = s.log[0].msg
        next = s.battle ? 'battle' : 'arrival'
        break
      case 'form':
        F.formation(s, arg)
        break
      case 'ammo':
        F.ammo(s, arg)
        break
      case 'mark':
        F.select(s, i)
        break
      case 'cover':
        if (F.line(s).some((v) => v.id === i)) s.battle.cover = i
        break
      case 'turn':
        if (!F.allowed(s, arg)) return
        prev = Sea.snapshot()
        G.turn(s, arg)
        next = s.battle ? 'battle' : 'arrival'
        break
      case 'dismissguide':
        Saves.markGuided()
        skipSave = true
        break
      case 'loadslot': {
        if (!Saves.valid(i) || i === Saves.active()) return
        const res = Saves.load(i)
        if (!res.ok) {
          note('That slot cannot be loaded.')
          return
        }
        if (!saveCurrentIfStarted()) {
          draw(
            screen,
            'Could not save Slot ' +
              (Saves.active() + 1) +
              ' locally. Download a backup file before switching slots.'
          )
          return
        }
        if (!Saves.setActive(i)) {
          saved = false
          draw(screen, 'Browser storage is unavailable. Download a backup file to keep your progress.')
          return
        }
        activeCorrupt = false
        s = res.state
        trail.length = 0
        pending = null
        slotAction = null
        selected = undefined
        target = (s.port + 1) % 7
        mode = 'trade'
        item = ports[s.port][4]
        qty = 1
        Cove.reset()
        skipSave = true
        next = initialScreen()
        msg = 'Loaded Slot ' + (i + 1) + ' · ' + s.ships[0].name + ' · Day ' + s.day
        break
      }
      case 'newslot': {
        if (!Saves.valid(i) || i === Saves.active()) return
        if (!saveCurrentIfStarted()) {
          draw(
            screen,
            'Could not save Slot ' +
              (Saves.active() + 1) +
              ' locally. Download a backup file before switching slots.'
          )
          return
        }
        if (!Saves.setActive(i)) {
          saved = false
          draw(screen, 'Browser storage is unavailable. Download a backup file to keep your progress.')
          return
        }
        activeCorrupt = false
        s = G.start()
        trail.length = 0
        pending = null
        slotAction = null
        selected = undefined
        target = 1
        mode = 'trade'
        item = 2
        qty = 1
        Cove.reset()
        skipSave = true
        next = ''
        msg = 'Slot ' + (i + 1) + ' ready · Choose a mode to begin.'
        break
      }
      case 'copyslot': {
        if (!Saves.valid(i) || i === Saves.active() || isBlankStart()) return
        skipSave = true
        if (Saves.hasData(i)) {
          slotAction = { kind: 'copy', slot: i }
          next = 'slotconfirm'
        } else {
          msg = Saves.copy(s, i)
            ? 'Saved a copy of your voyage to Slot ' + (i + 1) + '.'
            : 'Could not save to Slot ' + (i + 1) + '.'
          next = 'slots'
        }
        break
      }
      case 'confirmcopy': {
        if (!Saves.valid(i) || i === Saves.active() || isBlankStart()) return
        slotAction = null
        skipSave = true
        msg = Saves.copy(s, i)
          ? 'Saved a copy of your voyage to Slot ' + (i + 1) + '.'
          : 'Could not save to Slot ' + (i + 1) + '.'
        next = 'slots'
        break
      }
      case 'deleteslot': {
        if (
          !Saves.valid(i) ||
          (!Saves.hasData(i) && (i !== Saves.active() || (isBlankStart() && !activeCorrupt)))
        )
          return
        slotAction = { kind: 'delete', slot: i }
        skipSave = true
        next = 'slotconfirm'
        break
      }
      case 'confirmdelete': {
        if (!Saves.valid(i)) return
        slotAction = null
        skipSave = true
        const removed = Saves.remove(i)
        if (!removed && Saves.hasData(i)) {
          next = 'slots'
          msg = 'Could not clear Slot ' + (i + 1) + ' in browser storage.'
          break
        }
        if (i === Saves.active()) {
          activeCorrupt = false
          s = G.start()
          trail.length = 0
          pending = null
          selected = undefined
          target = 1
          mode = 'trade'
          item = 2
          qty = 1
          Cove.reset()
          next = ''
          msg = 'Slot ' + (i + 1) + ' cleared.'
        } else {
          next = 'slots'
          msg = 'Slot ' + (i + 1) + ' deleted.'
        }
        break
      }
      case 'export':
      case 'exportslot': {
        const slotIdx = act === 'exportslot' && Saves.valid(i) ? i : Saves.active()
        const state = slotState(slotIdx)
        if (!state) {
          note('Start a voyage before downloading a save file.')
          return
        }
        const name = downloadSave(state, slotIdx)
        if (['slots', 'settings', 'slotconfirm'].includes(screen)) draw(screen, 'Saved ' + name)
        else note('Saved ' + name)
        return
      }
      case 'shareslot': {
        const slotIdx = Saves.valid(i) ? i : Saves.active()
        const state = slotState(slotIdx)
        if (!state) {
          note('Start a voyage before sharing a save file.')
          return
        }
        shareSave(state, slotIdx)
        return
      }
      case 'import':
      case 'importslot':
        importTarget = act === 'importslot' && Saves.valid(i) ? i : Saves.active()
        file.click()
        return
      case 'importtarget':
        if (Saves.valid(i)) importTarget = i
        skipSave = true
        next = 'reset'
        break
      case 'replace':
        trail.length = 0
        if (pending) {
          const dest = Saves.valid(importTarget) ? importTarget : Saves.active()
          if (dest !== Saves.active()) {
            if (!saveCurrentIfStarted()) {
              draw(
                screen,
                'Could not save Slot ' +
                  (Saves.active() + 1) +
                  ' locally. Download a backup file before loading into another slot.'
              )
              return
            }
            if (!Saves.setActive(dest)) {
              saved = false
              draw(
                screen,
                'Browser storage is unavailable. Load into the active slot or free browser storage.'
              )
              return
            }
          }
          s = pending
          pending = null
          activeCorrupt = false
          const wrote = Saves.write(s, dest, { clearBackup: true })
          saved = wrote
          skipSave = true
          msg = wrote
            ? 'Loaded save into Slot ' + (dest + 1) + '.'
            : 'Loaded in memory, but browser storage is full or blocked. Download a backup file to keep it.'
        } else {
          s = G.start()
          activeCorrupt = false
          const wrote = Saves.write(s, Saves.active(), { clearBackup: true })
          saved = wrote
          skipSave = true
        }
        slotAction = null
        selected = undefined
        target = (s.port + 1) % 7
        mode = 'trade'
        item = ports[s.port][4]
        qty = 1
        Cove.reset()
        next = initialScreen()
        break
      default: {
        const result =
          G.X.act(s, command) ||
          Cabin.act(act, arg, i) ||
          Island.act(act, arg, i) ||
          Salon.act(act, arg, i) ||
          Guild.act(act, arg, i) ||
          Adventure.act(act, arg, i)
        if (!result) return
        ;({ next, msg } = result)
      }
    }
  if (screen === 'market' && !lesson && ['less', 'more', 'maxbuy', 'maxsell'].includes(act)) {
    updateQuantity()
    syncAudio(screen)
    audioFX.cue(act)
    return
  }
  if (lesson && lesson[1] === command && act !== 'finish') {
    s.lesson++
    next = tutorial.restore()
  }
  if (s.seas?.order && (act === 'close' || (screen === 'chart' && act === 'back') || act === 'dest'))
    s.seas.order = null
  if (next === 'companynight') G.H.club(s)
  if (next === 'workshops' && G.D.warehouse(s, s.home?.away ? 7 : s.port)) G.D.unlock(s)
  if (!s.prize && next !== 'arrival' && next !== 'incident') s.report = null
  if (act === 'story' || act === 'free') s.empirePending = true
  if (s.empirePending && s.stats.voyages >= 9) G.X.start(s)
  Adventure.learn()
  const castingOff =
    act === 'sail' && next !== 'chart' && !matchMedia('(prefers-reduced-motion: reduce)').matches
  syncAudio(castingOff ? 'crossing' : next)
  if (act === 'sail') {
    if (next !== 'chart') audioFX.cue('sail', (s.battle || s.report).trip.w)
  } else if (act === 'score') audioFX.cue(contest === 2 ? 'sip' : 'dart')
  else if (next === 'match' && s.club?.game?.kind === 1 && ['beginmatch', 'acceptbet'].includes(act))
    audioFX.cue('dice')
  else if (
    ['buy', 'sell', 'hire', 'ship', 'work', 'food', 'repair', 'cannons'].includes(act) &&
    s.gold === balance
  )
    audioFX.cue('tap')
  else if (act !== 'complete' || s.stage !== 7)
    audioFX.cue(['effects', 'audio'].includes(act) ? 'toggle' : act)
  if (!skipSave) save()
  // Editing a piece or moving the camera leaves the canvas and pointer handlers intact.
  if (screen === 'cove' && next === 'cove' && act !== 'room' && act !== 'audio') {
    Cove.refresh()
    note(msg)
    return
  }
  if (castingOff) {
    passage(from, next, msg)
    return
  }
  if (prev)
    Sea.play(prev, arg, () => {
      draw(next, msg)
      if (delegating) nextOrder()
    })
  else draw(next, msg)
}
document.addEventListener('fullscreenchange', () => {
  const toggle = panel.querySelector('[data-do=fullscreen]')
  if (toggle) toggle.textContent = document.fullscreenElement ? 'Exit full screen' : 'Full screen'
})
document.addEventListener('click', (e) => {
  const button = e.target.closest('[data-do]')
  if (button && !button.disabled) {
    focusedCommand = button.dataset.do
    action(button.dataset.do)
    focusedCommand = null
    if (button.dataset.do !== 'audio') wakeAudio()
  } else if (e.target === panel && !s.battle) {
    action('close')
    wakeAudio()
  } else {
    wakeAudio()
    if (e.target.closest('summary, .film-toggle, .film-skip')) audioFX.cue('tap')
  }
})
document.addEventListener('keydown', (e) => {
  if (e.metaKey || e.ctrlKey || e.altKey) return
  if (['Shift', 'Control', 'Alt', 'Meta', 'Tab', 'Escape'].includes(e.key)) return
  if ((e.key === 'Enter' || e.key === ' ') && e.target.closest?.('[data-do]')) return
  wakeAudio()
})
// Repeated Escape can force a native dialog closed after a cancelled close
// request. Keep mandatory encounters playable until their decision is made.
panel.addEventListener('keydown', (e) => {
  if (e.key !== 'Escape' || !(s.battle || s.prize || s.world.event !== null || s.club?.game)) return
  e.preventDefault()
  if (panel.querySelector('.sea-guide')) Sea.guide()
  else if (screen === 'concession') action('match')
})
panel.addEventListener('cancel', (e) => {
  e.preventDefault()
  if (panel.querySelector('.sea-guide')) {
    Sea.guide()
    return
  }
  if (screen === 'concession') return action('match')
  if (screen === 'cove' && Cove.selected >= 0) return action('release')
  if (
    trail.length &&
    (s.home?.away ||
      [
        'manifest',
        'decision',
        'workshops',
        'links',
        'storage',
        'rivalry',
        'review',
        'companynight',
      ].includes(screen))
  )
    return action('back')
  if (crossing || !s.battle) action(tutorial.step() ? 'endlesson' : 'close')
})
panel.addEventListener('input', (e) => {
  if (e.target.closest('.audio-controls')) {
    const { id, valueAsNumber } = e.target
    if (id === 'volume') music.setVolume(valueAsNumber)
    else audioFX.adjust(id, valueAsNumber)
    e.target.nextElementSibling.textContent = valueAsNumber + '%'
    save()
    return
  }
  if (!e.target.closest('.qty')) return
  const value = e.target.valueAsNumber
  qty = Number.isInteger(value) && value >= 1 && value <= 9999 ? value : 0
  updateQuantity(e.target)
})
panel.addEventListener('change', (e) => {
  if (e.target.id === 'fx') audioFX.cue('preview')
})
file.addEventListener('change', async () => {
  if (!file.files[0]) return
  try {
    if (file.files[0].size > 1000000) throw Error()
    pending = G.restore(await file.files[0].text())
    draw('reset')
  } catch {
    note('Invalid save file. Your current game is unchanged.')
  }
  file.value = ''
})
function initialScreen() {
  if (s.club?.game) return 'match'
  if (s.home?.away) {
    Cove.reset()
    return 'cove'
  }
  if (s.battle) return 'battle'
  if (s.world.event !== null) return 'incident'
  if (tutorial.step()) return tutorial.restore()
  return s.report ? 'arrival' : ''
}
draw(initialScreen())
Updates.init()
