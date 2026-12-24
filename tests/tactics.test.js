const test = require('node:test')
const assert = require('node:assert/strict')
const G = require('../engine')
const { F } = G
const reload = (s) => G.restore(JSON.stringify(s))
function sortie({ extra = 0, mode = 'raid', heat = 0, hunt = false } = {}) {
  const s = G.start(2025)
  s.gold += 1100 * extra
  for (let i = 0; i < extra; i++) assert.ok(G.purchase(s, 0))
  assert.ok(G.X.start(s))
  s.heat = heat
  if (hunt) F.track(s)
  assert.ok(G.sail(s, 1, mode))
  assert.ok(s.battle)
  return reload(s)
}
test('formation previews affect both sides of the next exchange and persist at no turn cost', () => {
  const s = sortie({ extra: 1 })
  const { damage, incoming, guard } = F.forecast(s)
  assert.equal(guard, 4)
  assert.ok(F.formation(s, 'broadside'))
  assert.equal(F.forecast(s).guard, 8)
  assert.ok(F.forecast(s).incoming > incoming)
  assert.ok(F.forecast(s).damage > damage)
  assert.ok(F.formation(s, 'circle'))
  assert.ok(F.forecast(s).incoming < incoming)
  assert.ok(F.forecast(s).damage < damage)
  const escape = G.escapeChance(s)
  assert.ok(F.formation(s, 'scatter'))
  assert.equal(G.escapeChance(s), escape + 30)
  assert.equal(F.formation(s, 'constructor'), false)
  assert.equal(s.battle.round, 1)
  assert.equal(reload(s).battle.form, 'scatter')
})
test('heated shot burns on the next two orders, interrupts repairs and can sink a target', () => {
  let s = sortie()
  assert.ok(F.ammo(s, 'heated'))
  const b = s.battle
  assert.equal(F.volley(s), Math.ceil(F.forecast(s).damage * 0.6))
  assert.ok(G.turn(s, 'press'))
  const first = b.hp
  assert.equal(b.foes[0].fire, 2)
  s = reload(s)
  assert.ok(G.turn(s, 'brace'))
  assert.equal(s.battle.hp, first - 8)
  assert.ok(G.turn(s, 'brace'))
  assert.equal(s.battle.hp, first - 16)
  assert.equal(s.battle.foes[0].fire, undefined)
  s = sortie({ mode: 'trade', hunt: true })
  s.admiralty.cleared = 1
  F.begin(s)
  assert.equal(s.battle.foes[1].role, 'Tender')
  F.ammo(s, 'heated')
  G.turn(s, 'press')
  const burnt = s.battle.foes[0]
  const hp = burnt.hp
  G.turn(s, 'brace')
  assert.equal(burnt.hp, hp - 8)
  s.battle.hp -= burnt.hp - 1
  burnt.hp = 1
  G.turn(s, 'brace')
  assert.equal(burnt.hp, 0)
  assert.equal(reload(s).battle.mark, 1)
})
test('capture papers by boarding and settle a prize without claiming the raid reward twice', () => {
  let s = sortie()
  const gold = s.gold
  for (let i = 0; i < 12; i++) {
    const cmd = F.auto(s)
    if (!cmd) break
    G.turn(s, cmd)
    s = reload(s)
  }
  assert.ok(F.boarding(s))
  assert.equal(s.battle.dispatch, 'aboard')
  assert.equal(s.battle.form, 'pursuit')
  const improved = F.boarding(s)
  F.formation(s, 'line')
  assert.ok(F.boarding(s) < improved)
  F.formation(s, 'pursuit')
  s.seed = 1
  assert.ok(G.turn(s, 'board'))
  assert.ok(s.prize)
  assert.match(s.report.detail, /Dispatches captured/)
  assert.equal(s.gold, gold + 320 + 520)
  s = reload(s)
  assert.ok(G.settle(s, 'capture'))
  assert.equal(s.gold, gold + 320 + 520)
  assert.equal(G.turn(s, 'board'), false)
})
test('a chain hit or Pursuit stops the courier escaping at the end of round five', () => {
  const run = sortie()
  for (let i = 0; i < 4; i++) G.turn(run, 'brace')
  for (const pin of ['none', 'pursuit', 'chain']) {
    const s = reload(run)
    if (pin === 'chain') F.ammo(s, 'chain')
    if (pin === 'pursuit') F.formation(s, 'pursuit')
    G.turn(s, pin === 'chain' ? 'press' : 'brace')
    assert.equal(reload(s).battle.dispatch, pin === 'none' ? 'lost' : 'aboard')
  }
})
test('six rounds protecting the pilot deliver a fee without a kill', () => {
  let s = sortie({ mode: 'trade' })
  const before = s.gold
  F.formation(s, 'circle')
  for (let i = 0; i < 6; i++) {
    assert.equal(s.battle.pilot, 42 - i)
    G.turn(s, 'brace')
    s = reload(s)
  }
  assert.equal(s.report.title, 'Pilot rescued')
  assert.equal(s.gold, before + 360)
  assert.equal(s.stats.victories, 0)
})
test('escape a superior fleet or stop the bounty flagship before its guns arrive', () => {
  let s = sortie({ mode: 'trade', heat: 5 })
  assert.equal(F.objective(s.battle), 'escape')
  const before = s.gold
  s.seed = 1
  G.turn(s, F.auto(s))
  assert.equal(s.report.title, 'Broke away')
  assert.equal(s.gold, before + 230)
  assert.equal(s.heat, 3)
  s = sortie({ mode: 'trade', hunt: true })
  assert.equal(F.objective(s.battle), 'vanguard')
  for (let i = 0; i < 4; i++) G.turn(s, 'brace')
  assert.ok(reload(s).battle.late)
  const reinforced = F.forecast(s).incoming
  delete s.battle.late
  assert.equal(F.forecast(s).incoming, reinforced - 12)
  s = sortie({ mode: 'trade', hunt: true })
  const start = s.gold
  F.formation(s, 'broadside')
  G.turn(s, 'brace')
  G.turn(s, 'surge')
  G.turn(s, 'press')
  G.turn(s, 'press')
  assert.equal(s.report.title, 'Victory')
  assert.equal(s.gold, start + 490 + 280)
})
test('invalid formations, objective fields and status effects fail closed on import', () => {
  const s = sortie()
  for (const change of [
    (b) => (b.form = 'constructor'),
    (b) => (b.form = undefined),
    (b) => (b.dispatch = 'taken'),
    (b) => (b.late = true),
    (b) => (b.pilot = 42),
    (b) => (b.foes[0].fire = 3),
  ]) {
    const bad = structuredClone(s)
    change(bad.battle)
    assert.throws(() => reload(bad))
  }
  const old = G.start(3)
  G.sail(old, 1, 'raid')
  assert.equal(F.ammo(old, 'heated'), false)
  assert.equal(F.formation(old, 'pursuit'), false)
  assert.deepEqual(reload(old), old)
})

test('a last-round boarding party brings its prize home only with a surviving convoy', () => {
  for (const defeat of [false, true]) {
    const s = sortie({ mode: 'trade', extra: 1 })
    F.formation(s, 'circle')
    for (let i = 0; i < 5; i++) G.turn(s, 'brace')
    const b = s.battle
    b.hp -= b.foes[0].hp - 1
    b.foes[0].hp = 1
    s.seed = 1
    if (defeat) {
      s.hp = 1
      s.ships[1].hull = 0
    }
    const before = s.gold
    assert.ok(G.turn(s, 'board'))
    assert.equal(s.battle, null)
    if (defeat) {
      assert.equal(s.report.title, 'Towed to shore')
      assert.equal(s.prize, undefined)
      assert.ok(s.gold < before)
    } else {
      assert.equal(s.report.title, 'Pilot rescued')
      assert.equal(s.gold, before + 360)
      assert.ok(s.prize)
      assert.ok(G.settle(reload(s), 'capture'))
    }
    assert.deepEqual(reload(s), s)
  }
})
