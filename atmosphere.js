// A single, non-interactive layer behind the active scene. All movement uses
// elapsed time and fixed phases, never the captain's saved random stream.
const Atmosphere = (() => {
  const still = matchMedia('(prefers-reduced-motion: reduce)')
  let release
  function clear() {
    release?.()
    release = null
  }

  function mount(stage, weather) {
    clear()
    if (!stage) return
    const shore = stage.matches('.scene,.landfall')
    const lights = stage.matches('.cartagena,.havana,.santo')
    const wet = weather >= 3
    const wind = [0.25, 1, -0.8, 1, 1.7][weather]
    stage.dataset.sky = weather
    const canvas = document.createElement('canvas')
    canvas.className = 'sea-air'
    canvas.setAttribute('aria-hidden', 'true')
    stage.prepend(canvas)
    const c = canvas.getContext('2d')
    if (!c) return canvas.remove()
    let w,
      h,
      left,
      top,
      width,
      height,
      frame,
      last = -Infinity
    const departing = stage.matches('.underway')
    const started = performance.now()
    const tau = 2 * Math.PI
    const wrap = (n) => n - Math.floor(n)
    function size() {
      w = stage.clientWidth
      h = stage.clientHeight
      // Align reflections and lamps to the painted quay through cover crops.
      const ratio = 1672 / 941
      width = Math.max(w, h * ratio)
      height = width / ratio
      const pos = getComputedStyle(stage).backgroundPosition.split(',').at(-1).trim().split(' ')
      left = (w - width) * (parseFloat(pos[0]) / 100 || 0.5)
      top = (h - height) * (parseFloat(pos[1]) / 100 || 0.5)
      const scale = Math.min(devicePixelRatio, 1.5, 1300 / Math.max(w, h, 1))
      canvas.width = Math.round(w * scale)
      canvas.height = Math.round(h * scale)
      c.setTransform(scale, 0, 0, scale, 0, 0)
      last = -Infinity
    }
    function glints(t) {
      c.fillStyle = wet ? '#b8def3' : lights ? '#ffc265' : '#fff5cf'
      for (let i = 0; i < 155; i++) {
        const phase = t * (1.3 + (i % 5) * 0.23) + i * 19
        const shine = Math.sin(phase)
        if (shine < 0.25) continue
        const x = wrap(i * 0.618 + 0.008 * Math.sin(phase * 0.5))
        const y = wrap(i * 0.391)
        const u = shore ? left + x * width * 0.56 : x * w
        const v = shore ? top + height * (0.745 + y * 0.23) : h * (0.26 + y * 0.69)
        if (departing && wet && y < 0.89) continue
        if (shore && ((x > 0.72 && y > 0.34) || x > 0.94)) continue
        if (u < 0 || u > w || v > h) continue
        c.globalAlpha = (shine - 0.25) * (wet ? 0.32 : 0.78)
        c.fillRect(u, v, (2 + 8 * y) * shine, 0.55 + y * 0.75)
      }
      c.globalAlpha = 1
      if (!shore || !lights) return
      for (const [x, y] of [
        [0.748, 0.555],
        [0.815, 0.56],
        [0.974, 0.487],
        [0.636, 0.53],
        [0.57, 0.544],
        [0.921, 0.327],
      ]) {
        const u = left + x * width,
          v = top + y * height
        const radius = width * (0.011 + 0.0016 * Math.sin(t * 4 + x * 60))
        const glow = c.createRadialGradient(u, v, 0, u, v, radius)
        glow.addColorStop(0, '#fff4b3')
        glow.addColorStop(0.15, '#ffab2cba')
        glow.addColorStop(1, '#ff650000')
        c.fillStyle = glow
        c.fillRect(u - radius, v - radius, radius * 2, radius * 2)
      }
    }

    function breeze(t) {
      c.strokeStyle = '#fff8d64d'
      c.lineWidth = 1.4
      for (let i = 0; i < 4; i++) {
        const phase = wrap(t * 0.2 + i * 0.39)
        const x = (wind > 0 ? phase : 1 - phase) * (w + 300) - 150
        const y = h * (0.13 + i * 0.049)
        c.beginPath()
        c.moveTo(x - 55, y)
        c.bezierCurveTo(x - 22, y - 14, x + 8, y + 6, x + 48, y - 5)
        c.stroke()
      }
    }
    function flock(t) {
      const direction = wind < 0 ? -1 : 1
      const progress = wrap(0.62 + t * (0.024 + Math.abs(wind) * 0.022))
      const centre = (direction === 1 ? progress : 1 - progress) * (w + 240) - 120
      c.lineCap = 'round'
      for (let i = 0; i < 5; i++) {
        const span = (6 + i * 1.3) * Math.min(1.3, w / 440 + 0.25)
        const x = centre + (i - 2) * 30 * direction
        const y = h * (0.184 + 0.028 * Math.sin(t * 0.72 + i * 1.8)) + (i % 2) * 14
        const flap = Math.sin(6 * t + i) * 0.46 - 0.25
        c.beginPath()
        for (const side of [-1, 1]) {
          c.moveTo(x, y)
          c.quadraticCurveTo(x + side * span * 0.52, y - span * 0.58, x + side * span, y + span * flap)
        }
        c.lineWidth = 2.6
        c.strokeStyle = '#163041bc'
        c.stroke()
        c.lineWidth = 1.2
        c.strokeStyle = '#fff7e0'
        c.stroke()
      }
    }

    function rain(t) {
      const storm = weather === 4
      const count = Math.min(storm ? 360 : 190, Math.ceil((w * h) / (storm ? 1250 : 2600)))
      c.strokeStyle = storm ? '#deefff88' : '#e2f2ff75'
      c.lineWidth = 1
      c.beginPath()
      for (let i = 0; i < count; i++) {
        const speed = 1 + wrap(i * 0.4142) * 0.7
        const x = wrap(i * 0.754877666 + (t * wind * speed * 114) / (w + 32)) * (w + 32) - 16
        const y = wrap(i * 0.569840296 + (t * speed * 460) / (h + 40)) * (h + 40) - 28
        c.moveTo(x, y)
        c.lineTo(x + wind * speed * 3, y + speed * 12)
      }
      c.stroke()
      // Soft sheet lightning behind the clouds, no hard flash.
      const glow = Math.sin(Math.PI * wrap(t / 9 + 0.46)) ** 90
      if (storm && glow > 0.005) {
        const sky = c.createRadialGradient(0.67 * w, 0, 0, 0.67 * w, 0, h * 0.8)
        sky.addColorStop(0, 'rgba(210,227,255,' + glow * 0.42 + ')')
        sky.addColorStop(1, '#bfd7ff00')
        c.fillStyle = sky
        c.fillRect(0, 0, w, h)
      }
    }
    // A pair of swells with different wavelengths gives the bow a moving
    // waterline. The nearest wave breaks into spray in rough weather.
    function swells(t) {
      const roughness = [0.014, 0.02, 0.028, 0.035, 0.05][weather]
      const speed = [1.15, 1.55, 0.84, 1.3, 1.6][weather]
      for (let j = 0; j < 2; j++) {
        const base = h * (0.93 + j * 0.055)
        c.beginPath()
        for (let x = -4; x < w + 5; x += 4) {
          const phase = tau * ((x / w) * (2.55 + j * 0.5) + t * speed * 0.85 + j * 0.6)
          const y =
            base +
            roughness *
              h *
              (Math.sin(phase) + 0.42 * Math.sin(phase * 2.4 + t) + 0.12 * Math.sin(phase * 6.3))
          c.lineTo(x, y)
          if (j === 0 && wet && Math.sin(phase) < -0.81) {
            const age = wrap(t * 2 + x * 0.7)
            c.fillStyle = 'rgba(226,248,255,' + (1 - age) * 0.85 + ')'
            c.fillRect(x + age * 18, y - 4 - age * (1 - age) * h * 0.25, 1.7, 1.7)
          }
        }
        c.lineWidth = j ? 1 : 2
        c.strokeStyle = j ? '#b0edf89e' : '#e6fbffbb'
        c.stroke()
        c.lineTo(w, h)
        c.lineTo(0, h)
        c.fillStyle = j ? '#052637c9' : '#0b536795'
        c.fill()
      }
    }
    function paint(now) {
      if (!stage.isConnected) return clear()
      frame = requestAnimationFrame(paint)
      if (now - last < 40 || !w || !h) return
      last = now
      const t = (departing ? now - started : now) / 1000
      c.clearRect(0, 0, w, h)
      glints(t)
      if (wet) rain(t)
      else {
        if (weather === 1 || weather === 2) breeze(t)
        if (shore || departing) flock(t)
      }
      if (departing) swells(t)
    }
    const observer = new ResizeObserver(size)
    function resume() {
      cancelAnimationFrame(frame)
      observer.disconnect()
      canvas.hidden = still.matches || document.hidden
      if (canvas.hidden) {
        canvas.width = canvas.height = 0
        return
      }
      observer.observe(stage)
      size()
      frame = requestAnimationFrame(paint)
    }
    still.addEventListener('change', resume)
    document.addEventListener('visibilitychange', resume)
    release = () => {
      cancelAnimationFrame(frame)
      observer.disconnect()
      still.removeEventListener('change', resume)
      document.removeEventListener('visibilitychange', resume)
      canvas.remove()
    }
    resume()
  }
  return { mount, clear }
})()
