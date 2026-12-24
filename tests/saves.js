const { launch } = require('./launch')
const assert = require('node:assert/strict')
const path = require('node:path')
const { pathToFileURL } = require('node:url')
const fs = require('node:fs')
const G = require('../engine.js')

async function testSlots(browser, name) {
  const context = await browser.newContext({
    offline: true,
    viewport: { width: 1280, height: 800 },
    reducedMotion: 'reduce',
  })
  const p = await context.newPage()
  p.setDefaultTimeout(4500)
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  p.on('request', (r) => {
    if (/^https?:/.test(r.url())) errors.push(r.url())
  })

  const click = (what) =>
    p
      .locator(
        'dialog[open] button[data-do="' +
          what +
          '"], body:not(:has(dialog[open])) #game button[data-do="' +
          what +
          '"]'
      )
      .last()
      .click()

  await p.goto(pathToFileURL(path.resolve(name)).href)

  // Title screen shows explicit save bar and fits on tiny mobile/desktop viewports
  await p.locator('.save-bar').waitFor()
  for (const [w, h] of [
    [320, 480],
    [568, 320],
    [390, 844],
    [844, 390],
    [1280, 800],
  ]) {
    await p.setViewportSize({ width: w, height: h })
    const issues = await p.evaluate(() => {
      const root = document.querySelector('#game')
      const bad = []
      if (document.body.scrollWidth > document.body.clientWidth + 3) bad.push('body overflow')
      for (const el of root.querySelectorAll('button')) {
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
          bad.push(el.dataset.do + ' clipped/obscured')
      }
      return bad
    })
    assert.deepEqual(issues, [], 'title issues at ' + w + 'x' + h)
  }

  // Start a Classic game in Slot 1 -> first-play save guide appears and doesn't obscure pins
  await click('dismiss')
  await p.locator('.save-guide').waitFor()
  for (const [w, h] of [
    [1280, 800],
    [1024, 700],
    [390, 844],
    [320, 568],
    [844, 390],
  ]) {
    await p.setViewportSize({ width: w, height: h })
    const obscured = await p.evaluate(() => {
      const bad = []
      for (const el of document.querySelectorAll('#game button')) {
        const r = el.getBoundingClientRect()
        if (!r.width) continue
        const centre = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)
        if (!el.contains(centre)) bad.push(el.dataset.do + ' covered by ' + centre?.className)
      }
      return bad
    })
    assert.deepEqual(obscured, [], 'harbour guide overlap at ' + w + 'x' + h)
  }

  await p.setViewportSize({ width: 1280, height: 800 })
  await click('dismissguide')
  assert.equal(await p.locator('.save-guide').count(), 0)
  await p.reload()
  assert.equal(await p.locator('.save-guide').count(), 0)

  // Make distinct progress in Slot 1 (buy rum, sail to Havana)
  await click('market')
  await p.getByLabel('Quantity', { exact: true }).fill('10')
  await click('buy')
  await click('chart')
  await click('mode safe')
  await click('sail')
  await click('close')
  assert.equal(await p.locator('h1').textContent(), 'Havana')

  // Open Save slots & backups -> verify explainer + save copy to Slot 2
  await click('settings')
  await click('slots')
  await p.getByText('How saving works').waitFor()
  await click('copyslot 1')
  await p.getByText(/Saved a copy of your voyage to Slot 2/).waitFor()

  // Start a fresh Free Play voyage in Slot 3
  await click('newslot 2')
  await p.locator('.opening').waitFor()
  await click('free')
  assert.equal(await p.locator('h1').textContent(), 'Port Royal')

  // Reloading keeps Slot 3 active (Port Royal, Free Play)
  await p.reload()
  assert.equal(await p.locator('h1').textContent(), 'Port Royal')
  assert.equal(await p.evaluate(() => localStorage.getItem('caribbean-trader-slot')), '2')

  // Download a backup file from Slot 1 directly while active on Slot 3
  await click('settings')
  await click('slots')
  const dlPromise = p.waitForEvent('download')
  await click('exportslot 0')
  const download = await dlPromise
  assert.match(download.suggestedFilename(), /^Caribbean-Trader-Slot1-Day-\d+\.json$/)
  const exportedState = G.restore(fs.readFileSync(await download.path(), 'utf8'))
  assert.equal(exportedState.port, 1) // Havana

  // Switch back to Slot 1 and confirm Havana state is intact
  await click('loadslot 0')
  assert.equal(await p.locator('h1').textContent(), 'Havana')

  // Overwrite occupied Slot 2 -> requires confirmation
  await click('settings')
  await click('slots')
  await click('copyslot 1')
  await p.getByText('Overwrite Slot 2?').waitFor()
  await click('confirmcopy 1')
  await p.getByText(/Saved a copy of your voyage to Slot 2/).waitFor()

  // Delete inactive Slot 2 -> requires confirmation
  await click('deleteslot 1')
  await p.getByText('Delete Slot 2?').waitFor()
  await click('confirmdelete 1')
  assert.equal(await p.evaluate(() => localStorage.getItem('caribbean-trader-v1-slot-2')), null)

  // Import the Slot 1 backup file into empty Slot 2 without overwriting Slot 1 or Slot 3
  await p.locator('#import').setInputFiles(await download.path())
  await p.getByText('Choose destination slot').waitFor()
  await click('importtarget 1')
  await click('replace')
  assert.equal(await p.evaluate(() => localStorage.getItem('caribbean-trader-slot')), '1')
  assert.equal(await p.locator('h1').textContent(), 'Havana')
  assert.ok(await p.evaluate(() => localStorage.getItem('caribbean-trader-v1') !== null))
  assert.ok(await p.evaluate(() => localStorage.getItem('caribbean-trader-v1-slot-3') !== null))

  // Clear active Slot 2 -> returns to title screen and leaves slot empty
  await click('settings')
  await click('slots')
  await click('deleteslot 1')
  await click('confirmdelete 1')
  await p.locator('.opening').waitFor()
  assert.equal(await p.evaluate(() => localStorage.getItem('caribbean-trader-v1-slot-2')), null)

  // Verify Save slots modal fits cleanly on narrow 390px phone screen with zero horizontal overflow
  await p.setViewportSize({ width: 390, height: 844 })
  await click('slots')
  const over = await p.evaluate(() =>
    [document.body, document.querySelector('.body')].map((e) => e.scrollWidth - e.clientWidth)
  )
  assert.ok(Math.max(...over) < 3, 'slots overflow at 390px: ' + over)

  assert.deepEqual(errors, [])
  await context.close()
  console.log('PASS multiple save slots, file backup/import picker and first-play guide · ' + name)
}

;(async () => {
  const browser = await launch()
  try {
    for (const name of process.argv[2]
      ? [process.argv[2]]
      : ['index.html', 'dist/Caribbean Trader.html'])
      await testSlots(browser, name)
  } finally {
    await browser.close()
  }
})().catch((err) => {
  console.error(err)
  process.exitCode = 1
})
