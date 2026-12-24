// Rendering is a spectator. All orders are settled and saved before playback.
const Sea = (() => {
  const F = Trader.F
  const atlas = [
    [40, 60, 406, 397],
    [503, 27, 482, 423],
    [1025, 0, 511, 444],
    [15, 571, 430, 425],
    [478, 541, 518, 450],
    [1005, 496, 531, 501],
  ]
  const specialists = [
    [23, 33, 441, 425],
    [489, 36, 541, 416],
    [1034, 7, 502, 448],
    [26, 543, 437, 429],
    [490, 546, 540, 425],
    [1034, 521, 502, 453],
  ]
  function sprite(type, enemy = false) {
    const index = (type % 3) + (enemy ? 3 : 0)
    const [x, y, w, h] = (type >= 3 ? specialists : atlas)[index]
    return `<i class="sail-art${type >= 3 ? ' flotilla' : ''}" aria-hidden="true" style="aspect-ratio:${w}/${h};background-size:${153600 / w}% ${102400 / h}%;background-position:${(100 * x) / (1536 - w)}% ${(100 * y) / (1024 - h)}%"></i>`
  }
  function beast(i = 0) {
    return `<i aria-hidden="true" class="sail-art monster ${i === 0 ? 'head' : i === 1 ? 'coil' : 'lash'}"></i>`
  }
  function ship(v, i, group, enemy) {
    const b = s.battle
    const id = enemy ? b.foes.indexOf(v) : v.id
    const chosen = enemy ? b.mark === id : F.forecast(s).target === v
    const n = enemy ? v.hp : F.hp(s, v)
    const left = (100 * n) / (enemy ? v.max : 100)
    const name =
      enemy && b.trip.kraken
        ? v.name
        : enemy
          ? group.length > 1 && v.role === 'Leader'
            ? 'Captain'
            : v.role === 'Leader'
              ? v.name === 'Black Reef pirates'
                ? 'Black Reef'
                : v.name
              : v.role
          : v.name
    const label = enemy ? 'Target ' : 'Cover with '
    const accessible = v.name.replaceAll('"', '&quot;')
    return `<button data-do="${enemy ? 'mark' : 'cover'} ${id}" aria-pressed="${chosen}" aria-label="${label}${accessible}, ${n} ${enemy && b.trip.kraken ? 'health' : 'hull'}" class="vessel ${enemy ? 'hostile' : 'friendly'} group-${group.length} slot-${i} ${chosen ? 'locked' : ''} ${left <= 35 ? 'listing' : ''}" style="--delay:${-i * 1.3 - (enemy ? 1 : 0)}s">
     <span class="afloat"><i class="foam"></i>${enemy && b.trip.kraken ? beast(id) : sprite(v.type, enemy)}${left <= 35 || v.fire ? '<i class="burn"></i>' : ''}</span>
     <span class="ship-tag">${chosen ? icon(enemy ? 'target' : 'shield', 15) : ''}<b>${name}</b><strong>${n}</strong>${bar(left, enemy)}</span>
    </button>`
  }
  function tactics(b, v) {
    if (b.trip.kraken) return ''
    if (
      s.world.mentor &&
      !s.stats.victories &&
      !s.admiralty.cleared &&
      s.ships.length === 1 &&
      !b.form &&
      !b.trip.pursuit &&
      !b.trip.mission
    )
      return ''
    const chance = F.boarding(s)
    return `<div class="tactics" role="group" aria-label="Volley type and boarding">
      ${F.payloads(s)
        .map(
          (shot, i) =>
            `<button data-do="ammo ${shot}" aria-pressed="${(b.shot || 'round') === shot}"><i class="pellet ${shot}" aria-hidden="true"></i>${['Round', 'Chain', 'Grape', 'Heated'][i]}</button>`
        )
        .join('')}
      ${button('turn board', chance ? 'Board ' + chance + '%' : 'Board ≤' + (v.grape ? 55 : 30) + '%', chance ? 'ready' : '', !chance)}
    </div>`
  }
  function firstBattleTip(b, threat) {
    if (!s.world.mentor || s.stats.victories || s.admiralty.cleared || b.trip.kraken || b.round > 3)
      return ''
    const speaker = G.has(s, 3) ? 'Elias' : 'Amara'
    const text =
      b.focus >= 14
        ? '<b>Surge</b> is charged — unleash it to hit every enemy hull at once!'
        : threat === 1
          ? 'Heavy broadside coming! <b>Brace</b> cuts the blow by 85% and charges <b>Surge</b>.'
          : b.round === 1
            ? 'Open with a <b>Volley</b>. Watch the red warning — <b>Brace</b> whenever a heavy assault is coming.'
            : ''
    return text
      ? `<div class="battle-tip">${Cast.line(speaker, `<b>${speaker}</b> ` + text, 'cast-tiny')}</div>`
      : ''
  }
  function orders(b) {
    switch (F.objective(b)) {
      case 'dispatch':
        if (b.dispatch === 'taken')
          return [
            'Papers secured · win for 520 gold',
            'Defeat the escorts to bring the dispatches home.',
          ]
        if (b.dispatch === 'lost')
          return [
            'Papers lost · defeat the escort',
            'The dispatches are gone. You can still claim the ordinary raid reward.',
          ]
        return [
          b.round > 5
            ? 'Keep the courier pinned · board now'
            : 'Board the captain by round 5 · 520 gold',
          'Board the lead ship and win to seize her dispatches. From round 5 the courier slips away after each order unless you hold Pursuit or keep Chain on the lead ship. Grape makes boarding easier. Auto brings you alongside. You decide when to board.',
        ]
      case 'escape':
        return [
          'Escape the hunters · 230 gold',
          'Lead the hunters away from a relief convoy. Escape for 230 gold and clear up to 2 Wanted. Fight to win the usual spoils instead.',
        ]
      case 'pilot':
        return b.pilot
          ? [
              'Guard pilot · ' + b.pilot + ' hull · ' + plural(7 - b.round, 'round') + ' left',
              'A pilot is trying to patch her boat. Win or hold out for six rounds with her afloat to earn 360 gold. Each enemy hit costs her 10 hull. Brace cuts that to 5 and Defensive circle cuts it to 1. Interrupt the attacker to prevent all damage.',
            ]
          : [
              'Pilot lost · defeat the pirates',
              'There is no-one left to guide you through the reef. Defeat the pirates or escape.',
            ]
      case 'vanguard':
        return [
          !b.foes[0].hp
            ? b.late
              ? 'Flagship down · defeat the escort'
              : 'Reinforcements cut off · win for 280 gold'
            : b.late
              ? 'Reinforcements · +12 incoming'
              : 'Stop flagship by round 4 · 280 gold',
          'Sink or board the flagship by the end of round 4, then win to earn an extra 280 gold. Otherwise reinforcements add 12 to attacks until the flagship falls.',
        ]
      default:
        return [
          b.trip.kraken
            ? 'Defeat the head'
            : b.trip.pursuit
              ? 'Board the captain for your deed'
              : 'Defeat the enemy fleet',
          '',
        ]
    }
  }
  function signals(b) {
    if (!b.form) return ''
    return `<div class="fleet-signal">
      <button data-do="brief fleet" aria-label="Change formation · ${F.formations[b.form][0]}" aria-haspopup="dialog">${icon('flag', 16)}${F.formations[b.form][0]} ▾</button>
      <span aria-live="polite">${orders(b)[0]}</span>
    </div>`
  }
  function formations(b) {
    if (!b.form) return ''
    const [name, detail] = orders(b)
    return `<p><b>${name}</b>${detail ? '<br>' + detail : ''}</p>
      <h3>Formation</h3><p>Change formation before any order. No turn passes.</p>
      <div class="fleet-signals" role="group" aria-label="Choose formation">${Object.entries(
        F.formations
      )
        .map(
          ([form, [label, tip]]) =>
            `<button data-do="form ${form}" aria-pressed="${b.form === form}"><b>${label}</b><span>${tip}</span></button>`
        )
        .join('')}</div>`
  }
  function prize() {
    const { name, type } = s.prize
    return frame(
      s.prize.deed ? 'Deed recovered' : 'Prize taken',
      `<div class="ocean prize-scene"><span class="afloat"><i class="foam"></i>${sprite(type)}</span></div>
    <div class="prize-text"><h3>${name}</h3><small>${hulls[type].name} · ${hulls[type].space} cargo · ${s.ships.length}/60 ships</small>
    ${row('Capture', '15 hull at landfall')}
    ${row('Ransom', money(F.ransom(type)) + ' + 2 salvage')}
    ${s.prize.deed ? '<p>Capture to recover the original ship and its upgrades. A ransom gives up the deed.</p>' : ''}
    <p>${s.battle ? 'A captured ship sits out this battle.' : 'Repair a captured ship at the shipyard.'}</p></div>`,
      '',
      '',
      button('settle capture', 'Capture', 'gold') + button('settle ransom', 'Ransom')
    )
  }
  function view() {
    const b = s.battle,
      allies = F.line(s),
      enemies = F.live(b)
    const { threat, attacker, target, armour, incoming, guard, rage } = F.forecast(s)
    const incomingMin = Math.max(1, incoming - armour)
    const intent = ['Advance', 'Heavy assault', 'Regroup'][threat]
    const command = (act, name, id, tip, cls = '') =>
      button(
        'turn ' + act,
        icon(id, 22) + `<span>${name}<small>${tip}</small></span>`,
        cls,
        !F.allowed(s, act)
      )
    const note = b.foes[b.mark]
    const roles = {
      Guard: 'Protects leader · −' + (b.form === 'line' ? 4 : 8) + ' to your volley',
      Tender: 'Restores 8 leader hull each round',
      Cutter: 'Adds 9 to heavy assaults',
      Leader: guard
        ? 'Guarded · −' + guard + ' to your volley'
        : b.foes.length > 1
          ? 'Tap an enemy to retarget'
          : 'Defeat the enemy fleet',
    }
    if (b.trip.kraken) {
      roles.Coil = 'Coil shields the head · −24 damage'
      roles.Lash = 'Lash adds 9 damage to every hit'
      roles.Leader = guard
        ? 'Coil shields the head · −24 damage'
        : rage
          ? 'Enraged · +12 damage'
          : 'Enrages at half health'
    }
    if (b.trip.mission?.kind === 'serpent' && threat === 1) roles.Leader = 'Brace or lose 8 morale'
    const status = [
      note.fire ? 'Fire · ' + note.fire + ' left' : '',
      note.chain ? 'Chain · ' + note.chain + ' left' : '',
      note.grape ? 'Grape · ' + note.grape + ' left' : '',
    ]
      .filter(Boolean)
      .join(' / ')
    const tip =
      b.shot === 'heated'
        ? '60% damage · burns for two orders'
        : b.shot === 'grape'
          ? '45% damage · Board at 55% hull'
          : b.shot === 'chain'
            ? '65% damage · Weaken heavy orders'
            : roles[note.role]
    return `<div class="theatre ${b.form ? 'fleet-orders' : ''} ${b.trip.mission?.kind || ''} ${b.trip.kraken ? 'abyss' : ''}">
   <div class="captain-bar">
    ${Cast.enemy(b) || icon('skull', 28)}
    <div><h2 id="panel-title" tabindex="-1">${b.name}</h2><small>Off ${port(b.trip.to)} · Round ${b.round}${F.support(s) ? ' · +' + F.support(s) + ' reserve power' : ''}</small></div>
    ${C.active(s, 'command') ? button('auto', delegating ? 'Stop' : 'Auto', 'command') : ''}
    ${tool('brief', 'Battle guide', 'info')}${speaker()}
   </div>
   ${signals(b)}
   <section class="ocean" aria-label="Battle at sea">
   <div class="ripples"></div>
   ${enemies.map((v, i) => ship(v, i, enemies, true)).join('')}
   ${allies.map((v, i) => ship(v, i, allies, false)).join('')}
   <div class="signal">${icon('target', 17)} ${status || tip}</div>
   <canvas class="salvo" aria-hidden="true"></canvas>
   </section>
   <div class="order-strip" aria-live="polite">
   ${tactics(b, note)}
   ${firstBattleTip(b, threat)}
   <span class="warning-order ${threat === 1 ? 'heavy' : ''}">${icon('flag', 16)} ${attacker.role === 'Leader' && enemies.length > 1 && !b.trip.kraken ? 'Captain' : attacker.role === 'Leader' ? attacker.name : attacker.role} · ${intent} → ${target.name} · ${incomingMin}–${Math.max(1, incoming + 3 - armour)}</span>
   <span class="round-result">${b.record}</span></div>
   <div class="controls battle-keys">
    ${command('press', 'Volley', 'crosshair', F.volley(s) === F.volley(s, 5) ? F.volley(s) + ' damage' : F.volley(s) + '–' + F.volley(s, 5) + ' damage', 'gold')}
    ${command('brace', 'Brace', 'shield', 'Guard + charge')}
    ${command('surge', 'Surge', 'zap', b.focus >= 14 ? 'Hit all ships' : 'Brace first', b.focus >= 14 ? 'charged' : '')}
    ${command('patch', 'Mend', 'wrench', '+32 · ' + b.kits + ' left')}
    ${command('flee', 'Escape', 'wind', G.escapeChance(s) + '% chance')}
    ${command('yield', 'Surrender', 'flag', 'Lose ¼ cargo')}
   </div>
   </div>`
  }
  function guide() {
    const root = panel.querySelector('.theatre')
    const old = root.querySelector('.sea-guide')
    if (old) {
      old.remove()
      root.querySelectorAll('[inert]').forEach((n) => (n.inert = false))
      root
        .querySelector(old.dataset.origin === 'fleet' ? '.fleet-signal button' : '[data-do=brief]')
        .focus()
      return
    }
    const origin = document.activeElement?.closest('.fleet-signal') ? 'fleet' : 'help'
    for (const child of root.children) child.inert = true
    root.insertAdjacentHTML(
      'beforeend',
      `<div class="sea-guide" data-origin="${origin}" role="dialog" aria-label="Fleet orders">
   ${tool('brief', 'Return to battle', 'x')}<h3>Fleet orders</h3>
   ${formations(s.battle)}
   <p>Tap an enemy to mark it. Tap a friendly ship to take the next hit. These choices cost no turn. Defeat the ship giving the next order to interrupt it.</p>
   <p>Volley hits one ship. Brace cuts damage by 85% and adds 14 power, up to 28. Spend that charge on a stronger volley or use Surge to hit every enemy. Mend restores up to 32 hull to each active ship.</p>
   ${s.battle.trip.mission?.kind === 'serpent' ? '<p>Defeat the Leviathan’s head. The Coil shields it and the Lash boosts its attack. Brace against heavy orders to avoid losing 8 morale to its roar.</p>' : s.battle.trip.kraken ? '<p>Sink the head to win. Coil absorbs 24 damage aimed at the head and Lash adds 9 to every hit. At half health the Kraken gains 12 attack.</p>' : '<p>Guards protect the leader. Tenders restore its hull. Cutters strengthen heavy assaults.</p>'}
   ${
     s.battle.trip.kraken
       ? ''
       : `<h3>Volley types</h3>
   <p>Round deals full damage. Chain reduces heavy assaults, silences a Cutter’s bonus and adds 20 points to Escape. Grape halves that enemy’s attack and leaves at least 1 hull. Both effects last through the next two orders.</p>
   ${s.battle.form ? '<p>Heated shot deals 60% damage. Fire burns 8 hull on each of the next two orders and blocks repairs to or from that ship. Fire can sink a ship even if you switch to Grape.</p>' : ''}
   <p>Board at 30% hull or less, or 55% with Grape. Stronger ships and higher morale help. Failure costs 4 morale. Capture a prize or ransom it for gold and salvage. A full fleet always takes the ransom. Surge uses full damage. Auto leaves boarding to you.</p>`
   }
   <p>Hire Ana Cruz in Crew → Hire specialists to unlock Auto. She stops when all ships in the line fall below 32 hull. Tap Stop to take over at any time.</p>
   <h3>Your line · ${F.power(s)} power</h3>
   ${F.line(s)
     .map((v) => row(v.name + ' · ' + F.hp(s, v) + ' hull', '+' + F.strength(v) + ' power'))
     .join('')}
   <p>Three ships fight at once. Reserves add one quarter of their combined power, rounded down, and fill gaps. Trade captains stay on their routes.</p>
   <p>Disabled ships return with 15 hull. Surrender costs ${money(E.loss(s, true))} and a quarter of each good, rounded up. Defeat costs ${money(E.loss(s, false))} and half your cargo.</p>
   ${button('brief', 'Back to battle', 'gold')}</div>`
    )
    root.querySelector('.sea-guide button').focus()
  }
  function board() {
    const h = F.hunt(s),
      a = s.admiralty,
      tracked = a.to !== null
    const conflict = G.plan(s, h.to).boss
    const fleetSize = 1 + Math.min(2, h.kind)
    return frame(
      'The Black Ledger',
      `<div class="summary">${a.cleared} ${a.cleared === 1 ? 'bounty' : 'bounties'} claimed ${gold()}</div>
   <div class="wanted">${Cast.portrait(h.name)}<div><small>Hunt ${h.kind + 1} of 6 · Season ${h.cycle + 1}</small><h3>${h.name}</h3>${port(h.to)} · ${plural(fleetSize, 'ship')}<strong>${money(h.price)} + ${fleetSize + 1} salvage</strong></div></div>
   <p>${h.story}</p>
   <p>${conflict ? 'Your campaign battle takes priority. Finish it first.' : tracked && s.port === h.to ? 'Sail away and return to retry, or cancel and take a new heading.' : 'Sail direct or cautious to meet this fleet. If you escape or lose, the contract stays open.'}</p>
   <div class="actions">${tracked ? button('track', 'Cancel bounty') + (s.port === h.to ? '' : button('dest ' + h.to, 'Plot course', 'gold')) : button('track', 'Accept bounty', 'gold', conflict)}
   ${button('fleet', 'Fleet') + button('yard', 'Shipyard')}</div>
   <div class="wanted">${beast()}<div><small>Deep sea · ${a.krakens} defeated</small><h3>The Kraken</h3><strong>6,000 gold + 12 salvage</strong></div></div>
   <p>${F.deep(s) ? 'A 2% chance on ordinary direct crossings. To guarantee a sighting, use a lure and sail direct without a bounty or campaign battle. The 5 salvage is spent at departure.' : 'Take three ships to sea after 20 voyages or six bounties to encounter the Kraken. You have made ' + s.stats.voyages + ' voyages.'}</p>
   <div class="actions">${button('lure', a.lure ? 'Cancel lure' : 'Prepare lure · 5 salvage', '', !a.lure && (!F.deep(s) || a.salvage < 5))}${a.lure ? button('chart', 'Plan voyage', 'gold') : ''}</div>
   <details><summary>Captains of the old alliance</summary>
   ${F.hunts.map(([name], i) => row(name, i < h.kind ? 'Defeated' : i === h.kind ? 'Current' : 'Locked')).join('')}
   <p>Clear six bounties to begin another season against stronger crews for larger rewards.</p></details>`
    )
  }
  function forge(v) {
    const tier = v.cannons || 0,
      next = F.cannons[tier + 1]
    const a = s.admiralty
    return `<div class="forge"><div>${sprite(v.type)}<div><small>${hulls[v.type].name} · ${F.hp(s, v)}% hull · ${F.strength(v)} power</small><h3>${F.cannons[tier][0]}</h3>
    <div class="ranks">${[1, 2, 3].map((k) => `<i class="${k <= tier ? 'earned' : ''}"></i>`).join('')}</div></div></div>
   ${next ? row('<b>' + next[0] + '</b> · +' + (next[3] - F.cannons[tier][3]) + ' power<br>' + money(next[1]) + (next[2] ? ' · ' + next[2] + ' salvage' : ''), button('cannons ' + v.id, 'Upgrade', 'gold', !!v.route || !!v.duty || v.laidUp !== undefined || s.gold < next[1] || a.salvage < next[2])) : '<b>Highest cannon tier reached</b>'}
   <small>${a.salvage} salvage held · Earn more in battles and island expeditions.</small></div>`
  }

  // Both the centres of the hulls and the particle trajectories use CSS pixels.
  function snapshot() {
    const b = s.battle
    return {
      b,
      shot: b.shot || 'round',
      victim: F.forecast(s).target.id,
      attacker: b.foes.indexOf(F.forecast(s).attacker),
      mark: b.mark,
      allies: F.line(s).map((v) => [v, F.hp(s, v)]),
      foes: b.foes.map((f) => f.hp),
    }
  }
  let playing = false,
    animation
  function cancel() {
    cancelAnimationFrame(animation)
    playing = false
  }
  function play(prev, order, end) {
    const motion = matchMedia('(prefers-reduced-motion: reduce)')
    const attack = ['press', 'surge'].includes(order)
    const respond = attack ? 0.53 : 0.15
    if (attack) audioFX.salvo(false, 0, order === 'surge' ? 'surge' : prev.shot, prev.allies.length)
    else audioFX.cue(order)
    if (!['flee', 'yield'].includes(order) && prev.b.hp && prev.b.foes[prev.attacker].hp)
      audioFX.salvo(true, respond, prev.b.trip.kraken ? 'kraken' : 'round')
    const canvas = panel.querySelector('canvas.salvo')
    const c = canvas?.getContext('2d')
    if (!c || motion.matches || ['flee', 'yield'].includes(order)) {
      end()
      return
    }
    const rect = canvas.getBoundingClientRect(),
      ratio = Math.min(2, devicePixelRatio)
    canvas.width = rect.width * ratio
    canvas.height = rect.height * ratio
    c.scale(ratio, ratio)
    const pos = (key, id) => {
      const el = panel.querySelector('[data-do="' + key + ' ' + id + '"] .afloat')
      const r = el.getBoundingClientRect()
      return {
        x: r.left - rect.left + r.width * 0.5,
        y: r.top - rect.top + r.height * 0.83,
        beam: r.width,
        el,
      }
    }
    const ally = prev.allies.map(([v]) => pos('cover', v.id))
    const enemy = prev.foes.map((hp, i) => (hp ? pos('mark', i) : null))
    const bursts = [],
      shots = [],
      labels = [],
      rings = []
    // A bloom and a widening ring of foam frame the impact point. Spray
    // falls back towards the water while wind carries the smoke away.
    function impact(p, t, colour, scale = 1) {
      rings.push({ p, t, colour, r: Math.min(72, p.beam * 0.48) * scale })
      for (let i = 0; i < 22; i++) {
        const angle = Math.random() * Math.PI
        const speed = (65 + Math.random() * 110) * scale
        bursts.push({
          p,
          t,
          vx: Math.cos(angle) * speed,
          vy: -Math.sin(angle) * speed,
          colour: i < 8 ? colour : '#d2f6ff',
          size: 1 + Math.random() * 1.8,
        })
      }
    }
    function fire(from, to, t, kind = 'round') {
      const colour = {
        surge: '#ffb225',
        heated: '#ff5926',
        chain: '#91e7ff',
        grape: '#ff9b7a',
        round: '#ffd36a',
        kraken: '#66ffe6',
      }[kind]
      const beast = kind === 'kraken'
      const n = kind === 'grape' ? 5 : kind === 'chain' ? 2 : 1
      for (let i = 0; i < n; i++)
        shots.push({ from, to, t, colour, kind, offset: (i - (n - 1) / 2) * 8 })
      if (!beast) {
        from.el.animate?.(
          [
            { translate: '0 0' },
            { translate: from.x < to.x ? '-6px 1px' : '6px 1px', offset: 0.18 },
            { translate: '0 0' },
          ],
          { duration: 300, delay: t * 1000 }
        )
        for (let i = 0; i < 9; i++)
          bursts.push({
            p: from,
            t,
            vx: (Math.random() - 0.5) * 65,
            vy: -20 - Math.random() * 60,
            colour: '#fff4d4',
            size: 5 + i,
            smoke: true,
          })
      }
      impact(to, t + 0.24, colour, kind === 'surge' || beast ? 1.35 : 1)
    }
    if (attack) {
      for (let i = 0; i < ally.length; i++)
        fire(ally[i], enemy[prev.mark], 0.055 * i, order === 'surge' ? 'surge' : prev.shot)
      if (order === 'surge')
        enemy.forEach((p, i) => {
          if (p && i !== prev.mark) fire(ally[0], p, 0.13, 'surge')
        })
    }
    prev.foes.forEach((hp, i) => {
      if (!hp) return
      const f = prev.b.foes[i],
        diff = f.hp - hp
      if (diff)
        labels.push({
          p: enemy[i],
          t: 0.25,
          diff,
          down: !f.hp && !(order === 'board' && i === prev.mark && (s.prize || prev.b.trip.conversion)),
          prize: order === 'board' && i === prev.mark && !f.hp && (s.prize || prev.b.trip.conversion),
        })
    })
    const target = prev.allies.findIndex(([v]) => v.id === prev.victim)
    if (order === 'brace')
      rings.push({ p: ally[target], t: 0, colour: '#74eafa', r: ally[target].beam * 0.56, shield: true })
    if (order === 'board') impact(enemy[prev.mark], 0.12, '#f9d773')
    if (prev.b.hp && prev.b.foes[prev.attacker].hp) {
      fire(enemy[prev.attacker], ally[target], respond, prev.b.trip.kraken ? 'kraken' : 'round')
    }
    prev.allies.forEach(([v, n], i) => {
      // At landfall, repairs have already been applied to the saved state.
      const remaining = s.battle ? F.hp(s, v) : s.report?.title === 'Towed to shore' ? 0 : n
      const diff = remaining - n
      if (diff > 0) rings.push({ p: ally[i], t: 0, colour: '#7efec0', r: ally[i].beam * 0.45 })
      if (diff) labels.push({ p: ally[i], t: diff > 0 ? 0 : respond + 0.24, diff, down: !remaining })
    })
    playing = true
    panel.querySelector('.theatre').classList.add('resolving')
    for (const el of panel.querySelectorAll('button:enabled:not(.command)')) el.disabled = true
    const start = performance.now()
    function render(now) {
      const time = (now - start) / 1000
      c.clearRect(0, 0, rect.width, rect.height)
      for (const { from, to, t, kind, colour, offset } of shots) {
        const q = (time - t) / 0.24
        if (q < 0 || q > 1) continue
        const beast = kind === 'kraken'
        c.beginPath()
        for (let j = 0; j <= 10; j++) {
          const f = beast ? (q * j) / 10 : Math.max(0, q - (10 - j) * 0.027)
          const bend = beast ? Math.sin(9 * f) * 24 : offset
          c.lineTo(
            from.x + (to.x - from.x) * f + bend,
            from.y + (to.y - from.y) * f - 150 * f * (1 - f) + offset
          )
        }
        c.lineCap = 'round'
        c.strokeStyle = colour
        c.globalAlpha = 0.45
        c.lineWidth = beast ? 18 : kind === 'surge' ? 12 : 6
        c.stroke()
        c.globalAlpha = 1
        c.lineWidth = beast ? 8 : kind === 'surge' ? 4 : 2
        c.strokeStyle = beast ? '#23776d' : '#fff9da'
        c.stroke()
      }
      for (const { p, t, r, colour, shield } of rings) {
        const q = (time - t) / 0.58
        if (q < 0 || q >= 1) continue
        const radius = r * (shield ? 1 : 0.25 + Math.sqrt(q))
        const y = p.y - (shield ? r * 0.36 : 0)
        const glow = c.createRadialGradient(p.x, y, 0, p.x, y, radius)
        glow.addColorStop(0, shield ? '#90ffff00' : '#fffbd9')
        glow.addColorStop(shield ? 0.95 : 0.35, colour)
        glow.addColorStop(1, colour + '00')
        c.globalAlpha = shield ? 0.39 : Math.max(0, 1 - 2.8 * q)
        c.fillStyle = glow
        c.fillRect(p.x - radius, y - radius, radius * 2, radius * 2)
        c.globalAlpha = 1 - q
        c.beginPath()
        c.ellipse(p.x, y, radius, radius * (shield ? 1 : 0.22), 0, 0, Math.PI * 2)
        c.lineWidth = shield ? 3 : 2
        c.strokeStyle = shield ? colour : '#e2fcff'
        c.stroke()
      }
      for (const { p, t, vx, vy, colour, size, smoke } of bursts) {
        const age = time - t
        if (age < 0 || age > 0.55) continue
        c.globalAlpha = (smoke ? 0.26 : 1) * (1 - age / 0.55)
        c.beginPath()
        c.arc(
          p.x + vx * age,
          p.y + vy * age + (smoke ? 0 : 290 * age * age),
          size * (1 + age),
          0,
          Math.PI * 2
        )
        c.fillStyle = colour
        c.fill()
      }
      c.globalAlpha = 1
      for (const label of labels) {
        const { p, diff, t, down } = label,
          age = time - t
        if (age < 0) continue
        if (!label.hit) {
          label.hit = true
          p.el.parentElement.animate?.(
            down
              ? [{ opacity: 1 }, { opacity: 0, transform: 'translateY(38px) rotate(-9deg)' }]
              : [{ filter: 'brightness(2)' }, { filter: 'brightness(1)' }],
            { duration: 380, fill: 'forwards' }
          )
        }
        const text = label.prize ? 'Taken' : (diff > 0 ? '+' : '') + diff
        c.font = 'bold 25px Source, sans-serif'
        c.textAlign = 'center'
        c.lineWidth = 4
        c.strokeStyle = '#12212b'
        c.fillStyle = label.prize ? '#ffe297' : diff > 0 ? '#7df5bd' : '#fff2b6'
        const y = p.y - 14 - age * 64
        c.strokeText(text, p.x, y)
        c.fillText(text, p.x, y)
      }
      if (!motion.matches && time < (s.battle ? respond + 0.69 : 0.84))
        animation = requestAnimationFrame(render)
      else {
        playing = false
        end()
      }
    }
    animation = requestAnimationFrame(render)
  }
  return {
    cancel,
    view,
    prize,
    sprite,
    board,
    forge,
    guide,
    snapshot,
    play,
    get playing() {
      return playing
    },
  }
})()
