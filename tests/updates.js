// Serve a real old and new index under a GitHub Pages-style subdirectory.
// Long-lived script cache headers exercise the versioned resource URLs.
const assert = require('node:assert/strict')
const fs = require('node:fs')
const http = require('node:http')
const { pathToFileURL } = require('node:url')
const { launch, engine } = require('./launch')
const { version } = require('../version.json')
const battle = require('./fixtures/battle-2.2.json')
const old = '3.99.0'
const root = '/caribbean-trader/'
const types = {
  js: 'text/javascript',
  css: 'text/css',
  html: 'text/html',
  svg: 'image/svg+xml',
  mp3: 'audio/mpeg',
  mp4: 'video/mp4',
  webp: 'image/webp',
  woff2: 'font/woff2',
}
let published = old,
  announced = old,
  visits = 0
const server = http.createServer((req, res) => {
  const url = new URL(req.url, 'http://localhost')
  if (!url.pathname.startsWith(root)) return res.writeHead(404).end()
  const file = url.pathname.slice(root.length) || 'index.html'
  if (file === 'version.json') {
    return res
      .writeHead(200, { 'content-type': 'application/json' })
      .end(JSON.stringify({ version: announced }))
  }
  if (!/^(?:assets\/)?[\w-]+\.\w+$/.test(file) || !fs.existsSync(file)) return res.writeHead(404).end()
  const ext = file.split('.').pop()
  res.setHeader('content-type', types[ext] || 'application/octet-stream')
  if (ext === 'js' || ext === 'css') res.setHeader('cache-control', 'max-age=86400')
  if (file === 'index.html' && req.headers.accept.includes('text/html')) visits++
  if (['index.html', 'updates.js'].includes(file))
    return res.end(fs.readFileSync(file, 'utf8').replaceAll(version, published))
  res.end(fs.readFileSync(file))
})

async function run(browser) {
  const url = 'http://127.0.0.1:' + server.address().port + root + '?from=share#sea'
  const errors = []
  async function open(offline = false) {
    const page = await browser.newPage({
      offline,
      reducedMotion: 'reduce',
      viewport: { width: 1280, height: 800 },
    })
    page.setDefaultTimeout(7000)
    page.on('pageerror', (e) => errors.push(e.message))
    if (offline)
      page.on('request', (r) => {
        if (/^https?:/.test(r.url())) errors.push(r.url())
      })
    await page.goto(offline ? pathToFileURL('dist/Caribbean Trader.html').href : url)
    await page.locator('.opening').waitFor()
    assert.equal(await page.locator('#whats-new').count(), 0)
    return page
  }
  const click = (page, command) =>
    page
      .locator('[data-do="' + command + '"]:visible')
      .last()
      .click()
  const book = '#whats-new[open]'
  const seen = 'caribbean-trader-changelog'
  const current = (p) => p.evaluate(() => Updates.version)
  const voyage = (p) => p.evaluate(() => Saves.load().state)
  const close = async (p) => {
    await p.locator(book + ' button').click()
    await p.locator('#whats-new').waitFor({ state: 'detached' })
  }
  const activity = await open()
  assert.equal(await current(activity), old)
  await click(activity, 'dismiss')
  await click(activity, 'market')
  await activity.getByLabel('Quantity', { exact: true }).fill('7')
  const before = visits
  announced = published = version
  await click(activity, 'buy')
  await activity.locator(book).waitFor()
  assert.equal(await current(activity), version)
  assert.equal(visits, before + 1)
  assert.equal(activity.url(), url)
  assert.equal((await voyage(activity)).cargo[2], 7)
  assert.equal(await activity.evaluate(() => s.cargo[2]), 7)
  assert.equal(await activity.evaluate(() => screen), 'market')
  fs.mkdirSync('test-results', { recursive: true })
  for (const [width, height] of [
    [1280, 800],
    [320, 480],
    [568, 320],
  ]) {
    await activity.setViewportSize({ width, height })
    const good = await activity.locator(book).evaluate((dialog) => {
      const body = dialog.querySelector('.body'),
        button = dialog.querySelector('button')
      const { left, right, top, bottom } = button.getBoundingClientRect()
      return (
        body.scrollWidth <= body.clientWidth + 1 &&
        left >= 0 &&
        right <= innerWidth &&
        top >= 0 &&
        bottom <= innerHeight &&
        document.activeElement === button
      )
    })
    assert.ok(good, 'Changelog clipped, overflowing or missing focus at ' + width + '×' + height)
    await activity.screenshot({ path: 'test-results/changelog-' + width + '.jpg' })
  }
  await activity.keyboard.press('Escape')
  await activity.locator('#whats-new').waitFor({ state: 'detached' })
  assert.equal(await activity.evaluate((key) => localStorage.getItem(key), seen), version)
  await activity.reload()
  assert.equal(await activity.locator(book).count(), 0)
  await click(activity, 'settings')
  await click(activity, 'changes')
  await close(activity)
  assert.equal(await activity.evaluate(() => screen), 'settings')
  await activity.close()

  published = announced = old
  const returning = await open()
  await returning.evaluate((save) => {
    localStorage.setItem('caribbean-trader-slot', '1')
    localStorage.setItem('caribbean-trader-v1-slot-2', JSON.stringify(save))
  }, battle)
  await returning.reload()
  assert.equal(await returning.evaluate(() => screen), 'battle')
  published = announced = version
  await returning.evaluate(() => document.dispatchEvent(new Event('visibilitychange')))
  await returning.locator(book).waitFor()
  await close(returning)
  assert.equal(await returning.evaluate(() => screen), 'battle')
  assert.equal(await returning.evaluate(() => Saves.active()), 1)
  assert.deepEqual(await voyage(returning), battle)
  await returning.close()

  published = announced = old
  const stale = await open()
  const staleBefore = visits
  announced = version
  const checked = stale.waitForResponse((r) => r.url().includes('ct_release='))
  await stale.evaluate(() => window.dispatchEvent(new Event('focus')))
  await checked
  assert.equal(await current(stale), old)
  assert.equal(visits, staleBefore)
  published = version
  await click(stale, 'dismiss')
  await stale.locator(book).waitFor()
  assert.equal(visits, staleBefore + 1)
  await stale.close()

  published = announced = old
  const blocked = await open()
  await click(blocked, 'dismiss')
  await blocked.evaluate(() => {
    Storage.prototype.setItem = () => {
      throw Error('QuotaExceededError')
    }
  })
  await click(blocked, 'market')
  await click(blocked, 'buy')
  announced = published = version
  const held = visits
  await blocked.evaluate(() => window.dispatchEvent(new Event('focus')))
  await blocked.getByText(/Update waiting/).waitFor()
  assert.equal(visits, held)
  assert.equal(await blocked.evaluate(() => s.cargo[2]), 1)
  assert.equal((await voyage(blocked)).cargo[2], 0)
  await blocked.close()

  published = announced = old
  const draft = await open()
  for (const cmd of ['dismiss', 'fleet', 'company', 'charter']) await click(draft, cmd)
  await draft.locator('#company-name').fill('Starlight Trading')
  const probed = draft.waitForResponse((r) => r.url().includes('ct_release='))
  announced = published = version
  await draft.evaluate(() => window.dispatchEvent(new Event('focus')))
  await probed
  assert.equal(await draft.locator('#company-name').inputValue(), 'Starlight Trading')
  await click(draft, 'register')
  await draft.locator(book).waitFor()
  assert.equal((await voyage(draft)).company.name, 'Starlight Trading')
  await draft.close()

  const local = await open(true)
  await local.evaluate(
    ({ battle, seen }) => {
      localStorage.removeItem(seen)
      localStorage.setItem('caribbean-trader-v1', JSON.stringify(battle))
    },
    { battle, seen }
  )
  await local.reload()
  await local.getByText(/This copy plays offline/).waitFor()
  await close(local)
  await local.reload()
  assert.equal(await local.locator(book).count(), 0)
  assert.deepEqual(await voyage(local), battle)
  await local.close()
  assert.deepEqual(errors, [])
  console.log(
    'PASS',
    engine.name(),
    '· live click, return to battle, stale CDN, storage failure, drafts, offline and manual changelog'
  )
}

;(async () => {
  const browser = await launch()
  try {
    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
    await run(browser)
  } finally {
    await browser.close()
    server.close()
  }
})()
