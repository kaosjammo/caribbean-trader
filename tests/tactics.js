const G = require('../engine')
const { touch, run, engine, assert } = require('./touch')
run(async (browser) => {
  const { p, context, read, load, fit, tap, resize, snap, errors } = await touch(browser)
  const s = G.start(2025)
  s.gold = 9000
  s.dismissedLesson = true
  assert.ok(G.X.start(s))
  assert.ok(G.purchase(s, 1))
  assert.ok(G.purchase(s, 1))
  assert.ok(G.C.duty(s, 7))
  assert.ok(G.sail(s, 1, 'raid'))
  await load(s)
  const trigger = p.locator('[data-do="brief fleet"]')
  for (const [width, height] of [
    [320, 480],
    [360, 640],
    [568, 320],
    [640, 360],
    [1100, 700],
  ]) {
    await resize(width, height)
    await fit('tactics', '.theatre button')
    await trigger.focus()
    await p.keyboard.press('Enter')
    await p.locator('.sea-guide').waitFor()
    await p.keyboard.press('Escape')
    await p.keyboard.press('Escape')
    assert.ok(await trigger.evaluate((el) => el === document.activeElement && el.closest('dialog').open))
    await tap('brief fleet')
    await tap('form circle')
    await tap('ammo heated')
    assert.equal((await read()).battle.form, 'circle')
    await fit('circle', '.theatre button')
    if ([360, 1100].includes(width)) await snap('orders-' + width)
  }
  await resize(360, 640)
  await tap('turn press')
  await p.reload()
  assert.equal((await read()).battle.foes[0].fire, 2)
  assert.equal(await p.locator('.tactics [aria-pressed=true]').innerText(), 'Heated')
  await tap('brief fleet')
  await snap('orders-guide')
  await tap('form broadside')
  await tap('ammo grape')
  await tap('turn press')
  assert.equal((await read()).battle.foes[0].fire, 1)
  assert.deepEqual(errors, [])
  console.log(
    engine.name(),
    'offline formations, keyboard, target visibility, heated shot and battle reload OK'
  )
  await context.close()
})
