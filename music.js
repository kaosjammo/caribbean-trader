// Music is decoded only when the player reaches a scene or selects a song.
const music = (() => {
  const tracks = [...document.querySelectorAll('audio')]
  const byId = (id) => document.getElementById(id + '-track')
  const ports = ['harbour', 'havana', 'nassau', 'santo', 'sanjuan', 'willemstad', 'cartagena']
  // Preserve all eight saved song selections. The four retired recordings
  // map to fresh performances in their old slots.
  const set = ['sailor', 'quay', 'oars', 'lurrighan', 'corks']
  const lists = [[], [set[0]], [set[1]], set.slice(0, 2), [set[2]], [set[3]], [set[4]], set]
  const labels = lists.map((list, i) =>
    i === 0
      ? 'Island themes'
      : i === 3
        ? 'Tavern pair'
        : i === 7
          ? 'All five tunes'
          : byId(list[0]).dataset.title
  )
  let dramatic = null,
    pressure = 0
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
    blocked = false,
    autoRetry = false,
    autoTried = false,
    speakerRetry = false,
    speakerTried = false,
    prompted = false,
    fade,
    target = 0,
    duckTimer,
    duck = 1
  let scene = 'harbour',
    environment = 'pier',
    sky = 0
  let preview = null
  function chosen() {
    if (preview) return preview
    if (dramatic) return byId(dramatic)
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
  function resetRetry() {
    autoRetry = false
    autoTried = false
    speakerRetry = false
    speakerTried = false
    prompted = false
  }
  function play(track) {
    cancelStart()
    blocked = false
    autoRetry = false
    speakerRetry = false
    const request = { position: track.currentTime }
    pending = request
    function attempt(retry) {
      request.timer = setTimeout(() => {
        if (pending !== request) return
        if (track.currentTime !== request.position || track.ended || document.hidden) {
          cancelStart()
          return
        }
        // Let an active remote HTTP download finish instead of aborting it and
        // retrying outside a user gesture. Local blob/file stalls still retry.
        if (
          !window.Portable &&
          /^https?:/i.test(track.currentSrc || track.src) &&
          track.networkState === HTMLMediaElement.NETWORK_LOADING &&
          track.readyState < HTMLMediaElement.HAVE_FUTURE_DATA
        ) {
          request.timer = setTimeout(() => {
            if (pending !== request) return
            if (track.currentTime !== request.position || track.ended || document.hidden) {
              cancelStart()
              return
            }
            if (!track.paused && track.networkState === HTMLMediaElement.NETWORK_LOADING) {
              request.timer = null
              return
            }
            cancelStart()
            blocked = true
          }, 6000)
          return
        }
        if (!retry) {
          cancelStart()
          blocked = true
          note('Music could not start. Check your browser’s audio settings.')
          return
        }
        track.load()
        request.position = 0
        attempt(false)
      }, 1800)
      track
        .play()
        .then(() => {
          if (pending !== request) return
          blocked = false
          resetRetry()
          if (!request.timer) pending = null
        })
        .catch((error) => {
          if (pending !== request || error.name === 'AbortError') return
          cancelStart()
          blocked = true
          if (error.name === 'NotAllowedError') {
            if (!autoTried) autoRetry = true
            if (!speakerTried) speakerRetry = true
            if (!prompted) {
              prompted = true
              note('Tap the speaker to enable audio.')
            }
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
    if (change) {
      cancelStart()
      resetRetry()
    }
    if (!started || !enabled || !volume || document.hidden) {
      cancelStart()
      blocked = false
      resetRetry()
      cancelAnimationFrame(fade)
      for (const track of tracks) {
        track.pause()
        track.volume = 0
      }
      return
    }
    const level = (volume / 100) * duck
    if (!force && !change && !blocked && !current.paused && level === target) return
    cancelAnimationFrame(fade)
    target = level
    if (current.paused || current.ended || blocked) {
      const track = current
      window.Portable?.load(track)
      track.volume = 0
      if (change && dramatic) track.currentTime = 0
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
  for (const id of set) {
    const song = byId(id)
    song.addEventListener('ended', () => {
      if (current !== song) return
      if (preview) {
        update(true)
        return
      }
      tune = (tune + 1) % lists[selection].length
      update(true)
    })
  }
  function resume() {
    audioFX.scene(enabled && !document.hidden, environment, sky, pressure)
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
    get started() {
      return started
    },
    get blocked() {
      return blocked
    },
    get needsWake() {
      return !started || autoRetry
    },
    consumeWake() {
      if (autoRetry) {
        autoRetry = false
        autoTried = true
      }
    },
    consumeSpeakerRetry() {
      if (!speakerRetry) return false
      speakerRetry = false
      speakerTried = true
      autoRetry = false
      autoTried = true
      return true
    },
    get preview() {
      return preview
    },
    listen(i) {
      if (!tracks[i]) return
      preview = preview === tracks[i] ? null : tracks[i]
    },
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
      if (!started || !volume || !enabled || blocked) return
      duck = 0.68
      update()
      clearTimeout(duckTimer)
      duckTimer = setTimeout(() => {
        duck = 1
        if (!blocked) update()
      }, 580)
    },
    sync(s, view, unmuted, forecast, plan) {
      if (view !== 'credits') preview = null
      started = true
      enabled = unmuted
      const trip = plan || s.battle?.trip || s.report?.trip
      const exploring = ['survey', 'treasure', 'incident'].includes(view)
      ;[dramatic, pressure] = dramaticScore(s, view, plan, Trader.F)
      scene = exploring ? 'explore' : s.home?.away ? 'hideaway' : ports[s.port]
      environment =
        view === 'crossing'
          ? 'sea'
          : s.battle
            ? 'battle'
            : ['tavern', 'songbook', 'salon', 'match', 'companynight', 'review'].includes(view)
              ? 'inn'
              : exploring
                ? 'cave'
                : s.home?.away
                  ? 'cove'
                  : 'pier'
      sky = trip?.w ?? forecast
      audioFX.scene(unmuted && !document.hidden, environment, sky, pressure)
      update()
    },
    save() {
      localStorage.setItem('caribbean-songs', selection)
      localStorage.setItem('caribbean-music', volume)
      audioFX.save()
    },
  }
})()
