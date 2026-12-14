// Music is decoded only when the player reaches a scene or selects a song.
const music = (() => {
  const tracks = [...document.querySelectorAll('audio')]
  const byId = (id) => document.getElementById(id + '-track')
  const ports = ['harbour', 'havana', 'nassau', 'santo', 'sanjuan', 'willemstad', 'cartagena']
  const vocals = ['drunken', 'wellerman', 'joe', 'lurrighan', 'shenandoah']
  // Keep values 0–3 from older versions, including the original two-song rotation.
  const lists = [
    [],
    ['drunken'],
    ['wellerman'],
    vocals.slice(0, 2),
    ['joe'],
    ['lurrighan'],
    ['shenandoah'],
    vocals,
  ]
  const labels = [
    'Island themes',
    'Drunken Sailor',
    'Wellerman',
    'Original pair',
    'Haul Away, Joe',
    'Leis a Lurrighan',
    'Shenandoah',
    'All five songs',
  ]
  function pref(key, fallback, max = 100) {
    try {
      const n = Number(localStorage.getItem('caribbean-' + key) ?? fallback)
      if (Number.isInteger(n) && n >= 0 && n <= max) return n
    } catch {}
    return fallback
  }
  let selection = pref('songs', 0, lists.length - 1),
    tune = 0,
    volume = pref('music', 32)
  let current,
    enabled = false,
    started = false,
    fade,
    target = 0,
    duckTimer,
    duck = 1
  let scene = 'harbour',
    environment = 'pier',
    sky = 0
  function chosen() {
    if (scene === 'battle' || scene === 'kraken') return byId(scene)
    return byId(lists[selection][tune] || scene)
  }
  function caption() {
    for (const label of document.querySelectorAll('[data-now-playing]')) {
      label.textContent = (!enabled || !volume ? 'Music off' : 'Playing') + ' · ' + current.dataset.title
      const credit = label.parentElement.querySelector('[data-artist]')
      if (credit) credit.textContent = current.dataset.artist || 'Caribbean Trader original score'
    }
  }
  // Some mobile decoders leave a newly selected local file at time zero
  // even though play() has not failed. Allow one restart after the fade.
  let pending
  function cancelStart() {
    clearTimeout(pending?.timer)
    pending = null
  }
  function play(track) {
    cancelStart()
    const request = { position: track.currentTime }
    pending = request
    function attempt(retry) {
      request.timer = setTimeout(() => {
        if (pending !== request) return
        if (track.currentTime !== request.position || track.ended || document.hidden) {
          cancelStart()
          return
        }
        if (!retry) {
          cancelStart()
          note('Music could not start. Check your browser’s audio settings.')
          return
        }
        track.load()
        request.position = 0
        attempt(false)
      }, 1800)
      track.play().catch((error) => {
        if (pending !== request || error.name === 'AbortError') return
        if (error.name === 'NotAllowedError') {
          cancelStart()
          note('Tap the speaker to enable audio.')
        }
      })
    }
    attempt(true)
  }
  function update(force = false) {
    const next = chosen()
    const change = current !== next
    current = next
    caption()
    if (change) cancelStart()
    if (!started || !enabled || !volume || document.hidden) {
      cancelStart()
      cancelAnimationFrame(fade)
      for (const track of tracks) {
        track.pause()
        track.volume = 0
      }
      return
    }
    const level = (volume / 100) * duck
    if (!force && !change && !current.paused && level === target) return
    cancelAnimationFrame(fade)
    target = level
    if (current.paused || current.ended) {
      const track = current
      window.Portable?.load(track)
      track.volume = 0
      if (change && ['battle', 'kraken'].includes(scene)) track.currentTime = 0
      if (track.ended) track.currentTime = 0
      play(track)
    }
    const active = tracks.filter((t) => t === current || !t.paused)
    const before = active.map((t) => t.volume)
    const start = performance.now()
    const duration = change ? 720 : duck < 1 ? 80 : 340
    function mix(now) {
      const part = Math.min(1, Math.max(0, (now - start) / duration))
      for (const [i, t] of active.entries()) {
        const end = t === current ? level : 0
        // Equal-power fades keep the centre of a transition from dropping out.
        t.volume = Math.sqrt(before[i] ** 2 * (1 - part) + end ** 2 * part)
        if (t !== current && part === 1) t.pause()
      }
      if (part < 1) fade = requestAnimationFrame(mix)
    }
    fade = requestAnimationFrame(mix)
  }
  for (const id of vocals) {
    const song = byId(id)
    song.addEventListener('ended', () => {
      if (current !== song) return
      tune = (tune + 1) % lists[selection].length
      update(true)
    })
  }
  function resume() {
    audioFX.scene(enabled && !document.hidden, environment, sky)
    update(true)
  }
  document.addEventListener('visibilitychange', resume)
  window.addEventListener('pagehide', () => {
    cancelStart()
    cancelAnimationFrame(fade)
    tracks.forEach((t) => t.pause())
    audioFX.scene(false, environment, sky)
  })
  window.addEventListener('pageshow', (e) => {
    if (e.persisted) resume()
  })
  return {
    get selection() {
      return selection
    },
    get labels() {
      return labels
    },
    get track() {
      return chosen()
    },
    get volume() {
      return volume
    },
    get effects() {
      return audioFX.enabled
    },
    choose(i) {
      if (!lists[i]) return
      if (selection !== i) {
        selection = i
        tune = 0
      } else if (lists[i].length > 1) tune = (tune + 1) % lists[i].length
    },
    setVolume(n) {
      volume = n
      update()
    },
    toggleEffects() {
      audioFX.toggle()
    },
    duck() {
      if (!started || !volume || !enabled) return
      duck = 0.68
      update()
      clearTimeout(duckTimer)
      duckTimer = setTimeout(() => {
        duck = 1
        update()
      }, 580)
    },
    sync(s, view, unmuted, forecast) {
      started = true
      enabled = unmuted
      const trip = s.battle?.trip || s.report?.trip
      const exploring = ['survey', 'treasure', 'incident'].includes(view)
      scene = s.battle
        ? trip.kraken
          ? 'kraken'
          : 'battle'
        : exploring
          ? 'explore'
          : s.home?.away
            ? 'hideaway'
            : ports[s.port]
      environment = s.battle
        ? 'battle'
        : view === 'crossing'
          ? 'sea'
          : ['tavern', 'songbook', 'salon', 'match', 'companynight'].includes(view)
            ? 'inn'
            : exploring
              ? 'cave'
              : s.home?.away
                ? 'cove'
                : 'pier'
      sky = trip?.w ?? forecast
      audioFX.scene(unmuted && !document.hidden, environment, sky)
      update()
    },
    save() {
      localStorage.setItem('caribbean-songs', selection)
      localStorage.setItem('caribbean-music', volume)
      audioFX.save()
    },
  }
})()
