const Island = (() => {
  const { H, D } = Trader
  let section = 0,
    swap = -1,
    availableOnly = false,
    previous = 0
  const lost = () => s.club?.lost
  function chase() {
    const l = lost()
    return l && !s.home?.away
      ? `<div class="inset">${Cast.line(G.T.rivals[l.rival], '<h3>Lost deed · ' + l.ship.name + '</h3>', 'cast-small')}${G.T.rivals[l.rival]} sails off ${port(l.to)}. Take a Direct crossing and board the lead ship. ${button('pursue', 'Track deed', 'gold')}</div>`
      : ''
  }
  function passage() {
    const ready = H.available(s)
    return frame(
      s.home?.name || 'The eighth island',
      `<div class="postview"><img src="${imageSrc('haven')}" alt="A hidden island"></div>
    <div class="summary">${port(s.port)} · Day ${s.day} ${gold()}</div>` +
        (!ready
          ? '<p>Return after eight voyages, an expedition or a victory over a sea boss.</p>' +
            button('survey', 'Expeditions')
          : s.home
            ? `<p>One day each way. The return passage to ${port(s.port)} is prepaid. Bring workshop ingredients and cargo for the hall.</p>${row('Crew and provisions', money(H.fare(s)))}${button('visit', 'Sail to ' + s.home.name, 'gold', s.gold < H.fare(s))}`
            : `<p>A break in the reef leads to an empty beach. Claim the island with a Great Hall, a warehouse and your own colours.</p><label>Name your Stronghold<input id="island-name" maxlength="24" value="Wren’s Rest"></label>${button('found', 'Claim · 950 gold', 'gold', s.gold < 950)}`)
    )
  }
  function imageSrc(n) {
    const a = document.getElementById('atlas-' + n)
    window.Portable?.load(a)
    return a.src
  }
  function thumb(id) {
    if (id >= 70) return '<i class="flagicon">⚑</i>'
    const k = id >= 64 ? id - 61 : id % 16,
      n = id >= 64 ? 3 : 4
    return `<i class="piece art${Math.floor(id / 16)}" style="background-position:${((k % n) * 100) / (n - 1)}% ${(Math.floor(k / n) * 100) / (n - 1)}%"></i>`
  }
  function catalog() {
    const h = s.home
    const owned = section === 5
    const offered = owned
      ? h.items
          .flatMap((o, k) => (o.room === -1 || swap < 0 ? [k] : []))
          .sort((a, b) => h.items[a].room - h.items[b].room)
      : H.names.flatMap((_, i) =>
          Math.floor(i / 16) === section && (!availableOnly || !H.gate(s, i)) ? [i] : []
        )
    const count = h.items.filter((o) => o.room === -1).length
    return frame(
      swap < 0 ? 'Outfit your island' : 'Swap a piece',
      `<div class="summary">${h.room ? 'Great Hall' : 'Cove'} · ${H.prestige(s)} prestige ${gold()}</div>
     <div class="browse">
     <div class="switches">${button('browse shop', 'Shop', !owned ? 'gold' : '')}${button('shelf 5', swap >= 0 ? 'Stored · ' + count : 'Owned · ' + h.items.length, owned ? 'gold' : '')}</div>
     ${owned ? '' : '<div class="departments">' + ['Island', 'Furnish', 'Leisure', 'Curios', 'Banners'].map((n, i) => button('shelf ' + i, n, section === i ? 'active' : '')).join('') + button('browse ready', availableOnly ? '✓ Ready' : 'Ready', availableOnly ? 'active' : '') + '</div>'}
     </div>
     <small>${swap >= 0 ? 'Your old piece goes into storage.' : owned ? 'Place stored pieces for free or find one in use.' : 'Tap to buy and place. Materials come from stores first.'}</small>
     <div class="bazaar">${
       offered
         .map((k) => {
           const stored = owned && h.items[k].room === -1,
             id = owned ? h.items[k].id : k,
             locked = owned ? '' : H.gate(s, id),
             i = H.ingredient(id)
           return button(
             (stored ? 'unpack ' : owned ? 'locate ' : 'place ') + k,
             thumb(id) +
               '<b>' +
               H.names[id] +
               '</b><small>' +
               (stored
                 ? 'Place · Free'
                 : owned
                   ? 'Find · ' + (h.items[k].room ? 'Hall' : 'Cove')
                   : locked || money(H.price(id)) + (i === null ? '' : ' + 1 ' + goods[i][0])) +
               '</small>',
             '',
             !!locked
           )
         })
         .join('') ||
       (owned
         ? '<p>No stored pieces.</p>'
         : '<p>Nothing ready here. Tap Ready to see what you need.</p>')
     }</div>`,
      'wide'
    )
  }
  function design() {
    const h = s.home
    const choose = (key, labels) =>
      '<div class="tabs">' +
      labels.map((l, i) => button(key + ' ' + i, l, h[key] === i ? 'gold' : '')).join('') +
      '</div>'
    return frame(
      'House colours',
      `<div class="flag-preview"><canvas id="flag" width="270" height="220"></canvas><div>${['Cloth', 'Pattern', 'Emblem'].map((l, i) => button('flag ' + i, l + ' ›')).join('')}</div></div>
      <h3>Island</h3>${choose('biome', H.palettes)}<small>${h.skins.includes(14) ? 'Amethyst reef unlocked' : 'Amethyst reef costs 1 Kraken Ink'}</small>
      <h3>Great Hall</h3>${choose('stylehall', H.styles)}<small>${h.skins.includes(18) ? 'Palace unlocked' : 'Palace of silk costs 1 Royal Brocade'}</small>
      <h3>Light</h3>${choose('mood', H.lights)}
      <label>Island name<input id="island-name" maxlength="24" value="${h.name}"></label>${button('renameisland', 'Rename')}`,
      '',
      '',
      button('cove', 'View island', 'gold')
    )
  }
  function estate() {
    const h = s.home
    const service = (id, desc, control) =>
      row(
        '<b>' + H.names[id] + '</b><br>' + desc,
        H.installed(s, id) ? control : button('showbuild', 'Build')
      )
    return frame(
      h.name,
      `<div class="summary">Day ${s.day} · ${H.prestige(s)} prestige ${gold()}</div>
      <div class="actions">${button('storage', 'Warehouse')}${button('workshops', 'Workshops')}${button('links', 'Dispatcher')}</div>
      ${service(6, money(h.vault) + ' sheltered from defeat.', button('bank 500', 'Bank 500', '', s.gold < 500) + button('bank -500', 'Take 500', '', h.vault < 500))}
      ${service(4, 'Fence up to five silk without gaining heat.', button('service 4', 'Sell silk', '', !s.cargo[5]))}
      ${service(5, 'Repair up to 60 hull per ship in one day.', button('service 5', 'Careen', '', !F.repairBill(s)))}
      ${service(1, 'Lower ordinary encounter risk by 6 points.', 'On guard')}
      <p>Decorations in storage grant no benefits. Island workshops use the same recipes as port workshops.</p>
      ${button('shift', 'Work a day')} ${button('postcard', 'Save postcard')}`,
      '',
      '',
      button('cove', 'View island') + button('departcove', 'Sail back')
    )
  }
  function parties() {
    return frame(
      'Gather in the hall',
      `<div class="summary">Renown ${s.club?.renown || 0} · Charisma ${H.charisma(s)} ${gold()}</div><p>Host once a day. Ingredients come from the island warehouse and your hold. Your officers and staff join the crew.</p>
      ${s.home.party === 2 ? button('companynight', 'Meet the guests', 'gold') : ''}
      ${H.events.map(([name, needs, morale, fame], i) => `<div class="inset"><h3>${name}</h3><p class="needs">${needs.map(([j, n]) => Guild.needs(j, n, H.amount(s, j))).join('')}</p>${i === 2 ? '<small>Invite companions, the madam and port brokers.</small>' : ''}${row('+' + morale + ' morale · +' + fame + ' renown', button('host ' + i, H.partyGate(s, i) || 'Host', 'gold', !!H.partyGate(s, i)))}</div>`).join('')}`,
      '',
      '',
      button('cove', 'Return to hall') + button('salon', 'Invite a rival')
    )
  }
  function act(cmd, arg, i) {
    const h = s.home,
      o = h?.items[Cove.selected]
    let ok = true,
      msg = '',
      next = screen
    switch (cmd) {
      case 'pursue':
        lost().track = true
        target = lost().to
        mode = 'trade'
        next = 'chart'
        break
      case 'found':
      case 'renameisland': {
        const name = panel.querySelector('#island-name').value.trim()
        if (!H.validName(name)) return { next, msg: 'Use 2–24 letters, spaces or numbers.' }
        if (cmd === 'found') ok = H.found(s, name)
        else h.name = name
        break
      }
      case 'visit':
        if (H.visit(s)) {
          Cove.reset()
          next = 'cove'
        }
        break
      case 'departcove':
        if (H.leave(s)) {
          Cove.reset()
          next = ''
          msg = 'Returned to ' + port(s.port)
        }
        break
      case 'room':
        h.room = 1 - h.room
        Cove.reset()
        break
      case 'locate': {
        const piece = h.items[i]
        h.room = piece.room
        Cove.reset(false)
        Object.assign(Cove.cam, { x: piece.x, y: piece.y, z: 3 })
        Cove.select(i)
        next = 'cove'
        break
      }
      case 'browse':
        if (arg === 'ready') availableOnly = !availableOnly
        else section = previous
        break
      case 'shelf':
        if (i < 5) previous = i
        section = i
        break
      case 'showbuild':
        section = previous = 0
        availableOnly = false
        swap = -1
        next = 'catalog'
        break
      case 'swap':
        swap = Cove.selected
        section = h.items.some((o) => o.room === -1) ? 5 : 1
        next = 'catalog'
        break
      case 'place':
      case 'unpack': {
        const stored = cmd === 'unpack',
          id = stored ? h.items[i].id : i
        const at = h.items[swap] || Cove.cam
        ok = H.place(s, id, at.x, at.y, stored ? i : -1)
        if (ok) {
          if (swap >= 0) h.items[swap].room = -1
          swap = -1
          Cove.select(stored ? i : h.items.length - 1)
          next = 'cove'
        }
        break
      }
      case 'spin':
        o.angle = (o.angle + 1) % 24
        break
      case 'mirror':
        o.flip = !o.flip
        break
      case 'larger':
        o.size = Math.min(170, o.size + 15)
        break
      case 'smaller':
        o.size = Math.max(50, o.size - 15)
        break
      case 'snap':
        h.snap = !h.snap
        break
      case 'storepiece':
        o.room = -1
        Cove.select(-1)
        break
      case 'release':
        Cove.select(-1)
        break
      case 'fitcove':
        Cove.fit()
        break
      case 'in':
      case 'out':
        Cove.manual()
        if (o && cmd === 'in') Object.assign(Cove.cam, { x: o.x, y: o.y })
        Cove.cam.z = Math.min(6, Math.max(1, Cove.cam.z * (cmd === 'in' ? 1.4 : 1 / 1.4)))
        break
      case 'flag':
        h.flag[i] = (h.flag[i] + 1) % 6
        break
      case 'biome':
      case 'mood':
      case 'stylehall':
        ok = H.style(s, cmd === 'stylehall' ? 'style' : cmd, i)
        msg = ok ? 'Applied.' : 'Load the required luxury good.'
        break
      case 'bank':
        ok = H.bank(s, i)
        break
      case 'service':
        ok = H.service(s, i)
        msg = i === 4 ? s.log[0].msg : 'The fleet has been careened.'
        break
      case 'postcard':
        Cove.postcard().catch(() => note('Open the standalone game to export your postcard.'))
        break
      case 'host':
        if (H.host(s, i)) {
          next = 'cove'
          Cove.reset()
          msg = ''
        }
        break
      default:
        return
    }
    return { next, msg: msg || (ok ? '' : 'Check your gold and materials.') }
  }
  function mount() {
    Cove.mount()
    if (screen === 'cove') {
      swap = -1
      if (section === 5) section = previous
    }
    if (screen === 'design')
      Cove.flag(panel.querySelector('#flag').getContext('2d'), s.home.flag, 130, 95, 190)
  }
  return { views: { cove: Cove.view, passage, catalog, estate, design, parties }, mount, act, chase }
})()
