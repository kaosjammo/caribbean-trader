// Compare local standalone builds in alternating order, in fresh offline
// contexts. No hard timing thresholds since these depend on host load.
const { chromium } = require('playwright')
const { pathToFileURL } = require('node:url')
const assert = require('node:assert/strict')
async function measure(browser, file) {
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
    deviceScaleFactor: 2,
    offline: true,
  })
  try {
    const page = await context.newPage()
    await page.goto(pathToFileURL(file).href)
    await page.waitForFunction(() => performance.getEntriesByName('first-contentful-paint').length > 0)
    const result = await page.evaluate(async () => {
      await document.fonts.ready
      const fcp = performance.getEntriesByName('first-contentful-paint')[0].startTime
      const images = [...document.querySelectorAll('img[id^=atlas-]')].filter((a) =>
        a.hasAttribute('src')
      ).length
      const click = (cmd) => document.querySelector('[data-do="' + cmd + '"]').click()
      click('dismiss')
      click('market')
      const range = document.querySelector('.qty input[type=range]')
      const button = document.querySelector('#prices button')
      const update = (i) => {
        range.value = 1 + (i % 24)
        range.dispatchEvent(new Event('input', { bubbles: true }))
      }
      for (let i = 0; i < 24; i++) update(i)
      const start = performance.now()
      for (let i = 0; i < 240; i++) update(i)
      const elapsed = performance.now() - start
      return {
        fcp,
        elapsed,
        images,
        retained: button.isConnected,
        quantity: document.querySelector('.qty input[type=number]').value,
      }
    })
    assert.equal(result.quantity, '24')
    return result
  } finally {
    await context.close()
  }
}
;(async () => {
  const browser = await chromium.launch()
  const files = process.argv.slice(2)
  if (!files.length) files.push('dist/Caribbean Trader.html')
  const runs = new Map(files.map((f) => [f, []]))
  try {
    for (let i = 0; i < 5; i++) {
      for (const f of files) runs.get(f).push(await measure(browser, f))
      files.reverse()
    }
    for (const [file, rows] of runs) {
      const median = (k) => rows.map((r) => r[k]).sort((a, b) => a - b)[2]
      console.log(
        file,
        '· five-run median · first contentful paint',
        median('fcp'),
        'ms · 240 slider inputs',
        median('elapsed').toFixed(1),
        'ms · atlas sources at launch',
        rows[0].images,
        '· retained buttons',
        rows.every((r) => r.retained)
      )
    }
  } finally {
    await browser.close()
  }
})().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
