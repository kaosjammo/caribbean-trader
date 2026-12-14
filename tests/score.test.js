const test = require('node:test')
const assert = require('node:assert/strict')
const music = require('../score')
const G = require('../engine')
test('the pilot’s call resolves according to the seven choices', () => {
  const s = G.start(14)
  assert.deepEqual(music(s, 'prologue'), ['pilot', 0])
  s.stage = 6
  assert.deepEqual(music(s, 'tale'), ['blockade', 0])
  s.stage = 7
  for (const [n, id] of [
    [2, 'seal'],
    [3, 'bargain'],
    [4, 'bargain'],
    [5, 'lanterns'],
  ]) {
    s.world.decisions = Array.from({ length: 7 }, (_, i) => Number(i >= n))
    assert.deepEqual(music(s, 'tale'), [id, 0])
  }
})
test('a route only signals visible danger and a storm gives way to relief', () => {
  const s = G.start(99)
  assert.deepEqual(music(s, 'chart', { risk: 54, w: 1 }), [null, 0])
  assert.deepEqual(music(s, 'chart', { risk: 55, w: 1 }), ['squall', 1])
  assert.deepEqual(music(s, 'chart', { w: 4 }), ['squall', 1])
  s.report = { trip: { w: 4 }, title: 'Safe passage' }
  assert.deepEqual(music(s, 'arrival'), ['safe', 0])
  s.report.title = 'Terms accepted'
  assert.deepEqual(music(s, 'arrival'), ['wreck', 0])
  assert.deepEqual(music(s, 'review'), ['stakes', 1])
})
test('last-ship cue, support, enrage and recovery leave battle state untouched', () => {
  const s = G.start(14)
  s.gold = 5100
  G.purchase(s, 1)
  G.sail(s, 1, 'raid')
  const score = () => music(s, 'battle', null, G.F)
  s.hp = 23
  assert.deepEqual(score(), ['battle', 0])
  s.ships[1].hull = 0
  assert.deepEqual(score(), ['lastwatch', 2])
  s.hp = 48
  assert.deepEqual(score(), ['battle', 0])
  s.battle.trip.kraken = true
  G.F.begin(s)
  assert.deepEqual(score(), ['kraken', 1])
  // The body can enrage while the arms still keep total health above half.
  const body = s.battle.foes[0]
  const damage = Math.ceil(body.max / 2)
  body.hp -= damage
  s.battle.hp -= damage
  assert.ok(s.battle.hp > s.battle.max / 2)
  const before = JSON.stringify(s)
  assert.deepEqual(score(), ['kraken', 2])
  assert.equal(JSON.stringify(s), before)
})
