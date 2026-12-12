const Salon = (() => {
  const { H, T } = Trader
  let kind = 0,
    rival = 0,
    chosen = '',
    story = '',
    count = 1,
    faceBid = 2
  const rivalArt = (i) =>
    `<i class="guest-art opponent" style="background-position:${[100, 33.333, 0, 66.667, 0][i]}% ${i === 3 ? 0 : i === 4 ? 33.333 : 100}%"></i>`
  const dice = (a) => a.map((n) => '<b>' + String.fromCodePoint(0x267f + n) + '</b>').join('')
  const reviewNeeded = (key) => !key.startsWith('g') || Number(key.slice(1)) >= 500
  function salon() {
    const c = s.club
    const rivals = T.rivalsFor(s)
    if (rival >= rivals.length) rival = 0
    const offers = T.stakes(s, kind)
    if (!offers.some((a) => a.key === chosen)) chosen = offers[0]?.key || ''
    const a = offers.find((v) => v.key === chosen)
    const remain = 3 - (c?.playedDay === s.day ? c.played : 0)
    return frame(
      s.home?.away ? 'The high table' : 'Tavern games',
      `<div class="summary">${remain} matches left today ${gold()}</div>
    ${c?.result ? `<div class="inset"><h3>${c.result.won ? 'Victory' : 'Defeat'} · ${c.result.us} to ${c.result.them}</h3>${c.result.title}<small>${c.result.note}</small></div>` : ''}
    ${Island.chase()}
    <div class="tabs">${T.games.map((n, i) => button('contest ' + i, n, i === kind ? 'gold' : '')).join('')}</div>
    <div class="rival-intro">${rivalArt(rival)}<div><b>${rivals[rival]}</b><p>${['Tap the board to land three throws. Each dart drifts with the moving marker. A round adds sway and a 65-point bullseye.', 'Bid on both cups together. Ones are wild. Raise the count or face, or call a bluff. First to two challenges wins.', 'Tap when the moving bead crosses the gold centre. Three rounds.'][kind]}</p></div></div>
    ${s.home?.away ? '<h3>Invite a rival</h3><div class="tabs">' + rivals.map((n, i) => button('invite ' + i, n, i === rival ? 'gold' : '')).join('') + '</div><small>Ledger rivals join as you defeat them. Darts and dice accept deeds, contracts, cargo and businesses.</small>' : '<p>Red Nell accepts small purses here. Invite rivals to your Stronghold to play for larger stakes.</p>'}
    ${a ? `<label>Your stake<select id="stake">${offers.map((v) => '<option value="' + v.key + '" ' + (a === v ? 'selected' : '') + '>' + v.label + '</option>').join('')}</select></label><div class="terms"><b class="positive">Win · +${money(T.payout(a.worth, rival))}</b><b class="negative">Risk · ${a.label}</b>Lose, tie or forfeit and ${rivals[rival]} takes your stake.</div>` : '<p>Bring at least 20 gold or an eligible stake.</p>'}
    ${s.home?.party === 2 ? button('companynight', 'Meet the guests') : ''}`,
      '',
      '',
      button(
        'beginmatch',
        a ? (reviewNeeded(a.key) ? 'Review stake' : 'Bet ' + a.label) : 'Stake & play',
        'gold',
        !remain || !a
      )
    )
  }
  function review() {
    const a = T.stakes(s, kind).find((v) => v.key === chosen)
    if (!a) return salon()
    const terms = {
      g: 'This gold will come from your purse.',
      s: 'The ship will leave your fleet. Track the rival from Fleet and board the lead ship to take it back.',
      w: 'These crates will leave your warehouse immediately.',
      p: 'You will lose this business and its income.',
      c: 'The specialist will leave and stop their duties.',
      o: 'The officer will leave the crew.',
      r: 'The captain will leave. The route ends and the ship and bond return to you.',
    }
    return frame(
      'Confirm wager',
      `<div class="rival-intro">${rivalArt(rival)}<div>${T.games[kind]} against ${T.rivals[rival]}</div></div><div class="terms"><b class="positive">Win · Keep your stake and earn ${money(T.payout(a.worth, rival))}</b><b class="negative">Lose, tie or forfeit · Give up ${a.label}</b>${terms[chosen[0]]}</div>`,
      '',
      '',
      button('salon', 'Cancel') + button('acceptbet', 'Stake & play', 'gold')
    )
  }
  function match() {
    const g = s.club.game
    const bid = g.bid
    if (bid && count < bid[0]) {
      count = bid[0] + (bid[1] === 6 ? 1 : 0)
      faceBid = bid[1] === 6 ? 2 : bid[1] + 1
    }
    const cup = `<div class="dice-row" aria-label="Your dice ${g.mine?.join(', ')}">${dice(g.mine || [])}</div><p>${bid ? 'Their bid · ' + bid[0] + ' × ' + bid[1] : 'Your bid first'} · Ones are wild</p>
       <div class="faces">${[2, 3, 4, 5, 6].map((n) => button('facebid ' + n, '<span aria-hidden="true">' + String.fromCodePoint(0x267f + n) + '</span><span class="sr">Bid face ' + n + '</span>', faceBid === n ? 'gold' : '')).join('')}</div>
       <div class="bidder">${button('adjust -1', '−', '', count === 1)}<b>${count} × ${faceBid}</b>${button('adjust 1', '+', '', count >= 10)}</div>`
    return frame(
      T.games[g.kind],
      `<div class="summary"><b>You · ${g.us}</b>Round ${g.round}/3<b>${T.rivals[g.rival]} · ${g.them}</b></div>
    <div class="playing">${rivalArt(g.rival)}<div><b>${T.rivals[g.rival]}</b><br>${g.kind === 1 ? '“I hope you’re a better liar than the last one.”' : g.kind === 0 ? '“Closest to the centre, Captain.”' : '“Mind that wobble.”'}</div></div>
    <div class="playgrid"><div>${g.kind === 1 ? cup : `<canvas id="aim" width="640" height="${g.kind === 2 ? 200 : 640}" role="button" aria-label="${g.kind === 2 ? 'Take a sip' : 'Throw a dart'}" tabindex="0"></canvas>`}</div>
    <div>${g.kind === 0 ? '<p>Tap the target. Watch the sway of the gold bead. ' + (g.drank ? 'Liquid courage · 65 for a bullseye.' : 'A bullseye scores 50.') + '</p>' : g.kind === 2 ? '<p>Tap Sip when the marker reaches the middle.</p>' : ''}
    <p aria-live="polite">${g.note}</p>${button('concede', 'Forfeit', 'link')}</div></div>`,
      'match',
      '',
      g.kind === 1
        ? button('doubt', 'Call bluff', '', !bid) +
            button('raise', 'Bid ' + count + ' × ' + faceBid, 'gold', !T.higher(bid, count, faceBid))
        : button('score', g.kind ? 'Sip' : 'Throw at centre', 'gold')
    )
  }
  function companynight() {
    const c = H.club(s),
      [name, hint] = H.companions[H.companion(s)]
    const visitor = c.met === s.day
    const glass = s.home?.away ? H.amount(s, 6) : s.cargo[6]
    return frame(
      'The Velvet Room',
      `<div class="summary">Charisma ${H.charisma(s)} · Renown ${c.renown} ${gold()}</div>
    <div class="companion"><i class="guest-art" style="background-position:${(H.companion(s) * 100) / 3}% 66.66%"></i><h3>${name}</h3><p>“${hint}”</p></div>
    ${story ? '<p class="' + (visitor ? 'curtain' : 'inset') + '">' + story + '</p>' : ''}
    ${
      visitor
        ? '<p>Charmed through day ' +
          c.charmed +
          ' · +3 fleet power and +6 charisma. Return tomorrow.</p>'
        : (c.attempt === s.day
            ? '<p>Try your luck again tomorrow.</p>'
            : `<p>One free attempt today. A successful reply earns an invitation and a secret.</p>
      ${['Charm · “A quiet walk by the water?”', 'Swagger · “I raced the governor’s fleet backwards.”', 'Wit · “My parrot handles all my negotiations.”'].map((l, i) => button('talk ' + i, '<span>' + l + '</span><b>' + Math.round(H.chance(s, i)) + '%</b>', 'reply')).join('')}`) +
          button('talk 4', 'Share Spiced Reserve · +12 charisma', '', !glass || c.glass === s.day) +
          button('talk 3', 'Book an evening · 85 gold', 'gold', s.gold < 85)
    }`
    )
  }
  let offset = [0, 0],
    animation
  function mount() {
    if (screen !== 'match' && screen !== 'concession') {
      count = 1
      faceBid = 2
    }
    const select = panel.querySelector('#stake')
    if (select)
      select.onchange = () => {
        chosen = select.value
        draw('salon')
        panel.querySelector('#stake').focus({ preventScroll: true })
      }
    const canvas = panel.querySelector('#aim')
    if (!canvas) return
    const ctx = canvas.getContext('2d'),
      g = s.club.game,
      rum = g.kind === 2
    const start = performance.now()
    let board
    function render(now) {
      if (!canvas.isConnected) return
      animation = requestAnimationFrame(render)
      const t = (now - start) / 1000 + g.round * 1.6
      ctx.clearRect(0, 0, 640, 640)
      if (rum) {
        offset = [Math.sin(t * 3.6) * 0.94, 0]
        ctx.fillStyle = '#e6b366'
        ctx.fillRect(0, 50, 640, 100)
        ctx.fillStyle = '#462415'
        ctx.fillRect(0, 58, 640, 84)
        ctx.fillStyle = '#187164'
        ctx.fillRect(160, 64, 320, 72)
        ctx.fillStyle = '#ffc74a'
        ctx.fillRect(260, 64, 120, 72)
        ctx.fillStyle = '#fff'
        ctx.fillRect(314 + offset[0] * 310, 20, 12, 160)
        return
      }
      const sway = g.drank ? 0.51 : 0.34
      offset = [sway * Math.sin(t * 3.6), sway * Math.cos(t * 2.85)]
      ctx.save()
      ctx.translate(320, 320)
      if (board) ctx.drawImage(board, -320, -320)
      else {
        for (const [r, colour] of [
          [315, '#472412'],
          [300, '#d5a957'],
          [290, '#153d38'],
          [238, '#e1b663'],
          [230, '#971f20'],
          [140, '#e2b863'],
          [132, '#184540'],
          [73, '#fff2c1'],
          [28, '#bd3526'],
        ]) {
          ctx.beginPath()
          ctx.arc(0, 0, r, 0, Math.PI * 2)
          ctx.fillStyle = colour
          ctx.fill()
        }
        ctx.strokeStyle = '#d7b572'
        ctx.lineWidth = 2
        for (let i = 0; i < 20; i++) {
          ctx.rotate(Math.PI / 10)
          ctx.beginPath()
          ctx.moveTo(0, 73)
          ctx.lineTo(0, 295)
          ctx.stroke()
        }
        ctx.font = 'bold 23px Source'
        ctx.textAlign = 'center'
        ctx.fillStyle = '#fff6ca'
        for (let i = 0; i < 10; i++) {
          ctx.save()
          ctx.rotate((Math.PI * (i + 0.25)) / 5)
          ctx.fillText('5', 0, -255)
          ctx.fillText('12', 0, -180)
          ctx.fillText('22', 0, -95)
          ctx.restore()
        }
        board = document.createElement('canvas')
        board.width = board.height = 640
        board.getContext('2d').drawImage(canvas, 0, 0)
      }
      ctx.fillStyle = '#ffdc63'
      ctx.strokeStyle = '#171003'
      ctx.lineWidth = 5
      ctx.beginPath()
      ctx.arc(offset[0] * 290, offset[1] * 290, 17, 0, Math.PI * 2)
      ctx.fill()
      ctx.stroke()
      ctx.restore()
    }
    canvas.onclick = (e) => {
      const b = canvas.getBoundingClientRect()
      action(
        'score ' +
          (rum
            ? Math.abs(offset[0])
            : Math.min(
                2,
                Math.hypot(
                  ((e.clientX - b.x - b.width / 2) * 640) / b.width / 290 + offset[0],
                  ((e.clientY - b.y - b.height / 2) * 640) / b.height / 290 + offset[1]
                )
              ))
      )
    }
    canvas.onkeydown = (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault()
        action('score')
      }
    }
    render(performance.now())
  }
  function act(cmd, arg, i) {
    let next = screen,
      msg = ''
    switch (cmd) {
      case 'contest':
        kind = i
        break
      case 'invite':
        rival = i
        break
      case 'beginmatch':
        if (reviewNeeded(chosen)) {
          next = 'review'
          break
        }
        if (T.start(s, kind, rival, chosen)) next = 'match'
        break
      case 'acceptbet':
        if (T.start(s, kind, rival, chosen)) next = 'match'
        break
      case 'adjust':
        count = Math.min(10, Math.max(1, count + i))
        break
      case 'facebid':
        faceBid = i
        break
      case 'raise':
      case 'doubt':
        T.dice(s, cmd === 'raise' ? count : 0, faceBid)
        count = 1
        faceBid = 2
        break
      case 'score':
        T.play(s, arg === undefined ? Math.hypot(...offset) : i)
        break
      case 'concede':
        next = 'concession'
        break
      case 'forfeit':
        T.forfeit(s)
        break
      case 'talk':
        story = H.converse(s, i) || ''
        break
      default:
        return
    }
    if (!s.club?.game && (screen === 'match' || screen === 'concession')) next = 'salon'
    return { next, msg }
  }
  function concession() {
    const g = s.club.game
    const a = T.stakes(s, g.kind).find((v) => v.key === g.key)
    return frame(
      'Leave the table?',
      '<p>Forfeiting gives <b>' +
        (a?.label || 'your stake') +
        '</b> to ' +
        T.rivals[g.rival] +
        '.</p>' +
        button('forfeit', 'Give up stake') +
        button('match', 'Keep playing', 'gold')
    )
  }
  return {
    views: { salon, review, match, concession, companynight },
    mount,
    unmount: () => cancelAnimationFrame(animation),
    act,
    reset: () => {
      story = ''
    },
  }
})()
