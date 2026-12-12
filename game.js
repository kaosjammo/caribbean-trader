'use strict'
const G = Trader
const W = G.W
const { ports, goods, weather, hulls, story } = G
const game = document.querySelector('#game')
const panel = document.querySelector('#panel')
const file = document.querySelector('#import')
const key = 'caribbean-trader-v1'
const number = (n) => n.toLocaleString('en-AU')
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
  pending
let ctx, timer, lastFocus
try {
  const data = localStorage.getItem(key)
  if (data) s = G.restore(data)
  sound = localStorage.getItem('caribbean-sound') !== 'off'
} catch {
  saved = false
}
function save() {
  try {
    if (!tutorial.practising) localStorage.setItem(key, JSON.stringify(s))
    localStorage.setItem('caribbean-sound', sound ? 'on' : 'off')
    music.save()
    saved = true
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
function chime(type) {
  if (!sound || !music.effects || !window.AudioContext) return
  try {
    ctx ??= new AudioContext()
    const notes =
      type === 'trade'
        ? [790, 1150]
        : type === 'sail'
          ? [293, 440, 587]
          : type === 'turn'
            ? [100, 75]
            : [440]
    notes.forEach((hz, i) => {
      const tone = ctx.createOscillator(),
        gain = ctx.createGain(),
        t = ctx.currentTime + i * 0.075
      tone.frequency.value = hz
      tone.type = 'sine'
      gain.gain.setValueAtTime(0.07, t)
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.28)
      tone.connect(gain).connect(ctx.destination)
      tone.start(t)
      tone.stop(t + 0.3)
    })
  } catch {
    sound = false
  }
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
  const early = s.world.mentor && !s.stats.voyages && !tutorial.step()
  const stat = (i, n, label, act) =>
    button(act, art(i) + `<span><b>${n}</b><small>${label}</small></span>`, 'stat')
  const pin = (action, label, i) => button(action, art(i) + label, 'pin ' + action)
  const nav = (act, label, i, badge = '') =>
    button(act, art(i) + label + (badge ? `<b class="badge">${badge}</b>` : ''), 'nav')
  game.innerHTML = `<header>
    <div class="brand"><i></i>Caribbean Trader</div>
    <div class="stats">
      ${stat(0, number(s.gold), 'Gold', 'market')}
      ${stat(1, number(G.hold(s)) + ' / ' + number(G.total(s, 'space')), 'Cargo', 'market')}
      ${stat(2, number(s.food), 'Provisions', 'supply')}
      ${stat(3, 'Day ' + s.day, date(), 'log')}
    </div>
    <div class="tools">${speaker()}${tool('settings', 'Game menu', 'settings')}</div>
  </header>
  <section class="scene ${p[7]}" aria-label="Harbour">
    <div class="location"><div class="island">${icon('anchor', 16)}${p[1]}</div><h1>${p[0]}</h1>
      <div class="weather">${icon(weather[w][1], 22)}${weather[w][0]}${s.heat ? ' · Wanted ' + s.heat + '/10' : ''}</div>
    </div>
    ${early ? '' : pin('yard', 'Shipyard', 8) + pin('governor', 'Governor', 11)}${pin('market', 'Market', 9)}${pin('tavern', 'Tavern', 10)}
    ${tutorial.offer()}${Adventure.objective()}
    ${saved ? '' : '<div class="warning">Autosave unavailable. Export your save from the game menu.</div>'}
  </section>
  <footer>
    ${button(
      'fleet',
      face(flagship.type) +
        `<span><b>${flagship.colour != null ? Adventure.pennant(flagship) : ''}${flagship.name}</b><small>${hulls[flagship.type].name} · ${G.total(s, 'hands')} crew</small>
      <span class="hull">Hull ${bar(s.hp)} ${s.hp}%</span></span>`,
      'flagship'
    )}
    <nav>${early ? nav('supply', 'Supplies', 2) : nav('fleet', 'Fleet', 4) + nav('crew', 'Crew', 5)}${nav('quests', 'Quests', 6, campaignReady() || jobReady() ? '!' : (s.stage < story.length && s.world.mode !== 'free') || s.job ? Number(s.stage < story.length && s.world.mode !== 'free') + Number(!!s.job) : '')}${nav('log', 'Logbook', 7)}</nav>
    ${button('chart', icon('ship-wheel', 36) + 'Set Sail', 'set-sail')}
  </footer>`
}
function frame(title, body, cls = '', back = '') {
  return `<div class="frame ${cls}"><div class="title">${back ? tool(back, 'Back', 'arrow-left') : ''}<h2 id="panel-title">${title}</h2>
  ${cls === 'passage' ? '' : speaker()}${s.battle || cls === 'incident' ? '' : tool('close', 'Close', 'x')}</div><div class="body">${Adventure.coaching()}${body}</div></div>`
}
function market() {
  const price = G.quote(s, item),
    held = s.cargo[item]
  const max = G.limit(s, item, true)
  const top = ports
    .map((_, p) => [p, W.embargo(s, p, item) ? 0 : G.quote(s, item, p).sell])
    .sort((a, b) => b[1] - a[1])[0]
  return frame(
    'Market',
    `<div class="summary"><span>${port(s.port)} · ${G.free(s)} free spaces</span>${gold()}</div>
    ${bulletin()}<div class="tradegrid"><div class="stock">
      <div class="commodity heading"><span>Goods</span><span>Buy</span><span>Sell</span><span>Held</span></div>
      ${goods
        .map(([name, , id], i) => {
          const q = G.quote(s, i)
          return button(
            'item ' + i,
            `<span>${icon(id)} ${name}</span><span>${q.buy}</span><span>${q.sell}</span><span>${s.cargo[i]}</span>`,
            'commodity ' + (i === item ? 'active' : '')
          )
        })
        .join('')}
    </div><div class="order">
      <h3>${goods[item][0]}</h3>
      <p>${W.embargo(s, s.port, item) ? 'Embargo · ' : ''}${s.stock[s.port][item]} in stock · ${held} aboard${held ? ' at ' + (s.cost[item] / held).toFixed(1) + ' each' : ''}</p>
      <div class="qty">${button('less', icon('minus'), ' ', qty <= 1)}
      <input aria-label="Quantity" type="number" min="1" max="9999" value="${qty}">
      ${button('more', icon('plus'), '', qty >= Math.max(held, max))}</div>
      <div class="actions">${button('maxbuy', 'Max buy', 'link', !max)}${button('maxsell', 'Max sell', 'link', !held)}</div>
      <div id="prices">${tradeButtons()}</div>
      <p class="hint">Best bid today · ${port(top[0])} pays ${top[1]} gold each. Prices change every three days.</p>
    </div></div>
    <div class="actions end">${button('planner', 'Compare ports')}${button('supply', 'Provisions')}${button('chart', 'Plan voyage ' + icon('arrow-right', 17), 'gold')}</div>`,
    'wide'
  )
}
function tradeButtons() {
  return [true, false]
    .map((buy) => {
      const q = G.quote(s, item)
      return button(
        buy ? 'buy' : 'sell',
        (buy ? 'Buy' : 'Sell') + ' for ' + money(qty * (buy ? q.buy : q.sell)),
        buy ? 'gold' : '',
        qty < 1 || qty > G.limit(s, item, buy)
      )
    })
    .join('')
}
function supply() {
  return frame(
    'Ship supplies',
    `<div class="summary">${G.total(s, 'hands')} hands · ${Math.ceil(G.total(s, 'hands') / 8)} provisions daily ${gold()}</div>
  ${row('Provisions aboard · ' + s.food, button('food', 'Buy 5 · 20 gold', '', s.gold < 20))}
  ${repair()}
  <p>Missing provisions are bought at departure for 4 gold each. Crew for each ship are included in its price.</p>
  ${dockWork()}<div class="actions end">${button('market', 'Market')}${button('chart', 'Plan voyage', 'gold')}</div>`
  )
}
function repair() {
  const cost = (100 - s.hp) * 2
  return row(
    'Hull · ' + s.hp + '%',
    button('repair', cost ? 'Repair · ' + money(cost) : 'Fully repaired', '', !cost || s.gold < cost)
  )
}
function dockWork() {
  return `<div class="inset">${row('Earn 35 gold, 2 provisions and 6 hull', button('work', 'Work a day'))}</div>`
}
function yard() {
  return frame(
    'Shipyard',
    `<div class="summary">${plural(s.ships.length, 'ship')} · ${G.free(s)} free spaces ${gold()}</div>
    ${repair()}${button('outfit', 'Refit flagship')}${hulls.map((h, i) => `<div class="person">${face(i)}<div><h3>${h.name}</h3>${h.space} cargo · ${h.hands} crew · +${h.power} strength</div>${button('ship ' + i, 'Buy · ' + money(h.price), 'gold', s.gold < h.price || s.ships.length >= 60)}</div>`).join('')}
    <p>Ships join your convoy immediately. Hire a captain in Fleet to send a spare ship out trading. Your charter covers up to 60 ships.</p>
    <div class="actions end">${button('supply', 'Supplies')}${button('fleet', 'Manage fleet')}</div>`
  )
}
function crew() {
  return frame(
    screen === 'crew' ? 'Crew' : 'The Salted Gull',
    `<div class="summary">${G.total(s, 'hands')} sailors · ${s.staff.length} officers ${gold()}</div>
    ${row('Morale · ' + s.world.morale + '/100', button('feast', 'Crew feast · 60 gold', '', s.gold < 60 || s.world.morale >= 100))}
    <small>A feast adds 15 morale. At 85 or more, gain 4 strength. Below 35, lose 3.</small>
    ${Adventure.crewNotes()}${G.officers.map(([name, role, cost, desc], i) => `<div class="person">${face(i + 3)}<div><h3>${name}</h3><b>${role}</b> · ${desc}</div>${G.has(s, i) ? '<strong>Aboard</strong>' : button('hire ' + i, 'Hire · ' + money(cost), 'gold', s.gold < cost)}</div>`).join('')}
    ${bulletin()}${dockWork()}<div class="actions end">${button('fleet', 'Trading captains')}</div>`
  )
}
function fleet() {
  return frame(
    'Your fleet',
    `<div class="summary">${G.convoy(s).length} in convoy · ${s.ships.length - G.convoy(s).length} trading ${gold()}</div>
    <p>${G.free(s)} free cargo spaces · ${G.total(s, 'power') + W.power(s) + 12 + (G.has(s, 3) ? 6 : 0)} battle strength · ${money(s.stats.profit)} earned by captains</p>
    <div class="actions">${button('company', 'Your company')}${button('survey', 'Expeditions')}</div>
    ${s.ships
      .map((b, i) => {
        const r = b.route,
          h = hulls[b.type]
        return `<div class="person">${face(b.type)}<div><h3>${Adventure.pennant(b)} ${b.name}</h3>${h.name} · ${W.capacity(b)} cargo${i ? '' : ' · Flagship'}
      ${r ? `<br>Capt. ${r.captain} · ${port(r.from)} → ${port(r.to)}<br>${r.qty} ${good(r.good)} · ${plural(r.days, 'day')} left · ${money(r.profit)} earned` : ''}</div>
      <div class="stack">${button('outfit ' + b.id, 'Ship’s papers', 'link')}${r ? button('recall ' + b.id, 'Recall') : i ? button('route ' + b.id, 'Trade route') + button('lead ' + b.id, 'Make flagship', 'link') : button('yard', 'Shipyard')}</div></div>`
      })
      .join('')}
    ${s.ships.length === 1 ? '<p>Buy a second ship to hire a captain and run a trade route.</p>' : ''}
    <div class="actions end">${button('yard', 'Buy ships')}${button('wait', 'Wait 3 days', 'gold', s.ships.length === G.convoy(s).length)}</div>`
  )
}
function route() {
  const b = s.ships.find((b) => b.id === selected),
    bond = G.bond(b)
  return frame(
    'Trade route',
    `<div class="summary">${b.name} · ${port(s.port)} ${gold()}</div>
    ${Adventure.orders()}<p>Hire a captain for 180 gold and set aside a refundable ${money(bond)} for cargo. Your share is ${(Adventure.style === 2 ? 75 : 65) + (s.world.service[2] >= 5 ? 5 : 0)}% of the margin less 5 gold. Pirates or embargoes can wipe out a run’s profits.</p>
    ${G.free(s) < W.capacity(b) ? '<p class="danger">Sell cargo to free ' + (W.capacity(b) - G.free(s)) + ' more spaces first.</p>' : ''}
    ${ports.map((p, i) => (i === s.port ? '' : row(`<b>${p[0]}</b> · ${good(Adventure.order < 0 ? G.best(s, s.port, i).i : Adventure.order)} · ${plural(Math.max(1, G.leg(s.port, i) - (W.gear(b, 2) ? 1 : 0) - (Adventure.style === 1 ? 1 : 0)), 'day')} each way`, button('assign ' + i, 'Hire · ' + money(bond + 180), '', s.gold < bond + 180 || G.free(s) < W.capacity(b))))).join('')}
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
    s.ships.length + ' of 5 ships',
  ]
  return frame(
    screen === 'quests' ? 'Quests' : 'Governor’s office',
    `<div class="summary">Day ${s.day} · ${port(s.port)} ${gold()}</div>
    ${
      s.world.mode === 'free'
        ? '<h3>Free play</h3><p>Choose a contract or follow a tip from the tavern.</p>'
        : c
          ? `<div class="person intro">${face(8)}<div><small>The Free Sea · Chapter ${s.stage + 1} of 7</small><h3>${c[0]}</h3></div></div>
      <p>${c[1]}</p>${s.world.mode === 'story' ? button('tale', s.world.decisions.length <= s.stage ? 'Make a decision' : 'Read chapter') : ''}<div class="inset"><strong>${c[2]}</strong><br>${progress[s.stage]} · Reward ${money(c[3])}
      <div class="actions end">${campaignReady() && s.world.mode === 'story' && s.world.decisions.length <= s.stage ? button('tale', 'Continue story', 'gold') : campaignReady() ? button('complete', 'Claim reward', 'gold') : targetPort != null && s.port !== targetPort ? button('dest ' + targetPort, 'Plot course') : s.stage === 4 || s.stage === 6 ? button('fleet', 'Fleet') : s.stage === 1 ? button('crew', 'Crew') : button('market', 'Market')}</div></div>`
          : s.world.mode === 'story'
            ? button('tale', 'Read your ending', 'gold')
            : `<h3>${icon('trophy')} The Free Sea</h3><p>The charter bears all seven seals. Pilots keep the beacons lit from Cartagena to Nassau. Your company sails on under its own flag.</p>`
    }
    <div class="actions">${button('jobs', 'Side jobs')}${button('company', 'Company & standing')}</div>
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
    <p>${s.stats.voyages} voyages · ${s.stats.victories} victories · ${s.stats.raids} raids · ${s.stats.contracts} contracts</p>
    <div class="actions">${button('record', 'Rumour book')}${button('company', 'Company')}${s.world.mode === 'story' ? button('tale', 'Story') : ''}</div>${bulletin()}<p>Visited ${s.visited.map(port).join(', ')}.</p>
    ${s.log.map((x) => `<div class="entry"><b>Day ${x.day}</b><span>${x.msg}</span></div>`).join('')}`
  )
}
function chart() {
  const a = ports[s.port],
    b = ports[target],
    t = G.plan(s, target, mode),
    w = weather[t.w]
  const goodsHere = goods.flatMap(([name], i) =>
    s.cargo[i] ? [name + ' ' + G.quote(s, i, target).sell] : []
  )
  const stop =
    s.gold < t.bill
      ? 'You need ' + money(t.bill - s.gold) + ' more for provisions.'
      : s.hp <= t.damage + 10
        ? 'Repair your hull before sailing.'
        : ''
  const options = [
    ['trade', 'Trade'],
    ['safe', 'Cautious'],
    ['raid', 'Raid'],
  ]
  return frame(
    'Set sail',
    `<div class="voyage">
    <div><div class="map">${Adventure.islands()}<svg viewBox="0 0 100 100" preserveAspectRatio="none"><path d="M${a[2]} ${a[3]} L${b[2]} ${b[3]}" fill="none" stroke="#7c251f" stroke-width=".64" stroke-dasharray="1.3 1"/></svg>
      ${ports.map((p, i) => `<button class="marker ${i === s.port ? 'here' : i === target ? 'chosen' : ''}" style="left:${p[2]}%;top:${p[3]}%" data-do="dest ${i}" ${i === s.port ? 'disabled' : ''}>${i === s.port ? icon('anchor', 14) : ''}${p[0]}</button>`).join('')}</div>
      <div class="summary">${port(s.port)} ${icon('arrow-right', 16)} ${port(target)} ${gold()}</div>
      <p>${port(target)} exports ${good(b[4])} and pays well for ${good(b[5])}.${goodsHere.length ? ' Current bids for your cargo · ' + goodsHere.join(', ') + '.' : ' Your hold is empty.'}</p>
      <div class="actions">${button('market', 'Market')}${button('supply', 'Supplies')}${button('rest', 'Wait a day')}${button('planner', 'Compare cargo')}</div>
    </div><div class="plan"><h3>${port(target)}</h3>
      <div class="modes">${options.map(([k, name]) => button('mode ' + k, name, k === mode ? 'active' : '')).join('')}</div>
      ${row(icon(w[1], 17) + ' ' + w[0], plural(t.days, 'day'))}
      ${row('Hull · ' + s.hp + '%', t.damage ? '−' + t.damage + ' in weather' : 'No storm loss')}
      ${row('Provisions · ' + s.food + ' aboard', t.food + ' needed')}
      ${row('Encounter risk', t.risk + '%')}
      ${t.blockade ? '<strong>Blockade · elevated danger</strong>' : ''}${t.convoy && mode === 'raid' ? '<strong>Silver convoy · 220 extra gold on victory</strong>' : ''}
      <p>${t.boss ? 'A campaign battle lies ahead.' : mode === 'raid' ? 'Challenge a merchant escort for loot. Raises your wanted level by 4.' : mode === 'safe' ? 'Two extra days reduce storm damage and encounter risk.' : 'Take the direct route. Pirates or patrols may intercept you.'}</p>
      <strong>${stop || (t.bill ? 'Buy missing supplies for ' + money(t.bill) : 'Fully provisioned')}</strong>
      ${button('sail', icon('ship-wheel') + ' Depart for ' + port(target), 'gold depart', !!stop)}
    </div></div>`,
    'chart'
  )
}
function battle() {
  const b = s.battle
  return frame(
    b.name,
    `<div class="encounter"><div><b>${s.ships[0].name} · ${s.hp}%</b>${bar(s.hp)}</div><div><b>${b.name} · ${b.hp}</b>${bar((b.hp / b.max) * 100, true)}</div></div>
    <div class="summary">Round ${b.round} · ${port(b.trip.to)} <strong>${['Steady advance', 'Heavy assault', 'Regrouping'][G.intent(b)]}</strong></div>
    ${s.world.mentor ? '<div class="inset">Amara · ' + (s.hp < 22 ? 'We’re badly damaged. Consider escaping.' : G.intent(b) === 1 ? 'They’re preparing a heavy assault. Brace now.' : 'Press the attack while they’re exposed.') + '</div>' : ''}
    <p aria-live="polite">${b.record}</p>
    <p>Press to deal ${12 + W.power(s) + G.total(s, 'power') + (G.has(s, 3) ? 6 : 0) + b.focus}–${17 + W.power(s) + G.total(s, 'power') + (G.has(s, 3) ? 6 : 0) + b.focus} damage. Brace cuts incoming damage by 85% and builds up to 28 bonus damage.</p>
    <div class="actions">${button('turn press', 'Press attack', 'gold')}${button('turn brace', 'Brace')}${button('turn flee', 'Escape · ' + G.escapeChance(s) + '%')}${button('turn yield', 'Surrender')}</div>
    <small>Surrender costs up to 90 gold and a quarter of each good, rounded up. Defeat costs up to 200 gold and half of each good.</small>`,
    'battle'
  )
}
function arrival() {
  const { title, detail, trip: t } = s.report
  return frame(
    title,
    `<h3>${port(s.port)} · Day ${s.day}</h3>
    <p>${detail}</p>
    ${row(weather[t.w][0] + ' · ' + plural(t.days, 'day'), t.food + ' provisions used')}
    ${row('Hull remaining', s.hp + '%')}
    ${t.earnings ? row('Captain earnings', money(t.earnings)) : ''}
    <div class="actions end">${button('close', 'Go ashore')}${campaignReady() || jobReady() ? button('quests', 'Collect rewards', 'gold') : button('market', 'Visit market', 'gold')}</div>`
  )
}
function settings() {
  return frame(
    'Game menu',
    `<h3>${s.ships[0].name} · Day ${s.day}</h3><p>${saved ? 'Progress saves automatically in this browser.' : 'Local saves are unavailable.'} Export a copy before moving the game or clearing browser data.</p>
    <div class="actions">${button('export', icon('download') + ' Export save')}${button('import', icon('upload') + ' Import save')}${button('reset', 'New game')}</div>
    <h3>Audio</h3>
    <small>The Sea Wren · Harbour theme &nbsp; / &nbsp; Black Reef · Battle theme</small>
    <div class="audio-controls">
      <label for="volume">Music</label><input id="volume" type="range" min="0" max="100" value="${music.volume}"><output for="volume">${music.volume}%</output>
      ${button('effects', 'Effects ' + (music.effects ? 'on' : 'off'))}
    </div>
    ${sound ? '' : '<small>All audio is muted. Use the speaker above to turn it back on.</small>'}
    ${Adventure.songs()}
    <h3>Captain’s guide</h3>
    <div class="actions">${s.world.mode === 'free' ? '' : button('coach', s.world.mentor ? 'Pause lessons' : 'Enable Amara’s lessons')}${button('advice', 'Syllabus')}</div>
    ${button('tutorial', icon('book-open') + (tutorial.fresh() && s.world.mode === 'classic' ? ' Start tutorial' : ' Practise your first voyage'), 'gold')}
    ${tutorial.fresh() && s.world.mode === 'classic' ? '' : '<small>Practice keeps your current game safe. Return to it at any time.</small>'}
    <p>Buy rum at the market in Port Royal. Choose Set Sail, select Havana on the chart, then depart. Keep four casks for the governor’s quest and sell the rest. Open Quests to collect your reward.</p>
    <p>Each port sells a local export cheaply. Prices change every three days. Check the forecast and stock up before you leave. If you run short, work a day at the tavern.</p>
    <p>Buy ships at the shipyard. Ships in convoy add cargo space and battle strength, and share a hull gauge. In Fleet, assign spare ships to trade routes. Captains trade while you travel, work or wait.</p>
    <p>Raid to take on merchant escorts. At wanted level 3, Crown patrols will pursue you. Pay for a pardon at the governor’s office or let your notoriety fade by one every five days.</p>`
  )
}
function confirmChange() {
  return frame(
    'Replace this game?',
    `<p>${pending ? 'Load the imported save' : 'Start again in Port Royal'} and replace your current progress. Export a copy first if you want to keep it.</p>
    <div class="actions">${button('settings', 'Cancel')}${button('export', 'Export save')}${button('replace', 'Replace game', 'gold')}</div>`
  )
}
const views = {
  market,
  supply,
  yard,
  crew,
  ...Adventure.views,
  quests,
  governor: quests,
  fleet,
  route,
  log: journal,
  chart,
  battle,
  arrival,
  settings,
  reset: confirmChange,
}
function draw(next = '', message = '') {
  const old = screen
  const focus = document.activeElement?.dataset.do
  const scroll = panel.querySelector('.body')?.scrollTop || 0
  screen = s.battle ? 'battle' : s.world.event !== null ? 'incident' : next

  if (!panel.open && screen) lastFocus = focus
  document.body.append(document.querySelector('#toast'))
  harbour()
  if (screen) {
    panel.innerHTML = views[screen]()
    if (!panel.open) panel.showModal()
    const body = panel.querySelector('.body')
    const prior =
      old === screen &&
      focus &&
      [...panel.querySelectorAll('button')].find((b) => b.dataset.do === focus && !b.disabled)
    ;(prior || panel.querySelector('button:not(:disabled)'))?.focus({ preventScroll: true })
    if (screen === 'route' && old === screen && ['style', 'order'].includes(focus?.split(' ')[0]))
      body.querySelector('details').open = true
    body.scrollTop = old === screen ? scroll : 0
  } else {
    panel.close()
    panel.replaceChildren()
    const restore = lastFocus || focus
    if (restore)
      [...game.querySelectorAll('button')]
        .find((b) => b.dataset.do === restore)
        ?.focus({ preventScroll: true })
    lastFocus = null
  }
  tutorial.show()
  note(tutorial.step() ? '' : message)
}
function bulletin() {
  const news = G.news(s)
  return `<p class="bulletin">${icon('flag', 16)} ${news.reason} in ${port(news.p)} is pushing up ${good(news.item)} prices through day ${news.end}.</p>`
}

// Resolve and persist the voyage before showing its short, skippable passage.
let crossing
function passage(from, next) {
  const trip = (s.battle || s.report).trip
  const a = ports[from],
    b = ports[trip.to]
  const map = panel.querySelector('.map')
  map.querySelectorAll('button').forEach((el) => el.remove())
  const route = map.outerHTML
  panel.innerHTML = frame(
    'Bound for ' + b[0],
    route +
      `<div class="summary">${weather[trip.w][0]} · ${plural(trip.days, 'day')} at sea ${button('skip', 'Skip')}</div>`,
    'passage'
  )
  const token = document.createElement('span')
  token.className = 'token'
  token.innerHTML = icon('sailboat', 28)
  panel.querySelector('.map').append(token)
  token.animate(
    [a, b].map((p) => ({ left: p[2] + '%', top: p[3] + '%' })),
    { duration: 1350, easing: 'ease-in-out', fill: 'both' }
  )
  const timeout = setTimeout(() => crossing(), 1450)
  crossing = () => {
    clearTimeout(timeout)
    crossing = null
    draw(next)
  }
  panel.querySelector('[data-do=skip]').focus({ preventScroll: true })
}
function action(command) {
  if (crossing) {
    crossing()
    return
  }
  const from = s.port
  const [act, arg] = command.split(' '),
    i = Number(arg)
  let next = screen,
    msg = ''
  if (s.battle && !['turn', 'audio'].includes(act)) return
  if (s.world.event !== null && !['audio', 'resolve'].includes(act)) return
  const lesson = tutorial.step()
  if (lesson && !s.battle && !['audio', 'endlesson'].includes(act) && lesson[1] !== command) return
  if (!['audio', 'effects'].includes(act))
    chime(['buy', 'sell', 'hire', 'ship', 'complete', 'claim'].includes(act) ? 'trade' : act)
  if (act in views) {
    next = act
    Adventure.open(act, i)
    if (act === 'market') {
      item = s.cargo.findIndex((n) => n > 0)
      if (item < 0) item = ports[s.port][4]
      qty = 1
    }
    if (act === 'chart') {
      if (s.port === target) target = (s.port + 1) % 7
      if (!['planner', 'market'].includes(screen) || mode === 'raid') mode = 'trade'
    }
    if (act === 'reset') pending = null
    if (act === 'route') selected = i
  } else
    switch (act) {
      case 'close':
        next = ''
        break
      case 'audio':
        sound = !sound
        if (sound) chime('on')
        break
      case 'effects':
        music.toggleEffects()
        chime('on')
        break
      case 'dismiss':
        s.dismissedLesson = true
        break
      case 'tutorial':
        next = tutorial.begin()
        break
      case 'endlesson':
      case 'finish':
        next = tutorial.end()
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
      case 'lead': {
        const k = s.ships.findIndex((b) => b.id === i && !b.route)
        if (k > 0) s.ships.unshift(...s.ships.splice(k, 1))
        break
      }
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
        msg = 'Three days passed · ' + money(s.gold - before) + ' earned'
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
        if (G.sail(s, target, mode))
          next = s.battle ? 'battle' : s.world.event !== null ? 'incident' : 'arrival'
        break
      case 'turn':
        G.turn(s, arg)
        next = s.battle ? 'battle' : 'arrival'
        break
      case 'export': {
        const link = document.createElement('a')
        link.download = 'Caribbean-Trader-Day-' + s.day + '.json'
        link.href = URL.createObjectURL(new Blob([JSON.stringify(s)], { type: 'application/json' }))
        link.click()
        setTimeout(() => URL.revokeObjectURL(link.href), 10000)
        return
      }
      case 'import':
        file.click()
        return
      case 'replace':
        s = pending || G.start()
        pending = null
        target = 1
        next = initialScreen()
        break
      default: {
        const result = Adventure.act(act, arg, i)
        if (!result) return
        ;({ next, msg } = result)
      }
    }
  if (lesson && lesson[1] === command && act !== 'finish') {
    s.lesson++
    next = tutorial.restore()
  }
  if (next !== 'arrival' && next !== 'incident') s.report = null
  Adventure.learn()
  music.sync(Boolean(s.battle), sound)
  save()
  if (act === 'sail' && next !== 'chart' && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    passage(from, next)
    return
  }
  draw(next, msg)
}
document.addEventListener('click', (e) => {
  const button = e.target.closest('[data-do]')
  if (button && !button.disabled) action(button.dataset.do)
  else if (e.target === panel && !s.battle) action('close')
})
panel.addEventListener('cancel', (e) => {
  e.preventDefault()
  if (crossing || !s.battle) action(tutorial.step() ? 'endlesson' : 'close')
})
panel.addEventListener('input', (e) => {
  if (e.target.id === 'volume') {
    music.setVolume(e.target.valueAsNumber)
    panel.querySelector('output').textContent = music.volume + '%'
    save()
    return
  }
  if (e.target.type !== 'number') return
  const value = e.target.valueAsNumber
  qty = Number.isInteger(value) && value >= 1 && value <= 9999 ? value : 0
  panel.querySelector('#prices').innerHTML = tradeButtons()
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
  if (s.battle) return 'battle'
  if (s.world.event !== null) return 'incident'
  if (tutorial.step()) return tutorial.restore()
  return s.report ? 'arrival' : ''
}
draw(initialScreen())
