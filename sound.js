// Small procedural foley library. All times are on the audio clock and all
// variation is local to the mix. Never consume the campaign's seeded RNG.
const audioFX = (() => {
  let ctx,
    master,
    noise,
    ambience,
    fx,
    room = '',
    timer
  let enabled = true,
    audible = false,
    level = 62,
    atmos = 38
  const voices = new Set()
  const vary = (a, b) => a + Math.random() * (b - a)
  const bounded = (n, fallback) => (Number.isFinite(n) && n >= 0 && n <= 100 ? n : fallback)
  try {
    enabled = localStorage.getItem('caribbean-effects') !== 'off'
    level = bounded(Number(localStorage.getItem('caribbean-fx') ?? 62), 62)
    atmos = bounded(Number(localStorage.getItem('caribbean-ambience') ?? 38), 38)
  } catch {}
  function unlock() {
    if (ctx || !window.AudioContext) return
    const c = new AudioContext()
    master = c.createDynamicsCompressor()
    master.threshold.value = -14
    master.ratio.value = 5
    master.attack.value = 0.004
    master.release.value = 0.24
    master.connect(c.destination)
    fx = c.createGain()
    ambience = c.createGain()
    fx.connect(master)
    ambience.connect(master)
    // Reuse one noise buffer. Random offsets and different resonances give
    // successive creaks, waves and impacts different textures.
    noise = c.createBuffer(1, c.sampleRate * 2, c.sampleRate)
    const samples = noise.getChannelData(0)
    for (let i = 0; i < samples.length; i++) samples[i] = vary(-1, 1)
    ctx = c
  }
  function stop(bus, fade = false) {
    for (const v of voices)
      if (v.bus === bus) {
        const now = ctx.currentTime
        // Let surf and room tone die away when the scene changes.
        if (fade && v.start < now) {
          v.env.gain.cancelScheduledValues(now)
          v.env.gain.setTargetAtTime(0, now, 0.027)
          v.src.stop(now + 0.14)
        } else v.src.stop()
        voices.delete(v)
      }
  }
  // A resonant component or a filtered noise component with an attack,
  // a changing pitch/colour, a decay and a position across the stereo field.
  function voice(freq, end, time, gain, delay = 0, kind = 'sine', pan = 0, rise = 0.004, bed = false) {
    if (!ctx || !enabled || !audible || document.hidden || !(bed ? atmos : level) || voices.size >= 64)
      return
    const start = ctx.currentTime + 0.003 + delay
    const wash = kind === 'noise'
    const bus = bed ? ambience : fx
    const src = wash ? ctx.createBufferSource() : ctx.createOscillator()
    const env = ctx.createGain()
    let pitch
    if (wash) {
      src.buffer = noise
      src.loop = true
      const band = ctx.createBiquadFilter()
      band.type = 'bandpass'
      band.Q.value = 0.82
      pitch = band.frequency
      src.connect(band).connect(env)
    } else {
      src.type = kind
      pitch = src.frequency
      src.connect(env)
    }
    pitch.setValueAtTime(freq, start)
    pitch.exponentialRampToValueAtTime(end, start + time * 0.85)
    env.gain.setValueAtTime(0, start)
    env.gain.linearRampToValueAtTime(gain, start + rise)
    env.gain.exponentialRampToValueAtTime(0.00005, start + time)
    if (pan && ctx.createStereoPanner) {
      const stereo = ctx.createStereoPanner()
      stereo.pan.value = pan
      env.connect(stereo).connect(bus)
    } else env.connect(bus)
    const record = { src, bus, env, start }
    voices.add(record)
    src.onended = () => voices.delete(record)
    if (wash) src.start(start, vary(0, 1.95))
    else src.start(start)
    src.stop(start + time + 0.01)
  }
  const air = (f, end, t, amp, d = 0, pan = 0, rise = 0.005, bed = false) =>
    voice(f, end, t, amp, d, 'noise', pan, rise, bed)
  function wood(f = 460, d = 0, amp = 0.13, pan = 0) {
    f *= vary(0.94, 1.06)
    voice(f, f * 0.68, 0.082, amp, d, 'sine', pan, 0.002)
    voice(f * 2.34, f * 2, 0.047, amp * 0.36, d, 'sine', pan, 0.001)
    air(1550, 490, 0.06, amp * 0.82, d, pan, 0.001)
  }
  function metal(f, d = 0, amp = 0.082, len = 0.45, pan = 0) {
    for (const [h, v] of [
      [1, 1],
      [2.67, 0.34],
      [4.12, 0.13],
    ])
      voice(f * h, f * h * 0.998, len / Math.sqrt(h), amp * v, d, 'sine', pan, 0.002)
  }
  function swell() {
    if (!room) return
    const [place, w] = room.split('/')
    const wet = +w >= 3,
      storm = +w === 4
    const pan = vary(-0.5, 0.5)
    if (place === 'inn') {
      // A low room murmur, a glass on the table, an occasional answering clink.
      air(315, 560, 5.4, 0.1, 0, pan, 1.55, true)
      if (Math.random() < 0.32) {
        voice(880, 879, 0.4, 0.035, 1.1, 'sine', pan, 0.003, true)
        voice(1230, 1229, 0.25, 0.028, 1.19, 'sine', pan, 0.003, true)
      }
    } else if (place === 'cave') {
      air(132, 87, 7, 0.18, 0, pan, 2, true)
      if (Math.random() < 0.58)
        for (const [d, a] of [
          [0, 0.035],
          [0.19, 0.013],
          [0.38, 0.005],
        ])
          voice(590, 1160, 0.17, a, 1 + d, 'sine', pan, 0.014, true)
    } else {
      air(210, 540, 5.7, wet ? 0.23 : 0.155, 0, pan, 1.3, true)
      air(1250, 470, 4.9, wet ? 0.085 : 0.048, 0.83, -pan, 1.1, true)
      if (wet) {
        air(4600, 3200, 6.3, storm ? 0.078 : 0.05, 0, 0, 1.6, true)
        air(580, 225, 6, 0.14, 0.4, -pan, 1.4, true)
        if (storm && Math.random() < 0.25) air(104, 48, 3.2, 0.65, 0.8, pan, 0.13, true)
      } else if (place !== 'battle' && Math.random() < 0.26) {
        // Distant gull, with a short drop at the end of the call.
        for (const d of [1.3, 1.74]) voice(1190, 664, 0.43, 0.021, d, 'triangle', pan, 0.11, true)
      }
    }
    timer = setTimeout(swell, vary(2200, 2960))
  }
  let location = 'pier',
    weather = 0
  // A double heartbeat shares the ambience bus, separate from impact effects.
  // Keep a single clock across redraws so tapping faster cannot stack pulses.
  let pressure = 0,
    pulseTimer,
    pulseRate = 0
  function pulse() {
    if (!pulseRate) return
    const fast = pulseRate === 2
    const strength = fast ? 0.35 : 0.21
    voice(109, 49, 0.29, strength, 0, 'sine', 0, 0.012, true)
    voice(128, 71, 0.22, strength * 0.62, 0.16, 'sine', 0, 0.01, true)
    pulseTimer = setTimeout(pulse, fast ? 610 : 890)
  }
  function scene(on, where, w, danger = pressure) {
    pressure = danger
    audible = on
    location = where
    weather = w
    const active = enabled && audible && !document.hidden
    if (active && (level || atmos)) {
      try {
        unlock()
      } catch {
        return
      }
    }
    if (!ctx) return
    if (active && (ctx.state === 'suspended' || ctx.state === 'interrupted'))
      ctx.resume().catch(() => {})
    fx.gain.value = active ? level / 100 : 0
    ambience.gain.value = active ? atmos / 100 : 0
    if (!active || !level) stop(fx)
    const next = active && atmos ? where + '/' + w + '/' + pressure : ''
    if (room !== next) {
      clearTimeout(timer)
      stop(ambience, !!next)
      room = next
      clearTimeout(pulseTimer)
      pulseRate = room ? pressure : 0
      if (room) {
        swell()
        pulse()
      }
    }
    if (!active && ctx.state === 'running') ctx.suspend().catch(() => {})
  }
  function salvo(enemy, delay, kind, count = 1) {
    if (!ctx || !enabled || !audible || !level) return
    music.duck()
    const pan = enemy ? 0.44 : -0.44
    if (kind === 'kraken') {
      voice(184, 39, 1.05, 0.29, delay, 'triangle', pan, 0.095)
      voice(113, 32, 1.15, 0.23, delay + 0.05, 'sine', pan, 0.14)
      air(580, 120, 0.8, 0.59, delay, pan, 0.09)
      air(270, 1850, 0.91, 0.63, delay + 0.23, -pan, 0.051)
    } else {
      const heavy = kind === 'surge'
      for (let i = 0; i < count; i++) {
        const t = delay + i * 0.055,
          vol = (i ? 0.45 : 1) * (heavy ? 1.18 : 1)
        voice(vary(123, 147), 38, 0.56, 0.34 * vol, t, 'triangle', pan)
        air(470, 78, 0.69, 0.96 * vol, t, pan)
        air(2400, 300, 0.18, 0.31 * vol, t, pan)
      }
      if (kind === 'chain')
        for (let i = 0; i < 3; i++) metal(1140 + i * 250, delay + 0.08 + i * 0.045, 0.059, 0.22)
      if (kind === 'grape') for (let i = 0; i < 6; i++) wood(680, delay + 0.22 + i * 0.028, 0.12, -pan)
      if (heavy) air(195, 52, 0.89, 0.86, delay + 0.1, pan)
    }
    wood(184, delay + 0.24, 0.3, -pan)
    air(2400, 520, 0.39, 0.25, delay + 0.26, -pan)
  }
  let last = -1
  function cue(id, arg) {
    if (!ctx || !enabled || !audible || !level || document.hidden) return
    switch (id) {
      case 'buy':
      case 'food':
      case 'hire':
      case 'deposit':
      case 'withdraw':
      case 'mappiece':
      case 'bank':
        wood(260, 0, 0.174)
        metal(1380, 0.025)
        metal(1050, 0.095)
        break
      case 'sell':
      case 'consign':
      case 'unload':
      case 'sellship':
      case 'work':
      case 'fence':
      case 'collectcargo':
        for (let i = 0; i < 4; i++)
          metal([830, 1245, 1660, 2090][i], i * 0.06, 0.092, 0.35, vary(-0.3, 0.3))
        break
      case 'claim':
      case 'nextbrief':
      case 'explore':
      case 'complete':
      case 'victory':
      case 'settle':
      case 'found':
        music.duck()
        for (const [i, n] of [392, 493.88, 587.33, 784].entries()) {
          metal(n, 0.11 * i, 0.092, 0.86)
          voice(n / 2, n / 2, 0.53, 0.1, i * 0.11, 'triangle')
        }
        break
      case 'defeat':
        voice(196, 98, 1, 0.16, 0, 'triangle')
        air(250, 98, 1.5, 0.3)
        break
      case 'sail':
      case 'visit':
      case 'departcove':
        air(220, 1350, 1.34, 0.39, 0, -0.22, 0.23)
        air(1750, 430, 0.83, 0.23, 0.43, 0.33, 0.16)
        wood(184, 0.03, 0.2)
        voice(182, 330, 0.4, 0.074, 0.14, 'triangle')
        if (arg >= 3) air(4800, 1200, 1.55, 0.14, 0, 0, 0.13)
        if (arg === 4) air(90, 43, 1.45, 0.75, 0.17, 0.1, 0.06)
        break
      case 'shore':
        metal(587, 0, 0.092, 0.99, -0.2)
        metal(440, 0.23, 0.062, 1, 0.14)
        break
      case 'repair':
      case 'patch':
      case 'fit':
      case 'build':
      case 'cannons':
      case 'ship':
      case 'make':
        wood(220, 0, 0.25)
        wood(270, 0.14, 0.22)
        metal(885, 0.144, 0.041, 0.35)
        break
      case 'map':
      case 'brief':
      case 'log':
      case 'chart':
      case 'quests':
      case 'treasure':
      case 'assemble':
      case 'survey':
      case 'planner':
        air(750, 3250, 0.32, 0.24, 0, -0.3, 0.055)
        air(2200, 580, 0.26, 0.26, 0.074, 0.25, 0.063)
        break
      case 'brace':
      case 'ammo':
      case 'board':
        wood(245, 0, 0.19)
        metal(515, 0.025, 0.065, 0.42)
        wood(347, 0.075, 0.1)
        break
      case 'drink':
      case 'feast':
      case 'host':
      case 'sip':
        metal(880, 0, 0.079)
        metal(1320, 0.085, 0.063)
        break
      case 'dice':
      case 'raise':
      case 'doubt':
        for (let i = 0; i < 6; i++) wood(vary(500, 950), i * 0.041, 0.138 - i * 0.014, vary(-0.35, 0.35))
        break
      case 'dart':
        air(630, 2200, 0.12, 0.11)
        wood(182, 0.095, 0.24)
        break
      case 'place':
      case 'unpack':
      case 'storepiece':
        wood(205, 0, 0.19)
        wood(430, 0.048, 0.071)
        break
      case 'close':
      case 'back':
      case 'release':
        wood(324, 0, 0.188)
        break
      case 'turn':
      case 'audio':
      case 'effects':
        break
      default:
        if (ctx.currentTime - last < 0.046) return
        last = ctx.currentTime
        wood(558, 0, 0.255)
    }
  }
  return {
    scene,
    cue,
    salvo,
    get enabled() {
      return enabled
    },
    get level() {
      return level
    },
    get atmos() {
      return atmos
    },
    toggle() {
      enabled = !enabled
      scene(audible, location, weather)
    },
    adjust(id, n) {
      if (id === 'fx') level = bounded(n, level)
      if (id === 'ambience') atmos = bounded(n, atmos)
      scene(audible, location, weather)
    },
    save() {
      localStorage.setItem('caribbean-effects', enabled ? 'on' : 'off')
      localStorage.setItem('caribbean-fx', level)
      localStorage.setItem('caribbean-ambience', atmos)
    },
  }
})()
