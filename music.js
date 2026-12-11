// Music is self-contained in the portable build. Play only after user input.
const music = (() => {
  const harbour = document.querySelector('#harbour-track')
  const battle = document.querySelector('#battle-track')
  const tracks = [harbour, battle]
  let volume = 32
  let effects = true
  let started = false
  let current = harbour
  let enabled = true
  let fade

  try {
    const stored = localStorage.getItem('caribbean-music')
    if (stored !== null && Number.isFinite(+stored)) volume = Math.min(100, Math.max(0, +stored))
    effects = localStorage.getItem('caribbean-effects') !== 'off'
  } catch {
    // Settings still work for the current session without browser storage.
  }

  function update() {
    cancelAnimationFrame(fade)
    if (!started || !enabled || !volume || document.hidden) {
      for (const track of tracks) {
        track.pause()
        track.volume = 0
      }
      return
    }
    if (current.paused) {
      const track = current
      track.volume = 0
      if (track === battle) track.currentTime = 0
      track.play().catch((error) => {
        if (error.name !== 'AbortError' && current === track && enabled && volume) {
          note('Music could not start. Check your browser’s audio settings.')
        }
      })
    }
    const before = tracks.map((t) => t.volume)
    const start = performance.now()
    function mix(now) {
      const fraction = Math.min(1, Math.max(0, (now - start) / 550))
      tracks.forEach((t, i) => {
        const to = current === t ? volume / 100 : 0
        t.volume = before[i] + (to - before[i]) * fraction
        if (fraction === 1 && t !== current) t.pause()
      })
      if (fraction < 1) fade = requestAnimationFrame(mix)
    }
    fade = requestAnimationFrame(mix)
  }

  document.addEventListener('visibilitychange', update)
  return {
    get volume() {
      return volume
    },
    get effects() {
      return effects
    },
    setVolume(n) {
      volume = n
      update()
    },
    toggleEffects() {
      effects = !effects
    },
    sync(inBattle, unmuted) {
      const track = inBattle ? battle : harbour
      const changed = !started || current !== track || enabled !== unmuted || track.paused
      started = true
      current = track
      enabled = unmuted
      if (changed) update()
    },
    save() {
      localStorage.setItem('caribbean-music', String(volume))
      localStorage.setItem('caribbean-effects', effects ? 'on' : 'off')
    },
  }
})()
