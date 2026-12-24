const test = require('node:test')
const assert = require('node:assert/strict')
const { newer, version } = require('../updates')
test('only newer numeric releases can trigger a navigation', () => {
  for (const input of [null, 5, {}, [], '4.2', 'https://example.org', '4.0.2-beta', '3.9.9', '4.0.1']) {
    assert.equal(newer(input, '4.0.1'), false)
  }
  for (const input of ['4.0.10', '4.1.0', '5.0.0']) assert.equal(newer(input, '4.0.9'), true)
  assert.equal(version, require('../version.json').version)
  assert.equal(version, require('../package.json').version)
})
