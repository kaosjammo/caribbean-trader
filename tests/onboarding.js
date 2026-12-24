const { launch } = require('./launch')
const assert = require('node:assert/strict')
const path = require('node:path')
const { pathToFileURL } = require('node:url')
const G = require('../engine.js')

async function testOnboarding(browser, name) {
  const ctx = await browser.newContext({
    offline: true,
    viewport: { width: 1280, height: 740 },
    reducedMotion: 'reduce',
  })
  const p = await ctx.newPage()
  p.setDefaultTimeout(5000)
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  p.on('request', (r) => {
    if (/^https?:/.test(r.url())) errors.push(r.url())
  })

  const click = (cmd) =>
    p
      .locator(
        'dialog[open] button[data-do="' +
          cmd +
          '"], body:not(:has(dialog[open])) #game button[data-do="' +
          cmd +
          '"]'
      )
      .last()
      .click()
  const read = () => p.evaluate(() => JSON.parse(localStorage.getItem('caribbean-trader-v1')))
  const load = async (state) => {
    await p.evaluate((raw) => localStorage.setItem('caribbean-trader-v1', raw), JSON.stringify(state))
    await p.reload()
  }

  await p.goto(pathToFileURL(path.resolve(name)).href)
  await p.evaluate(() => document.fonts.ready)

  // 1. Free Play drops straight onto Port Royal (no forced Careers -> Company detour)
  await click('free')
  assert.equal(await p.locator('dialog[open]').count(), 0)
  assert.equal(await p.locator('h1').textContent(), 'Port Royal')
  assert.equal((await read()).world.mode, 'free')
  assert.equal((await read()).empirePending, true)

  // 2. Completing Guided Walkthrough graduates into Story Mode (no Classic dead-end)
  await p.evaluate(() => localStorage.clear())
  await p.reload()
  await click('tutorial')
  const tutorialSteps = [
    'market',
    'maxbuy',
    'buy',
    'chart',
    'dest 1',
    'mode safe',
    'sail',
    'quests',
    'complete',
    'close',
    'market',
    'maxsell',
    'sell',
    'close',
    'crew',
    'hire 0',
    'finish',
  ]
  for (const step of tutorialSteps) await click(step)
  const grad = await read()
  assert.equal(grad.world.mode, 'story')
  assert.equal(grad.gold, 1494)
  assert.deepEqual(grad.world.decisions, [0])
  assert.ok(grad.passage)
  assert.equal(grad.empirePending, true)

  // 3. Story Mode Chapter 1: above-the-fold decisions, no empireNotice, human-readable stakes
  await p.evaluate(() => localStorage.clear())
  await p.reload()
  await click('story')
  const chapterBody = await p.locator('#panel .body').textContent()
  assert.doesNotMatch(chapterBody, /Empire opens after/)
  assert.match(chapterBody, /Crew rallies/)
  assert.match(chapterBody, /Quick coin/)
  const fitsAboveFold = await p.evaluate(() => {
    const body = document.querySelector('#panel .body')
    const btns = [...document.querySelectorAll('#panel .decisions button')]
    const box = body.getBoundingClientRect()
    return (
      btns.length === 2 &&
      btns.every((b) => {
        const r = b.getBoundingClientRect()
        return r.top >= box.top - 1 && r.bottom <= box.bottom + 1
      })
    )
  })
  assert.ok(fitsAboveFold, 'Chapter 1 decision buttons must fit above the fold on 1280x740')

  // Decide -> straight to Market CTA + clean Day-1 pier (no save-guide clutter, soft spotlight on Market)
  await click('decide 0')
  await click('close')
  assert.equal(await p.locator('.save-guide').count(), 0)
  assert.equal(await p.locator('.pin[data-do="yard"]').count(), 0)
  assert.equal(await p.locator('.pin[data-do="governor"]').count(), 0)
  assert.equal(await p.locator('.pin.nudge').getAttribute('data-do'), 'market')
  // Soft spotlight never disables other buttons
  assert.equal(await p.locator('.pin[data-do="tavern"]').isDisabled(), false)

  // 4. Market on Voyage 1: festival badge, arrival profit preview, live update + nudge shift, no Compare ports yet
  await click('market')
  assert.equal(await p.locator('[data-do="planner"]').count(), 0)
  assert.match(await p.locator('.festival-tag').textContent(), /Havana festival/)
  assert.match(await p.locator('.trade-preview').textContent(), /Havana festival/)
  assert.doesNotMatch(await p.locator('.order .hint').textContent(), /0% customs/)
  assert.equal(await p.locator('#panel .nudge').getAttribute('data-do'), 'maxbuy')
  await click('maxbuy')
  assert.equal(await p.locator('#panel .nudge').getAttribute('data-do'), 'buy')
  assert.match(await p.locator('.trade-preview').textContent(), /sell 20/)
  await click('buy')
  assert.equal(await p.locator('#panel .nudge').getAttribute('data-do'), 'chart')

  // 5. Chart on Voyage 1: soft spotlight guides Cautious -> Sail
  await click('chart')
  assert.equal(await p.locator('#panel .nudge').getAttribute('data-do'), 'mode safe')
  await click('mode safe')
  assert.equal(await p.locator('#panel .nudge').getAttribute('data-do'), 'sail')
  await click('sail')

  // 6. Havana Arrival: first-voyage celebration banner + auto-save toast + nudge on Collect rewards
  assert.match(await p.locator('.profit-banner').textContent(), /Made Havana in time/)
  assert.equal(await p.locator('#panel .nudge').getAttribute('data-do'), 'quests')
  await click('quests')
  assert.equal(await p.locator('#panel .nudge').getAttribute('data-do'), 'complete')
  await click('complete')
  await click('decide 0')
  await click('close')

  // Coaching stays alive past Chapter 1 even with Passage active!
  await click('market')
  assert.equal(await p.locator('.mentor-tip').count(), 1)
  assert.equal(await p.locator('#panel .nudge').getAttribute('data-do'), 'maxsell')
  await click('maxsell')
  assert.equal(await p.locator('#panel .nudge').getAttribute('data-do'), 'sell')
  await click('sell')

  // First-haul profit celebration banner appears right after selling rum!
  assert.match(await p.locator('.profit-banner').textContent(), /First voyage haul/)
  await click('crew')
  // Crew at Voyage 1 hides Specialists & Company
  assert.equal(await p.locator('[data-do="specialists"]').count(), 0)
  assert.equal(await p.locator('[data-do="company"]').count(), 0)
  assert.equal(await p.locator('#panel .nudge').getAttribute('data-do'), 'hire 0')
  await click('hire 0')
  await click('close')

  // 7. Progressive disclosure at Voyage 1: Fleet & Tavern curated
  await click('fleet')
  assert.equal(await p.locator('[data-do="empire"]').count(), 0)
  assert.equal(await p.locator('[data-do="cabin"]').count(), 0)
  assert.equal(await p.locator('[data-do="company"]').count(), 0)
  assert.equal(await p.locator('[data-do="passage"]').count(), 0)
  await click('close')
  await click('tavern')
  assert.equal(await p.locator('[data-do="jobs"]').count(), 0)
  assert.equal(await p.locator('[data-do="salon"]').count(), 0)
  assert.ok((await p.locator('.row.lead').count()) <= 3)
  await click('close')

  // 8. First sea battle coaching: live battle-tip, hidden ammo bar, .nudge on Brace/Surge
  const fight = G.start(77)
  fight.world.mode = 'story'
  fight.world.mentor = true
  fight.dismissedLesson = true
  fight.world.decisions = [0, 0]
  fight.stage = 1
  fight.stats.voyages = 2
  G.sail(fight, 2, 'raid')
  assert.ok(fight.battle)
  fight.battle.round = 2 // Heavy assault round
  await load(fight)
  assert.equal(await p.locator('.tactics').count(), 0)
  assert.match(await p.locator('.battle-tip').textContent(), /Brace/)
  assert.equal(await p.locator('.battle-keys .nudge').getAttribute('data-do'), 'turn brace')
  await click('turn brace')
  if ((await read()).battle) {
    assert.match(await p.locator('.battle-tip').textContent(), /Surge/)
    assert.equal(await p.locator('.battle-keys .nudge').getAttribute('data-do'), 'turn surge')
  }

  // 9. Staggered milestones: Day-10 grace notice, Voyage 5 Captain's Papers (no Empire!), Voyage 8 Empire + Stronghold
  const v5 = G.start(99)
  v5.world.mode = 'story'
  v5.world.mentor = true
  v5.dismissedLesson = true
  v5.world.decisions = [0, 0]
  v5.stage = 1
  v5.empirePending = true
  v5.stats.voyages = 3
  v5.day = 5
  v5.food = 30
  assert.ok(G.sail(v5, 1, 'safe'))
  if (v5.world.event !== null) G.W.resolve(v5, false)
  v5.day = 9
  v5.stats.voyages = 4
  await load(v5)
  assert.match(await p.locator('.grace-notice').textContent(), /day 10/)
  assert.match(await p.locator('.horizon-teaser').textContent(), /Captain’s Papers/)

  v5.stats.voyages = 5
  v5.day = 11
  await load(v5)
  assert.equal(v5.empire, undefined)
  assert.match(await p.locator('.horizon-unlock').textContent(), /Sign your Captain’s Papers/)
  assert.match(await p.locator('.grace-notice').textContent(), /Day 11/)

  const v8 = G.start(101)
  v8.world.mode = 'story'
  v8.world.mentor = true
  v8.dismissedLesson = true
  v8.world.decisions = [0, 0]
  v8.stage = 1
  v8.empirePending = true
  v8.stats.voyages = 7
  v8.food = 30
  await load(v8)
  await click('chart')
  await click('mode safe')
  await click('sail')
  if ((await read()).world.event !== null)
    await p.locator('button[data-do^="resolve"]:enabled').last().click()
  const after8 = await read()
  assert.ok(after8.empire, 'Empire opens automatically at crossing 8')
  assert.match(await p.locator('.horizon-unlock').textContent(), /Five houses/)
  await click('close')
  await click('fleet')
  assert.equal(await p.locator('[data-do="passage"]').count(), 1)
  assert.equal(await p.locator('[data-do="empire"]').count(), 1)

  // 10. Mobile layout sanity (390x844) on Chapter 1 and Market with new preview/festival tag
  await p.setViewportSize({ width: 390, height: 844 })
  await p.evaluate(() => localStorage.clear())
  await p.reload()
  await click('story')
  const mobileStoryOverflow = await p.evaluate(
    () =>
      document.querySelector('#panel .body').scrollWidth -
      document.querySelector('#panel .body').clientWidth
  )
  assert.ok(mobileStoryOverflow <= 2, 'mobile story overflow ' + mobileStoryOverflow)
  await click('decide 0')
  await click('cargo 2')
  const mobileMarketOverflow = await p.evaluate(
    () =>
      document.querySelector('#panel .body').scrollWidth -
      document.querySelector('#panel .body').clientWidth
  )
  assert.ok(mobileMarketOverflow <= 2, 'mobile market overflow ' + mobileMarketOverflow)

  assert.deepEqual(errors, [])
  await ctx.close()
  console.log('PASS onboarding journey, progressive disclosure, spotlights & mobile · ' + name)
}

;(async () => {
  const browser = await launch()
  try {
    for (const name of process.argv[2]
      ? [process.argv[2]]
      : ['index.html', 'dist/Caribbean Trader.html'])
      await testOnboarding(browser, name)
  } finally {
    await browser.close()
  }
})().catch((err) => {
  console.error(err)
  process.exitCode = 1
})
