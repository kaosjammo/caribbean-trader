const G = require('../engine')
const { touch, run, engine, assert } = require('./touch')
run(async (browser) => {
  const { p, context, read, load, fit, tap, resize, snap, errors } = await touch(browser)
  p.on('pageerror', console.error)
  const motion = (on) => p.emulateMedia({ reducedMotion: on ? 'no-preference' : 'reduce' })
  await tap('dismiss')
  const air = p.locator('.sea-air')
  await air.waitFor({ state: 'attached' })
  assert.equal(await air.isHidden(), true)
  await motion(true)
  await air.waitFor()
  const s = G.start(55)
  s.dismissedLesson = true
  s.world.mode = 'free'
  for (const [i, sky] of [0, 1, 2, 3, 4].entries()) {
    s.port = [0, 6, 2, 1, 3][i]
    s.visited = [...new Set([0, s.port])]
    s.day = 1
    while (G.forecast(s, s.port) !== sky) s.day++
    await load(s)
    await air.waitFor()
    assert.equal(await p.locator('.scene').getAttribute('data-sky'), String(sky))
    assert.equal(await air.count(), 1)
    await snap('weather' + sky)
    assert.equal((await read()).seed, s.seed)
    await tap('market')
    assert.equal(await air.count(), 0)
    await tap('close')
  }
  for (const [width, height] of [
    [360, 640],
    [568, 320],
    [1366, 768],
  ]) {
    await resize(width, height)
    const departure = G.start(1)
    departure.dismissedLesson = true
    departure.gold = 15000
    G.purchase(departure, 1)
    G.purchase(departure, 3)
    await load(departure)
    await tap('chart')
    await tap('dest 1')
    await tap('mode safe')
    await tap('sail')
    await p.locator('.underway').waitFor()
    assert.equal(await p.locator('.outbound').count(), 3)
    assert.equal((await read()).port, 1)
    await fit('underway', '.controls button')
    await snap('departure' + width)
    if (width === 360) await tap('skip')
    if (width === 568) await motion(false)
    await p.locator('.landfall').waitFor()
    await snap('landfall' + width)
    assert.equal((await read()).stats.voyages, 1)
    await motion(true)
  }
  await resize(390, 844)
  for (const [sky, day] of [1, 2, 17, 11, 41].entries()) {
    const trip = G.start(13)
    trip.dismissedLesson = true
    trip.day = day
    await load(trip)
    await tap('chart')
    await tap('dest 1')
    await tap('mode safe')
    await tap('sail')
    const view = p.locator('.underway')
    await view.waitFor()
    assert.equal(await view.getAttribute('data-sky'), String(sky))
    assert.equal(
      await view.locator('.afloat').evaluate((el) => getComputedStyle(el).animationName),
      'ride-swell'
    )
    await p.waitForTimeout(290)
    await snap('castoff' + sky)
    await p.locator('.underway').waitFor({ state: 'detached' })
    assert.equal((await read()).stats.voyages, 1)
  }
  const raid = G.start(1)
  raid.dismissedLesson = true
  raid.difficulty = 'cutthroat'
  await load(raid)
  await tap('chart')
  await tap('dest 5')
  await tap('mode raid')
  assert.match(await p.locator('.plan').textContent(), /Silver convoy.*3 ships/)
  await tap('sail')
  await tap('skip')
  assert.equal(await p.locator('.hostile').count(), 3)
  assert.ok(
    await p
      .locator('.ocean .signal')
      .evaluate((el) => el.clientWidth > 100 && el.scrollWidth <= el.clientWidth)
  )
  assert.equal(await air.count(), 1)
  await tap('turn brace')
  await p.locator('.resolving').waitFor()
  await snap('brace')
  await tap('turn surge')
  await p.locator('.resolving').waitFor()
  await p.waitForTimeout(220)
  await snap('wave')
  await p.locator('.resolving').waitFor({ state: 'detached' })
  await motion(false)
  await air.waitFor({ state: 'hidden' })
  await tap('turn yield')
  await tap('close')
  await tap('chart')
  await tap('mode safe')
  await tap('sail')
  assert.equal(await p.locator('.passage').count(), 0)
  assert.deepEqual(errors, [])
  await context.close()
  console.log(engine.name(), 'offline weather, crossings, fleet and motion preferences OK')
})
