// World coordinates are independent of the viewport and saved in the same
// units used by postcards. Only the camera and selection are temporary.
const Cove = (() => {
  const H = Trader.H
  const colours = ['#182232', '#ae2725', '#06656a', '#47347b', '#90450e', '#f0d79c']
  const motifs = ['☠', '⚓︎', '✦', '☾', '◆', '♛']
  const sheets = ['buildings', 'furnish', 'revel', 'artisan', 'portraits']
  const image = (name) => {
    const a = document.getElementById('atlas-' + name)
    window.Portable?.load(a)
    return a
  }
  const cam = { x: 600, y: 400, z: 1 }
  let selected = -1,
    scale = 1,
    dispose,
    autoFit = true
  const world = (x, y, w, h) => [cam.x + (x - w / 2) / scale, cam.y + (y - h / 2) / scale]
  function reset(initial = true) {
    selected = -1
    autoFit = initial
    Object.assign(cam, { x: 600, y: 400, z: 1 })
  }
  const clip = (n, min, max) => Math.max(min, Math.min(n, max))
  function flag(ctx, flag, x, y, w) {
    ctx.save()
    ctx.translate(x, y)
    ctx.scale(w / 100, w / 100)
    ctx.fillStyle = '#582d15'
    ctx.fillRect(-48, -44, 5, 110)
    ctx.fillStyle = colours[flag[0]]
    ctx.fillRect(-43, -40, 94, 61)
    ctx.fillStyle = colours[(flag[0] + 2) % 6]
    ctx.beginPath()
    ctx.moveTo(-43, -40)
    const shape = [
      [
        [51, 21],
        [-43, 21],
      ],
      [
        [51, -40],
        [-43, 21],
      ],
      [
        [8, -10],
        [-43, 21],
      ],
      [
        [51, -40],
        [51, -25],
        [-43, -25],
      ],
      [
        [51, 21],
        [51, 4],
        [-43, -40],
      ],
      [
        [51, -40],
        [51, 21],
        [-43, 21],
      ],
    ][flag[1]]
    for (const [a, b] of shape) ctx.lineTo(a, b)
    ctx.fill()
    ctx.fillStyle = '#fff0ad'
    ctx.strokeStyle = '#331b09'
    ctx.lineWidth = 2
    ctx.textAlign = 'center'
    ctx.font = 'bold 45px serif'
    ctx.strokeText(motifs[flag[2]], 4, 6)
    ctx.fillText(motifs[flag[2]], 4, 6)
    ctx.restore()
  }
  function tile(ctx, sheet, i, x, y, w, h = w, cols = 4) {
    const a = image(sheet)
    if (!a?.naturalWidth) return
    const cw = a.naturalWidth / cols,
      ch = a.naturalHeight / cols
    ctx.drawImage(
      a,
      (i % cols) * cw + 2,
      Math.floor(i / cols) * ch + 2,
      cw - 4,
      ch - 4,
      x - w / 2,
      y - h / 2,
      w,
      h
    )
  }
  function width(o) {
    return (
      ((o.id === 0
        ? 228
        : o.id < 8
          ? 166
          : o.id < 16
            ? 126
            : o.id === 20
              ? 85 + Math.min(s.home.vault / 90, 108)
              : [16, 19, 24, 25, 32, 40, 44].includes(o.id)
                ? 174
                : o.id >= 48
                  ? 85
                  : o.id >= 28 && o.id <= 31
                    ? 83
                    : 120) *
        o.size) /
      100
    )
  }
  function prop(ctx, o, t, mark) {
    const w = width(o),
      id = o.id
    ctx.save()
    ctx.translate(o.x, o.y)
    ctx.rotate((Math.PI * o.angle) / 12)
    ctx.scale(o.flip ? -1 : 1, 1)
    ctx.fillStyle = 'rgba(32,16,7,.26)'
    ctx.beginPath()
    ctx.ellipse(0, w * 0.34, w * 0.43, w * 0.12, 0, 0, Math.PI * 2)
    ctx.fill()
    if (id >= 70) flag(ctx, id === 70 ? s.home.flag : [2, 2, 4], 0, 0, w)
    else if (id >= 64) {
      ctx.fillStyle = '#5c330f'
      ctx.fillRect(-w * 0.59, -w * 0.59, w * 1.18, w * 1.18)
      ctx.fillStyle = '#ffc065'
      ctx.fillRect(-w * 0.54, -w * 0.54, w * 1.08, w * 1.08)
      tile(ctx, 'portraits', id - 61, 0, 0, w, w, 3)
    } else {
      tile(ctx, sheets[Math.floor(id / 16)], id % 16, 0, 0, w)
      if (id === 0) flag(ctx, s.home.flag, w * 0.12, -w * 0.54, w * 0.37)
      if ([15, 21].includes(id)) {
        const r = w * (0.47 + 0.06 * Math.sin(t * 9 + o.x) + 0.025 * Math.sin(t * 17))
        const light = ctx.createRadialGradient(0, -w * 0.18, 0, 0, -w * 0.18, r)
        light.addColorStop(0, '#fff6a6bf')
        light.addColorStop(0.44, '#ff8e1f77')
        light.addColorStop(1, '#f6730200')
        ctx.fillStyle = light
        ctx.fillRect(-w, -w, w * 2, w * 2)
      }
    }
    if (mark) {
      ctx.strokeStyle = '#123438'
      ctx.lineWidth = 6
      ctx.strokeRect(-w * 0.55, -w * 0.55, w * 1.1, w * 1.1)
      ctx.strokeStyle = '#ffe797'
      ctx.lineWidth = 3
      ctx.strokeRect(-w * 0.55, -w * 0.55, w * 1.1, w * 1.1)
    }
    ctx.restore()
  }
  const banter = [
    'To fair winds!',
    'Leave some for Kit!',
    'A toast to the captain!',
    'I know a quiet anchorage.',
    'Who invited Marlin?',
    'One more verse!',
    'No dice at my table!',
    'The tide can wait.',
  ]
  function guests(ctx, t) {
    const ids = [
      ...s.staff,
      ...Trader.C.staff.flatMap(([k], i) => (Trader.C.hired(s, k) ? [4 + (i % 4)] : [])),
      12,
      14,
      15,
    ]
    if (s.home.party === 2) ids.push(8, 9, 10, 11, 13)
    const talking = (Math.floor(t / 3) + 2) % ids.length
    let where
    ids.forEach((id, i) => {
      const x = 190 + (i % 6) * 155 + 65 * Math.sin(t * 0.39 + i * 4),
        y = 372 + Math.floor(i / 6) * 108 + 32 * Math.cos(i * 3 + t * 0.4)
      tile(ctx, 'guests', id, x, y + 3 * Math.sin(t * 4 + i), 111)
      if (i === talking) where = [x, y - 99]
    })
    const msg = banter[Math.floor(t / 3) % banter.length]
    ctx.font = 'bold 24px sans-serif'
    const width = ctx.measureText(msg).width + 38
    const x = clip(where[0], width / 2 + 5, 1195 - width / 2),
      y = where[1]
    ctx.fillStyle = '#fff0cb'
    ctx.strokeStyle = '#643b19'
    ctx.lineWidth = 3
    ctx.beginPath()
    ctx.roundRect(x - width / 2, y - 25, width, 48, 16)
    ctx.fill()
    ctx.stroke()
    ctx.beginPath()
    ctx.moveTo(x - 9, y + 20)
    ctx.lineTo(x + 7, y + 37)
    ctx.lineTo(x + 9, y + 20)
    ctx.fill()
    ctx.fillStyle = '#432516'
    ctx.textAlign = 'center'
    ctx.fillText(msg, x, y + 8)
  }
  const layer = (o) => (o.id === 25 ? -1 : o.y)
  const visible = () =>
    s.home.items.filter((o) => o.room === s.home.room).sort((a, b) => layer(a) - layer(b))
  function paint(ctx, t, post = false) {
    const h = s.home,
      bg = image(h.room ? 'great-hall' : 'haven')
    if (!bg?.naturalWidth) return
    ctx.save()
    ctx.beginPath()
    ctx.rect(0, 0, 1200, 800)
    ctx.clip()
    const skin = h.room ? h.style : h.biome
    const scenes = skin && image('themes')
    if (skin && scenes.naturalWidth) {
      const w = scenes.naturalWidth / 3,
        hgt = scenes.naturalHeight / 2
      ctx.drawImage(scenes, (skin - 1) * w + 2, (1 - h.room) * hgt + 2, w - 4, hgt - 4, 0, 0, 1200, 800)
    } else ctx.drawImage(bg, 0, 0, 1200, 800)
    if (h.snap && selected >= 0 && !post) {
      ctx.fillStyle = '#ffefbeab'
      for (let x = 80; x <= 1120; x += 40)
        for (let y = h.room ? 280 : 120; y < 740; y += 40) ctx.fillRect(x, y, 4, 4)
    }
    for (const o of visible()) prop(ctx, o, t, !post && o === h.items[selected])
    if (h.mood) {
      ctx.fillStyle = ['', '#ed700836', '#051b58a8', '#46132a80'][h.mood]
      ctx.fillRect(0, 0, 1200, 800)
      for (const o of visible().filter((o) => [0, 7, 15, 21, 41].includes(o.id))) {
        const light = ctx.createRadialGradient(o.x, o.y, 1, o.x, o.y, 185 + 8 * Math.sin(t * 4 + o.x))
        light.addColorStop(0, '#ffbb4f92')
        light.addColorStop(1, '#ff9c2400')
        ctx.fillStyle = light
        ctx.fillRect(o.x - 200, o.y - 200, 400, 400)
      }
    }
    if (h.room && h.party !== null) guests(ctx, t)
    ctx.restore()
  }
  // Request just this room's sheets together. Even an immediate export
  // must wait for all of them, including the backdrop and guests.
  function roomImages() {
    const h = s.home
    const names = new Set([h.room ? 'great-hall' : 'haven'])
    if (h.room ? h.style : h.biome) names.add('themes')
    if (h.room && h.party !== null) names.add('guests')
    for (const { id } of visible()) if (id < 70) names.add(sheets[Math.floor(id / 16)])
    return Array.from(names, image)
  }
  async function postcard() {
    const owner = s.home
    const room = owner.room
    await Promise.all(roomImages().map((a) => a.decode()))
    if (s.home !== owner || room !== owner.room || !owner.away) return
    const card = document.createElement('canvas')
    card.width = 1860
    card.height = 1332
    const ctx = card.getContext('2d')
    ctx.scale(1.5, 1.5)
    ctx.fillStyle = '#082735'
    ctx.fillRect(0, 0, 1240, 888)
    ctx.strokeStyle = '#f0c067'
    ctx.lineWidth = 4
    ctx.strokeRect(8, 8, 1224, 872)
    ctx.translate(20, 20)
    paint(ctx, performance.now() / 1000, true)
    ctx.textAlign = 'center'
    ctx.font = 'bold 32px Cinzel,serif'
    ctx.fillStyle = '#ffe6aa'
    ctx.fillText(owner.name + '   ◆   ' + (owner.room ? 'Great Hall' : 'Secret cove'), 600, 842, 1170)
    const a = document.createElement('a')
    a.download = owner.name + '.png'
    a.href = card.toDataURL('image/png')
    a.click()
  }
  function tools() {
    const o = s.home.items[selected]
    return o
      ? `<div class="selected-name">${H.names[o.id]} · ${o.size}% · Drag to move</div><div class="toolgrid">${[
          ['spin', 'Rotate'],
          ['mirror', 'Flip'],
          ['larger', 'Bigger'],
          ['smaller', 'Smaller'],
          ['snap', s.home.snap ? 'Snap on' : 'Snap off'],
          ['swap', 'Swap'],
          ['storepiece', 'Store'],
          ['release', 'Done'],
        ]
          .map(([a, l]) =>
            button(
              a,
              l,
              a === 'release' ? 'gold' : a === 'snap' && s.home.snap ? 'active' : '',
              (a === 'larger' && o.size === 170) || (a === 'smaller' && o.size === 50)
            )
          )
          .join('')}</div>`
      : `<div class="selected-name">${s.home.party !== null && s.home.room ? H.events[s.home.party][0] : 'Drag to explore · Tap a piece to edit'}</div><div class="toolgrid">${button('catalog', 'Build', 'gold')}${button('design', 'Style')}${button('estate', 'Island')}${button(
          'parties',
          Guild.cue(
            'Host',
            H.events.some((_, i) => !H.partyGate(s, i)),
            'Gathering available'
          )
        )}${button('salon', 'Games')}${button('storage', Guild.cue('Stores', Guild.stock(), 'Finished goods in store'))}${button('postcard', 'Postcard')}${button('departcove', 'Sail back')}</div>`
  }
  function view() {
    const h = s.home
    if (h.items[selected]?.room !== h.room) selected = -1
    return `<div class="frame builder" data-view="cove"><div class="title"><h2 id="panel-title">${h.name}</h2>${gold()}${speaker()}</div>
     <div class="body"><div class="stage"><canvas id="island" tabindex="0" aria-label="${h.room ? 'Great Hall' : 'Island cove'}. Use arrow keys to pan or move a selected piece."></canvas>
     <div class="camera">${button('room', h.room ? 'Cove' : 'Great Hall', 'gold')}${button('out', '−')}${button('fitcove', 'Fit')}${button('in', '+')}</div></div>
     <aside id="bench">${tools()}</aside></div></div>`
  }
  let redraw = () => {}
  function unmount() {
    dispose?.()
    dispose = undefined
    redraw = () => {}
  }
  function mount() {
    unmount()
    const canvas = panel.querySelector('#island')
    if (!canvas) return
    const ctx = canvas.getContext('2d'),
      points = new Map()
    let w,
      h,
      start,
      drag = false,
      multi = false,
      frameId,
      timerId
    const controller = new AbortController()
    const animated = () =>
      (s.home.room && s.home.party !== null) ||
      s.home.items.some(
        (o) =>
          o.room === s.home.room &&
          ([15, 21].includes(o.id) || (s.home.mood && [0, 7, 41].includes(o.id)))
      )
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
    function size() {
      if (w === canvas.clientWidth && h === canvas.clientHeight) return
      w = canvas.clientWidth
      h = canvas.clientHeight
      if (autoFit && w && h)
        cam.z = clip(Math.max(w / 1200, h / 800) / Math.min(w / 1200, h / 800), 1, 2.38)
      invalidate()
    }
    const observer = new ResizeObserver(size)
    function invalidate() {
      clearTimeout(timerId)
      if (!frameId && canvas.isConnected) frameId = requestAnimationFrame(render)
    }
    dispose = () => {
      observer.disconnect()
      controller.abort()
      clearTimeout(timerId)
      cancelAnimationFrame(frameId)
    }
    observer.observe(canvas)
    size()
    const constrain = () => {
      scale = Math.min(w / 1200, h / 800) * cam.z

      const x = Math.min(600, w / (2 * scale)),
        y = Math.min(400, h / (2 * scale))
      cam.x = clip(cam.x, x, 1200 - x)
      cam.y = clip(cam.y, y, 800 - y)
    }
    function render(now) {
      frameId = 0
      if (!canvas.isConnected || !w || !h) return
      // Resizing erases the backing buffer. Resize and paint in the same frame.
      const pixel = Math.min(devicePixelRatio, 2)
      const width = Math.round(w * pixel),
        height = Math.round(h * pixel)
      if (canvas.width !== width) canvas.width = width
      if (canvas.height !== height) canvas.height = height
      constrain()
      const z = cam.z.toFixed(2)
      if (canvas.dataset.zoom !== z) canvas.dataset.zoom = z
      ctx.setTransform(canvas.width / w, 0, 0, canvas.height / h, 0, 0)
      ctx.clearRect(0, 0, w, h)
      ctx.save()
      ctx.translate(w / 2, h / 2)
      ctx.scale(scale, scale)
      ctx.translate(-cam.x, -cam.y)
      paint(ctx, reduced ? 0 : now / 1000)
      ctx.restore()
      if (!reduced && animated()) timerId = setTimeout(invalidate, 35)
    }
    redraw = () => {
      invalidate()
      const bench = panel.querySelector('#bench')
      const key = document.activeElement?.dataset.do
      bench.innerHTML = tools()
      if (key && canvas.isConnected && !panel.querySelector('.camera :focus'))
        (
          bench.querySelector('[data-do="' + key + '"]:enabled') || bench.querySelector('button:enabled')
        )?.focus({ preventScroll: true })
    }
    for (const a of roomImages())
      if (!a.complete) a.addEventListener('load', invalidate, { once: true, signal: controller.signal })
    constrain()
    const pos = (e) => {
      const r = canvas.getBoundingClientRect()
      return [e.clientX - r.x, e.clientY - r.y]
    }
    function pair() {
      const [a, b] = points.values()
      return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, Math.max(1, Math.hypot(a[0] - b[0], a[1] - b[1]))]
    }
    function zoom(z, x, y, anchor = world(x, y, w, h)) {
      autoFit = false
      cam.z = clip(z, 1, 6)
      constrain()
      cam.x = anchor[0] - (x - w / 2) / scale
      cam.y = anchor[1] - (y - h / 2) / scale
      constrain()
      invalidate()
    }
    canvas.onwheel = (e) => {
      e.preventDefault()
      zoom(cam.z * Math.exp(-e.deltaY * 0.0015), ...pos(e))
    }
    canvas.onpointerdown = (e) => {
      if (!scale || points.size >= 2 || e.button !== 0) return
      if (e.pointerType === 'mouse' && typeof wakeAudio === 'function') wakeAudio()
      canvas.setPointerCapture(e.pointerId)
      const [x, y] = pos(e)
      points.set(e.pointerId, [x, y])
      if (points.size > 1) {
        // If the second finger arrived late, undo any tentative piece move.
        if (drag && start.hit) {
          Object.assign(start.hit, { x: start.ox, y: start.oy })
          selected = start.previous
          invalidate()
        }
        const [cx, cy, d] = pair()
        start = { d, z: cam.z, anchor: world(cx, cy, w, h) }
        multi = true
        return
      }
      multi = false
      const [a, b] = world(x, y, w, h)
      const hit = visible()
        .reverse()
        .find(
          (o) =>
            Math.abs(a - o.x) < Math.max(width(o) * 0.48, 16 / scale) &&
            Math.abs(b - o.y) < Math.max(width(o) * 0.48, 16 / scale)
        )
      start = { previous: selected, x, y, cx: cam.x, cy: cam.y, hit, ox: hit?.x, oy: hit?.y }
      drag = false
    }
    canvas.onpointermove = (e) => {
      if (!points.has(e.pointerId)) return
      const [x, y] = pos(e)
      points.set(e.pointerId, [x, y])
      if (points.size >= 2) {
        const [cx, cy, d] = pair()
        zoom((start.z * d) / start.d, cx, cy, start.anchor)
        return
      }
      if (multi) return
      const dx = x - start.x,
        dy = y - start.y
      if (!drag && Math.hypot(dx, dy) < (e.pointerType === 'touch' ? 9 : 4)) return
      drag = true
      autoFit = false
      if (start.hit) {
        selected = s.home.items.indexOf(start.hit)
        H.move(s, start.hit, start.ox + dx / scale, start.oy + dy / scale)
      } else {
        cam.x = start.cx - dx / scale
        cam.y = start.cy - dy / scale
        constrain()
      }
      invalidate()
    }
    canvas.onpointerup = canvas.onpointercancel = (e) => {
      if (!points.delete(e.pointerId) || points.size) return
      if (e.type === 'pointercancel') {
        if (!multi && drag && start.hit) {
          Object.assign(start.hit, { x: start.ox, y: start.oy })
          selected = start.previous
        }
        redraw()
        return
      }
      if (typeof wakeAudio === 'function') wakeAudio()
      if (multi || (drag && !start.hit)) return
      if (!drag) {
        selected = s.home.items.indexOf(start.hit)
        const id = start.hit?.id
        if (id >= 29 && id <= 31)
          note(
            [
              '“Pieces of eight! And a biscuit!”',
              'Marmalade purrs and rolls over.',
              'Bosun returns a suspiciously familiar ring.',
            ][id - 29]
          )
      }
      if (drag) save()
      redraw()
    }
    canvas.onkeydown = (e) => {
      const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]
      if (!d) return
      e.preventDefault()
      const o = s.home.items[selected],
        step = s.home.snap ? 40 : 12
      if (o) H.move(s, o, o.x + d[0] * step, o.y + d[1] * step)
      else {
        cam.x += d[0] * 40
        cam.y += d[1] * 40
      }
      if (o) save()
      invalidate()
    }
  }
  return {
    reset,
    view,
    mount,
    unmount,
    refresh: () => redraw(),
    fit: () => {
      autoFit = false
      Object.assign(cam, { x: 600, y: 400, z: 1 })
    },
    postcard,
    cam,
    manual: () => (autoFit = false),
    flag,
    get selected() {
      return selected
    },
    select: (i) => {
      selected = i
    },
  }
})()
