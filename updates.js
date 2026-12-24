// Keep the newest release first. Only this local changelog is rendered, never
// text or URLs received from the update check.
const Updates = (() => {
  const releases = [
    {
      version: '4.2.0',
      title: 'The golden voyage',
      news: [
        'Smoother Story mode opening: Chapter 1 fits cleanly above the fold, soft golden highlights guide your first crossing without locking controls, and Market shows arrival festival profits directly.',
        'Progressive discovery: Crew, Shipyard, Tavern rumours, Company, Captain’s Papers (voyage 5), Stronghold (voyage 8) and Empire (voyage 9) now unfold room by room as your fleet grows.',
        'Live first-battle tips, first-haul profit celebrations, Day-10 customs heads-up, instant sunlit Free play, and seamless transition from the guided walkthrough into Amara’s full campaign.',
      ],
    },
    {
      version: '4.1.2',
      title: 'Wax-sealed orders',
      news: [
        'Story decisions and sea incidents now sit on brass-riveted vellum plates with faction wax seals and colour-coded ledger notes.',
        'The campaign length switch now rests quietly above your orders so each chapter’s choice takes centre stage.',
      ],
    },
    {
      version: '4.1.1',
      title: 'Music from the first tap',
      news: [
        'Music now starts on your first tap or keypress anywhere in the game, including after closing What’s new, without needing to open the game menu first.',
        'Slow connections no longer abort a track mid-load, and tapping the speaker retries playback if the browser blocked it.',
      ],
    },
    {
      version: '4.1.0',
      title: 'Faces of the Caribbean',
      news: [
        'Meet the people behind the charter in 80 new painted portraits, from the Havana pilot to the printer who takes on Voss.',
        'See who will command a trade route before you hire them. Recognise the same captains at the tavern, at the negotiating table and in battle.',
        'Each port has its own governor and candidates. The winner of your election appears in the governor’s office and on the council.',
      ],
    },
    {
      version: '4.0.0',
      title: 'A Caribbean empire',
      news: [
        'Open Fleet → Empire to expand an existing voyage. New Story and Free play voyages open Empire after three crossings.',
        'Five trading houses compete for cargo. Follow their fortunes, make allies and negotiate a takeover before a rival grows too expensive.',
        'Buy businesses and harbour rights across the seven ports. Rebuild after shortages or profit from them, then face the political consequences.',
        'Give spare ships their own orders, uncover secret passages and help your officers pursue their ambitions.',
        'Choose ammunition and formations in battle. Your decisions with Amara now shape the voyage and the fight against Voss.',
      ],
    },
    {
      version: '3.6',
      title: 'The Free Sea',
      news: [
        'Follow Amara through 24 episodes with a score that changes as you sail. Keep the shorter story by choosing it before your first decision.',
      ],
    },
  ]
  const version = releases[0].version
  const seenKey = 'caribbean-trader-changelog'
  const returnKey = 'caribbean-trader-return'
  const tag = 'ct_release'
  const hosted = () => !window.Portable && ['http:', 'https:'].includes(location.protocol)

  function newer(next, current) {
    if (typeof next !== 'string' || !/^\d{1,6}\.\d{1,6}\.\d{1,6}$/.test(next)) return false
    const previous = current.split('.').map(Number)
    for (const [i, n] of next.split('.').map(Number).entries()) {
      if (n !== previous[i]) return n > previous[i]
    }
    return false
  }

  function markSeen() {
    try {
      localStorage.setItem(seenKey, version)
    } catch {
      // Reading the news must work even when the player cannot save locally.
    }
  }

  // Use a separate modal. Closing the bulletin returns to the active game
  // dialog, including mandatory prize, battle, tutorial and wager screens.
  function show() {
    if (document.getElementById('whats-new')) return
    const dialog = document.createElement('dialog')
    dialog.id = 'whats-new'
    dialog.setAttribute('aria-labelledby', 'news-title')
    const [latest, ...older] = releases
    const items = (r) => '<ul>' + r.news.map((n) => '<li>' + n + '</li>').join('') + '</ul>'
    dialog.innerHTML = `<form method="dialog" class="frame">
      <div class="title">${icon('sailboat', 29)}<h2 id="news-title">What’s new</h2><b>${version}</b></div>
      <div class="body" tabindex="0" aria-label="Changelog">
        <h3>${latest.title}</h3>
        ${items(latest)}
        ${older.map((r) => `<details><summary>${r.version} · ${r.title}</summary>${items(r)}</details>`).join('')}
        <p class="news-source">${hosted() ? 'The game checks for updates when you return or play. New releases load after your voyage is safely saved.' : 'This copy plays offline. To upgrade, download your save, open the new game file and import the save.'}</p>
      </div>
      <div class="controls"><button autofocus class="gold">Continue</button></div>
    </form>`
    dialog.addEventListener('close', () => {
      markSeen()
      dialog.remove()
    })
    document.body.append(dialog)
    dialog.showModal()
  }

  // Only remember views which require no private component state. The normal
  // game bootstrap always has priority for battles and other forced screens.
  const resumable = [
    'market',
    'chart',
    'fleet',
    'crew',
    'yard',
    'settings',
    'log',
    'quests',
    'empire',
    'xfirms',
    'xcourt',
    'xmarkets',
    'xatlas',
    'xcrew',
    'xestates',
    'xfleets',
    'xlegacy',
  ]
  function remember(next) {
    const state = {
      next,
      slot: Saves.active(),
      day: s.day,
      seed: s.seed,
      screen,
      item,
      qty,
      target,
      mode,
    }
    sessionStorage.setItem(returnKey, JSON.stringify(state))
  }
  function resume() {
    try {
      const state = JSON.parse(sessionStorage.getItem(returnKey))
      sessionStorage.removeItem(returnKey)
      if (
        screen ||
        !state ||
        state.next !== version ||
        state.slot !== Saves.active() ||
        state.day !== s.day ||
        state.seed !== s.seed ||
        !resumable.includes(state.screen) ||
        !Object.hasOwn(views, state.screen) ||
        (state.screen.startsWith('x') && !s.empire)
      )
        return
      if (Number.isInteger(state.item) && state.item >= 0 && state.item < goods.length) item = state.item
      if (Number.isInteger(state.qty) && state.qty > 0 && state.qty <= 9999) qty = state.qty
      if (Number.isInteger(state.target) && ports[state.target] && state.target !== s.port)
        target = state.target
      if (['trade', 'safe', 'raid'].includes(state.mode)) mode = state.mode
      draw(state.screen)
    } catch {
      // The game itself has already restored the voyage.
    }
  }

  let checking = false,
    queued = false,
    installing = false,
    warned = false,
    timer,
    last = 0
  function install(next) {
    const url = new URL(location.href)
    // A stale CDN response must not launch another automatic navigation.
    if (
      url.searchParams.get(tag) === next ||
      document.hidden ||
      tutorial.practising ||
      pending ||
      file.files.length ||
      ['reset', 'slotconfirm'].includes(screen) ||
      document.querySelector('#whats-new') ||
      panel.querySelector('input:not([type]):focus, input[type=text]:focus, select:focus') ||
      [...panel.querySelectorAll('input:not([type]), input[type=text]')].some(
        (input) => input.value !== input.defaultValue
      )
    )
      return
    try {
      // Never write over an unreadable save, a newer tab or a practice run.
      // Game actions save synchronously. Compare after the click has completed.
      const loaded = Saves.load()
      if (
        !saved ||
        activeCorrupt ||
        Number(localStorage.getItem('caribbean-trader-slot')) !== Saves.active() ||
        (!(loaded.empty && isBlankStart()) &&
          !(loaded.ok && JSON.stringify(loaded.state) === JSON.stringify(s)))
      )
        throw Error('No matching local save')
      remember(next)
      url.searchParams.set(tag, next)
      location.replace(url.href)
      installing = true
    } catch {
      if (!warned)
        note('Update waiting. Download a backup before reloading if your voyage cannot be saved.')
      warned = true
    }
  }

  async function check() {
    clearTimeout(timer)
    timer = null
    if (document.hidden || installing) return
    if (checking) {
      queued = true
      return
    }
    checking = true
    last = Date.now()
    const controller = new AbortController()
    const timeout = setTimeout(() => controller.abort(), 5000)
    try {
      const options = {
        cache: 'no-store',
        signal: controller.signal,
        mode: 'same-origin',
        redirect: 'error',
      }
      const response = await fetch('version.json?t=' + last, options)
      if (!response.ok) return
      const { version: next } = await response.json()
      if (!newer(next, version)) return
      // During a rollout different CDN edges can see the manifest and the
      // game at different times. Wait for the actual page before leaving.
      const candidate = new URL(location.href)
      if (candidate.searchParams.get(tag) === next) return
      candidate.searchParams.set(tag, next)
      const page = await fetch(candidate, options)
      if (page.ok && (await page.text()).includes('src="updates.js?v=' + next + '"')) install(next)
    } catch {
      // A lost connection or incomplete deployment must not interrupt play.
    } finally {
      clearTimeout(timeout)
      checking = false
      if (queued) clicked()
      queued = false
    }
  }
  function clicked() {
    if (installing || timer) return
    // Collapse a burst of taps into one check, without polling in the background.
    timer = setTimeout(check, Math.max(0, 1500 - (Date.now() - last)))
  }

  function init() {
    const url = new URL(location.href)
    const arrived = url.searchParams.get(tag) === version
    if (arrived && hosted()) {
      resume()
      url.searchParams.delete(tag)
      history.replaceState(history.state, '', url.href)
    }
    let seen = null
    try {
      seen = localStorage.getItem(seenKey)
    } catch {}
    if (arrived || (seen !== version && (seen || [0, 1, 2].some((i) => Saves.load(i).ok)))) show()
    else if (!seen) markSeen()
    if (!hosted()) return
    window.addEventListener('pageshow', check)
    window.addEventListener('focus', check)
    document.addEventListener('visibilitychange', check)
    document.addEventListener('click', clicked)
  }
  return { init, show, version, newer }
})()
if (typeof module !== 'undefined') module.exports = Updates
