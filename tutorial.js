// Each step uses a real game control. Only the cursor needs to be saved.
const tutorial = (() => {
  let practiceSave
  const steps = [
    [
      '',
      'market',
      'Open the Market',
      'Havana needs rum for a harbour festival. Let’s see what a cask costs here in Port Royal.',
    ],
    [
      'market',
      'maxbuy',
      'Fill the hold',
      'Rum is already selected. Max buy sets the quantity to what fits in your hold and your purse.',
    ],
    [
      'market',
      'buy',
      'Buy the rum',
      'Room for 24 casks at 29 gold each. Keep four for the Havana pilot’s chart and sell the rest at the festival.',
    ],
    [
      'market',
      'chart',
      'Plan a voyage',
      'Those casks are ours. Choose Plan voyage to compare routes and check the weather.',
    ],
    [
      'chart',
      'dest 1',
      'Find Havana',
      'Choose Havana on the left of the chart. The dotted line shows our course from Jamaica.',
    ],
    [
      'chart',
      'mode safe',
      'Avoid pirates',
      'The direct route risks a pirate encounter. Choose Cautious to spend two extra days at sea and cut the risk.',
    ],
    [
      'chart',
      'sail',
      'Depart for Havana',
      'Fair winds, no storm damage and five days at sea. We have twelve provisions and need five. Let’s sail!',
    ],
    [
      'arrival',
      'quests',
      'Deliver the order',
      'We made it. Choose Collect rewards before selling the cargo, or the pilot will miss out on his rum.',
    ],
    [
      'quests',
      'complete',
      'Claim your reward',
      'Hand over four casks for 280 gold and claim the next clue to Nella’s secret chart.',
    ],
    [
      'quests',
      'close',
      'Return to the harbour',
      'Close Quests with the ×. We still have twenty casks to sell while the festival is on.',
    ],
    [
      '',
      'market',
      'Visit Havana’s market',
      'Open the Market to compare the local bid with the price you paid back in Jamaica.',
    ],
    [
      'market',
      'maxsell',
      'Select your stock',
      'The market offers 71 gold a cask. We paid 29. Choose Max sell to select all twenty remaining casks.',
    ],
    [
      'market',
      'sell',
      'Make the sale',
      'Sell the rum for 1,420 gold. Prices change every three days, so the next trip may pay differently.',
    ],
    [
      'market',
      'close',
      'Check your earnings',
      'Close the Market with the ×. Including the pilot’s reward, you’ve gained 1,004 gold since leaving Port Royal.',
    ],
    [
      '',
      'crew',
      'Meet the crew',
      'Open Crew to see who’s available. Officers bring skills that benefit your whole convoy.',
    ],
    [
      'crew',
      'hire 0',
      'Hire a navigator',
      'Hire me for 360 gold and I’ll shorten each voyage by a day. Our next clue is in Nassau.',
    ],
    [
      'crew',
      'finish',
      'You have the helm',
      'Amara’s full campaign is now open. I’ll guide you room by room as your fleet, crew and trade routes grow.',
    ],
  ]
  function step() {
    return Number.isInteger(s.lesson) ? steps[s.lesson] : null
  }
  function fresh() {
    return (
      s.day === 1 &&
      s.port === 0 &&
      s.stage === 0 &&
      s.gold === 850 &&
      !s.job &&
      !G.hold(s) &&
      !s.staff.length &&
      s.ships.length === 1
    )
  }
  function offer() {
    if (!fresh() || step() || s.dismissedLesson) return ''
    return `<section class="opening">
      <div class="tools">${button('difficulty', 'Difficulty · ' + E.modes[E.mode(s)].name, 'difficulty')}${speaker()}${tool('settings', 'Game menu', 'settings')}</div>
      <div class="masthead">
        <div class="ornament"><i></i></div>
        <h1>Caribbean <span>Trader</span></h1>
        <div class="year">West Indies &nbsp; ◆ &nbsp; 1690</div>
        <div class="paths">
        ${button('story', art(6) + '<span>Story mode<small>Amara’s campaign · Guided first voyage</small></span>' + icon('chevron-right'), 'begin')}
        ${button('free', art(13) + '<span>Free play<small>Open Caribbean · Sail at once</small></span>' + icon('chevron-right'), 'begin')}
        <div class="options">${button('tutorial', icon('book-open', 17) + 'Guided walkthrough')}${button('dismiss', 'Classic')}</div>
        <button data-do="slots" class="save-bar">${icon('download', 15)}<span><b>Save slots &amp; backups</b> · Slot ${Saves.active() + 1} of ${Saves.count}${slotCountLabel()}</span><small>${saveBarSub()}</small></button>
        </div>
      </div>
    </section>`
  }
  function begin() {
    if (!fresh() || s.world.mode !== 'classic') {
      practiceSave = s
      s = G.start()
    }
    s.lesson = 0
    return restore()
  }
  function restore() {
    const active = step()
    if (!active || s.battle) return ''
    // A save imported after an older game continued the voyage may carry
    // an obsolete tutorial step. Preserve the voyage and drop the stale hint.
    if ((active[0] === 'arrival' && !s.report) || s.port !== (s.lesson < 7 ? 0 : 1)) {
      end()
      return s.report ? 'arrival' : ''
    }
    item = 2
    qty = active[1] === 'buy' ? G.limit(s, 2, true) : active[1] === 'sell' ? s.cargo[2] : 1
    target = active[1] === 'dest 1' ? 2 : 1
    mode = active[1] === 'sail' ? 'safe' : 'trade'
    return active[0]
  }
  function end(completed = false) {
    if (practiceSave) s = practiceSave
    else {
      if (completed && s.lesson === steps.length - 1 && s.stage === 1 && s.world.mode === 'classic') {
        s.world.mode = 'story'
        if (!s.world.decisions.length) s.world.decisions = [0]
        if (!s.passage) G.P.start(s)
        if (!s.empire) s.empirePending = true
        s.world.mentor = true
        s.world.training = 4
      }
      delete s.lesson
      s.dismissedLesson = true
    }
    practiceSave = null
    return ''
  }
  function show() {
    const active = step()
    if (!active || s.battle) return
    const [, command, title, hint] = active
    const done = command === 'finish'
    const coach = `<aside class="coach" aria-live="polite">${face(3)}<div>
      <small>${practiceSave ? 'Practice' : 'First voyage'} · ${done ? 'Complete' : s.lesson + 1 + ' of ' + (steps.length - 1)}</small>
      <strong>${title}</strong> ${hint}</div>
      ${done ? button('finish', practiceSave ? 'Return to game' : 'Continue', 'lesson-start') : button('endlesson', 'End tutorial', 'lesson-end')}</aside>`
    const root = screen ? panel : game
    if (screen) panel.querySelector('.title').insertAdjacentHTML('afterend', coach)
    else game.querySelector('.scene').insertAdjacentHTML('beforeend', coach)
    const selector = `[data-do="${command}"]`
    const goal = root.querySelector(screen ? selector : '.pin' + selector + ',nav ' + selector)
    if (!goal || goal.disabled) {
      // A legacy or edited save can have a cursor that disagrees with its cargo.
      end()
      draw('', 'Tutorial ended. Your voyage can continue.')
      return
    }
    root.querySelectorAll('button,input').forEach((el) => {
      if (el !== goal && !['audio', 'endlesson'].includes(el.dataset.do)) el.disabled = true
    })
    goal.classList.add('guided')
    focusControl(goal)
    if (screen && !done) {
      const box = panel.querySelector('.body')
      const rect = goal.getBoundingClientRect()
      const bounds = box.getBoundingClientRect()
      if (rect.top < bounds.top + 6 || rect.bottom > bounds.bottom - 6)
        goal.scrollIntoView({ block: 'center' })
    }
  }
  return {
    offer,
    begin,
    end,
    step,
    show,
    restore,
    fresh,
    get practising() {
      return Boolean(practiceSave)
    },
  }
})()
