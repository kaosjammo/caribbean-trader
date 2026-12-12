const { chromium, firefox, webkit } = require('playwright')
const engine = { chromium, firefox, webkit }[process.env.BROWSER || 'chromium']
if (!engine) throw Error('Unknown browser ' + process.env.BROWSER)
const launch = () =>
  engine.launch({
    executablePath: engine === webkit ? process.env.WK_TEST_RUNNER : undefined,
  })
module.exports = { engine, launch }
