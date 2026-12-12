const Guild = (() => {
  const group = (i) => (i >= 14 ? 2 : i >= 6 ? 1 : 0)
  const list = () => G.D.indices(s).filter((i) => group(i) === group(item))
  const place = () => (s.home?.away ? 7 : s.port)
  function tabs() {
    if (!s.industry?.known.length) return ''
    return (
      '<div class="modes shelf">' +
      ['Staples', 'Refined', 'Exotic']
        .map((label, k) => {
          const first = G.D.indices(s).find((i) => group(i) === k)
          return first === undefined
            ? ''
            : button('item ' + first, label, group(item) === k ? 'active' : '')
        })
        .join('') +
      '</div>'
    )
  }
  function image(i) {
    const j = i - 6
    return j < 0
      ? `<i class="goods-art" style="background-position:${(i % 3) * 50}% ${i > 2 ? 100 : 0}%"></i>`
      : `<i class="goods-art fine" style="background-position:${((j % 4) * 100) / 3}% ${(Math.floor(j / 4) * 100) / 3}%"></i>`
  }
  const supplies = (p, i) =>
    G.D.recipes[i - 6][3]
      .map(
        ([j, n]) =>
          `<span class="${G.D.resource(s, j, p) < n ? 'negative' : 'positive'}">${n} ${j < 0 ? G.D.materials[-j - 1] : goods[j][0]} (${G.D.resource(s, j, p)})</span>`
      )
      .join(' · ')
  const header = (p) => `<div class="summary">${G.D.location(s, p)} · Day ${s.day} ${gold()}</div>`
  function workshops() {
    const p = place(),
      D = G.D
    if (!D.warehouse(s, p))
      return frame(
        'Workshops',
        header(p) +
          '<p>Start with a warehouse. Workshops draw ingredients from its shelves every morning.</p>' +
          button('build 0', 'Warehouse · 380 gold', 'gold', s.gold < 380)
      )
    const d = s.industry,
      line = d.works[p]
    function recipe(i, work) {
      return `<div class="recipe">${image(i)}<div><b>${goods[i][0]}</b> · ${port(D.recipes[i - 6][2])}<br><small>${supplies(p, i)}</small></div>${work ? button('make ' + (i >= 14 ? 8 : i - 6) + '-' + i, work.product === i ? 'Pause' : 'Start', work.product === i ? '' : 'gold') : ''}</div>`
    }
    function shop(id) {
      const r = line.find((v) => v.id === id),
        price = D.guildCost(id)
      const master = id === 8
      return `<section class="inset"><div class="summary"><h3>${D.guilds[id]}</h3>${r ? '<b>' + r.count + ' made</b>' : button('guild ' + id, money(price), '', s.gold < price || (master && !D.master(s)))}</div>${
        master
          ? (!D.master(s)
              ? '<p>Make eight crates and complete an expedition or defeat a boss. ' +
                d.made +
                ' made.</p>'
              : '<p>One masterwork per day. Collect relics on expeditions, seals from bosses and essence from the Kraken.</p>') +
            (r
              ? D.recipes
                  .slice(8)
                  .map((v, k) =>
                    D.valid(s, k + 14)
                      ? recipe(k + 14, r)
                      : '<small>' +
                        v[0] +
                        ' · Discover ' +
                        v[3]
                          .filter(([j]) => (j < 0 ? !D.resource(s, j, p) : !D.valid(s, j)))
                          .map(([j]) => (j < 0 ? D.materials[-j - 1] : goods[j][0]))
                          .join(', ') +
                        '</small>'
                  )
                  .join('')
              : '')
          : recipe(6 + id, r)
      }</section>`
    }
    return frame(
      'Workshops',
      header(p) +
        `<p>One crate per workshop each morning. Stock on hand appears in brackets. A missing ingredient pauses production.</p>
      ${line.map((r) => shop(r.id)).join('')}<h3>Expand the yard</h3>${D.guilds.map((_, i) => (line.some((r) => r.id === i) ? '' : shop(i))).join('')}`,
      '',
      '',
      button('storage', 'Warehouse') +
        button('links', 'Dispatcher') +
        button('shift', 'Work a day', 'gold')
    )
  }
  function storage() {
    const p = place(),
      D = G.D
    if (!D.warehouse(s, p))
      return frame(
        'Warehouse',
        header(p) +
          '<p>Open a warehouse at this port to store goods.</p>' +
          button('branch', 'Port business')
      )
    const b = D.bay(s, p)
    return frame(
      'Warehouse',
      header(p) +
        `<p>${D.room(s, p)} spaces ashore · ${G.free(s)} aboard. Transfer a stack at a time. Loaded goods have zero cost aboard.</p>${tabs()}` +
        list()
          .map((i) =>
            row(
              goods[i][0],
              `<span class="transfer">${button('deposit ' + i, 'Store ' + s.cargo[i], '', !s.cargo[i] || !D.room(s, p))}${button('withdraw ' + i, 'Load ' + b.store[i], '', !b.store[i] || !G.free(s))}</span>`
            )
          )
          .join(''),
      '',
      '',
      button('workshops', 'Workshops') + button('links', 'Dispatcher')
    )
  }
  function links() {
    const p = place(),
      D = G.D,
      d = s.industry,
      active = C.active(s, 'routes')
    const targets = Array.from({ length: 8 }, (_, j) => j).filter((j) => j !== p && D.warehouse(s, j))
    return frame(
      'Warehouse links',
      header(p) +
        '<p>Isaac moves up to two crates per link each morning before workshops open. Freight costs 4 gold a crate. Each good can have one outgoing link per warehouse.</p>' +
        (d?.links
          .map((l, j) =>
            row(
              goods[l.i][0] + '<br>' + D.location(s, l.from) + ' → ' + D.location(s, l.to),
              button('unlink ' + j, 'Stop')
            )
          )
          .join('') || '') +
        (!active
          ? '<p>Hire or reactivate Isaac Grey in Crew to run deliveries.</p>'
          : !targets.length
            ? '<p>Open another warehouse to start a link.</p>'
            : `<label>Ship from ${D.location(s, p)}<select id="freight">${D.indices(s)
                .filter((i) => !d?.links.some((l) => l.from === p && l.i === i))
                .map(
                  (i) =>
                    '<option value="' +
                    i +
                    '">' +
                    goods[i][0] +
                    ' · ' +
                    D.bay(s, p).store[i] +
                    '</option>'
                )
                .join(
                  ''
                )}</select></label>${targets.map((j) => row(D.location(s, j), button('linkto ' + j, 'Send daily'))).join('')}`)
    )
  }
  function rivalry() {
    const p = s.port,
      D = G.D,
      c = D.concession(s, p)
    const f = c?.festival
    return frame(
      'Harbour charters',
      header(p) +
        (!s.company.name
          ? '<p>Register your company to negotiate harbour rights.</p>' +
            button('charter', 'Found a company')
          : `<h3>Marlin Line · ${port(p)}</h3>${
              D.blocked(s, p)
                ? '<p>' +
                  (c.bought ? 'Branch acquired.' : 'Marlin suspended through day ' + c.until + '.') +
                  '</p>'
                : '<p>Close this branch to stop Marlin buying local stock and depressing bids while their fleet visits.</p>' +
                  row(
                    'Ten days · gain 2 standing',
                    button(
                      'rival undercut',
                      'Offer 8 ' + good(ports[p][5]),
                      '',
                      s.cargo[ports[p][5]] < 8
                    )
                  ) +
                  row(
                    'Six days · +2 salvage, +3 wanted, −2 standing',
                    button('rival raidbranch', 'Raid · 20 hull', '', s.hp <= 30)
                  ) +
                  row('Permanent control', button('rival buyout', 'Buy · 4,400 gold', '', s.gold < 4400))
            }
      ${row('No customs · requires +3 standing', c?.charter ? 'Granted' : button('rival charter', '1,800 gold', '', s.gold < 1800 || s.world.standing[p] < 3))}
      <h3>Festival</h3>${
        f?.end >= s.day
          ? goods[f.i][0] + ' through day ' + f.end
          : `<p>Sponsor one good for five days. Bids rise by 28% until buyers have enough.</p><select aria-label="Festival good" id="festival">${D.indices(
              s
            )
              .map((i) => '<option value="' + i + '">' + goods[i][0] + '</option>')
              .join('')}</select>${button('rival sponsor', 'Sponsor · 480 gold', 'gold', s.gold < 480)}`
      }`)
    )
  }
  function act(cmd, arg, i) {
    const p = place(),
      D = G.D
    let ok
    switch (cmd) {
      case 'guild':
        ok = D.build(s, p, i)
        break
      case 'make': {
        const [id, v] = arg.split('-').map(Number)
        ok = D.produce(s, p, id, s.industry.works[p].find((r) => r.id === id).product === v ? null : v)
        break
      }
      case 'shift':
        G.work(s)
        return { next: screen, msg: 'Day ' + s.day + ' · ' + s.industry.made + ' crates made to date' }
      case 'linkto':
        ok = D.link(s, p, i, Number(panel.querySelector('#freight').value))
        break
      case 'unlink':
        ok = s.industry.links.splice(i, 1).length
        break
      case 'withdraw':
      case 'deposit': {
        if (p !== 7) return
        const store = D.bay(s, p).store,
          deposit = cmd === 'deposit'
        const n = deposit ? Math.min(D.room(s, p), s.cargo[i]) : Math.min(G.free(s), store[i])
        if (n && deposit) {
          s.cost[i] = Math.round((s.cost[i] * (s.cargo[i] - n)) / s.cargo[i])
          s.cargo[i] -= n
        }
        if (!deposit) s.cargo[i] += n
        store[i] += deposit ? n : -n
        ok = n
        break
      }
      case 'rival':
        ok = D.compete(s, arg, Number(panel.querySelector('#festival')?.value))
        break
      case 'masterfit':
        ok = D.refit(s)
        break
      default:
        return
    }
    return { next: screen, msg: ok ? 'Orders confirmed.' : 'Check stock, space and funds.' }
  }
  return { tabs, image, list, group, act, views: { workshops, links, rivalry, storage } }
})()
