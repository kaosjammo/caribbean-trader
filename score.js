// Read only the information already available to the player. A route forecast
// must never divulge the encounter rolled on departure.
function dramaticScore(s, view, plan, fleet) {
  if (view === 'crossing' || view === 'chart') {
    const trip = view === 'crossing' ? (s.battle || s.report)?.trip : plan
    if (trip?.boss || trip?.blockade) return ['blockade', 1]
    if (trip?.w === 4 || trip?.risk >= 55) return ['squall', 1]
    if (trip?.w === 3) return ['squall', 0]
    return [null, 0]
  }
  if (s.battle) {
    const b = s.battle
    // Only the last ship fighting is genuinely on its own. Keep the monster
    // theme through its second phase, with a faster pulse below half health.
    const line = fleet.line(s)
    const desperate = line.length === 1 && fleet.hp(s, line[0]) <= 30
    if (b.trip.kraken) return ['kraken', desperate || fleet.forecast(s).rage ? 2 : 1]
    if (desperate) return ['lastwatch', 2]
    if (b.trip.boss || b.trip.hunt || b.trip.pursuit) return ['blockade', 1]
    return ['battle', 0]
  }
  if (view === 'arrival') {
    if (['Towed to shore', 'Terms accepted'].includes(s.report?.title)) return ['wreck', 0]
    if (s.report?.title === 'Victory' || s.report?.trip.w === 4) return ['safe', 0]
  }
  if (view === 'prologue') return ['pilot', 0]
  if (view === 'tale') {
    if (s.stage === 7) {
      const pilots = s.world.decisions.filter((v) => v === 0).length
      return [pilots >= 5 ? 'lanterns' : pilots >= 3 ? 'bargain' : 'seal', 0]
    }
    return [s.stage === 6 ? 'blockade' : 'pilot', 0]
  }
  if (['review', 'match', 'concession'].includes(view)) return ['stakes', view === 'review' ? 1 : 0]
  return [null, 0]
}
if (typeof module !== 'undefined') module.exports = dramaticScore
