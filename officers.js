// An officer's account belongs to the save, even after a wager, mutiny or change of employer.
function createCrew(G) {
  const cases = [
    {
      title: 'The bottom copy',
      port: 2,
      rival: 2,
      objection: '“That buyer extends us credit in every port.”',
      plea: '“My sister taught me to press hard when I wrote. Look.” Amara holds a merchant’s blank blotter to the lamp. A payment for moving the reef lights. A date. The night Nella went missing.',
      help: 'Hide the clerk',
      sell: 'Name the clerk',
      back: 'The clerk brings the original ledger. You recognise the mark of a buyer who always pays on time.',
      cross: 'The clerk has fled. A young pilot has sewn the missing page inside a sail.',
      ask: 'Amara asks you to take the evidence to the pilots. The buyer wants the page burnt.',
      fund: 'Publish the ledger',
      refuse: 'Burn the page',
      price: 960,
      bargain: 'Earn 2 standing in Nassau',
      met: (s) => s.world.standing[2] >= 2,
      reward: 'Save a day sailing to or from Nassau, down to one day.',
      ending:
        'On the first map the pilots send back, Amara has drawn a line through the surf. A fishing boat is waiting there to guide you.',
      hurt: 'Amara stirs the ashes with the end of her pencil.',
    },
    {
      title: 'Bell’s yard',
      port: 0,
      rival: 3,
      objection: '“I need those hands on the cutters this week.”',
      plea: 'Kit still carries the key to the shed where he served his time. “The roof went in the storm. The lads kept coming. I’ve got six apprentices and nowhere to put a keel.”',
      help: 'Rent a slipway',
      sell: 'Sell the tools',
      back: 'The apprentices have laid a keel. You find Kit asleep beside it, his coat spread over the fresh glue.',
      cross: 'The apprentices have borrowed a saw. They pass it from hand to hand.',
      ask: 'Kit has drawn a shallow brig with two rows of oars. A timber agent wants the waterfront for his own use.',
      fund: 'Buy the freehold',
      refuse: 'Evict the yard',
      price: 2400,
      bargain: 'Hold 4 salvage',
      met: (s) => s.admiralty.salvage >= 4,
      reward:
        'Build masterwork brigs at Port Royal for 3,600 gold each, with fast canvas and a rescue launch.',
      ending:
        'Kit makes seven keys for the new shed. Six go to the apprentices. He gives you the seventh.',
      hurt: 'Kit returns the key. The timber agent has already changed the lock.',
    },
    {
      title: 'A seat at the table',
      port: 5,
      rival: 0,
      objection: '“We promised the pilots that seat.”',
      plea: 'Tomás turns a silver coin between his fingers. “My mother’s last dividend. When her partner died, his sons swore she’d been a servant. They’re doing it to the widows again.”',
      help: 'Keep the books safe',
      sell: 'Sell the signatures',
      back: 'Seven women arrive at the exchange with matching copies of the books.',
      cross: 'The partners have altered the books. One widow has a receipt stitched into her purse.',
      ask: 'Tomás wants to buy a seat for the widows at the exchange. The partners offer a private settlement.',
      fund: 'Buy the seat',
      refuse: 'Take the settlement',
      price: 3600,
      bargain: 'Own a trading house in Willemstad',
      met: (s) => G.W.owned(s, 1, 5),
      reward: 'Tomás negotiates a 5% discount on rival takeovers.',
      ending:
        'At the next sale, the chair asks Tomás to speak. He hands the gavel to the woman beside him.',
      hurt: 'Tomás counts the settlement twice. He keeps the silver coin.',
    },
    {
      title: 'The empty chair',
      port: 3,
      rival: 1,
      objection: '“Half those skippers are my apprentices.”',
      plea: '“Every time we load silk, another cutter goes missing.” Elias learnt to sail on his father’s fishing boat. Now the skippers have left a chair for him at their council.',
      help: 'Arm the cutters',
      sell: 'Sell their patrol times',
      back: 'The skippers arrive in formation. For once, Elias has no advice to offer them.',
      cross: 'Two cutters limp in with torn sails. Nobody will sit beside you.',
      ask: 'The skippers offer Elias command of a privateer squadron. A raider will pay for their signal book.',
      fund: 'Give Elias command',
      refuse: 'Sell the signal book',
      price: 1800,
      bargain: 'Win 3 battles',
      met: (s) => s.stats.victories >= 3,
      reward: 'Elias brings the cutters alongside for +8 battle strength.',
      ending: 'A boy in a patched uniform pipes Elias aboard. The entire squadron answers.',
      hurt: 'Elias shuts his father’s spyglass. “They still think we’re coming.”',
    },
  ]
  const init = () =>
    cases.map(() => ({
      opening: null,
      outcome: null,
      voyage: 0,
      regard: 50,
      rescued: false,
      defectedTo: -1,
    }))
  const name = (i) => G.officers[i][0]
  const first = (i) => name(i).split(' ')[0]
  const bound = (n) => Math.max(0, Math.min(100, n))
  const record = (s, i) => s.empire?.crew?.[i]
  const active = (s, i) => G.has(s, i) && record(s, i)?.outcome === 'funded'
  const saving = (s, from, to) => (active(s, 0) && (from === 2 || to === 2) ? 1 : 0)
  const broker = (s) => active(s, 2)
  const power = (s) => (active(s, 3) ? 8 : 0)
  function trust(s, i, amount) {
    const r = record(s, i)
    if (!r || !G.has(s, i) || !Number.isSafeInteger(amount)) return
    r.regard = bound(r.regard + amount)
    const bond = s.seas?.bonds[i]
    if (bond) bond.trust = bound(bond.trust + amount)
  }
  function side(s, i, backed) {
    const j = cases[i].rival
    if (!G.has(s, j)) return
    trust(s, j, backed ? -5 : 5)
    if (!s.seas) return
    const pair = G.L.pairs.findIndex((p) => p.includes(i) && p.includes(j))
    const rapport = s.seas.rapport
    rapport[pair] = Math.max(-3, Math.min(3, rapport[pair] + (backed ? -1 : 1)))
  }
  function daily(s) {
    if (!s.empire || (s.day - s.empire.since) % 7 || s.world.morale < 60) return
    for (const i of s.staff) {
      const r = record(s, i)
      if (r.outcome === 'funded' && r.regard < 75) trust(s, i, Math.min(5, 75 - r.regard))
    }
  }
  const ready = (s, i) => active(s, i) && record(s, i).regard >= 75 && !record(s, i).rescued
  function rescue(s) {
    const i = s.staff.find((j) => ready(s, j))
    if (i === undefined || !s.battle || G.F.line(s).length) return false
    record(s, i).rescued = true
    G.F.restoreHull(s, 20)
    G.log(s, first(i) + ' brought a boat under fire. Your convoy escaped with its cargo and gold.')
    return true
  }
  function protectedPost(s, i) {
    if (s.world.mode !== 'free' && i === 0 && s.stage <= 1)
      return 'Amara must finish the Nassau chapter first.'
    if (G.P.active(s)) {
      const t = G.P.current(s.passage)
      if (t.kind === 'crew' && s.staff.length <= t.count)
        return 'Finish the current crew objective first.'
    }
    return ''
  }
  const company = (s) => s.empire.firms.houses.findIndex((h) => !h.owned && h.cash > 0)
  const employer = (i) => (i < 0 ? 'an independent ship' : G.X.firms.names[i])
  // A first breach takes more work to mend. A final betrayal requires a fresh voyage.
  function cost(s, i) {
    const r = record(s, i),
      c = cases[i]
    return (
      c.price - (c.met(s) ? c.price / 4 : 0) + (r.opening === 'sell' ? 800 : 0) + (r.outcome ? 1800 : 0)
    )
  }
  function destination(s, i) {
    if (s.port !== cases[i].port) return 'Sail to ' + G.ports[cases[i].port][0] + '.'
    if (s.stats.voyages <= record(s, i).voyage) return 'Sail away and return here.'
    return ''
  }
  function act(s, action, raw) {
    const i = Number(raw)
    if (
      !Number.isInteger(i) ||
      String(i) !== raw ||
      !record(s, i) ||
      !G.has(s, i) ||
      s.battle ||
      s.prize ||
      s.world.event !== null ||
      s.home?.away ||
      s.club?.game
    )
      return 'Speak to an officer aboard your ship in port.'
    const r = record(s, i),
      c = cases[i]
    let message
    if (action === 'build' && i === 1 && active(s, 1)) {
      if (s.port !== 0 || s.ships.length >= 60 || s.gold < 3600)
        return 'Bring 3,600 gold and a free fleet berth to Port Royal.'
      s.gold -= 3600
      s.ships.push({ id: s.next++, type: 1, name: 'Bell’s Swift', master: true, gear: [2, 4] })
      message = 'Bell’s Swift joined your convoy.'
    } else if (!r.opening && (action === 'back' || action === 'sell')) {
      const backed = action === 'back'
      if (backed && s.gold < 180) return 'You need 180 gold.'
      s.gold += backed ? -180 : 300
      r.opening = action
      r.voyage = s.stats.voyages
      trust(s, i, backed ? 15 : -20)
      side(s, i, backed)
      message = (backed ? c.help : c.sell) + '. Meet again in ' + G.ports[c.port][0] + '.'
    } else if (r.opening && r.outcome !== 'funded') {
      const wait = destination(s, i)
      if (wait) return wait
      if (action === (r.outcome ? 'amend' : 'fund')) {
        const price = cost(s, i)
        if (s.gold < price) return 'You need ' + price + ' gold.'
        s.gold -= price
        trust(s, i, r.outcome ? 50 : 25)
        side(s, i, true)
        r.outcome = 'funded'
        message = c.reward
      } else if (action === 'betray' && !r.outcome) {
        const defect = r.opening === 'sell'
        if (defect && protectedPost(s, i)) return protectedPost(s, i)
        r.voyage = s.stats.voyages
        r.outcome = defect ? 'defected' : 'crossed'
        s.gold += 600
        trust(s, i, -25)
        side(s, i, false)
        message = c.hurt
        if (defect) {
          r.defectedTo = company(s)
          if (r.defectedTo >= 0) G.X.firms.grant(s, r.defectedTo, 800)
          s.staff = s.staff.filter((j) => j !== i)
          s.world.service[i] = 0
          message = 'Joined ' + employer(r.defectedTo) + '. Rehire in Crew to make amends.'
        }
      }
    }
    if (!message) return 'That offer has closed.'
    G.log(s, name(i) + ' · ' + message)
    return message
  }
  function validate(s, check, int, list) {
    check(
      list(
        s.empire.crew,
        (r) =>
          r &&
          [null, 'back', 'sell'].includes(r.opening) &&
          [null, 'funded', 'crossed', 'defected'].includes(r.outcome) &&
          int(r.voyage, 0, s.stats.voyages) &&
          int(r.regard, 0, 100) &&
          int(r.defectedTo, -1, 4) &&
          typeof r.rescued === 'boolean' &&
          (!r.rescued || r.outcome === 'funded') &&
          (r.opening || (!r.outcome && !r.voyage)) &&
          (r.outcome !== 'crossed' || r.opening === 'back') &&
          (r.outcome !== 'defected' || r.opening === 'sell') &&
          (r.defectedTo === -1 || (r.opening === 'sell' && ['defected', 'funded'].includes(r.outcome))),
        4
      )
    )
  }
  function scene(s, i) {
    const r = record(s, i),
      c = cases[i]
    const choice = (act, label, disabled = false, primary = false) =>
      button('docrew ' + act + ' ' + i, label, primary ? 'gold' : '', disabled)
    const memory =
      r.outcome === 'defected'
        ? '<p>Left for ' + employer(r.defectedTo) + ' after two betrayals.</p>'
        : ''
    if (!G.has(s, i))
      return memory + button('crew', 'Hire ' + first(i) + ' · ' + money(G.officers[i][2]))
    const hunger = i === 3 && G.X.markets.hunger(s)
    const family =
      hunger === 'bribed'
        ? '<p>“I had family in that queue, Captain. I saw your name on the warehouse door.”</p>'
        : ['relief', 'exposed', 'chartered', 'intercepted'].includes(hunger)
          ? '<p>“My family ate the night the ships came in. I remember.”</p>'
          : ''
    if (active(s, i)) {
      const ship =
        i === 1
          ? s.port !== 0
            ? button('dest 0', 'Sail to the yard')
            : choice(
                'build',
                s.ships.length >= 60 ? 'Fleet full' : 'Build Bell’s Swift · 3,600 gold',
                s.ships.length >= 60 || s.gold < 3600,
                true
              )
          : ''
      const line = r.rescued
        ? 'Rescue used.'
        : ready(s, i)
          ? 'Rescue ready.'
          : 'Rescue at 75 regard. Gain up to 5 each week with at least 60 morale.'
      return family + '<p>' + c.ending + '</p><b>' + c.reward + '</b><small>' + line + '</small>' + ship
    }
    const other = first(c.rival)
    const dissent = G.has(s, c.rival)
      ? '<small>' +
        other +
        ' · ' +
        c.objection +
        ' Backing ' +
        first(i) +
        ' costs 5 regard with ' +
        other +
        (r.outcome ? '.' : '. Taking the money gains 5.') +
        '</small>'
      : ''
    if (!r.opening)
      return (
        family +
        '<p>' +
        c.plea +
        '</p><b>' +
        c.reward +
        '</b>' +
        dissent +
        '<div class="actions">' +
        choice('back', c.help + ' · 180 gold', s.gold < 180, true) +
        choice('sell', c.sell + ' · +300 gold') +
        '</div><small>Back ' +
        first(i) +
        ' for +15 regard. Taking the money costs 20 and adds 800 gold to the project.</small>'
      )
    const wait = destination(s, i)
    const price = cost(s, i)
    const details =
      '<p>' + (r.outcome ? c.hurt : (r.opening === 'back' ? c.back : c.cross) + ' ' + c.ask) + '</p>'
    const summary =
      '<b>' +
      c.reward +
      '</b><small>' +
      c.bargain +
      ' for 25% off the base price' +
      (c.met(s) ? ' · applied' : '') +
      '.</small>'
    if (wait)
      return (
        family +
        memory +
        '<p>' +
        wait +
        ' Meet ' +
        first(i) +
        ' there with ' +
        money(price) +
        '.</p>' +
        summary +
        button(s.port === c.port ? 'chart' : 'dest ' + c.port, 'Plot course')
      )
    const defect = !r.outcome && r.opening === 'sell'
    const hold = defect && protectedPost(s, i)
    const warning = defect
      ? hold ||
        'A second betrayal sends ' +
          first(i) +
          ' to ' +
          employer(company(s)) +
          (company(s) >= 0 ? ' with up to 800 gold in new orders.' : '.')
      : ''
    return (
      family +
      memory +
      details +
      summary +
      dissent +
      '<div class="actions">' +
      choice(
        r.outcome ? 'amend' : 'fund',
        (r.outcome ? 'Make amends' : c.fund) + ' · ' + money(price),
        s.gold < price,
        true
      ) +
      (r.outcome ? '' : choice('betray', c.refuse + ' · +600 gold', !!hold)) +
      '</div><small>' +
      (r.outcome
        ? 'Making amends restores 50 regard.'
        : 'Funding gains 25 regard. Betrayal costs 25. ' + warning) +
      '</small>'
    )
  }
  function view(s) {
    return (
      '<div class="summary">' +
      port(s.port) +
      ' · Day ' +
      s.day +
      ' ' +
      gold() +
      '</div>' +
      '<p>Finish an officer’s project and reach 75 regard. Once per officer, they can save your cargo and gold when your last ship falls.</p>' +
      cases
        .map(
          (c, i) =>
            '<section class="inset"><div class="capt-line">' +
            face(i + 3) +
            '<div><small>' +
            name(i) +
            ' · ' +
            record(s, i).regard +
            ' regard</small><h3>' +
            c.title +
            '</h3></div></div>' +
            scene(s, i) +
            '</section>'
        )
        .join('') +
      (s.seas ? button('bonds', 'Loyalty and companions') : '')
    )
  }
  return { init, daily, validate, view, act, saving, broker, power, rescue, trust }
}
if (typeof module !== 'undefined') module.exports = createCrew
