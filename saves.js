// Three browser save slots plus portable JSON file backup helpers.
// Slot 1 uses the legacy 'caribbean-trader-v1' key so existing saves upgrade in place.
function createSaves(storage, G) {
  const COUNT = 3
  const ACTIVE_KEY = 'caribbean-trader-slot'
  const META_KEY = 'caribbean-trader-slots-meta'
  const key = (i) => (i === 0 ? 'caribbean-trader-v1' : 'caribbean-trader-v1-slot-' + (i + 1))
  const valid = (i) => Number.isInteger(i) && i >= 0 && i < COUNT
  const emptyMeta = () => ({ updated: {}, backedUp: {}, guided: false })

  let activeIndex = 0
  let meta = emptyMeta()

  function readMeta() {
    try {
      const raw = storage?.getItem(META_KEY)
      if (!raw) return emptyMeta()
      const parsed = JSON.parse(raw)
      return {
        updated:
          parsed && typeof parsed.updated === 'object' && parsed.updated ? { ...parsed.updated } : {},
        backedUp:
          parsed && typeof parsed.backedUp === 'object' && parsed.backedUp ? { ...parsed.backedUp } : {},
        guided: Boolean(parsed?.guided),
      }
    } catch {
      return emptyMeta()
    }
  }

  function writeMeta() {
    if (!storage) return false
    try {
      storage.setItem(META_KEY, JSON.stringify(meta))
      return true
    } catch {
      return false
    }
  }

  function init() {
    meta = readMeta()
    try {
      const stored = Number(storage?.getItem(ACTIVE_KEY))
      activeIndex = valid(stored) ? stored : 0
    } catch {
      activeIndex = 0
    }
  }

  function hasData(i = activeIndex) {
    if (!valid(i)) return false
    try {
      return storage?.getItem(key(i)) != null
    } catch {
      return false
    }
  }

  function setActive(i) {
    if (!valid(i) || !storage) return false
    try {
      storage.setItem(ACTIVE_KEY, String(i))
      activeIndex = i
      return true
    } catch {
      return false
    }
  }

  function load(i = activeIndex) {
    if (!valid(i)) return { ok: false, empty: true }
    if (!storage) return { ok: false, unavailable: true }
    let raw
    try {
      raw = storage.getItem(key(i))
    } catch {
      return { ok: false, unavailable: true }
    }
    if (raw == null) return { ok: false, empty: true }
    try {
      return { ok: true, state: G.restore(raw) }
    } catch {
      return { ok: false, corrupt: true }
    }
  }

  function write(state, i = activeIndex, opts = {}) {
    if (!valid(i) || !storage) return false
    try {
      storage.setItem(key(i), JSON.stringify(state))
      if (i === activeIndex) storage.setItem(ACTIVE_KEY, String(activeIndex))
      meta.updated[i] = Date.now()
      if (opts.clearBackup) delete meta.backedUp[i]
      writeMeta()
      return true
    } catch {
      return false
    }
  }

  function clearBackup(i = activeIndex) {
    if (!valid(i)) return false
    delete meta.backedUp[i]
    return writeMeta()
  }

  function copy(state, dest) {
    if (!valid(dest) || !storage) return false
    try {
      const cloned = G.restore(JSON.stringify(state))
      storage.setItem(key(dest), JSON.stringify(cloned))
      meta.updated[dest] = Date.now()
      delete meta.backedUp[dest]
      writeMeta()
      return true
    } catch {
      return false
    }
  }

  function remove(i) {
    if (!valid(i) || !storage) return false
    try {
      storage.removeItem(key(i))
      delete meta.updated[i]
      delete meta.backedUp[i]
      writeMeta()
      return true
    } catch {
      return false
    }
  }

  function markBackedUp(i = activeIndex) {
    if (!valid(i)) return false
    meta.backedUp[i] = Date.now()
    return writeMeta()
  }

  function backedUpAt(i = activeIndex) {
    return Number(meta.backedUp[i]) || 0
  }

  function guided() {
    return Boolean(meta.guided)
  }

  function markGuided() {
    if (meta.guided) return true
    meta.guided = true
    return writeMeta()
  }

  function describe(state, i) {
    const mode =
      state.world?.mode === 'story' ? 'Story' : state.world?.mode === 'free' ? 'Free play' : 'Classic'
    const diff = G.E?.modes?.[G.E.mode(state)]?.name || 'Captain'
    return {
      slot: i,
      active: i === activeIndex,
      empty: false,
      corrupt: false,
      ship: state.ships?.[0]?.name || 'Sea Wren',
      port: G.ports?.[state.port]?.[0] || 'Port Royal',
      day: state.day || 1,
      gold: state.gold || 0,
      ships: state.ships?.length || 1,
      mode,
      difficulty: diff,
      stage: state.stage || 0,
      updated: Number(meta.updated[i]) || 0,
      backedUp: Number(meta.backedUp[i]) || 0,
    }
  }

  function summary(i, liveState = null, opts = {}) {
    if (!valid(i)) return null
    if (i === activeIndex) {
      if (opts.corrupt) {
        return {
          slot: i,
          active: true,
          empty: false,
          corrupt: true,
          updated: Number(meta.updated[i]) || 0,
          backedUp: Number(meta.backedUp[i]) || 0,
        }
      }
      if (liveState && opts.started) {
        return describe(liveState, i)
      }
      if (liveState && hasData(i)) {
        const stored = load(i)
        if (stored.corrupt) {
          return {
            slot: i,
            active: true,
            empty: false,
            corrupt: true,
            updated: Number(meta.updated[i]) || 0,
            backedUp: Number(meta.backedUp[i]) || 0,
          }
        }
        return describe(liveState, i)
      }
      if (!hasData(i)) {
        return {
          slot: i,
          active: true,
          empty: true,
          corrupt: false,
          updated: 0,
          backedUp: 0,
        }
      }
    }
    const res = load(i)
    if (!res.ok) {
      return {
        slot: i,
        active: i === activeIndex,
        empty: !res.corrupt,
        corrupt: Boolean(res.corrupt),
        updated: Number(meta.updated[i]) || 0,
        backedUp: Number(meta.backedUp[i]) || 0,
      }
    }
    return describe(res.state, i)
  }

  function list(liveState = null, opts = {}) {
    return [0, 1, 2].map((i) => summary(i, liveState, opts))
  }

  function savedCount(liveState = null, opts = {}) {
    return list(liveState, opts).filter((slot) => !slot.empty).length
  }

  function filename(state, i = activeIndex) {
    const day = Number.isInteger(state?.day) ? state.day : 1
    return 'Caribbean-Trader-Slot' + (i + 1) + '-Day-' + day + '.json'
  }

  function formatTime(ts, now = Date.now()) {
    if (!ts) return ''
    const diff = Math.max(0, now - ts)
    if (diff < 60000) return 'Just now'
    if (diff < 3600000) return Math.floor(diff / 60000) + 'm ago'
    if (diff < 86400000) return Math.floor(diff / 3600000) + 'h ago'
    return new Date(ts).toLocaleDateString('en-AU', {
      day: 'numeric',
      month: 'short',
    })
  }

  function canShare() {
    try {
      if (
        typeof navigator === 'undefined' ||
        !navigator.share ||
        !navigator.canShare ||
        typeof File === 'undefined'
      )
        return false
      const probe = new File(['{}'], 'save.json', { type: 'application/json' })
      return navigator.canShare({ files: [probe] })
    } catch {
      return false
    }
  }

  init()

  return {
    count: COUNT,
    key,
    valid,
    active: () => activeIndex,
    setActive,
    hasData,
    load,
    write,
    copy,
    remove,
    clearBackup,
    markBackedUp,
    backedUpAt,
    guided,
    markGuided,
    describe,
    summary,
    list,
    savedCount,
    filename,
    formatTime,
    canShare,
    reload: init,
  }
}

if (typeof window !== 'undefined' && typeof Trader !== 'undefined') {
  let store = null
  try {
    store = window.localStorage
  } catch {}
  window.Saves = createSaves(store, Trader)
}
if (typeof module !== 'undefined') module.exports = createSaves
