const fs = require('node:fs')
const path = require('node:path')
const read = (file) => fs.readFileSync(file, 'utf8')
const types = {
  '.mp3': 'audio/mpeg',
  '.mp4': 'video/mp4',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
}
function embed(file) {
  const data = fs.readFileSync(file).toString('base64')
  return 'data:' + types[path.extname(file)] + ';base64,' + data
}
require('./rights')()
// Keep binary payloads out of stylesheets and executable JS. A single URL
// serves every CSS rule and canvas that needs the same painting.
const media = new Map()
const selectors = {}
function register(file) {
  const key = path.parse(file).name
  if (media.has(key) && media.get(key) !== file) throw Error('Duplicate asset name ' + key)
  media.set(key, file)
  return key
}
function style(file) {
  return read(file).replace(/([^{}]+)\{([^{}]+)\}/g, (rule, selector, body) => {
    const css = body.replace(/url\(["']?(assets\/[\w.-]+)["']?\)/g, (_, file) => {
      if (file.endsWith('.woff2')) return 'url(' + embed(file) + ')'
      const name = register(file)
      const match = selector.replace(/\/\*[\s\S]*?\*\//g, '').trim()
      ;(selectors[name] ??= []).push(match)
      return 'var(--media-' + name + ', none)'
    })
    return selector + '{' + css + '}'
  })
}
function portable(matches) {
  const urls = new Map()
  function get(name) {
    if (!urls.has(name)) {
      const block = document.getElementById('media-' + name)
      const data = block.textContent
      let bytes
      if (Uint8Array.fromBase64) bytes = Uint8Array.fromBase64(data)
      else {
        const binary = atob(data)
        bytes = new Uint8Array(binary.length)
        for (let i = 0; i < bytes.length; i++) bytes[i] = binary.charCodeAt(i)
      }
      const blob = new Blob([bytes], { type: block.dataset.mime })
      urls.set(name, URL.createObjectURL(blob))
      block.remove()
      if (matches[name]) {
        document.documentElement.style.setProperty('--media-' + name, 'url("' + urls.get(name) + '")')
        delete matches[name]
      }
    }
    return urls.get(name)
  }
  function load(el) {
    if (el.dataset.media && !el.hasAttribute('src')) el.src = get(el.dataset.media)
  }
  function paint() {
    for (const [name, selectors] of Object.entries(matches))
      if (document.querySelector(selectors.join(','))) get(name)
  }
  document.querySelector('link[rel=icon]').href = get('compass')
  return { paint, load }
}
// GitHub Pages serves the source directly. Every release must invalidate
// the previous scripts and styles, even if a browser cached them separately.
const { version } = require('../version.json')
if (version !== require('../package.json').version || version !== require('../updates.js').version)
  throw Error('Synchronise the package, version.json and the first changelog entry.')
function releaseFile(url) {
  const file = url.split('?')[0]
  if (url !== file + '?v=' + version) throw Error('Update the release tag on ' + url)
  return file
}
const template = read('index.html')
  .replace(
    /src="(assets\/[\w-]+\.(?:mp3|mp4|webp))"/g,
    (_, file) => 'data-media="' + register(file) + '"'
  )
  .replace(' href="assets/compass.svg"', '')
  .replace(
    /<link rel="stylesheet" href="([^"]+)"\s*\/?>/g,
    (_, url) => '<style>' + style(releaseFile(url)) + '</style>'
  )
  .replace(
    /<script src="([^"]+)"><\/script>/g,
    (_, url) => '<script>' + read(releaseFile(url)) + '</script>'
  )
if (
  template.includes('src="assets/') ||
  template.includes('<script src=') ||
  template.includes('url(assets/')
)
  throw Error('Check linked resources')
const payloads = Array.from(
  media,
  ([name, file]) =>
    '<script type="application/octet-stream" id="media-' +
    name +
    '" data-mime="' +
    types[path.extname(file)] +
    '">' +
    fs.readFileSync(file).toString('base64') +
    '</script>'
)
const html = template.replace(
  '<noscript>',
  () =>
    payloads.join('\n') +
    '<script>window.Portable = (' +
    portable.toString() +
    ')(' +
    JSON.stringify(selectors) +
    ')</script>\n<noscript>'
)
fs.mkdirSync('dist', { recursive: true })
fs.writeFileSync('dist/Caribbean Trader.html', html)
console.log('Built dist/Caribbean Trader.html')
