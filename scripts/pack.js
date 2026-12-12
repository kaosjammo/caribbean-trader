const fs = require('node:fs')
const path = require('node:path')
const read = (file) => fs.readFileSync(file, 'utf8')
const types = {
  '.mp3': 'audio/mpeg',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
}
function embed(file) {
  const data = fs.readFileSync(file).toString('base64')
  return 'data:' + types[path.extname(file)] + ';base64,' + data
}
const licenses =
  read('SEA-SONGS.txt') +
  '\n' +
  fs
    .readdirSync('assets')
    .filter((x) => x.endsWith('LICENSE.txt'))
    .map((x) => read('assets/' + x))
    .join('\n')
function style(file) {
  return read(file).replace(
    /url\(["']?(assets\/[\w.-]+)["']?\)/g,
    (_, file) => 'url(' + embed(file) + ')'
  )
}
const html = read('index.html')
  .replace(/src="(assets\/[\w-]+\.(?:mp3|webp))"/g, (_, file) => 'src="' + embed(file) + '"')
  .replace('assets/compass.svg', () => embed('assets/compass.svg'))
  .replace(
    /<link rel="stylesheet" href="([\w.-]+\.css)"\s*\/?>/g,
    (_, file) => '<style>' + style(file) + '</style>'
  )
  .replace(/<script src="([^"]+)"><\/script>/g, (_, file) => '<script>' + read(file) + '</script>')
  .replace('</html>', () => '<!--\n' + licenses.replaceAll('--', '- -') + '\n-->\n</html>')
if (html.includes('src="assets/') || html.includes('<script src=') || html.includes('url(assets/'))
  throw Error('Check linked resources')
fs.mkdirSync('dist', { recursive: true })
fs.writeFileSync('dist/Caribbean Trader.html', html)
console.log('Built dist/Caribbean Trader.html')
