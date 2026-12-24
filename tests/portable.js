// Check the file a player actually opens after extracting the ZIP.
const assert = require('node:assert/strict')
const fs = require('node:fs')
const { launch, engine } = require('./launch')
const { pathToFileURL } = require('node:url')
const html = process.argv[2] || 'dist/Caribbean Trader.html'
const page = fs.readFileSync(html, 'utf8')
const files = new Set()
for (const file of [
  'index.html',
  'style.css',
  'sea.css',
  'expansion.css',
  'empire.css',
  'tactics.css',
  'updates.css',
  'portraits.css',
]) {
  for (const [path] of fs
    .readFileSync(file, 'utf8')
    .matchAll(/assets\/[\w.-]+\.(?:woff2|webp|mp3|mp4|svg)/g))
    files.add(path)
}
for (const path of files) {
  const data = fs.readFileSync(path).toString('base64')
  const start = page.indexOf(data)
  assert.ok(start >= 0, 'Missing ' + path)
  assert.equal(page.indexOf(data, start + data.length), -1, 'Repeated ' + path)
}
assert.ok(!/data:(image|audio|video)\/[^,]+;base64,/.test(page), 'Heavy data URL bypasses lazy loading')
console.log('PASS ' + files.size + ' unique assets · ' + Buffer.byteLength(page) + ' bytes')

;(async () => {
  const browser = await launch()
  try {
    const p = await browser.newPage({
      offline: true,
      viewport: { width: 360, height: 640 },
      hasTouch: true,
    })
    await p.goto(pathToFileURL(html).href)
    const result = await p.evaluate(async () => {
      const style = document.documentElement.style
      const active = [...style].filter((n) => n.startsWith('--media-'))
      const make = async (src) => {
        const i = new Image()
        i.src = src
        await i.decode()
        return i.naturalWidth
      }
      const names = new Set(
        [...document.querySelectorAll('script[data-mime="image/webp"]')].map((el) => el.id.slice(6))
      )
      active.forEach((key) => {
        if (key !== '--media-compass') names.add(key.slice(8))
      })
      for (const name of names) {
        const a = new Image()
        a.dataset.media = name
        window.Portable.load(a)
        await a.decode()
        const rule = style.getPropertyValue('--media-' + name)
        if (rule && !rule.includes(a.src)) throw Error('CSS did not reuse ' + name)
      }
      document.querySelector('[data-do=dismiss]').click()
      document.querySelector('[data-do=chart]').click()
      const url = getComputedStyle(document.querySelector('.map')).backgroundImage
      return { active, n: names.size, chart: await make(url.slice(5, -2)) }
    })
    assert.ok(result.active.length <= 6)
    assert.equal(result.n, [...files].filter((f) => f.endsWith('.webp')).length)
    assert.ok(result.chart >= 1200)
    console.log(
      'PASS',
      engine.name(),
      result.n,
      'paintings decoded. Title loaded',
      result.active.join(', ')
    )
  } finally {
    await browser.close()
  }
})().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
