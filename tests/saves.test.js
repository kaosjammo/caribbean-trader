const { test } = require('node:test')
const assert = require('node:assert/strict')
const G = require('../engine.js')
const createSaves = require('../saves.js')

function memoryStorage(initial = {}) {
  const map = new Map(Object.entries(initial))
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
    _map: map,
  }
}

test('Slot 1 upgrades legacy caribbean-trader-v1 save in place', () => {
  const legacy = G.start(11)
  legacy.gold = 2450
  legacy.day = 9
  const storage = memoryStorage({ 'caribbean-trader-v1': JSON.stringify(legacy) })
  const saves = createSaves(storage, G)

  assert.equal(saves.active(), 0)
  assert.equal(saves.key(0), 'caribbean-trader-v1')
  const res = saves.load()
  assert.equal(res.ok, true)
  assert.equal(res.state.gold, 2450)
  assert.equal(res.state.day, 9)
  assert.equal(saves.savedCount(res.state), 1)
})

test('Three slots store independent voyages, copies, backups and removals', () => {
  const storage = memoryStorage()
  const saves = createSaves(storage, G)

  const a = G.start(1)
  a.gold = 1200
  a.day = 4
  a.world.mode = 'story'
  assert.equal(saves.write(a, 0), true)

  assert.equal(saves.copy(a, 1), true)
  a.gold = 9999
  assert.equal(saves.write(a, 0), true)

  const b = saves.load(1)
  assert.equal(b.ok, true)
  assert.equal(b.state.gold, 1200)
  assert.equal(b.state.day, 4)

  const c = G.start(7)
  c.gold = 5500
  c.day = 15
  c.world.mode = 'free'
  saves.setActive(2)
  assert.equal(saves.write(c), true)
  assert.equal(saves.active(), 2)
  assert.equal(saves.savedCount(c), 3)

  const list = saves.list(c)
  assert.equal(list[0].gold, 9999)
  assert.equal(list[0].mode, 'Story')
  assert.equal(list[1].gold, 1200)
  assert.equal(list[2].active, true)
  assert.equal(list[2].mode, 'Free play')

  assert.equal(saves.backedUpAt(2), 0)
  saves.markBackedUp(2)
  assert.ok(saves.backedUpAt(2) > 0)
  assert.equal(saves.filename(c, 2), 'Caribbean-Trader-Slot3-Day-15.json')

  assert.equal(saves.guided(), false)
  saves.markGuided()
  assert.equal(saves.guided(), true)

  // Reloading from the same storage preserves active slot and metadata
  const reloaded = createSaves(storage, G)
  assert.equal(reloaded.active(), 2)
  assert.equal(reloaded.guided(), true)
  assert.ok(reloaded.backedUpAt(2) > 0)

  // Removing a slot clears its data and backup metadata
  assert.equal(reloaded.remove(1), true)
  assert.equal(reloaded.hasData(1), false)
  assert.equal(reloaded.load(1).empty, true)
  assert.equal(reloaded.savedCount(c), 2)
})

test('Corrupt slot and unavailable storage degrade gracefully without throwing', () => {
  const storage = memoryStorage({
    'caribbean-trader-v1': '{corrupt-active',
    'caribbean-trader-v1-slot-2': '{not-valid-json',
  })
  const saves = createSaves(storage, G)
  const badActive = saves.load(0)
  assert.equal(badActive.ok, false)
  assert.equal(badActive.corrupt, true)
  const activeSummary = saves.summary(0, G.start(1), { started: false, corrupt: true })
  assert.equal(activeSummary.corrupt, true)
  assert.equal(activeSummary.active, true)

  const bad = saves.load(1)
  assert.equal(bad.ok, false)
  assert.equal(bad.corrupt, true)
  assert.equal(saves.summary(1).corrupt, true)
  assert.equal(saves.remove(1), true)
  assert.equal(saves.summary(1).empty, true)

  const broken = {
    getItem() {
      throw new Error('denied')
    },
    setItem() {
      throw new Error('quota')
    },
    removeItem() {
      throw new Error('denied')
    },
  }
  const blocked = createSaves(broken, G)
  assert.equal(blocked.load(0).unavailable, true)
  assert.equal(blocked.write(G.start(1)), false)
  assert.equal(blocked.copy(G.start(1), 1), false)
  assert.equal(blocked.remove(0), false)
  assert.equal(blocked.setActive(1), false)
  assert.equal(blocked.active(), 0)

  // Started live voyage stays visible for download even when storage is blocked
  const live = G.start(3)
  live.gold = 3333
  live.day = 6
  const liveSummary = blocked.summary(0, live, { started: true, corrupt: false })
  assert.equal(liveSummary.empty, false)
  assert.equal(liveSummary.gold, 3333)
  assert.equal(liveSummary.day, 6)

  const nullStore = createSaves(null, G)
  assert.equal(nullStore.load(0).unavailable, true)
  assert.equal(nullStore.write(G.start(1)), false)
  assert.equal(nullStore.setActive(2), false)
  assert.equal(nullStore.active(), 0)
})

test('write with clearBackup removes stale backup timestamp', () => {
  const storage = memoryStorage()
  const saves = createSaves(storage, G)
  const a = G.start(1)
  saves.write(a, 0)
  saves.markBackedUp(0)
  assert.ok(saves.backedUpAt(0) > 0)
  saves.write(G.start(2), 0, { clearBackup: true })
  assert.equal(saves.backedUpAt(0), 0)
})

test('formatTime produces concise relative and calendar labels', () => {
  const saves = createSaves(memoryStorage(), G)
  const now = Date.UTC(2026, 11, 24, 12, 0, 0)
  assert.equal(saves.formatTime(0, now), '')
  assert.equal(saves.formatTime(now - 5000, now), 'Just now')
  assert.equal(saves.formatTime(now - 10 * 60000, now), '10m ago')
  assert.equal(saves.formatTime(now - 3 * 3600000, now), '3h ago')
  assert.ok(saves.formatTime(now - 48 * 3600000, now).length > 0)
})
