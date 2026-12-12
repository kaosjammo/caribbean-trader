// Use real touch input in offline browser contexts. These are not device tests.
const { engine, launch } = require('./launch')
const { resolve } = require('node:path')
const { pathToFileURL } = require('node:url')
const assert = require('node:assert/strict')
const fs = require('node:fs')

const file = pathToFileURL(resolve(process.argv[2] || 'dist/Caribbean Trader.html')).href
const out = 'test-results/' + engine.name()
fs.mkdirSync(out, { recursive: true })

async function touch(browser) {
  const context = await browser.newContext({
    hasTouch: true,
    isMobile: engine.name() !== 'firefox',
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
  const snap = async (tag) => {
    // CSS backgrounds and the resize observer may land a frame after layout.
    await p.evaluate(async () => {
      const map = document.querySelector('.map')
      if (map) {
        const chart = new Image()
        chart.src = getComputedStyle(map).backgroundImage.slice(5, -2)
        await chart.decode()
      }
      await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(() => done())))
    })
    await p.screenshot({ path: out + '/' + tag + '.jpg', quality: 88, scale: 'css' })
  }
  await p.goto(file)
  return { p, context, read, load, fit, tap, resize, snap, errors }
}
function run(play) {
  ;(async () => {
    const browser = await launch()
    try {
      await play(browser)
    } finally {
      await browser.close()
    }
  })().catch((err) => {
    console.error(err)
    process.exitCode = 1
  })
}
module.exports = { touch, run, engine, out, assert }
