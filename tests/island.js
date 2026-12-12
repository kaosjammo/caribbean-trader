const fs = require('node:fs')
const G = require('../engine.js')
const { touch, run, engine, assert, out } = require('./touch')
async function play(browser) {
  const { p, context, read, load, fit, tap, resize, snap, errors } = await touch(browser)

  p.on('pageerror', console.error)
  const rotate = async (label, sel = '') => {
    for (const size of [
      [320, 480],
      [360, 640],
      [768, 1024],
      [1366, 768],
      [568, 320],
      [844, 390],
      [390, 844],
    ]) {
      await resize(...size)
      await fit(label, sel)
      if (sel.includes('#bench'))
        await p.waitForFunction(() => {
          const c = document.querySelector('#island')
          return (
            c.width === Math.round(c.clientWidth * Math.min(devicePixelRatio, 2)) &&
            c.height === Math.round(c.clientHeight * Math.min(devicePixelRatio, 2)) &&
            c.getContext('2d').getImageData(c.width / 2, c.height / 2, 1, 1).data[3] > 0
          )
        })
      if ([390, 568, 1366, 768, 360].includes(size[0])) await snap(label + size[0])
    }
  }
  await tap('dismiss')
  await tap('market')
  assert.equal(await p.locator('.commodity').count(), 6)
  assert.equal(await p.locator('.shelf').count(), 0)
  const s = G.start(42)
  s.world.mode = 'free'
  s.stats.voyages = 9
  s.gold = 65000
  s.dismissedLesson = true
  G.C.charter(s, 'Sun Company')
  G.W.build(s, 0)
  G.W.build(s, 5)
  G.purchase(s, 1)
  G.hire(s, 0)
  G.C.duty(s, 1)
  s.world.branches[0].store[0] = 8
  s.world.branches[0].store[2] = 8
  await load(s)
  await tap('fleet')
  await tap('company')
  await tap('workshops')
  await tap('guild 0')
  await rotate('workshops')
  await tap('shift')
  assert.match(await p.locator('.collection').textContent(), /1 luxury crate/)
  await tap('links')
  await rotate('links')
  await tap('back')
  await tap('storage')
  await rotate('storage')
  await tap('back')
  await tap('collectcargo')
  assert.ok(await p.locator('[data-do="withdraw 6"]').isVisible())
  await tap('withdraw 6')
  assert.equal((await read()).cargo[6], 1)
  await tap('close')
  await tap('market')
  await rotate('refined')
  await tap('planner')
  await fit('planner')
  await tap('close')
  await tap('fleet')
  await tap('company')
  await tap('rivalry')
  await rotate('charters')
  await tap('back')
  await tap('back')
  await tap('passage')
  await rotate('passage')
  await p.locator('#island-name').fill('Opal Cay')
  await tap('found')
  await tap('visit')
  await rotate('cove', '#bench button,.camera button')
  await tap('in')
  await tap('out')
  await tap('fitcove')
  if (engine.name() === 'chromium') {
    const session = await context.newCDPSession(p)
    const box = await p.locator('#island').boundingBox()
    const touches = (type, d) =>
      session.send('Input.dispatchTouchEvent', {
        type,
        touchPoints: d
          ? [-1, 1].map((sign, id) => ({
              id,
              x: box.x + box.width / 2 + sign * d,
              y: box.y + box.height / 2,
            }))
          : [],
      })
    await touches('touchStart', 38)
    await touches('touchMove', 68)
    await touches('touchMove', 94)
    await touches('touchEnd', 0)
    await p.waitForFunction(() => Number(document.querySelector('#island').dataset.zoom) > 1.6)
    await tap('fitcove')
    await session.detach()
  }
  await tap('catalog')
  await tap('shelf 1')
  await rotate('catalog')
  await tap('browse ready')
  assert.equal(await p.locator('[data-do="place 17"]').count(), 0)
  await tap('browse ready')
  await tap('place 21')
  const firstCanvas = await p.locator('#island').elementHandle()
  await tap('spin')
  await tap('mirror')
  await tap('snap')
  await tap('larger')
  await rotate('selected', '#bench button,.camera button')
  assert.ok(await firstCanvas.evaluate((el) => el.isConnected))
  const island = p.locator('#island')
  const area = await island.boundingBox()
  const x = area.x + area.width / 2,
    y = area.y + area.height / 2
  await p.mouse.move(x, y)
  await p.mouse.down()
  await p.mouse.move(x + 65, y + 32, { steps: 6 })
  await p.mouse.up()
  const prop = (await read()).home.items.at(-1)
  assert.notEqual(prop.x, 600)
  assert.equal(prop.angle, 1)
  assert.equal(prop.flip, true)
  await tap('storepiece')
  await tap('catalog')
  await tap('shelf 5')
  await tap('unpack 4')
  await tap('release')
  await tap('catalog')
  await tap('shelf 5')
  await tap('locate 4')
  await tap('fitcove')
  assert.ok(await p.locator('[data-do=release]').count())
  await tap('release')
  await tap('room')
  await tap('design')
  await rotate('design')
  await tap('flag 0')
  await tap('stylehall 1')
  await tap('mood 1')
  await tap('cove')
  await tap('catalog')
  await tap('shelf 1')
  await tap('place 16')
  await tap('release')
  await p.reload()
  assert.equal((await read()).home.room, 1)
  assert.equal((await read()).home.style, 1)
  await tap('estate')
  await rotate('estate')
  await tap('cove')
  await tap('departcove')
  assert.equal((await read()).home.away, false)
  const home = await read()
  home.cargo[2] = 8
  G.H.visit(home)
  G.hire(home, 2)
  G.hire(home, 3)
  home.home.items.find((o) => o.id === 16).y = 532
  home.home.items.find((o) => o.id === 23).x = 92
  for (const [id, x, y] of [
    [21, 1030, 516],
    [21, 160, 516],
    [19, 186, 666],
    [29, 999, 642],
    [30, 708, 683],
    [25, 598, 574],
    [25, 440, 564],
    [25, 750, 568],
    [34, 849, 583],
    [35, 925, 700],
    [42, 382, 562],
    [38, 975, 283],
    [23, 1113, 314],
    [23, 43, 659],
    [23, 1130, 665],
    [36, 458, 702],
    [28, 364, 269],
    [45, 208, 286],
    [32, 525, 701],
    [70, 599, 257],
  ]) {
    if (id === 28) home.admiralty.krakens = 1
    if (id === 45) G.H.club(home).wins = 1
    G.H.place(home, id, x, y)
  }
  await load(home)
  await tap('parties')
  await rotate('parties')
  await tap('host 0')
  await rotate('banquet', '#bench button,.camera button')
  const download = p.waitForEvent('download')
  await tap('postcard')
  const png = await download
  assert.equal(png.suggestedFilename(), 'Opal Cay.png')
  await png.saveAs(out + '/postcard.png')
  assert.ok(fs.statSync(out + '/postcard.png').size > 200000)
  await tap('salon')
  await tap('invite 1')
  await p.selectOption('#stake', 'g500')
  await tap('beginmatch')
  assert.match(await p.locator('.terms').textContent(), /500 gold/)
  await tap('salon')
  await p.selectOption('#stake', 's1')
  await rotate('stakes')
  await tap('beginmatch')
  assert.equal((await read()).club.game, null)
  await rotate('review')
  await tap('acceptbet')
  await p.reload()
  assert.equal((await read()).club.game.key, 's1')
  await rotate('darts')
  await p.locator('#aim').tap()
  assert.equal((await read()).club.game.round, 2)
  await tap('concede')
  await rotate('forfeit')
  await tap('forfeit')
  assert.equal((await read()).club.lost.ship.id, 1)
  await tap('contest 1')
  await tap('beginmatch')
  await rotate('dice')
  for (let j = 0; j < 6 && (await read()).club.game; j++) {
    if ((await read()).club.game.bid) await tap('doubt')
    else await tap('raise')
  }
  assert.equal((await read()).club.game, null)
  await tap('contest 2')
  await tap('beginmatch')
  for (let j = 0; j < 3; j++) await tap('score')
  await tap('close')
  await tap('departcove')
  await tap('tavern')
  await tap('companynight')
  await rotate('speech')
  assert.equal(await p.locator('.reply b').count(), 3)
  await tap('talk 3')
  assert.ok((await read()).club.charmed)
  await tap('close')
  await tap('fleet')
  await tap('pursue')
  await tap('sail')
  assert.equal((await read()).battle.trip.pursuit, true)
  const rich = G.start(28)
  rich.stats.voyages = 22
  rich.world.expeditions = 3
  rich.admiralty.cleared = 6
  rich.admiralty.krakens = 2
  rich.gold = 650000
  rich.world.found = [0, 1, 2]
  G.W.build(rich, 0)
  G.D.init(rich).made = 8
  for (let id = 0; id < 9; id++) G.D.build(rich, 0, id)
  rich.cargo[14] = 3
  await load(rich)
  await tap('market')
  await rotate('exotic')
  await tap('maxsell')
  await tap('sell')
  await tap('chart')
  await rotate('latechart', '.marker,.controls button')
  await tap('close')
  await tap('fleet')
  await tap('company')
  await tap('workshops')
  await rotate('atelier')
  await tap('make 8-14')
  assert.equal((await read()).industry.works[0][8].product, 14)
  await tap('close')
  await p.locator('#import').setInputFiles('tests/fixtures/raid-2.4.json')
  await tap('replace')
  assert.deepEqual(await read(), require('./fixtures/raid-2.4.json'))
  await tap('turn yield')
  await p.locator('#import').setInputFiles('tests/fixtures/wager-3.0.json')
  await tap('replace')
  await p.reload()
  assert.deepEqual(await read(), require('./fixtures/wager-3.0.json'))
  assert.equal(await p.locator('.dice-row').count(), 1)
  assert.deepEqual(errors, [])
  await context.close()
  console.log('PASS workshops, Stronghold, party, PNG, wagers, speech, deed pursuit · ' + engine.name())
}
run(play)
