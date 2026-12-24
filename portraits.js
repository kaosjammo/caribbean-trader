// Identity follows the character, including when a captain crosses from one
// system to another. The portraits are decorative beside existing labels.
const Cast = (() => {
  const tiles = new Map()
  function sheet(name, names, columns = 4) {
    names.forEach((key, i) => {
      if (!key) return
      const step = 100 / (columns - 1)
      tiles.set(key, { name, x: (i % columns) * step, y: Math.floor(i / columns) * step })
    })
  }

  sheet('portraits', [
    null, null, null,
    'Amara', 'Kit', 'Tomás',
    'Elias', 'The Shrike', 'Admiral Voss',
  ], 3)
  sheet('captains', [null, null, null, null, null, null, 'Red Nell', 'Jack Brine', 'Mara Vane'], 3)
  sheet('harbourfolk', [
    'port0', 'port1', 'port2', 'port3',
    'port4', 'port5', 'port6', 'Nella',
    'pilot', 'teacher', 'messenger', 'sailor',
    'clerk', 'The Widow', 'Captain Glass', 'Mother Tempest',
  ])
  sheet('skippers', [
    'Vega', 'Reyes', 'Da Silva', 'James',
    'Roux', 'Cheng', 'Baptiste', 'Steele',
    'Moreno', 'Bakker', 'Singh', 'Costa',
    'Marlin Line', 'The Gilded Crown', 'The Regent', 'foreman',
  ])
  sheet('townsfolk', [
    'Inez', 'Ruby', 'Celeste', 'Marlin skipper',
    'schoolboy', 'witness', 'cooper', 'printer',
    'councillor', 'deckhand', 'fisherman', 'chandler',
    'chartmaker', 'The Choir', 'Merchant escort', 'Crown patrol',
  ])
  sheet('council', [
    'civil0', 'civil1', 'civil2', 'civil3',
    'civil4', 'civil5', 'civil6', 'navy0',
    'navy1', 'navy2', 'navy3', 'navy4',
    'navy5', 'navy6', 'Black Reef pirates', 'smuggler',
  ])

  sheet('quayside', [
    'Dockmaster0', 'Dockmaster1', 'Dockmaster2', 'Dockmaster3',
    'Dockmaster4', 'Dockmaster5', 'Dockmaster6', 'Informant0',
    'Informant1', 'Informant2', 'Informant3', 'Informant4',
    'Informant5', 'Informant6', 'grower', 'cutter',
  ])
  const sources = new Map([
    ['Sailor', 'sailor'], ['Pilot', 'pilot'], ['Merchant', 'Tomás'],
    ['Lookout', 'deckhand'], ['Courier', 'messenger'], ['Stranger', 'chartmaker'],
    ['Grower', 'grower'],
  ])
  function source(r) {
    return ['Dockmaster', 'Informant'].includes(r.source) ? r.source + r.p : sources.get(r.source)
  }

  const episodes = [
    'pilot', 'Amara', 'schoolboy', 'teacher',
    'witness', 'Amara', 'Elias', 'witness',
    'Amara', 'chandler', 'cooper', 'foreman',
    'Nella', 'Vega', 'Nella', 'sailor',
    'clerk', 'printer', 'councillor', 'deckhand',
    'fisherman', 'Nella', 'printer', 'Amara',
  ]
  const incidents = ['sailor', null, null, 'Kit', 'Merchant escort', 'Black Reef pirates', null, 'pilot']
  const objectives = ['port0', 'Amara', 'The Shrike', 'foreman', 'pilot', 'clerk', 'Admiral Voss']
  const ships = new Map([
    ['Marlin hunters', 'Marlin skipper'],
    ['Silver convoy', 'Merchant escort'],
    ['Blockade squadron', 'Crown patrol'],
    ['Relief squadron', 'Crown patrol'],
  ])

  function portrait(key, extra = '') {
    const tile = tiles.get(key)
    if (!tile) return ''
    const { name, x, y } = tile
    return `<i aria-hidden="true" class="cameo cast-${name} ${extra}" style="background-position:${x}% ${y}%"></i>`
  }
  function line(key, html, size = '') {
    const art = portrait(key, size)
    return art ? `<div class="cast-line">${art}<div>${html}</div></div>` : html
  }
  function governor(s, p) {
    const elected = s.empire?.court.ports[p].government || 0
    return ['port', 'civil', 'navy'][elected] + p
  }
  function enemy(b) {
    const key = b.name === 'Island guard' ? 'navy' + b.trip.to : ships.get(b.name) || b.name
    return portrait(key, 'cast-small')
  }
  return { portrait, line, governor, enemy, source, episodes, objectives, incidents }
})()
