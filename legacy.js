// The original decisions remain the source of truth, including when a captain
// opens the Empire on a voyage already in progress.
function createLegacy(G) {
  const chapters = [
    [
      'Amara’s chart',
      'The reef saves a day between Port Royal and Nassau.',
      'New freight contracts pay 80 extra gold. Patrols add 6 risk when wanted.',
    ],
    [
      'The Havana pilot',
      'The pilot cuts risk by 9 near Havana and Nassau.',
      'First passage pays you 6 gold a day. An independent Marlin earns 15.',
    ],
    [
      'The witnesses',
      'Witnesses offer a way to turn Voss’s cutter. Their lookouts cut risk by 6 near Santo Domingo.',
      'Take one extra salvage from every victory.',
    ],
    [
      'The two lights',
      'Local pilots cut risk by 5 on every crossing.',
      'Collect 14 gold daily in tolls. Independent trading houses each earn 4.',
    ],
    [
      'Nella’s tide tables',
      'Your trading captains keep 5 extra percentage points of margin for you.',
      'Collect 8 gold a day for each hired trading captain. Wanted ships attract spies (+4 risk).',
    ],
    [
      'The deciding vote',
      'At 60 morale or more the crew fight with 5 extra power.',
      'The clerk secures another 110 gold on new freight contracts.',
    ],
    [
      'The last toll',
      'Open waters cut risk by 7 and rally the pilots against Voss.',
      'Collect 30 gold daily. The company sends guns against Voss.',
    ],
  ]
  const init = () => ({ seals: [], turncoat: false, battle: null, income: 0 })
  const story = (s) => s.empire && s.world.mode === 'story'
  const chose = (s, i, n) => !!story(s) && s.world.decisions[i] === n
  const pilots = (s) => s.world.decisions.filter((v) => v === 0).length
  const saving = (s, a, b) => Number(chose(s, 0, 0) && ((a === 0 && b === 2) || (a === 2 && b === 0)))
  function risk(s, p) {
    return (
      (chose(s, 0, 1) && s.heat ? -6 : 0) +
      (chose(s, 1, 0) && (p === 1 || p === 2) ? 9 : 0) +
      (chose(s, 2, 0) && p === 3 ? 6 : 0) +
      (chose(s, 3, 0) ? 5 : 0) -
      (chose(s, 4, 1) && s.heat ? 4 : 0) +
      (chose(s, 6, 0) ? 7 : 0)
    )
  }
  const contract = (s) => (chose(s, 0, 1) ? 80 : 0) + (chose(s, 5, 1) ? 110 : 0)
  const route = (s) => (chose(s, 4, 0) ? 0.05 : 0)
  const power = (s) => (chose(s, 5, 0) && s.world.morale >= 60 ? 5 : 0)
  const income = (s) =>
    (chose(s, 1, 1) ? 6 : 0) +
    (chose(s, 3, 1) ? 14 : 0) +
    (chose(s, 4, 1) ? 8 * s.ships.filter((b) => b.route).length : 0) +
    (chose(s, 6, 1) ? 30 : 0)
  function daily(s) {
    if (!story(s)) return
    const pay = income(s)
    s.gold += pay
    s.world.officeGold += pay
    s.empire.legacy.income += pay
    if (chose(s, 1, 1)) G.X.firms.grant(s, 0, 15)
    if (chose(s, 3, 1)) {
      G.X.firms.grant(s, 0, 4)
      G.X.firms.grant(s, 1, 4)
    }
  }

  // Each alternative replaces a single repeated brief. The original task is
  // still available, including partial deliveries. Check the cost again when
  // the captain signs. A seal survives spending the required resources.
  const missions = {
    11: [
      'Identify the forger',
      'Earn +3 standing in Nassau by fulfilling a contract or helping the port, then visit the school there.',
      (s) => s.port === 2 && s.world.standing[2] >= 3,
      'Use the school’s seal',
    ],
    17: [
      'Pass the hat',
      'Meet the six families in Nassau with two officers, 80 morale and 15 provisions.',
      (s) => s.port === 2 && s.staff.length >= 2 && s.world.morale >= 80 && s.food >= 15,
      'Give 15 provisions',
      (s) => (s.food -= 15),
    ],
    23: [
      'Launch the lifeboats',
      'Bring a flagship with a rescue launch and 20 provisions to Santo Domingo. The families will row themselves out.',
      (s) => s.port === 3 && G.W.gear(s.ships[0], 4) && s.food >= 20,
      'Give 20 provisions',
      (s) => (s.food -= 20),
    ],
    29: [
      'Burn the old spars',
      'Kit can convert six pieces of salvage into lamp fuel at San Juan.',
      (s) => s.port === 4 && G.has(s, 1) && s.admiralty.salvage >= 6,
      'Use 6 salvage',
      (s) => (s.admiralty.salvage -= 6),
    ],
    35: [
      'Expose the foreman',
      'Install an informant in San Juan and one in Port Royal. Give their evidence to the printer in Havana.',
      (s) => s.port === 1 && G.W.owned(s, 3, 4) && G.W.owned(s, 3, 0),
      'Print the evidence',
    ],
    41: [
      'Break the cartel',
      'Return to your company’s home port with a controlling interest in a rival house.',
      (s) => !!s.company.name && s.port === s.company.home && G.X.firms.count(s) > 0,
      'Merge the cargo books',
    ],
    44: [
      'Read the missing coast',
      'Bring Amara to Nassau with three discoveries in your atlas.',
      (s) => s.port === 2 && G.has(s, 0) && G.X.atlas.count(s) >= 3,
      'Trace the coast',
    ],
    47: [
      'Underwrite the crew',
      'Bring three veteran ships to Port Royal. Pledge 2,500 gold as the crews’ first dividend.',
      (s) => s.port === 0 && G.convoy(s).filter((b) => b.miles >= 10).length >= 3 && s.gold >= 2500,
      'Pay 2,500 gold',
      (s) => (s.gold -= 2500),
    ],
    50: [
      'Call in a debt',
      'With Red Nell as partner or subsidiary, bring the clerk to her office in Cartagena.',
      (s) => s.port === 6 && G.X.firms.allied(s, 2),
      'Collect Nell’s letters',
    ],
    55: [
      'Ask the dockers',
      'Hold +5 standing in four ports. Call their representatives to Port Royal.',
      (s) => s.port === 0 && s.world.standing.filter((n) => n >= 5).length >= 4,
      'Convene the dockers',
    ],
    59: [
      'Escort the ballot',
      'Gather three ships in your convoy, two with oak sheathing. Deliver the ballots in Havana with 90 hull or more.',
      (s) =>
        s.port === 1 &&
        s.hp >= 90 &&
        G.convoy(s).length >= 3 &&
        G.convoy(s).filter((b) => G.W.gear(b, 1)).length >= 2,
      'Open the ballot box',
    ],
    62: [
      'Cut the chain',
      'Bring a frigate and a schooner in your convoy to Santo Domingo. Spend 10 salvage to cut a gap.',
      (s) =>
        s.port === 3 &&
        [3, 4].every((i) => G.convoy(s).some((b) => b.type === i)) &&
        s.admiralty.salvage >= 10,
      'Use 10 salvage',
      (s) => (s.admiralty.salvage -= 10),
    ],
    64: [
      'Light the relay',
      'Run three trading routes with different cargoes in transit. Send their manifests from Nassau.',
      (s) =>
        s.port === 2 &&
        new Set(s.ships.filter((b) => b.route?.qty > 0).map((b) => b.route.good)).size >= 3,
      'Signal the keepers',
    ],
    65: [
      'Keep watch from shore',
      'Arrange shelter at taverns in Havana, Port Royal and Santo Domingo. Deliver 45 provisions to San Juan.',
      (s) => s.port === 4 && [1, 0, 3].every((p) => G.W.owned(s, 4, p)) && s.food >= 45,
      'Give 45 provisions',
      (s) => (s.food -= 45),
    ],
    68: [
      'Make Voss pay',
      'Bring a sample of Kraken Ink to the printer in Nassau. One drop will mark every stolen charter.',
      (s) => s.port === 2 && s.cargo[14] >= 1,
      'Give 1 Kraken Ink',
      (s) => G.remove(s, 14, 1),
    ],
    71: [
      'Call the signatories',
      'With six earlier seals or control of all five rival houses, bring five ships together in Port Royal. The signatories will provision the other ports.',
      (s) =>
        s.port === 0 &&
        G.convoy(s).length >= 5 &&
        (s.empire.legacy.seals.length >= 6 || G.X.firms.count(s) === 5),
      'Ring the harbour bell',
    ],
  }
  function alternative(s) {
    if (!story(s) || !G.P.active(s) || s.world.decisions.length <= s.stage) return null
    const m = missions[s.passage.step]
    if (!m) return null
    const [name, detail, test, label] = m
    return { name, detail, label, ready: test(s) }
  }
  function seal(s, step) {
    const alt = alternative(s)
    if (
      !alt?.ready ||
      s.passage.step !== step ||
      G.P.progress(s).done ||
      s.home?.away ||
      s.battle ||
      s.prize ||
      s.club?.game ||
      s.world.event !== null
    )
      return false
    missions[step][4]?.(s)
    s.empire.legacy.seals.push(step)
    G.log(s, alt.name + ' · Amara pressed her seal into the wax.')
    return true
  }

  const outcomes = [
    [
      'The pilots’ flotilla',
      'Seven lanterns rose. The school boat came through first, towing a gun twice the length of her deck.',
    ],
    [
      'The company line',
      'Nella raised the company colours. The first volley from the merchantmen took the gilt crown off Voss’s stern.',
    ],
    [
      'A change of colours',
      'The cutter struck her pennant before the first shot. Six families on the quay recognised the man at her wheel.',
    ],
  ]
  const plan = (s) => (s.empire.legacy.turncoat ? 2 : chose(s, 6, 0) ? 0 : 1)
  function support(s, n) {
    if (n === 0) return 4 + pilots(s) + s.world.standing.filter((v) => v >= 5).length
    if (n === 1) return 4 + G.X.firms.count(s) * 2 + Math.min(5, s.ships.filter((b) => b.route).length)
    return 3
  }
  const finale = (s) =>
    story(s) && s.stage === 6 && s.battle?.trip.boss && s.empire.legacy.battle !== null
      ? support(s, s.empire.legacy.battle)
      : 0
  function begin(s) {
    if (!story(s) || s.stage !== 6 || !s.battle?.trip.boss || s.world.decisions.length !== 7) return
    const b = s.battle,
      n = plan(s)
    s.empire.legacy.battle = n
    if (n === 0) b.kits = Math.min(3, b.kits + 1)
    if (n === 1) b.focus = Math.min(28, b.focus + 12)
    if (n === 2 && b.foes.at(-1)?.role === 'Cutter') {
      const cutter = b.foes.pop()
      b.hp -= cutter.hp
      b.max -= cutter.max
      b.mark = 0
    }
    b.record = outcomes[n][0] + ' · +' + support(s, n) + ' power. ' + outcomes[n][1]
    G.log(s, b.record)
  }
  function land(s, t, title) {
    if (!story(s)) return
    const x = s.empire.legacy
    if (title === 'Victory' && chose(s, 2, 1)) {
      s.admiralty.salvage++
      s.report.detail += ' Your contract yielded one extra salvage.'
    }
    if (t.boss && s.stage === 6 && title !== 'Victory') x.battle = null
  }
  const price = (s) => (chose(s, 2, 0) ? 0 : 2500)
  const eligible = (s) =>
    story(s) &&
    s.stage === 6 &&
    !s.bossWin &&
    s.world.decisions.length === 7 &&
    !s.empire.legacy.turncoat
  function act(s, command) {
    if (
      command !== 'turn' ||
      !eligible(s) ||
      s.battle ||
      s.prize ||
      s.home?.away ||
      s.club?.game ||
      s.world.event !== null
    )
      return 'The cutter is out of reach.'
    if (s.port !== 2 || s.gold < price(s))
      return 'Meet the cutter’s captain in Nassau with the agreed sum.'
    s.gold -= price(s)
    s.empire.legacy.turncoat = true
    const msg =
      'The captain folds a red thread into your hand. His cutter will stand aside at Cartagena.'
    G.log(s, msg)
    return msg
  }
  function effect(s, i, n) {
    return s.empire || s.empirePending ? '<small>' + chapters[i][1 + n] + '</small>' : ''
  }
  function muster(s) {
    if (!story(s) || s.stage !== 6 || s.bossWin || s.world.decisions.length !== 7) return ''
    const n = plan(s)
    return (
      '<div class="inset"><h3>' +
      outcomes[n][0] +
      '</h3><p>Against Voss · +' +
      support(s, n) +
      ' power. ' +
      [
        'One extra repair, up to three. Each pilot vote and each port with +5 standing adds one power.',
        'Start with 12 charge. Each subsidiary adds two power and each trading captain adds one, up to five captains.',
        'The cutter will leave his line before the first shot.',
      ][n] +
      '</p>' +
      (eligible(s)
        ? Cast.line(
            'cutter',
            '<p>You can trade that support for a defection. Meet the cutter’s captain in Nassau. ' +
              (price(s) ? 'He wants 2,500 gold.' : 'The witnesses will vouch for you.') +
              '</p>',
            'cast-small'
          ) +
          (s.port === 2
            ? button(
                'dolegacy turn',
                price(s) ? 'Pay 2,500 gold for defection' : 'Call on the witnesses',
                '',
                s.gold < price(s)
              )
            : button('dest 2', 'Sail to Nassau'))
        : '') +
      '</div>'
    )
  }
  function ending(s) {
    const n = s.empire?.legacy.battle
    return n == null ? '' : '<h3>' + outcomes[n][0] + '</h3><p>' + outcomes[n][1] + '</p>'
  }
  function view(s) {
    if (!story(s))
      return '<p>Amara records your choices here in Story mode. Your other ledgers are available in this voyage.</p>'
    const x = s.empire.legacy
    return (
      muster(s) +
      (s.stage === 7 || s.bossWin ? ending(s) : '') +
      Cast.line('Amara', '<h3>The captain’s ledger</h3>') +
      '<p>' +
      money(income(s)) +
      ' each day · ' +
      money(x.income) +
      ' received</p>' +
      (s.passage
        ? '<p>' +
          x.seals.length +
          ' seals from Amara. Earn six by taking alternative jobs in the voyage journal to rally the ports on the last run.</p>'
        : '') +
      (s.stage < 7 ? button(G.P.active(s) ? 'brief' : 'tale', 'Continue story', 'gold') : '') +
      s.world.decisions
        .map((n, i) => '<p><b>' + chapters[i][0] + '</b><br>' + chapters[i][1 + n] + '</p>')
        .join('')
    )
  }
  function validate(s, check, int, list) {
    const x = s.empire.legacy
    check(
      x &&
        list(x.seals, (n) => int(n, 0, s.passage?.step ?? -1) && Object.hasOwn(missions, n)) &&
        new Set(x.seals).size === x.seals.length &&
        typeof x.turncoat === 'boolean' &&
        int(x.income) &&
        (x.battle === null ||
          (int(x.battle, 0, 2) &&
            x.battle === plan(s) &&
            (s.stage === 7 || s.bossWin || (s.stage === 6 && s.battle?.trip.boss)))) &&
        (!(x.turncoat || x.battle !== null) ||
          (s.world.mode === 'story' && s.world.decisions.length === 7))
    )
  }
  return {
    init,
    daily,
    risk,
    saving,
    contract,
    route,
    power,
    begin,
    finale,
    land,
    effect,
    muster,
    ending,
    view,
    act,
    alternative,
    seal,
    validate,
  }
}
if (typeof module !== 'undefined') module.exports = createLegacy
