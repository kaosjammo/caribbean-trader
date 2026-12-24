// The long campaign sits between the seven decisions of The Free Sea.
// Each episode has one guided task and two independent challenges.
function createPassage({ ports, goods, remove, log }) {
  const circuit = (qty, ...orders) => ({ kind: 'cargo', qty, orders })
  const task = (kind, count) => ({ kind, count })
  const markets = (n) => task('markets', n)
  const goodsRun = (n) => task('goods', n)
  const freight = (n) => task('contracts', n)
  const letters = (n) => task('jobs', n)
  const routes = (n) => task('routes', n)
  const imports = (n) => task('imports', n)
  const episodes = [
    [
      'The price of a cork',
      'The pilot slides a cork across the table. “That’s for the governor. Now tell me what the rest were worth to you.”',
      'Sell spare rum in Havana. If the hold is empty, compare the local export with another port’s bid. The difference after customs is your trading margin.',
      'The pilot writes your figure on the cork and slips it into a little net beside his chair. There are hundreds in there.',
      markets(1),
      goodsRun(2),
      markets(3),
    ],
    [
      'A day in hand',
      'Amara lays two tide tables side by side. “See the blank column? That’s the day I can save you.”',
      'Hire Amara in Crew. Compare a direct crossing with Cautious. Use the extra time to protect a valuable load.',
      'You arrive ahead of the dispatch boat. Its captain swears you left before dawn.',
      task('navigator', 1),
      task('safe', 2),
      task('quick', 3),
    ],
    [
      'The school boat',
      'At the school gate a boy counts the cost of a new roof in sacks of sugar. He has allowed for rain.',
      'Take timber to Port Royal. Hand it over in this journal instead of selling it. You can make several trips and choose the order of the stops.',
      'Under the new roof, children use the offcuts to carve a model of the reef.',
      circuit(6, [0, 1]),
      circuit(10, [1, 2], [3, 0]),
      circuit(12, [2, 4], [0, 1], [3, 0]),
    ],
    [
      'Signed in salt',
      'The teacher refuses to trust a message that anyone could copy. “Bring me the signed slips from the freight office.”',
      'Accept a contract in Quests. Buy the listed quantity, check the deadline and claim payment at the far end. Clear expired contracts to try again.',
      'Held to the light, the slips show the same thumbprint under three different names.',
      freight(1),
      freight(2),
      markets(5),
    ],

    [
      'A red thread',
      'A woman in Nassau knots a red thread around your wrist. “My husband carried a letter for Nella. Find the others.”',
      'Buy a round at the tavern, then take the chartmaker in Side jobs. Passengers pay on arrival. Any successful side job counts.',
      'Three stretches of red thread laid across the chart converge on a single shoal.',
      letters(1),
      letters(2),
      circuit(12, [1, 3], [4, 5], [5, 0], [2, 2]),
    ],
    [
      'Six hands at supper',
      'There are seven bowls on the mess table. Amara keeps setting one for her sister.',
      'Hire a second officer. Kit restores hull on arrival. Provision and repair before sailing so you can dock with at least 85 hull.',
      'By the third telling, the crew’s account of your narrowest escape has acquired a sea monster.',
      task('crew', 2),
      task('sound', 3),
      task('sound', 5),
    ],
    [
      'The silent buoy',
      'A bell buoy breaks loose. Inside its brass shell is a strip of cloth embroidered with six familiar colours.',
      'Each port has a favourite import. Look for its strongest bid. Sell a profitable load of that good to mark the port.',
      'The order of the colours gives you the order of the false lights. One is still burning.',
      imports(1),
      imports(3),
      imports(5),
    ],
    [
      'Names on the rail',
      'The families have scratched their names along the rail. There’s room for one more.',
      'Refit a ship at the yard. Cargo racks add space for the evacuation. Any fitting counts. Use the extra room to combine loads.',
      'The last name belongs to the woman who tied the thread. She takes the tiller for the night watch.',
      task('fit', 1),
      circuit(16, [0, 1], [1, 2], [2, 4]),
      circuit(20, [5, 3], [4, 5], [6, 0], [2, 1]),
    ],

    [
      'The keeper’s purse',
      'The wages in the keeper’s ledger run out in March. The entries continue in a different hand.',
      'Open a warehouse through Port business. Store cargo there for a later run. Cargo left ashore frees space on the ship.',
      'At the bottom of a warehouse tally you recognise Nella’s neat, backward sevens.',
      task('warehouse', 1),
      task('stored', 12),
      task('warehouse', 3),
    ],
    [
      'Lamp oil',
      'A chandlery offers to keep the beacon lit in exchange for a share in the waterfront.',
      'Add a plantation beside a warehouse. It produces local exports each day. Leave room on the shelves and collect the stock through Warehouse.',
      'A boy delivers the first tin of oil. On the lid someone has painted a tiny chair, the one Nella hasn’t burnt yet.',
      task('farm', 1),
      task('stored', 40),
      circuit(24, [1, 2], [2, 4], [5, 3], [0, 1]),
    ],
    [
      'The cooper’s secret',
      'A cooper knocks twice on a cask. A voice from the other end calls back, “It needs spice!”',
      'Build a distillery in Workshops. Deposit two sugar and two rum in that warehouse, leave Spiced Reserve running and let a day pass. Any recipe counts.',
      'The cooper gives you his brand. It fits the scorch marks on the false beacon’s door.',
      task('made', 1),
      task('made', 6),
      task('refined', 3),
    ],
    [
      'Two towers',
      'The builders price the second tower twice as high. Their foreman quietly turns the estimate over. A list of bribes covers the back.',
      'Trading houses waive local customs and bring in rent. Open one at a busy port, then use your network to supply the builders.',
      'The foreman nails the list to the tower. By morning half the money has come back in envelopes.',
      task('house', 1),
      freight(4),
      circuit(28, [0, 1], [3, 0], [1, 2], [2, 4], [5, 3]),
    ],

    [
      'The first wage',
      'Nella’s first question ashore is who got paid while she was missing. Nobody will meet her eye.',
      'Buy a spare ship at the yard. Assign a Trade route in Fleet and leave gold for the bond. Profitable runs count while you sail or wait.',
      'Your captain brings the pay book back balanced to the penny. Nella signs on as witness.',
      task('ships', 2),
      routes(1),
      routes(6),
    ],
    [
      'Crossed wakes',
      'Two captains turn up with identical cargoes and identical excuses. The second has been following the first.',
      'Run two routes to different destinations. Recall a ship to change its orders. Spread the trade so your captains can find fresh buyers.',
      'The captains meet again at supper. This time each has a story the other hasn’t heard.',
      task('lanes', 2),
      routes(10),
      markets(6),
    ],
    [
      'The missing page',
      'Salt has eaten through the centre of Nella’s chart. She asks you to hold it against the sky.',
      'Every two chart fragments reveal a site. Ferry chartmakers from the tavern for fragments. Take four provisions and 70 gold on an expedition.',
      'Beneath the reef you find a brass plate bearing the names of the men who moved the lights.',
      task('sites', 1),
      task('explore', 1),
      task('sites', 3),
    ],
    [
      'A ship of their own',
      'The crew of the smallest boat want a share in the charter. Their captain has been paying them in promises.',
      'Put a third ship in service. Keep a ship with you for hold space or give it independent orders. Refit at the yard when the route changes.',
      'The crew divide the first dividend into equal heaps. One goes to a widow in Nassau.',
      task('ships', 3),
      task('lanes', 2),
      circuit(36, [3, 0], [5, 3], [4, 5], [6, 2], [1, 4]),
    ],

    [
      'The first seal',
      'The clerk offers you a seal for every warrant cleared. His desk is pitted with the marks of earlier bargains.',
      'Track a bounty at the board. Repair and gather escorts before taking the marked crossing. A failed attempt costs no campaign progress.',
      'The clerk signs the seal with his left hand. His right is still shaking.',
      task('hunts', 1),
      task('hunts', 2),
      letters(4),
    ],
    [
      'Ink for the printers',
      'The printers can set the charter in a night. They have enough ink for precisely eleven copies.',
      'Build workshops near their ingredients. Sell refined goods in different ports. A collector’s bid can justify a longer trip.',
      'The first children out of school run through the streets reading the charter aloud.',
      task('made', 10),
      task('refined', 4),
      goodsRun(6),
    ],
    [
      'The price of a vote',
      'One councillor offers to sell you all seven seals. He has misspelt Cartagena.',
      'Earn the ports’ signatures through trade. A high bid helps only if it covers the cost of the goods. Check your manifest before selling.',
      'Seven genuine impressions come back, each with a nick where the counterfeit was smooth.',
      imports(3),
      freight(5),
      markets(7),
    ],
    [
      'By show of hands',
      'A deckhand asks to read the small print. The room goes quiet as she traces a line with a tarred finger.',
      'Build a trading house in three ports. Use the rent to cover wages while you carry the ballot boxes. Each harbour needs a different load.',
      'The deckhand crosses out “shipowners” and writes “all hands”. Even the clerk raises his hand.',
      task('house', 3),
      letters(5),
      circuit(40, [2, 4], [3, 0], [1, 2], [4, 5], [5, 3], [6, 1]),
    ],

    [
      'The cordon',
      'Voss has chained the customs boats together. A fisherman shows you the gap he uses to get home.',
      'Assemble five ships in service. Ships on routes count towards the fleet, but only ships sailing with you can help in a fight.',
      'The fisherman takes his little boat through first. Five pennants dip in salute.',
      task('ships', 5),
      task('sound', 6),
      task('hunts', 3),
    ],
    [
      'Three lanterns',
      'The first lantern means food, the second means shelter. The third is for ships that cannot answer.',
      'Keep three destinations supplied by captains while you handle the cargo they cannot carry. Use a warehouse to combine stock from several runs.',
      'A third light flickers offshore. A boatload of exhausted keepers comes in on the tide.',
      task('lanes', 3),
      routes(24),
      circuit(48, [1, 2], [0, 1], [3, 0], [4, 5], [2, 4], [5, 3]),
    ],
    [
      'The last edition',
      'Voss has bought every copy of the charter in town. The printer smiles. “He’s paying for the next edition.”',
      'Use workshop margins to finance one final print run. Try selling a little at a time where demand is thin.',
      'By noon the charter is on every door, including the admiral’s.',
      task('refined', 5),
      imports(6),
      freight(6),
    ],
    [
      'The long way home',
      'Amara takes the wheel. Nella sits beside her with a net full of corks. “Remember what you earned on the first one?”',
      'Bring the fleet home by a route of your choosing. Supply every harbour, then draw your escorts back from their routes before facing Voss.',
      'Nella empties the net into the wake. Each cork carries the name of a boat that will sail the passage after you.',
      goodsRun(6),
      markets(7),
      circuit(50, [0, 1], [1, 2], [2, 4], [3, 0], [4, 5], [5, 3], [6, 5]),
    ],
  ]
  const assets = (s, i) => s.world.branches.filter((b) => b.assets.includes(i)).length
  // Cumulative counters start at the moment the player accepts the next brief.
  const counters = {
    contracts: (s) => s.stats.contracts,
    jobs: (s) => s.world.delivered,
    routes: (s) => s.stats.routes,
    made: (s) => s.industry?.made || 0,
    explore: (s) => s.world.expeditions,
    hunts: (s) => s.admiralty.cleared,
  }
  const holdings = {
    navigator: (s) => Number(s.staff.includes(0)),
    crew: (s) => s.staff.length,
    fit: (s) => s.world.improved,
    warehouse: (s) => assets(s, 0),
    farm: (s) => assets(s, 2),
    house: (s) => assets(s, 1),
    stored: (s) => s.world.branches.reduce((n, b) => n + b.store.reduce((a, v) => a + v, 0), 0),
    ships: (s) => s.ships.filter((b) => b.laidUp === undefined).length,
    lanes: (s) => new Set(s.ships.filter((b) => b.route).map((b) => b.route.to)).size,
    sites: (s) => s.world.found.length,
  }
  const goals = {
    markets: ['Ports with a profitable sale', 'market', 'Market'],
    goods: ['Different goods sold at a profit', 'market', 'Market'],
    imports: ['Ports where you sold the favourite import at a profit', 'market', 'Market'],
    refined: ['Ports where you sold refined goods', 'storage', 'Warehouse'],
    contracts: ['Freight contracts paid', 'quests', 'Contract board'],
    jobs: ['Side jobs delivered', 'tavern', 'Tavern'],
    routes: ['Profitable captain runs', 'fleet', 'Fleet'],
    made: ['Crates produced', 'workshops', 'Workshops'],
    explore: ['Expeditions completed', 'survey', 'Expeditions'],
    hunts: ['Bounties cleared', 'hunts', 'Bounty board'],
    navigator: ['Amara aboard', 'crew', 'Crew'],
    crew: ['Officers hired', 'crew', 'Crew'],
    fit: ['Fittings installed', 'outfit', 'Refit'],
    warehouse: ['Ports with warehouses', 'branch', 'Port business'],
    farm: ['Plantations', 'branch', 'Port business'],
    house: ['Trading houses', 'branch', 'Port business'],
    stored: ['Goods in port warehouses', 'storage', 'Warehouse'],
    ships: ['Ships in service', 'yard', 'Shipyard'],
    lanes: ['Distinct captain destinations', 'fleet', 'Fleet'],
    sites: ['Expedition sites charted', 'survey', 'Expeditions'],
    safe: ['Different ports reached on Cautious', 'chart', 'Chart'],
    quick: ['Different ports reached in three days or less', 'chart', 'Chart'],
    sound: ['Different ports reached with at least 85 hull', 'supply', 'Supplies'],
    cargo: ['Harbours supplied', 'market', 'Market'],
  }
  const active = (s) =>
    !!s.passage && s.passage.step < s.stage * 12 && s.passage.step < episodes.length * 3
  const episode = (p) => episodes[Math.floor(p.step / 3)]
  const current = (p) => episode(p)?.[4 + (p.step % 3)]
  function start(s, step = 0) {
    const p = (s.passage = {
      step,
      income: s.stats.profit,
      base: 0,
      marks: [],
      loads: ports.map(() => 0),
      margin: 0,
    })
    p.base = counters[current(p)?.kind]?.(s) ?? 0
  }
  function progress(s) {
    const p = s.passage
    const { kind, count, orders, qty } = current(p)
    const total = count ?? orders.length
    const value = orders
      ? orders.filter(([i]) => p.loads[i] === qty).length
      : (holdings[kind]?.(s) ?? (counters[kind] ? counters[kind](s) - p.base : p.marks.length))
    const sealed = !!s.empire?.legacy.seals.includes(p.step)
    return { value, total, done: sealed || value >= total, sealed }
  }
  function mark(s, id) {
    const p = s.passage
    if (!p.marks.includes(id)) p.marks.push(id)
  }
  function sale(s, i, margin) {
    if (!active(s)) return
    const p = s.passage,
      { kind } = current(p)
    if (kind === 'refined' && i >= 6) mark(s, s.port)
    if (margin <= 0) return
    if (kind === 'goods' || kind === 'markets' || (kind === 'imports' && ports[s.port][5] === i)) {
      mark(s, kind === 'goods' ? i : s.port)
      p.margin += margin
    }
  }
  function land(s, t, title) {
    if (!active(s) || ['Towed to shore', 'Terms accepted'].includes(title)) return
    const { kind } = current(s.passage)
    if (
      (kind === 'safe' && t.mode === 'safe') ||
      (kind === 'quick' && t.days <= 3) ||
      (kind === 'sound' && s.hp >= 85)
    )
      mark(s, s.port)
  }
  function deliver(s) {
    if (!active(s) || s.battle || s.home?.away || s.empire?.legacy.seals.includes(s.passage.step))
      return false
    const p = s.passage,
      { orders, qty } = current(p)
    const order = orders?.find(([to]) => to === s.port)
    if (!order) return false
    const i = order[1],
      n = Math.min(qty - p.loads[s.port], s.cargo[i])
    if (!n) return false
    remove(s, i, n)
    p.loads[s.port] += n
    const pay = n * goods[i][1] * 2
    s.gold += pay
    log(
      s,
      'Delivered ' +
        n +
        ' ' +
        goods[i][0].toLowerCase() +
        ' for ' +
        pay +
        ' gold in ' +
        ports[s.port][0] +
        '.'
    )
    return true
  }
  function finish(s) {
    if (!active(s) || s.battle || s.world.decisions.length <= s.stage || !progress(s).done) return false
    const p = s.passage,
      last = p.step % 3 === 2
    if (last) {
      const reward = 200 * s.stage
      s.gold += reward
      log(s, episode(p)[0] + ' · Earned ' + reward + ' gold.')
    }
    start(s, p.step + 1)
    return true
  }
  function validate(s, check, int, list, place) {
    const p = s.passage
    if (p === undefined) return
    check(
      p &&
        s.world.mode === 'story' &&
        int(p.step, Math.max(0, (s.stage - 1) * 12), Math.min(s.stage * 12, episodes.length * 3))
    )
    const t = current(p)
    check(
      int(p.base, 0, counters[t?.kind]?.(s) ?? 0) &&
        int(p.margin) &&
        int(p.income, 0, s.stats.profit) &&
        list(p.loads, (n) => int(n, 0, t?.qty ?? 0), ports.length)
    )
    check(
      list(p.marks, (n) => (t?.kind === 'goods' ? int(n, 0, s.cargo.length - 1) : place(n))) &&
        new Set(p.marks).size === p.marks.length
    )
  }
  return {
    episodes,
    episode,
    current,
    goals,
    active,
    start,
    progress,
    sale,
    land,
    deliver,
    finish,
    validate,
  }
}
if (typeof module !== 'undefined') module.exports = createPassage
