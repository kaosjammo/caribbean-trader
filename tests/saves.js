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

  // Start a Classic game in Slot 1 -> Day 1 pier stays unobstructed; save guide appears after first voyage
  await click('dismiss')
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

  // First-voyage save guide appears in Havana and doesn't obscure any controls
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

  // Import the Slot 1 backup file -> cancelling clears pending state cleanly
  await p.locator('#import').setInputFiles(await download.path())
  await p.getByText('Choose destination slot').waitFor()
  await click('slots')
  await click('close')
  await click('settings')
  await click('reset')
  await p.getByText('Replace this game?').waitFor()
  await click('settings')

  // Import into empty Slot 2 without overwriting Slot 1 or Slot 3
  await p.locator('#import').setInputFiles(await download.path())
  await p.getByText('Choose destination slot').waitFor()
  await click('importtarget 1')
  await click('replace')
  assert.equal(await p.evaluate(() => localStorage.getItem('caribbean-trader-slot')), '1')
  assert.equal(await p.locator('h1').textContent(), 'Havana')
  assert.ok(await p.evaluate(() => localStorage.getItem('caribbean-trader-v1') !== null))
  assert.ok(await p.evaluate(() => localStorage.getItem('caribbean-trader-v1-slot-3') !== null))

  // Replace an occupied slot via import & verify Download Slot first works and stale backup clears
  await click('settings')
  await click('slots')
  const dl2Promise = p.waitForEvent('download')
  await click('exportslot 1')
  const dl2 = await dl2Promise
  assert.ok(
    await p
      .locator('.slot-card.active')
      .getByText(/File backup Just now/)
      .isVisible()
  )

  await p.locator('#import').setInputFiles(await dl2.path())
  await click('importtarget 1')
  const dlConfirmPromise = p.waitForEvent('download')
  await click('exportslot 1')
  await dlConfirmPromise
  await click('replace')
  await click('settings')
  await click('slots')
  assert.ok(
    await p
      .locator('.slot-card.active')
      .getByText(/No file backup yet/)
      .isVisible()
  )

  // Clear active Slot 2 -> returns to title screen and leaves slot empty
  await click('deleteslot 1')
  await click('confirmdelete 1')
  await p.locator('.opening').waitFor()
  assert.equal(await p.evaluate(() => localStorage.getItem('caribbean-trader-v1-slot-2')), null)

  // Verify Save slots modal fits cleanly at 320px and 390px with zero horizontal overflow
  for (const [w, h] of [
    [320, 568],
    [390, 844],
  ]) {
    await p.setViewportSize({ width: w, height: h })
    await click('slots')
    const over = await p.evaluate(() =>
      [document.body, document.querySelector('.body')].map((e) => e.scrollWidth - e.clientWidth)
    )
    assert.ok(Math.max(...over) < 3, 'slots overflow at ' + w + ': ' + over)
    await click('close')
  }

  // Test Story mode: Day 1 pier is clean; after Voyage 1 saveGuide appears with zero overlap at 390x844
  await p.setViewportSize({ width: 390, height: 844 })
  await p.evaluate(() => localStorage.clear())
  await p.reload()
  await click('story')
  await click('decide 0')
  await click('close')
  assert.equal(await p.locator('.save-guide').count(), 0)
  await click('market')
  await click('maxbuy')
  await click('buy')
  await click('chart')
  await click('mode safe')
  await click('sail')
  await click('close')
  await p.locator('.save-guide').waitFor()
  const storyOverlaps = await p.evaluate(() => {
    const bad = []
    for (const el of document.querySelectorAll('#game button')) {
      const r = el.getBoundingClientRect()
      if (!r.width) continue
      const centre = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)
      if (!el.contains(centre)) bad.push(el.dataset.do + ' covered by ' + centre?.className)
    }
    return bad
  })
  assert.deepEqual(storyOverlaps, [], 'story mode harbour guide overlap at 390x844')

  // Test legacy caribbean-trader-v1 upgrade in place (no slot/meta keys)
  const legacy = G.start(9)
  G.sail(legacy, 2, 'safe')
  legacy.report = null
  await p.evaluate((raw) => {
    localStorage.clear()
    localStorage.setItem('caribbean-trader-v1', raw)
  }, JSON.stringify(legacy))
  await p.reload()
  assert.equal(await p.locator('h1').textContent(), 'Nassau')

  // Test corrupt active slot is NOT silently overwritten on click and shows Unreadable badge
  await p.evaluate(() => {
    localStorage.clear()
    localStorage.setItem('caribbean-trader-v1', '{broken-json')
  })
  await p.reload()
  await click('slots')
  assert.equal(await p.evaluate(() => localStorage.getItem('caribbean-trader-v1')), '{broken-json')
  await p.getByText('Active · Unreadable').waitFor()
  await click('deleteslot 0')
  await click('confirmdelete 0')
  assert.equal(await p.evaluate(() => localStorage.getItem('caribbean-trader-v1')), null)

  // Test blocked/quota-exceeded storage: live voyage stays visible with Download button & safe switch guard
  const blockedCtx = await browser.newContext({
    offline: true,
    viewport: { width: 1280, height: 800 },
    reducedMotion: 'reduce',
  })
  const bp = await blockedCtx.newPage()
  bp.setDefaultTimeout(4500)
  const bpErrors = []
  bp.on('pageerror', (e) => bpErrors.push(e.message))
  await bp.addInitScript(() => {
    const origSet = Storage.prototype.setItem
    Storage.prototype.setItem = function (k, v) {
      if (window.__blockStorage) throw new Error('QuotaExceededError')
      return origSet.call(this, k, v)
    }
  })
  const bClick = (what) =>
    bp
      .locator(
        'dialog[open] button[data-do="' +
          what +
          '"], body:not(:has(dialog[open])) #game button[data-do="' +
          what +
          '"]'
      )
      .last()
      .click()
  await bp.goto(pathToFileURL(path.resolve(name)).href)
  await bp.evaluate(() => {
    window.__blockStorage = true
  })
  await bClick('dismiss')
  await bClick('settings')
  await bClick('slots')
  await bp.getByText('Active · Local save off').waitFor()
  const blockedDlPromise = bp.waitForEvent('download')
  await bClick('exportslot 0')
  const blockedDl = await blockedDlPromise
  assert.match(blockedDl.suggestedFilename(), /^Caribbean-Trader-Slot1-Day-1\.json$/)
  await bClick('newslot 1')
  await bp.getByText(/Could not save Slot 1 locally/).waitFor()
  assert.deepEqual(bpErrors, [])
  await blockedCtx.close()

  // Test Web Share API path (success, AbortError, and fallback download on error)
  const shareCtx = await browser.newContext({
    offline: true,
    viewport: { width: 1280, height: 800 },
    reducedMotion: 'reduce',
  })
  const sp = await shareCtx.newPage()
  sp.setDefaultTimeout(4500)
  const spErrors = []
  sp.on('pageerror', (e) => spErrors.push(e.message))
  await sp.addInitScript(() => {
    window.__shareMode = 'ok'
    window.__sharedFiles = []
    Object.defineProperty(navigator, 'canShare', {
      configurable: true,
      value: (data) => Boolean(data && Array.isArray(data.files) && data.files.length === 1),
    })
    Object.defineProperty(navigator, 'share', {
      configurable: true,
      value: async (data) => {
        if (window.__shareMode === 'abort') {
          const e = new Error('cancelled')
          e.name = 'AbortError'
          throw e
        }
        if (window.__shareMode === 'fail') throw new Error('NotAllowedError')
        window.__sharedFiles.push({
          keys: Object.keys(data),
          name: data.files[0].name,
        })
      },
    })
  })
  const sClick = (what) =>
    sp
      .locator(
        'dialog[open] button[data-do="' +
          what +
          '"], body:not(:has(dialog[open])) #game button[data-do="' +
          what +
          '"]'
      )
      .last()
      .click()
  await sp.goto(pathToFileURL(path.resolve(name)).href)
  await sClick('dismiss')
  await sClick('settings')
  await sClick('slots')
  await sClick('shareslot 0')
  await sp.getByText('Backup file shared.').waitFor()
  const shared = await sp.evaluate(() => window.__sharedFiles)
  assert.deepEqual(shared[0].keys, ['files'])
  assert.match(shared[0].name, /^Caribbean-Trader-Slot1-Day-1\.json$/)

  await sp.evaluate(() => {
    window.__shareMode = 'abort'
  })
  await sClick('shareslot 0')

  await sp.evaluate(() => {
    window.__shareMode = 'fail'
  })
  const fallbackDl = sp.waitForEvent('download')
  await sClick('shareslot 0')
  await fallbackDl
  assert.deepEqual(spErrors, [])
  await shareCtx.close()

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
