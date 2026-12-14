// Short illustrated scenes play inside the chapter art. All the text and
// choices stay available throughout. No timers or state go into a save.
const Cinema = (() => {
  const films = {
    0: [
      ['tide', 'Nella sailed on the evening tide.'],
      ['beacon', 'A light beckoned from the reef.'],
      ['ink', 'At dawn, Amara found a second coastline.'],
    ],
    6: [
      ['blockade', 'Voss had closed the passage.'],
      ['answer', 'Then the lanterns changed.'],
    ],
  }
  const motion = matchMedia('(prefers-reduced-motion: reduce)')
  let release
  function clear() {
    release?.()
    release = null
  }
  function chapter(index, painting) {
    if (!films[index]) return painting
    return `<div class="story-reel" data-film="${index}">
      ${painting}
      <div class="projection" aria-hidden="true"></div>
      <div class="subtitles" aria-live="off"></div>
      <button type="button" class="film-toggle">Play scene</button>
      <button type="button" class="film-skip" hidden>Skip</button>
      <i class="film-progress" aria-hidden="true"></i>
    </div>`
  }
  function shot(name) {
    const fleet = (type, i, enemy = false) =>
      `<span class="film-ship vessel-${i}" style="--delay:${-i * 0.57}s"><span class="afloat"><i class="foam"></i>${Sea.sprite(type, enemy)}</span></span>`
    if (name === 'ink')
      return `<div class="secret-chart"><svg viewBox="0 0 600 300" preserveAspectRatio="none">
      <path class="old-ink" d="M100 107 C165 90 182 158 240 146 S306 49 382 78 S487 175 514 122" />
      <path class="new-ink" pathLength="1" d="M100 107 C150 137 184 180 240 146 Q258 124 284 143 L295 136 Q306 139 310 154 Q341 171 352 146 L363 136 Q372 121 393 125 Q410 152 430 146 Q478 132 514 122"/>
      <circle cx="100" cy="107" r="6"/><circle cx="514" cy="122" r="6"/>
      <circle class="reef-mark" cx="350" cy="149" r="28"/>
    </svg></div>`
    if (name === 'beacon' || name === 'answer')
      return `<div class="night-watch story-art"><i class="firelight"></i><i class="signal-beam"></i>${name === 'answer' ? '<i class="firelight reply"></i>' : ''}</div>`
    return `<div class="open-water">${name === 'blockade' ? fleet(4, 2, true) + fleet(1, 1, true) + fleet(2, 0, true) : fleet(0, 0)}</div>`
  }
  function mount(autoplay) {
    const root = panel.querySelector('.story-reel')
    if (!root) return
    const scenes = films[root.dataset.film]
    const stage = root.querySelector('.projection')
    const caption = root.querySelector('.subtitles')
    const toggle = root.querySelector('.film-toggle')
    const skip = root.querySelector('.film-skip')
    const meter = root.querySelector('.film-progress')
    const clips = document.querySelector('#films').content
    let current = -1,
      playing = false,
      frame,
      last,
      elapsed = 0,
      waiting = 0,
      video
    // A missing decoder or blocked media playback falls back to the local
    // illustrated shot, on the same controls, without blocking the chapter.
    function releaseVideo() {
      if (!video) return
      const old = video
      video = null
      old.pause()
      old.removeAttribute('src')
      old.load()
      old.remove()
    }
    function startVideo() {
      if (!video) return
      const clip = video
      clip.play().catch(() => {
        if (clip === video && playing && clip.paused) releaseVideo()
      })
    }
    function cut() {
      releaseVideo()
      current++
      if (current >= scenes.length) return finish()
      const [name, line] = scenes[current]
      elapsed = waiting = 0
      stage.dataset.shot = name
      stage.innerHTML = shot(name)
      caption.textContent = line
      window.Portable?.paint()
      const template = clips.querySelector('[data-clip="' + name + '"]')
      if (!template) return
      video = template.cloneNode()
      video.muted = true
      window.Portable?.load(video)
      stage.append(video)
      startVideo()
    }
    function pause() {
      cancelAnimationFrame(frame)
      playing = false
      video?.pause()
      root.classList.add('film-paused')
      toggle.textContent = 'Resume'
    }
    function finish() {
      pause()
      releaseVideo()
      current = -1
      elapsed = 0
      stage.replaceChildren()
      delete stage.dataset.shot
      caption.textContent = ''
      root.classList.remove('showing')
      toggle.textContent = 'Replay'
      if (document.activeElement === skip) toggle.focus({ preventScroll: true })
      skip.hidden = true
    }
    function project(now) {
      const dt = Math.max(0, now - last)
      last = now
      if (video) {
        const time = video.currentTime * 1000
        if (time > elapsed) {
          video.classList.add('running')
          waiting = 0
          elapsed = time
        } else if ((waiting += dt) > 2400 || video.error) {
          releaseVideo()
          elapsed = 0
        }
      } else elapsed += dt
      const length = video ? (video.duration || 8) * 1000 : 4100
      if (elapsed >= length || video?.ended) {
        cut()
        if (!playing) return
      }
      stage.style.opacity = Math.min(1, (elapsed + 80) / 360, Math.max(0, (length - elapsed) / 340))
      meter.style.transform = 'scaleX(' + (current + elapsed / length) / scenes.length + ')'
      frame = requestAnimationFrame(project)
    }
    function play() {
      playing = true
      root.classList.add('showing')
      root.classList.remove('film-paused')
      toggle.textContent = 'Pause'
      skip.hidden = false
      if (current < 0) cut()
      else startVideo()
      last = performance.now()
      project(last)
    }
    function suspend() {
      if (playing) pause()
    }
    toggle.onclick = () => (playing ? pause() : play())
    skip.onclick = finish
    document.addEventListener('visibilitychange', suspend)
    motion.addEventListener('change', suspend)
    release = () => {
      cancelAnimationFrame(frame)
      releaseVideo()
      document.removeEventListener('visibilitychange', suspend)
      motion.removeEventListener('change', suspend)
    }
    if (autoplay && !motion.matches && !document.hidden) play()
  }
  return { chapter, mount, clear }
})()
