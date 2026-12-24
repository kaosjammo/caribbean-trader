// Exercise the shipped artwork, including the offline loader. No network access.
const { touch, run, engine, assert } = require('./touch')
const G = require('../engine')

run(async (browser) => {
  const { p, load, tap, fit, resize, snap, context, errors } = await touch(browser)
  await tap('free')
  const state = G.start(81)
  state.dismissedLesson = true
  state.gold = 200000
  G.purchase(state, 1)
  G.C.charter(state, 'Tern')
  G.L.init(state)
  G.L.create(state, 'Keeper', 0, 0)
  G.X.start(state)
  G.W.listen(state, true)
  await load(state)
  const faces = async () =>
    p.locator('#panel .cameo').evaluateAll(async (items) =>
      Promise.all(
        items.map(async (el) => {
          const style = getComputedStyle(el)
          const img = new Image()
          const url = style.backgroundImage.match(/url\("([^"]+)"\)/)
          if (!url || !el.offsetWidth || !el.offsetHeight) throw Error('Empty portrait ' + el.className)
          img.src = url[1]
          await img.decode()
          if (img.naturalWidth !== img.naturalHeight) throw Error('Invalid sheet ' + img.src)
          return [el.classList[1], style.backgroundPosition].join(' ')
        })
      )
    )
  for (const [width, height] of [
    [320, 568],
    [844, 390],
    [1240, 840],
  ]) {
    await resize(width, height)
    for (const page of [
      'xfirms',
      'xcourt',
      'tavern',
      'companynight',
      'salon',
      'bonds',
      'hunts',
      'jobs',
      'governor',
      'route',
      'yard',
      'tale',
    ]) {
      await p.evaluate((view) => {
        selected = 1
        draw(view)
      }, page)
      const ids = await faces()
      assert.ok(ids.length, page)
      if (page === 'tavern') assert.ok(new Set(ids).size >= 8)
      if (page === 'xfirms') assert.equal(new Set(ids).size, 5)
      if (page === 'xcourt') assert.equal(new Set(ids).size, 3)
      await fit(page)
      if (height > 400) await snap('cast-' + page + '-' + width)
    }
  }
  await p.evaluate(() => draw('xfirms'))
  const houses = await faces()
  await tap('dofirms inspect 2')
  assert.deepEqual(await faces(), [houses[2]])
  await p.evaluate(() => draw('salon'))
  assert.deepEqual(await faces(), [houses[2]])
  await p.evaluate(() => draw('hunts'))
  assert.deepEqual(await faces(), [houses[3]])
  await p.evaluate(() => draw('xcourt'))
  const [, miller] = await faces()
  await tap('docourt civil')
  await p.reload()
  await p.evaluate(() => draw('governor'))
  assert.equal((await faces())[0], miller)
  await p.evaluate(() => draw('fleet'))
  await tap('route 1')
  const [captain] = await faces()
  await tap('assign 1')
  await p.evaluate(() => draw('fleet'))
  assert.equal((await faces())[0], captain)
  // A catalogue entry alone cannot tell us whether a scene renders its portrait.
  await resize(360, 640)
  for (let chapter = 0; chapter < 7; chapter++) {
    await p.evaluate((index) => {
      s.stage = index
      s.world.mode = 'story'
      s.world.decisions = Array(index).fill(0)
      draw('tale')
    }, chapter)
    assert.equal((await faces()).length, 1)
    await fit('chapter ' + chapter)
  }
  for (let episode = 0; episode < G.P.episodes.length; episode++) {
    await p.evaluate((index) => {
      s.stage = Math.floor(index / 4) + 1
      s.world.decisions = Array(s.stage + 1).fill(0)
      G.P.start(s, index * 3)
      draw('brief')
    }, episode)
    assert.ok((await faces()).length)
    await fit('episode ' + episode)
  }
  const count = await p.evaluate(() => {
    const people = new Set()
    function add(markup) {
      if (!markup) throw Error('Missing artwork')
      people.add(markup)
    }
    for (let i = 0; i < 12; i++) add(Cast.portrait(G.routeCaptain(i + 1)))
    for (let i = 0; i < 7; i++) {
      for (const source of ['Dockmaster', 'Informant']) add(Cast.portrait(Cast.source({ source, p: i })))
      for (const office of ['port', 'navy', 'civil']) add(Cast.portrait(office + i))
    }
    for (const [name] of G.H.companions) add(Cast.portrait(name))
    for (const key of G.T.rivals) {
      add(Cast.portrait(key))
      if (Cast.enemy({ name: key }) !== Cast.portrait(key, 'cast-small')) throw Error(key)
    }
    for (let i = 0; i < 6; i++) {
      const hunt = G.F.hunt({ ...s, admiralty: { cleared: i } })
      add(Cast.portrait(hunt.name))
    }
    if (Cast.episodes.length !== G.P.episodes.length) throw Error('Missing episode')
    for (const key of Cast.episodes) add(Cast.portrait(key))
    for (const key of Cast.objectives) add(Cast.portrait(key))
    for (const key of Cast.incidents.filter(Boolean)) add(Cast.portrait(key))
    for (const key of [
      'The Gilded Crown',
      'Marlin Line',
      'smuggler',
      'chartmaker',
      'cutter',
      'grower',
      'Crown patrol',
      'Tomás',
      'Elias',
      'Nella',
      'messenger',
      'The Shrike',
      'Mara Vane',
    ])
      add(Cast.portrait(key))
    return people.size
  })
  assert.equal(count, 80 + 6 + 3) // New paintings, original officers and bosses, rival captains
  assert.deepEqual(errors, [])
  await context.close()
  console.log(
    'PASS',
    engine.name(),
    'portrait loading, narrow layouts, elections, trade hires and recurring rivals'
  )
})
