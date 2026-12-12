// Use real touch input in offline browser contexts. These are not device tests.
const { chromium, webkit } = require('playwright')
const { resolve } = require('node:path')
const { pathToFileURL } = require('node:url')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const G = require('../engine.js')
const file = pathToFileURL(resolve(process.argv[2] || 'dist/Caribbean Trader.html')).href
const engine = process.env.BROWSER === 'webkit' ? webkit : chromium
const out = 'test-results/' + engine.name()
fs.mkdirSync(out, { recursive: true })

async function play(browser) {
  const context = await browser.newContext({
    hasTouch: true,
    isMobile: true,
    deviceScaleFactor: 2,
    offline: true,
    reducedMotion: 'reduce',
    viewport: { width: 390, height: 844 },
  })
  const p = await context.newPage()
  p.setDefaultTimeout(6000)
  const errors = []
  p.on('pageerror', (err) => errors.push(err.message))
  p.on('request', (r) => {
    if (/^https?:/.test(r.url())) errors.push(r.url())
  })
  const read = () => p.evaluate(() => JSON.parse(localStorage.getItem('caribbean-trader-v1')))
  const load = async (s) => {
    await p.evaluate((s) => localStorage.setItem('caribbean-trader-v1', JSON.stringify(s)), s)
    await p.reload()
  }
  const fit = async (label, check = '') => {
    await p.evaluate(() => document.fonts.ready)
    const issues = await p.evaluate((sel) => {
      const root = document.querySelector('dialog[open]') || document.querySelector('#game')
      const issues = []
      for (const el of [
        document.body,
        root,
        ...root.querySelectorAll('.body,.controls,.title,.stock,.price-table,button'),
      ]) {
        if (el.scrollWidth > el.clientWidth + 3 && !el.matches('.pin,.set-sail'))
          issues.push(el.className + ' overflow ' + (el.scrollWidth - el.clientWidth))
      }
      if (sel)
        for (const el of root.querySelectorAll(sel)) {
          const r = el.getBoundingClientRect()
          if (!r.width) continue
          const centre = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)
          if (
            !el.contains(centre) ||
            r.left < -1 ||
            r.right > innerWidth + 1 ||
            r.top < -1 ||
            r.bottom > innerHeight + 1
          )
            issues.push(
              el.dataset.do +
                ' obscured ' +
                [r.x, r.y, r.width, r.height].map(Math.round) +
                ' by ' +
                centre?.outerHTML.slice(0, 50)
            )
        }
      return issues
    }, check)
    if (issues.length) errors.push(label + ' ' + p.viewportSize().width + ' ' + issues.join(', '))
  }
  const tap = (act) =>
    p
      .locator(
        'dialog[open] [data-do="' +
          act +
          '"], body:not(:has(dialog[open])) #game [data-do="' +
          act +
          '"]'
      )
      .last()
      .tap()
  const resize = async (width, height) => {
    await p.setViewportSize({ width, height })
    await p.waitForFunction((w) => innerWidth === w, width)
  }
  const snap = async (tag) => p.screenshot({ path: out + '/' + tag + '.jpg', quality: 88, scale: 'css' })
  await p.goto(file)
  const sizes = [
    [320, 480],
    [320, 568],
    [360, 640],
    [412, 915],
    [568, 320],
    [667, 375],
    [844, 390],
    [768, 1024],
    [390, 844],
  ]
  for (const size of sizes) {
    await resize(...size)
    await fit('title', 'button')
  }
  await snap('start')
  await tap('story')
  await fit('story')
  await snap('story')
  await tap('decide 0')
  await tap('advice')
  await tap('tavern')
  await fit('tavern')
  await tap('compare 1')
  await fit('planner')
  await tap('method safe')
  await tap('back')
  assert.equal(await p.locator('.frame').getAttribute('data-view'), 'tavern')
  await tap('compare 1')
  await tap('method safe')
  await tap('cargo 2')
  await p.getByLabel('Adjust cargo load').fill('8')
  assert.equal(await p.getByLabel('Quantity', { exact: true }).inputValue(), '8')
  await tap('less')
  await tap('more')
  assert.equal(await p.getByLabel('Adjust cargo load').inputValue(), '8')
  await tap('maxbuy')
  await fit('market', '.controls button,#prices button')
  await snap('market')
  await tap('buy')
  assert.equal((await read()).cargo[2], 24)
  await tap('chart')
  await fit('map', '.controls button,.marker,.modes button')
  await snap('map')
  await resize(844, 390)
  await fit('rotate', '.controls button,.marker')
  await tap('sail')
  assert.equal((await read()).port, 1)
  await resize(390, 844)
  await fit('arrival', '.controls button')
  await snap('arrival')
  await tap('close')
  await tap('market')
  await p.locator('.delivery').tap()
  await tap('complete')
  await tap('decide 0')
  await tap('close')
  await snap('port')
  await tap('market')
  await tap('maxsell')
  await tap('sell')
  await tap('close')
  await tap('crew')
  await tap('hire 0')
  await tap('close')
  const earned = await read()
  assert.deepEqual(earned.staff, [0])
  await p.reload()
  assert.deepEqual(await read(), earned)
  await tap('chart')
  await tap('mode raid')
  await tap('sail')
  await fit('battle', '.controls button')
  await snap('battle')
  await tap('turn brace')
  await resize(667, 375)
  await fit('battle', '.controls button')
  await tap('turn yield')
  const s = G.start(21)
  s.dismissedLesson = true
  s.gold = 12345678
  s.food = 1002
  s.world.found = [0, 1, 2]
  await load(s)
  for (const size of sizes) {
    await resize(...size)
    await fit('harbour', 'button')
  }
  for (const view of [
    'chart',
    'market',
    'tavern',
    'crew',
    'fleet',
    'quests',
    'settings',
    'log',
    'yard',
  ]) {
    await tap(view)
    for (const size of [
      [320, 568],
      [568, 320],
      [390, 844],
    ]) {
      await resize(...size)
      await fit(view, view === 'chart' ? '.controls button,.marker' : '.controls button')
    }
    await tap('close')
  }
  assert.deepEqual(errors, [])
  await context.close()
  console.log(
    'PASS touch voyage, screen rotation, offline save, battle and narrow views · ' + engine.name()
  )
}
;(async () => {
  const browser = await engine.launch({
    executablePath: engine === webkit ? process.env.WK_TEST_RUNNER : undefined,
  })
  try {
    await play(browser)
  } finally {
    await browser.close()
  }
})().catch((err) => {
  console.error(err)
  process.exitCode = 1
})
