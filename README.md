# Caribbean Trader

Take command of the *Sea Wren* in Port Royal in 1690. You have six sailors, 850 gold and a chart with a second coastline hidden under the ink. Follow Amara in search of her missing sister or build your own trading company across seven ports.

![Caribbean Trader title screen](docs/title.jpg)

## Play offline

Save the ZIP, extract the files and open **Caribbean Trader.html** in a browser that runs local HTML games. On a phone, use the Files app to extract the ZIP first. Some mobile file viewers only show a preview. If the controls do not respond, open the extracted file in a browser or use a computer. You can share the whole ZIP as a document. It contains the standalone game, a quick start guide and music credits. There is no installation, account or internet connection required.

From the source repository, open [index.html](index.html) and keep the files together. Run `npm run build` with Node.js 22 to create the portable file in `dist/`. Run `npm run share` with Python 3.9 or later available to build the game and package it as `dist/Caribbean-Trader-2.4.zip`.

**Keep your save when upgrading.** Open the previous game and choose **Game menu → Export save**. Open the new game, choose **Import save** and select the JSON file. Versions 2.0 through 2.3 retain their mode and any unfinished battle. Version 1.x saves continue in Classic. To play the new story, keep an exported backup and choose **New game**. There is one active save per browser storage location. Progress saves after each action, including each battle round. Use the same browser profile and file location each time. Avoid opening the same game in two tabs.

## Play on a phone

![Title, harbour, market and voyage planning on a phone](docs/mobile.jpg)

Tap the signs in the harbour to visit buildings. The ship’s wheel opens the chart. Choose a destination and check the forecast and supplies before tapping **Depart**. The ship, crew, quests and logbook sit along the bottom of the screen. Tap the current objective for the next step.

In the market, tap an illustrated good and drag the quantity slider or tap **−** and **+**. Tap the number for exact entry. The price buttons show the total for your chosen load. At a quest destination, look for the delivery shortcut before selling your cargo.

Use the back arrow to return to the previous screen or **×** to return to the harbour. The gear opens **Game menu**. Choose **Full screen** if available. Both portrait and landscape layouts work, and you can turn the phone mid-voyage.

![Port Royal on the first morning](docs/port-royal.jpg)

## Choose your voyage

- **Story mode** opens *The Free Sea*. Your choices in seven illustrated chapters affect your crew, rewards and relationships with the ports. They lead to three possible endings. You can keep sailing after the final chapter.
- **Free play** lets you choose a career and sail without campaign battles or story objectives. Freight, side jobs and chance encounters remain available.
- **Start tutorial** highlights each control on a practice run to Havana. Starting from a fresh game keeps your earnings and continues with Amara’s longer lessons in Classic. On an existing voyage, **Game menu → Practise your first voyage** protects your current save.
- **Classic** starts the original campaign with the expanded trading systems.

![Amara examines the chart in the opening chapter](docs/story.jpg)

## Difficulty and trading in 2.4

Choose **Difficulty** on the opening screen or change it in **Game menu** while in port. Older saves start on Captain. You can switch without starting again. The guided first voyage uses Relaxed rules until you finish or leave the tutorial.

| Difficulty | Market | Daily convoy wages per hand | Standard customs | At sea |
| --- | --- | --- | --- | --- |
| Relaxed | Original flat prices | Free | None | Original encounters and losses |
| Captain | Demand recovers by 7 units a day | 0.75 gold | 6% | Valuable cargo attracts hunters |
| Cutthroat | Demand recovers by 5 units a day, stronger Marlin Line competition | 1.25 gold | 10% | Stronger hunters, bigger losses and harsher storms |

- The first six hands sail free through day 10. During this time a lone starting sloop also pays no customs. Daily pay rounds up across the convoy. Captains on independent routes cover their own crew and laid-up ships cost nothing. **Work a day** at the tavern pays the crew and earns you 35 gold, two provisions and six hull repairs.
- On Captain and Cutthroat, bulk orders raise purchase prices and lower bids, even at a festival. The slider shows the total and average for the whole order. Splitting it at the same port on the same day gives the same total. Mix your load, change ports or leave surplus in a warehouse while buyers return.
- Sale proceeds include customs. Local standing of +5 cuts the rate by three percentage points. A trading house or +8 standing waives it. The planner reserves enough gold for provisions and wages and stops adding units when the next one would lose money.
- Check the chart after loading. Cargo value changes encounter risk. Wealth and fleet strength affect ordinary pirate and patrol encounters. Losing a fight or surrendering can cost a share of your gold as well as cargo. **Cautious** takes two extra days and prevents storm spoilage.

## Your first trade

In Story mode, make your first decision and choose **Ask Amara**. Her ten lessons follow your progress from reading a tip to earning money through a hired captain. You can pause them or read the syllabus in the game menu.

1. Visit the **Tavern**. A festival in Havana is driving up the price of rum until day six. Choose **Plan trade** and compare arrival dates. The pilot still wants four casks after the festival ends.
2. Choose **Cautious** and select the rum load. Confirm the quantity and buy at the market. Leave enough gold for provisions. The planner allows for the cost of restocking and crew pay.
3. Choose **Plan voyage**, check Havana and the forecast, then depart. Missing provisions are bought on departure if you can afford them.
4. In Havana, open **Quests** and deliver four casks before selling any surplus. Hire Amara at the tavern and plan a trade to Nassau. If money runs short, a day of dock work earns gold, supplies and repairs.

## Find a buyer

**Logbook → Rumour book** keeps your recent tips, including sources and expiry dates. Buy a round for a private lead. A confirmed report describes conditions when it was heard. Prices, bans and weather can change before you reach port. The planner marks estimates with ≈. On Captain and Cutthroat, visiting a port or completing a dozen voyages leaves bids uncertain. Estimates can vary by about 17% on Captain and 20% on Cutthroat. Tomás narrows the range. A fresh market tip confirms one good, an informant confirms their port and an active cartographer confirms all ports.

Try **Tavern → Side jobs** to race the Marlin Line, meet the chartmaker or smuggle silk. Gather chart fragments to reveal expedition sites. Sea encounters can change your plans, cost supplies or reveal new leads.

## Build a company

- Buy sloops, brigs and galleons at the **Shipyard**. Each vessel has its own hull condition and the fleet can grow to 60 ships. Rename vessels, choose pennant colours and fit upgrades. Ships become veterans after ten crossings. Officers gain loyalty bonuses after five voyages together.
- Choose **Fleet → Trade route** for a spare ship. A captain charges 180 gold and uses a refundable cargo bond. Choose a captain’s speciality and either automatic or fixed cargo. Recall the ship to return the bond and cancel its current run.
- Open **Fleet → Your company → Found a company**. Choose your name and permanent home port. Registration costs 600 gold. Collect 5 gold daily for your home port and each additional port with property. The rate rises to 8, 12 and 18 gold per port at three, five and seven ports.
- Visit **Port business** on each island to buy a warehouse, trading house, plantation, tavern, brothel, seafront villas or dry dock. A local tavern restores morale and a dry dock repairs your convoy when you arrive. The company report tracks income across the islands. Time advances as you sail, work or wait. Closing the game pauses time.

## Give the crew standing orders

**Crew → Hire specialists** offers nine extra staff alongside the original four officers. Each specialist charges a single hiring fee. You can pause and resume individual duties for free.

| Hire | What they handle |
| --- | --- |
| Pearl, Angus and Diego | Provisions, repairs and morale on arrival |
| Grace, purser | Profitable surplus cargo sales after you choose **Start sales**. She reserves active contract, race and campaign goods. |
| Mateo, estate agent | Automatic sales of the day’s harvest. Existing warehouse stock stays put. |
| Isaac, dispatcher | Chooses new destinations by estimated daily profit after each automatic delivery. Fixed cargo orders keep their routes. |
| Rose, cartographer | Confirmed bids across all ports, fresh rumours at each landfall and a chart fragment every fourth crossing on duty |
| Ana, commodore | Optional **Auto** command during a battle. Tap **Stop** to take over. She hands back command if every active ship in the line falls below 32 hull. |
| Walter, banker | Daily interest of one gold per thousand, capped at 25 gold daily |

## Command a fleet

![A convoy facing Mother Tempest](docs/fleet-battle.jpg)

Your flagship and first two escorts form the battle line. Reserves add a quarter of their combined power, rounded down, and replace disabled ships. Captains on trade routes stay away. Change the line with **Make flagship** and **Make escort** in Fleet. Disabled ships return to port with 15 hull before repairs.

- Tap an enemy to choose a target. Tap a friendly ship to take the next hit. Neither costs a turn. The warning shows the next attack. Defeat the enemy giving that order to interrupt it.
- **Volley** targets one enemy. **Brace** reduces damage and adds charge. Spend it on a stronger Volley or use **Surge** to hit the whole enemy line. **Mend** restores up to 32 hull per ship in the line.
- Choose **Fleet → Refit & rename** to buy Bronze, Tempest and Sovereign cannons. Battles and island expeditions earn salvage for the higher tiers. Rescue launches grant extra repairs in battle. Cargo cranes improve captain earnings, lookout platforms reduce encounter risk and diving bells recover extra salvage.
- **Raid** challenges a merchant escort. At wanted level three, Crown patrols may intercept you. A pardon clears your record. Losing costs cargo and gold, and your ships survive.
- **Quests → Bounty board** opens the Black Ledger. Track six named captains, earn gold and salvage and return for stronger opponents next season. Campaign battles take priority.
- **The Kraken** can appear after 20 voyages or six bounties with at least three ships in your convoy. Each ordinary Direct crossing has a 2% chance. Cautious crossings avoid it. Prepare a lure on the Bounty board to guarantee the encounter for 5 salvage on your next eligible Direct crossing. The head becomes enraged at half health. Victory earns 6,000 gold and 12 salvage.

## Pirate Fantasy Pack · 2.3

![Specialist hulls in battle, a boarding opportunity and the captured prize](docs/prize-ships.jpg)

### Choose your flagship

| Ship | Cargo | Power | Speciality |
| --- | ---: | ---: | --- |
| Schooner | 48 | 9 | Saves a day and bypasses blockades and embargoes as flagship or on its own trade route |
| Frigate | 64 | 34 | Absorbs eight damage per hit in the battle line |
| East Indiaman | 280 | 16 | Largest hold, with an extra day per leg as flagship or on its own trade route |

Choose **Fleet → Lay up or sell**. Storage is free. Return to that port and choose **Launch or sell** to bring the ship back. A laid-up ship keeps its fittings and condition. It contributes no cargo space or battle strength and uses no provisions. The shipyard pays 60% of hull and upgrade costs on sale. Recall trading captains first, keep one ship sailing and make sure your cargo fits.

Look for **Veteran** after ten crossings, **Prize** on captured vessels and **Kraken-Bane** on ships in the winning line when the Kraken falls.

### Take a prize

**Round** is the default Volley. Choose **Chain** for reduced damage, weaker enemy heavy orders and an escape bonus, or **Grape** to weaken the selected enemy and leave at least one hull. Both effects apply immediately and last through the next two orders. The Kraken is exempt.

**Board** shows the success chance once the target reaches 30% hull, or 55% with Grape active. The odds depend on frontline strength, morale and the target’s remaining hull. A failed attempt costs four morale and the enemy can respond. Auto and Surge use full damage. Boarding is always your decision.

**Capture** keeps the prize’s class and gives it a new name. It sits out the rest of the battle and comes ashore with 15 hull before repairs. **Ransom** gives you 24% of the hull price and two salvage. At the 60-ship limit the ransom is automatic. The game saves a pending prize choice even if you close it during the animation.

## Music and artwork

Choose **Tavern → Sea songs** to hear *Drunken Sailor* or *Wellerman*, or select **Both songs** to alternate them. The battle theme takes over during encounters. Use the speaker to mute all audio or the game menu to adjust music and effects independently. [Sea song credits](SEA-SONGS.txt) include the performers, sources and recording details.

The original score features [The Sea Wren](assets/the-sea-wren.mp3) in port and [Black Reef](assets/black-reef.mp3) in battle. To regenerate these instrumentals, run `python3 scripts/score.py` with NumPy and FFmpeg installed.

[Artwork notes](ART.md) record the built-in image generation prompts and asset paths. [Cinzel](assets/cinzel-LICENSE.txt) and [Source Sans 3](assets/source-sans-3-LICENSE.txt) are bundled under the SIL Open Font Licence. The [Lucide licence](assets/lucide-LICENSE.txt) covers the line icons. Run `node scripts/icons.js` to regenerate the icon subset after changing the selection.

## Development

[engine.js](engine.js), [economy.js](economy.js), [world.js](world.js), [company.js](company.js) and [naval.js](naval.js) contain the simulation. [game.js](game.js), [adventure.js](adventure.js), [action.js](action.js) and [tutorial.js](tutorial.js) handle the interface, saves and guidance. The chart, distances and journey times are fictional.

Run the following from the repository root with Node.js 22 and npm. Installing development dependencies and test browsers requires a connection.

```sh
npm ci
npm test
npm run build
npx playwright install chromium firefox webkit
npm run test:ui
BROWSER=firefox npm run test:ui
npm run test:guided
BROWSER=firefox npm run test:guided
npm run test:adventure
BROWSER=firefox npm run test:adventure
npm run test:mobile
BROWSER=webkit npm run test:mobile
node tests/motion.js
```

Run `node tests/curve.js` to replay the day 60 trading check. Each run chooses one good with the highest forecast net return, buys as many units as possible after setting aside the fare, sells on arrival and reinvests in staff and ships. Eight fixed seeds on Direct crossings gave these cash balances after purchases in 2.4.

| Difficulty | Day 60 cash | Example cargo capacity (seed 1) |
| --- | --- | --- |
| Relaxed | 114,507–116,109 | 432 |
| Captain | 2,318–5,286 | 132 |
| Cutthroat | 3,786–4,130 | 72 |

These figures exclude the ships’ resale value. The test also runs Cautious crossings when invoked from the command line. The unit suite checks the 70,000 gold threshold and uses Relaxed as a control.

The simulations include full campaigns from the original sloop and a separate 365-day, 60-ship scenario. Playwright opens local files with networking disabled. It exercises trades, guidance, music, quests, save transfers, combat, fleet orders and multiple viewport sizes. The touch suite also checks rotation, button visibility and narrow screens in emulated mobile browsers. Screenshots go to `test-results/`.
