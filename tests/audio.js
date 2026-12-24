// Exercise actual decoders, the audio graph and scene selection with networking off.
const G = require('../engine')
const { touch, run, engine, assert } = require('./touch')
run(async (browser) => {
  const { p, context, tap, fit, resize, load, read, snap, errors } = await touch(browser)
  const playing = async (id) => {
    console.log('Listening for', id)
    await p
      .waitForFunction(
        (id) => {
          const t = document.getElementById(id + '-track')
          return !t.paused && t.currentTime > 0.05 && t.volume > 0.05
        },
        id,
        { timeout: 9000 }
      )
      .catch(async (error) => {
        console.error(
          await p.evaluate(() => [
            document.querySelector('[data-now-playing]')?.textContent,
            ...[...document.querySelectorAll('audio[src]')].map((t) => [
              t.id,
              t.paused,
              t.currentTime,
              t.volume,
              t.readyState,
              t.error?.message,
            ]),
          ])
        )
        throw error
      })
  }
  const silent = () =>
    p.waitForFunction(() => [...document.querySelectorAll('audio')].every((t) => t.paused))
  await silent()
  assert.equal(await p.locator('audio').count(), 26)
  await p.evaluate(() => {
    // Listen to the output of the real FX bus without changing its destination.
    const make = AudioContext.prototype.createDynamicsCompressor
    AudioContext.prototype.createDynamicsCompressor = function () {
      const node = make.call(this)
      const analyser = this.createAnalyser()
      analyser.fftSize = 4096
      node.connect(analyser)
      window.meter = () => {
        const data = new Float32Array(analyser.fftSize)
        analyser.getFloatTimeDomainData(data)
        return Math.max(...data.map(Math.abs))
      }
      return node
    }
  })
  await tap('dismiss')
  await playing('harbour')
  await p.waitForFunction(() => window.meter() > 0.00005)
  await tap('settings')
  for (const [w, h] of [
    [320, 480],
    [568, 320],
    [390, 844],
    [1024, 768],
  ]) {
    await resize(w, h)
    await fit('mixer')
  }
  await resize(360, 740)
  await p.locator('.songs').scrollIntoViewIfNeeded()
  await snap('music')
  await tap('credits')
  assert.equal(await p.locator('.record-list button').count(), 26)
  for (const [w, h] of [
    [320, 480],
    [568, 320],
    [390, 780],
    [1024, 768],
  ]) {
    await resize(w, h)
    await fit('credits')
  }
  await resize(360, 740)
  await snap('credits')
  await tap('listen 11')
  await playing('pilot')
  await tap('listen 13')
  await playing('blockade')
  await tap('listen 13')
  await playing('harbour')
  await p.getByText('Source Sans 3', { exact: true }).tap()
  await fit('licence text')
  assert.match(await p.locator('details[open] pre').innerText(), /© 2023 Adobe/)
  await tap('listen 18')
  await playing('bargain')
  await tap('back')
  await playing('harbour')
  for (const [id, n] of [
    ['fx', 44],
    ['ambience', 25],
    ['volume', 19],
  ])
    await p.locator('#' + id).fill(String(n))
  await tap('audio')
  await silent()
  await tap('song 4')
  await silent()
  await tap('audio')
  await playing('oars')
  // A stalled local decoder should recover once. A mute or a different
  // selection must invalidate the pending start without waking an old song.
  await p.evaluate(() => {
    const t = document.getElementById('lurrighan-track')
    const play = t.play.bind(t)
    window.plays = 0
    t.play = () => (++window.plays === 1 ? new Promise(() => {}) : play())
  })
  await tap('song 5')
  await playing('lurrighan')
  assert.equal(await p.evaluate(() => window.plays), 2)
  await p.evaluate(() => {
    window.stale = 0
    document.getElementById('sailor-track').play = () => {
      window.stale++
      return new Promise(() => {})
    }
  })
  await tap('song 1')
  await tap('audio')
  await silent()
  await p.waitForTimeout(1950)
  assert.equal(await p.evaluate(() => window.stale), 1)
  await tap('song 6')
  await tap('audio')
  await playing('corks')
  await tap('song 1')
  await tap('song 5')
  await playing('lurrighan')
  await p.waitForTimeout(1950)
  assert.equal(await p.evaluate(() => window.stale), 2)
  await p.evaluate(() => {
    delete document.getElementById('sailor-track').play
  })
  await tap('song 6')
  await playing('corks')
  await tap('song 7')
  await playing('sailor')
  await tap('song 7')
  await playing('quay')
  await p.evaluate(() => {
    const t = document.getElementById('quay-track')
    t.currentTime = t.duration - 0.24
  })
  await playing('oars')
  await tap('effects')
  await p.reload()
  await silent()
  await tap('settings')
  for (const [id, n] of [
    ['fx', 44],
    ['ambience', 25],
    ['volume', 19],
  ])
    assert.equal(await p.locator('#' + id).inputValue(), String(n))
  assert.equal(await p.locator('[data-do=effects]').textContent(), 'Effects off')
  await playing('sailor')
  await tap('song 0')
  await playing('harbour')
  await tap('effects')
  await tap('close')
  await tap('fleet')
  await tap('survey')
  await playing('explore')
  // Dismissing the changelog or tapping the harbour scene starts music without
  // needing to open the game menu first, and the speaker recovers after a block.
  const wake = G.start(8)
  wake.dismissedLesson = true
  await p.evaluate((state) => {
    localStorage.setItem('caribbean-trader-v1', JSON.stringify(state))
    localStorage.setItem('caribbean-trader-changelog', '4.0.0')
  }, wake)
  await p.reload()
  await silent()
  await p.locator('#whats-new[open] button').tap()
  await playing('harbour')
  await p.reload()
  await silent()
  await p.touchscreen.tap(180, 220)
  assert.equal(await p.evaluate(() => screen), '')
  await playing('harbour')
  // Escape must not trigger audio without user activation; regular keys wake it.
  await p.reload()
  await silent()
  await p.keyboard.press('Escape')
  assert.equal(await p.evaluate(() => music.started), false)
  await silent()
  await p.keyboard.press('ArrowRight')
  await playing('harbour')
  // Tapping the speaker as the very first action mutes cleanly without playing.
  await resize(1024, 768)
  await p.reload()
  await silent()
  await tap('audio')
  await silent()
  assert.equal(await p.evaluate(() => sound), false)
  await tap('audio')
  await playing('harbour')
  await resize(360, 740)
  // Transient NotAllowedError recovers on speaker tap; persistent rejection
  // retries once on speaker tap, lets a second tap mute, and stops wake loops.
  await p.reload()
  await p.evaluate(() => {
    const t = document.getElementById('harbour-track')
    const play = t.play.bind(t)
    let blocked = true
    t.play = () => {
      if (!blocked) return play()
      blocked = false
      const err = new Error('Blocked')
      err.name = 'NotAllowedError'
      return Promise.reject(err)
    }
  })
  await tap('market')
  await p.waitForFunction(() => music.blocked)
  await tap('audio')
  await playing('harbour')
  await tap('close')
  await p.reload()
  await p.evaluate(() => {
    window.blockedPlays = 0
    const t = document.getElementById('harbour-track')
    t.play = () => {
      window.blockedPlays++
      const err = new Error('Blocked')
      err.name = 'NotAllowedError'
      return Promise.reject(err)
    }
  })
  await tap('market')
  await p.waitForFunction(() => music.blocked)
  await tap('audio')
  await p.waitForFunction(() => window.blockedPlays === 2 && sound === true)
  await tap('audio')
  assert.equal(await p.evaluate(() => sound), false)
  await tap('audio')
  await p.waitForFunction(() => window.blockedPlays === 3 && sound === true)
  await tap('close')
  await p.waitForFunction(() => window.blockedPlays === 4)
  await p.touchscreen.tap(180, 220)
  await p.waitForFunction(() => window.blockedPlays === 5)
  await p.touchscreen.tap(180, 220)
  assert.equal(await p.evaluate(() => screen), '')
  assert.equal(await p.evaluate(() => window.blockedPlays), 5)
  const s = G.start(8)
  s.dismissedLesson = true
  for (const [i, id] of [
    'harbour',
    'havana',
    'nassau',
    'santo',
    'sanjuan',
    'willemstad',
    'cartagena',
  ].entries()) {
    if (!i) continue
    s.port = i
    s.visited.push(i)
    await load(s)
    await tap('market')
    await playing(id)
  }
  s.gold = 100000
  s.stats.voyages = 20
  const island = structuredClone(s)
  assert.ok(G.H.found(island, 'Crown Cay') && G.H.visit(island))
  await load(island)
  await silent()
  await p.locator('canvas').tap()
  await playing('hideaway')
  await tap('room')
  await playing('hideaway')
  s.port = 0
  s.admiralty.salvage = 30
  for (let i = 1; i <= 3; i++) {
    G.purchase(s, 2)
    G.F.lead(s, i)
  }
  G.F.lure(s)
  G.sail(s, 6, 'trade')
  assert.ok(s.battle.trip.kraken)
  await load(s)
  await tap('brief')
  await playing('kraken')
  await tap('brief')
  await tap('turn press')
  assert.equal((await read()).battle.round, 2)
  await tap('audio')
  await silent()
  assert.deepEqual(errors, [])
  await context.close()
  console.log('PASS', engine.name(), 'offline mixer, music rotation, locations, Kraken and mute')
})
