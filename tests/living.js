const G = require('../engine')
const { touch, run, engine, assert } = require('./touch')
run(async (browser) => {
  const { p, context, read, load, fit, tap, resize, snap, errors } = await touch(browser)
  p.on('pageerror', console.error)
  const rotate = async (label) => {
    for (const size of [
      [320, 480],
      [568, 320],
      [844, 390],
      [768, 1024],
      [1366, 768],
      [360, 640],
      [390, 844],
    ]) {
      await resize(...size)
      await fit(label)
      if ([360, 568, 390].includes(size[0])) await snap(label + size[0])
    }
  }
  await tap('dismiss')
  await tap('fleet')
  await tap('cabin')
  await rotate('papers')
  await p.locator('#capt-name').fill('Luna Reed')
  await tap('portrait 4')
  await tap('origin 3')
  await tap('signpapers')
  assert.equal((await read()).seas.name, 'Luna Reed')
  await rotate('cabin')
  await tap('regalia')
  await rotate('regalia')
  await tap('back')
  await tap('nemeses')
  await rotate('nemeses')
  await tap('pact 0')
  await tap('betray 0')
  await tap('ratify')
  await tap('commissioned rival,0')
  await tap('sail')
  await p.reload()
  assert.equal((await read()).battle.name, 'Red Nell')
  await fit('Red Nell')
  const s = G.start(41)
  s.dismissedLesson = true
  s.world.mode = 'free'
  s.gold = 80000
  const x = G.L.init(s)
  G.L.create(s, 'Morgan', 3, 2)
  G.advance(s, 14)
  s.stats.victories = 4
  x.xp = 32
  for (let i = 0; i < 4; i++) {
    G.purchase(s, 4)
    G.hire(s, i)
  }
  await load(s)
  await tap('fleet')
  await tap('cabin')
  await tap('colours')
  await rotate('colours')
  await tap('marque 0')
  await tap('commissioned commission,0')
  assert.match(await p.locator('.plan').innerText(), /Relief squadron/)
  await tap('back')
  await tap('back')
  await tap('bonds')
  await rotate('bonds')
  await tap('honour 0')
  await tap('giftship 1')
  await fit('gift confirmation', '.controls button')
  assert.equal((await read()).ships.length, 5)
  await tap('back')
  await tap('giftship 1')
  await tap('ratify')
  assert.equal((await read()).ships.length, 4)
  await tap('back')
  await tap('court 0')
  await tap('back')
  await tap('treasure')
  for (let i = 0; i < 3; i++) await tap('mappiece')
  await tap('assemble')
  await rotate('dig')
  const c = (await read()).seas.chart
  await tap('dig ' + (c.seen[0] - 4))
  await p.reload()
  assert.equal((await read()).seas.chart.seen.length, 2)
  await tap('fleet')
  await tap('cabin')
  await tap('treasure')
  for (let j = 0; j < 15; j++) {
    const { seas } = await read()
    if (!seas.chart) break
    const i = seas.chart.tiles.findIndex((_, i) => G.L.reachable(seas.chart, i))
    await tap('dig ' + i)
  }
  await rotate('legend')
  await tap('commissioned serpent,0')
  await tap('sail')
  await p.reload()
  assert.equal((await read()).battle.name, 'The Leviathan')
  await fit('leviathan')
  await snap('leviathan')
  // A save with several simultaneous obligations must keep the free
  // mutiny resolution accessible, then let us act on the port and prisoner.
  x.unrest = true
  x.rivals[1].status = 'captive'
  x.owners[s.port] = 3
  x.unlocked[1] = true
  await load(s)
  await tap('fleet')
  await tap('cabin')
  await tap('bonds')
  await tap('mutiny stand')
  await tap('ratify')
  assert.equal((await read()).staff.length, 3)
  await tap('back')
  await tap('regalia')
  await tap('learn 2')
  await tap('wear 9')
  assert.equal((await read()).seas.wear[2], 1)
  await tap('back')
  await tap('nemeses')
  await tap('enlist 1')
  await tap('ratify')
  assert.equal((await read()).seas.rivals[1].status, 'crew')
  await tap('back')
  await tap('colours')
  await tap('appoint 0')
  assert.equal((await read()).seas.governors[0], 0)
  await fit('governor')
  await tap('commissioned siege,2')
  await tap('sail')
  await p.reload()
  assert.equal((await read()).battle.trip.mission.kind, 'siege')
  assert.deepEqual(errors, [])
  console.log('PASS ' + engine.name() + ' · Living Caribbean touch, layout, voyages and reloads')
  await context.close()
})
