// Keep animation on for a busy Great Hall, then check the room goes idle.
// Pointer events can coalesce between frames, especially on WebKit.
const G = require('../engine')
const { touch, run, engine, assert } = require('./touch')
run(async (browser) => {
  const { p, context, load, tap, errors } = await touch(browser)
  await p.emulateMedia({ reducedMotion: 'no-preference' })
  const s = G.restore(JSON.stringify(require('./fixtures/wager-3.0.json')))
  s.club.game = null
  s.home.room = 1
  s.home.party = 0
  for (let i = 0; i < 72; i++)
    assert.ok(G.H.place(s, 23, (i % 12) * 92 + 70, 265 + Math.floor(i / 12) * 75))
  await p.addInitScript(() => {
    window.draws = 0
    const clear = CanvasRenderingContext2D.prototype.clearRect
    CanvasRenderingContext2D.prototype.clearRect = function (...args) {
      if (this.canvas.id === 'island') window.draws++
      return clear.apply(this, args)
    }
  })
  await load(s)
  await p.waitForFunction(() => window.draws >= 4)
  const canvas = p.locator('#island')
  const r = await canvas.boundingBox()
  const x = r.x + r.width * 0.5,
    y = r.y + r.height * 0.25
  await p.mouse.move(x, y)
  await p.mouse.down()
  const n = await p.evaluate(() => window.draws)
  await p.mouse.move(x + 120, y, { steps: 30 })
  await p.mouse.up()
  const m = await p.evaluate(() => window.draws)
  assert.ok(m - n > 1)
  assert.equal(await p.locator('.builder .body').evaluate((el) => el.scrollTop), 0)
  await tap('catalog')
  const idle = await p.evaluate(async () => {
    const old = window.draws
    for (let frame = 0; frame < 10; frame++)
      await new Promise((resolve) => requestAnimationFrame(resolve))
    return window.draws - old
  })
  assert.equal(idle, 0)
  assert.deepEqual(errors, [])
  await context.close()
  console.log(
    'PASS',
    engine.name(),
    s.home.items.length,
    'pieces, active party, 30 pan events,',
    m - n,
    'redraws,',
    idle,
    'after leaving'
  )
})
