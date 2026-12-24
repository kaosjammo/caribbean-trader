# Caribbean Trader

Take command of the *Sea Wren* in Port Royal in 1690. You have six sailors, 850 gold and a chart with a second coastline hidden under the ink. Follow Amara in search of her missing sister or build your own trading company across seven ports.

![Caribbean Trader title screen](docs/title.jpg)

[Play Caribbean Trader on GitHub Pages](https://kaosjammo.github.io/caribbean-trader/) · [Changelog](CHANGELOG.md)

## Faces of the Caribbean · 4.1

Meet the people of the seven ports in 80 new portraits. Each governor, election candidate, dockmaster and informant has a face you can recognise on return. The portrait on a trade route follows its captain into the fleet. Rivals keep their likeness across company negotiations, tavern games, the bounty board and battle.

## Empire · 4.0

New Story and Free play voyages open **Empire** after three crossings. Open **Fleet → Empire** to start earlier or add it to a Classic or existing voyage. This choice stays with the save. Use **Save slots & backups** first if you want an unchanged copy.

* **Living markets** tracks shortages and supply orders. After a storm, timber can rebuild the plantations that supply a distillery. Deliver supplies to restore production or trade at the new prices while the damage lasts. Watch Santo Domingo for *The Price of Hunger*.
* **Hidden passages** records soundings. Survey a coast or send an exploration fleet. Keep a passage private, accept tolls, run letters or sell the rights. Chart seven passages to discover what happened to the missing families.
* **Officer stories** lets you back an officer, betray their confidence or try to make amends. Other officers may disagree. A loyal officer can rescue the convoy after a lost battle.
* **Fleet orders** sends spare ships on patrol, privateering, exploration, merchant, smuggling, supply or emergency reserve duty. Detached ships leave the battle line and take their hold capacity with them. Recall cancels an unfinished circuit.
* **Amara’s ledger** shows the lasting effects of each decision in Story mode. The long campaign offers 16 alternative missions. Check the ledger before confronting Voss to see who will sail with you.
* **Island politics** lets a registered company fund elections, negotiate trade agreements, impose sanctions, back a revolt and broker peace. Form a league, settle your Stronghold and secure two ports to declare independence. A coalition can form against a powerful company.

In an Empire battle, tap the formation flag to change tactics before giving an order. The defensive circle protects a pilot boat. Pursuit gives the boarders time to take dispatches. A broadside increases damage in both directions. Heated shot can keep burning after you switch targets, so take care around a potential prize.

### Buying out your rivals

Register a company, then choose **Empire → Rival companies**. Each house expands and trades on its own account. Its valuation includes its fleet, branches, cash and recent earnings. A house in receivership costs less. Financing a partnership can revive it and gives you a share of its profits.

Open negotiations and agree two different terms. Check the directors’ priorities and weigh up the cost in standing, dividends or gold. The price follows the live accounts until you sign. Each previous acquisition adds a premium. A successful counteroffer cuts the price further, but a refusal closes talks for eight days. A subsidiary keeps its ships and pays you dividends without using your fleet berths.

**Buy the Caribbean** counts 189 titles across seven ports. Each port has eight businesses, nine workshops, a charter, a Marlin branch and eight permanent deeds. Acquiring Marlin includes all its branches. A Crown grant protects your port from annexation. Own every title and all five houses to set the terms of passage for the entire Caribbean.

### Updates and saves

The hosted game checks for a new release when you reopen the page, return to the tab or interact with the game. It reloads once a newer release is available and the current voyage matches its save. Close the bulletin to resume. Open **Game menu → What’s new** to read it again. If the browser cannot save, download a backup before reloading. Tabs opened before 4.0 need one manual refresh to install these checks.

## Play offline

Save the ZIP, extract the files and open **Caribbean Trader.html** in a browser that runs local HTML games. On a phone, use the Files app to extract the ZIP first. Some mobile file viewers only show a preview. If the controls do not respond, open the extracted file in a browser or use a computer. You can share the whole ZIP as a document. It contains the standalone game, a quick start guide, credits and licence notices. There is no installation, account or internet connection required.

From the source repository, open [index.html](index.html) and keep the files together. Run `npm run build` with Node.js 22 to create the portable file in `dist/`. Run `npm run share` with Python 3.9 or later available to build the game and package it as `dist/Caribbean-Trader-4.0.zip`.

**Keep your save when upgrading.** Offline copies never check the network. Download a save from **Game menu → Save slots & backups** before replacing the file. Open the new edition and import the backup into an empty slot. Each browser storage location has three slots, with progress saved after each action, including each battle round. Older saves in the original slot remain available. Use the same browser profile and file location each time, and avoid playing the same save in two tabs.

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

### Amara’s full campaign

Choose **Story mode** in a new game. The full campaign is selected by default. To keep the shorter seven-chapter route, choose **Play short story** before your first decision. Existing saves keep their original route.

After the first Havana delivery, open the harbour objective or **Quests → Continue story**. Each of 24 episodes starts with Amara’s guidance, then gives you two challenges to solve yourself. Open **Ask Amara for a hint** if you need a lead. Deliver story orders through the voyage journal. You can split loads and visit buyers in any order.

The design target is eight to ten hours for a first playthrough. The automated campaign test measures crossings, not player time. Run `node --test tests/passage.test.js` to check progression and `node tests/passage.js` after a build to exercise the journal offline.

![Amara examines the chart in the opening chapter](docs/story.jpg)

## At sea · 3.4

Story mode opens with Nella’s departure, the reef and Amara’s discovery. The second film plays when you reach Voss’s blockade. Pause, skip or replay either scene without delaying your choices. **Game menu → Watch introduction** works from an existing save. The films run offline and keep the game’s music. A browser that cannot play the video uses illustrated scenes instead.

Gulls, reflections, lanterns, rain and storm light follow the harbour forecast. On departure the first three ships in your line sail alongside the chart. The weather changes their speed, wake and pitch. **Skip** goes straight to the outcome. The game saves the journey before the animation starts. Your device’s reduced motion setting skips the crossing and leaves films on manual play.

In battle, look for the blue shield when you brace, green rings on repairs and spray where a hit lands. The order strip and hull numbers still give the result if you turn motion off.

On Captain and Cutthroat, the silver convoy brings escorts. Other merchants call for help from Wanted 3. Check the opposing ship count before a raid. The escort strength shown at departure applies even if your Wanted level falls during the crossing.

## Cargo and fleet controls · 3.3

On **Set sail**, check the encounter risk and delivery deadlines before departing. Expand the profit estimate for the expected sale of profitable surplus staples, less customs, purchase costs, wages and missing provisions. The estimate uses the same port intelligence as the trade planner. Battle losses, changing conditions and quest rewards can affect the outcome.

Open **Cargo hold** from the market or arrival report. Review the lots, untick any you want to keep and tap **Sell**. The sale and the purser both leave goods for story deliveries, contracts, races, siege relief and rival favours. Refined goods, exotic cargo and goods with no recorded cost remain available for manual sale. You can still trade any permitted quantity directly at the market.

**Fleet** gains filters once you own four ships or lay one up. Trading ships appear in order of their next arrival. In **Treasure charts**, the compass points from your most recently searched square, marked with a flag. Search any adjoining gold square to uncover more of the painting.

## The Living Caribbean · 3.2

Open **Fleet → Captain’s cabin** or use the logbook. Choose a portrait and background, enter a name and sign the papers. This activates the expansion on your current save. You keep your campaign, officers, cargo and ships. Export first if you want a separate classic save.

* **Skills & regalia** awards a skill point every four XP. Your background starts one branch. Advance all four as you sail. Look for new ways to settle a dispute, complete a favour or lift a siege. Outfits change your portrait trim. Equip a signet, compass or silver tongue for a bonus.
* **Rival captains** shows three captains, their flags of truce and their fleets. Pay for peace and complete a personal favour to gain an ally, or hunt them on a direct crossing. Victory takes a prisoner. Ransom them, recruit them or offer friendship. Captains remember betrayals and stolen flagships. A grudge can cost a trading captain a shipment. Cautious crossings avoid personal ambushes.
* **War & governors** tracks blockades from day 15 onwards. Supply two loads of six crates before the deadline to keep a port from changing hands. Sign a letter of marque to fight for a side. With three active ships and four victories you can challenge an unblocked port. Visit your conquests to appoint a treasurer, shipwright or warden.
* **Treasure charts** uses three fragments per map. Earn one every third voyage or find them through the usual expeditions and encounters. Search adjoining squares, following the compass north towards the cache or detouring for a village. The first idol drains morale until you defeat the Leviathan. Brace against its roar. The second cache holds a masterwork frigate if you have fleet space. Defeat each guardian to unlock the next chart.
* **Crew & companions** lets you recognise an officer’s ambition, fund an estate or give them permanent command of a spare ship. Shared suppers improve relationships. Low morale or loyalty on two successive arrivals can lead to mutiny. You can always stand firm at the cost of an officer or provisions. Meet Inez, Ruby and Celeste in the tavern. Share three evenings with one companion to unlock a lifelong commitment.

When you plot an encounter, check the named opponent on **Direct** before departing. Story battles, tracked bounties and lost deeds have priority. Choosing a different crossing clears the order. Visit the cabin to plot it again.

## Finding your way

- A dot on **Fleet** points to luxury goods in the local warehouse or an available harbour charter. An exclamation mark means you have a ship deed to recover. Choose **Track deed** for the destination.
- **Market** counts the cargo aboard on each tab. **Warehouse** counts the crates ashore. Change the quantity to see the average price, total and tax. When you cross the full local bid, the market shows how many crates still fetch the top price.
- A gold dot beside **Host** means you have everything for at least one gathering. A dot beside **Stores** marks refined or exotic cargo ashore. At the Velvet Room, each reply shows your current chance of success.
- The shop's **Ready** filter shows what you can afford with the supplies on hand. **Owned** lets you find a piece in either room or place a stored piece for free. Tap **+** with a piece selected to zoom towards it. **Fit** keeps it selected.

## The eighth island

### Start a supply chain

In **Fleet → Your company → Workshops**, buy a warehouse and a distillery. Put two sugar and two rum into the warehouse. Work a day or sail. On the next morning the distillery uses the ingredients and puts one Spiced Reserve into storage. Load it from **Warehouse → Refined**, then check the bids in Nassau. The six original goods remain under **Staples**.

Each workshop produces up to one crate per day. The first number is the stock on hand and the second is the amount required. A red line shows the shortfall. Tap the luxury crate count to open the warehouse on the relevant tab. To keep shipments moving, hire Isaac Grey in **Crew → Hire specialists**. At the sending warehouse, choose **Dispatcher**, the good and the destination. Isaac moves up to two crates per link each morning at 4 gold per crate, before workshops run. Pause his duties to suspend all links. Independent trading captains still deal in the six original goods.

| Workshop | Output | Preferred buyer |
| --- | --- | --- |
| Distillery | Spiced Reserve | Nassau |
| Silk mill | Fine Velvet | Havana |
| Roastery | Roast Gold | Port Royal |
| Seasoning yard | Seasoned Oak | Cartagena |
| Perfumery | Island Perfume | San Juan |
| Brass foundry | Naval Brass | Willemstad |
| Apothecary | Botanical Elixir | Santo Domingo |
| Chart house | Pilot Charts | Nassau |

Make eight crates and complete an expedition or defeat a boss to build a **Master atelier**. Choose one recipe at a time. New recipes appear as you discover the inputs. Expeditions supply relics, named bosses and bounties supply Ledger seals, and the Kraken yields essence. Your old expedition and boss records count when you open Workshops in an imported save.

The **Exotic** shelf includes Kraken Ink, Gilded Contraband, Captain’s Reserve, Sovereign Curios, Royal Brocade, Star Astrolabes, Rosewood Violins and Siren Pearls. Luxury buyers pay a premium for small quantities. On Captain and Cutthroat, demand recovers by two refined crates or one exotic crate per day. Bring one astrolabe and two brass aboard for a masterwork flagship refit in **Fleet**.

After founding a company, open **Harbour charters**. Offer eight goods the port wants to undercut Marlin for ten days. A raid costs hull and standing and raises your wanted level. Buying a branch ends local competition permanently. A charter waives customs and a festival boosts bids for one good for five days.

### Build a Stronghold
![A banquet at Opal Cay, exported from the Great Hall](docs/stronghold.jpg)

Complete eight voyages, finish an expedition or defeat a sea boss. Choose **Fleet → Stronghold** or the flag on the chart. Name the island and claim it for 950 gold. The secret passage takes one day each way. Pay once for both crossings. **Sail back** returns to the port you left.

- Tap **Build** and select a piece. Drag it into place. Tap it to rotate, flip, resize, store or swap it. Tap **Done** to return to the main controls. The cove and Great Hall share storage.
- Drag empty ground to pan. Pinch or use **+** and **−** to zoom. **Fit** shows the whole scene. **Style** changes the scenery, lighting, hall architecture and flag. **Postcard** saves a framed PNG of the current room in the standalone game.
- Choose **Island** to run workshops, connect a 300-crate warehouse or use buildings. A vault shelters gold from defeat. The beach repairs ships, the fence buys silk without raising heat and a sea fort reduces encounter risk. Store a building to suspend its benefits.
- Tap **Host** for the four gatherings. The hall draws from island stores first and then your hold. A rum night costs four rum. A Velvet Gala requires a waterfront brothel and luxury cargo. Meet guests via **Host → Meet the guests** or visit **The Velvet Room** at a port where you own a brothel. Read the guest’s hint before choosing a reply. Prestige, renown and a shared Spiced Reserve improve charisma. A successful evening grants a secret, morale and a temporary fleet bonus.

### Play for stakes

Try **Tavern → Tavern games** for small purses. At the Stronghold, **Games** lets you invite a Marlin skipper or defeated Ledger rivals. There are three matches per day. All stakes use in-game assets. You can review any asset wager or bet of 500 gold or more before committing. The winner keeps their stake and earns the displayed purse. A tie, loss or forfeit gives your stake to the rival. Closing the game during a match preserves the match.

- **Pirate darts** gives you three throws. Aim against the moving gold bead. Buying a round increases the sway and the bullseye bonus.
- **Liar’s dice** uses two cups of five dice. Bid how many dice across both cups show a face. Ones are wild. Raise the count, raise the face at the same count or call a bluff. Win two challenges to take the match.
- **Rum contest** rewards timing. Tap when the bead is closest to the centre.

Darts and dice at the Stronghold accept spare ship deeds, warehouse stock, officer and specialist contracts, trading captain contracts and eligible properties. Losing a captain ends their route and returns your bond. Losing a deed opens **Fleet → Track deed**. Sail Direct to the indicated port, board the leader and choose **Capture** to reclaim the ship with its upgrades. Campaign and bounty encounters take priority. Only one lost deed can be outstanding at a time.

## Difficulty and trading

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

In Story mode, make your first decision and choose **Ask Amara**. Her opening lessons take you from the tavern to Havana. The full campaign continues in the voyage journal. The short story keeps the original ten lessons.

1. Visit the **Tavern**. A festival in Havana is driving up the price of rum until day six. Choose **Plan trade** and compare arrival dates. The pilot still wants four casks after the festival ends.
2. Choose **Cautious** and select the rum load. Confirm the quantity and buy at the market. Leave enough gold for provisions. The planner allows for the cost of restocking and crew pay.
3. Choose **Plan voyage**, check Havana and the forecast, then depart. Missing provisions are bought on departure if you can afford them.
4. In Havana, open **Quests** and deliver four casks before selling any surplus. In the full campaign, open the journal and use the remaining cargo to prove you can turn a profit. In the short story, hire Amara and plan a trade to Nassau. If money runs short, a day of dock work earns gold, supplies and repairs.

## Find a buyer

**Logbook → Rumour book** keeps your recent tips, including sources and expiry dates. Buy a round for a private lead. A confirmed report describes conditions when it was heard. Prices, bans and weather can change before you reach port. The planner marks estimates with ≈. On Captain and Cutthroat, visiting a port or completing a dozen voyages leaves bids uncertain. Estimates can vary by about 17% on Captain and 20% on Cutthroat. Tomás narrows the range. A fresh market tip confirms one good, an informant confirms their port and an active cartographer confirms all ports.

Try **Tavern → Side jobs** to race the Marlin Line, meet the chartmaker or smuggle silk. Gather chart fragments to reveal expedition sites. Sea encounters can change your plans, cost supplies or reveal new leads.

## Build a company

- Buy sloops, brigs and galleons at the **Shipyard**. Each vessel has its own hull condition and the fleet can grow to 60 ships. Rename vessels, choose pennant colours and fit upgrades. Ships become veterans after ten crossings. Officers gain loyalty bonuses after five voyages together.
- Choose **Fleet → Trade route** for a spare ship. A captain charges 180 gold and uses a refundable cargo bond. Choose a captain’s speciality and either automatic or fixed cargo. Recall the ship to return the bond and cancel its current run.
- On Captain and Cutthroat, captains sailing between the same two ports share demand in both directions. A single captain gets the full margin. With two captains, each gets 74% of the usual margin on Captain or 65% on Cutthroat, before the crew split and expenses. Look for **Shared route** before hiring. The dispatcher considers demand when choosing the next destination.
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

Choose **Fleet → Lay up or sell**. Storage is free. Return to that port and choose **Launch or sell** to bring the ship back. A laid-up ship keeps its fittings and condition. It contributes no cargo space or battle strength and uses no provisions. The shipyard pays 60% of the purchase price for bought hulls and upgrades. Captured hulls fetch 30% on Captain and Cutthroat, including prizes already in your fleet. Relaxed keeps the original 60% rate. Recall trading captains first, keep one ship sailing and make sure your cargo fits.

Look for **Veteran** after ten crossings, **Prize** on captured vessels and **Kraken-Bane** on ships in the winning line when the Kraken falls.

### Take a prize

**Round** is the default Volley. Choose **Chain** for reduced damage, weaker enemy heavy orders and an escape bonus, or **Grape** to weaken the selected enemy and leave at least one hull. Both effects apply immediately and last through the next two orders. The Kraken is exempt.

**Board** shows the success chance once the target reaches 30% hull, or 55% with Grape active. The odds depend on frontline strength, morale and the target’s remaining hull. A failed attempt costs four morale and the enemy can respond. Auto and Surge use full damage. Boarding is always your decision.

**Capture** keeps the prize’s class and gives it a new name. It sits out the rest of the battle and comes ashore with 15 hull before repairs. **Ransom** gives you 24% of the hull price and two salvage. At the 60-ship limit the ransom is automatic. The game saves a pending prize choice even if you close it during the animation.

## Music and artwork

**Game menu → Credits & licences** opens the 26-track listening room. Tap a title to preview it, then tap it again or return to the menu to resume the game score. Nella’s theme returns in three forms at the story’s end. Risky routes, storms, high stakes, the last damaged ship, a monster at half health and the outcome at landfall all change the sound. The heartbeat uses the Ambience slider.

See [the rights review and name search](RIGHTS.md) and [asset register](assets-register.json). The current name has prior uses in games. Check a distinctive replacement before a public launch. The build verifies asset hashes and offline notices.

Choose **Island themes** for a different score at each port and your Stronghold. Treasure charts and expeditions play *Soundings in the Dark*. Ordinary battles use *Black Reef*. The Kraken and Leviathan have their own cue, *The Undertow*.

In **Tavern → Sea songs** or the game menu, choose from four new tavern arrangements and a sung recording by Ceili Moss, rotate all five or alternate the first pair. Tap a selected playlist again to skip ahead. Songs resume after battles. The game menu has separate sliders for music, effects and ambience. **Effects off** silences both taps and background sounds. The speaker mutes everything. Preferences are stored in the browser and do not change your saved campaign.

[Sea song credits](SEA-SONGS.txt) include the performers, sources and licences. For a local rebuild, install Python 3, NumPy, Mido, FFmpeg and FluidSynth. Run the following from the repository root.

- `python3 scripts/score.py` renders *The Sea Wren* and *Black Reef*.
- `python3 scripts/tides.py /path/to/GeneralUser-GS.sf2` renders nine more original pieces with [GeneralUser GS 2.0.3](https://github.com/mrbumpy409/GeneralUser-GS). The instrument bank is only needed to render the music.
- `python3 scripts/lanterns.py /path/to/GeneralUser-GS.sf2` renders fourteen new pieces. Pass individual cue names after the bank path for a partial render.
- `python3 scripts/mix.py /path/to/recordings` masters the Ceili Moss recording from Wikimedia Commons. Retain the source file name with underscores.
- `npm run test:audio` exercises the packaged game offline with Playwright after a build.

[Artwork notes](ART.md) record the built-in image generation prompts and asset paths. [Cinzel](assets/cinzel-LICENSE.txt) and [Source Sans 3](assets/source-sans-3-LICENSE.txt) are bundled under the SIL Open Font Licence. The [Lucide licence](assets/lucide-LICENSE.txt) covers the line icons. Run `node scripts/icons.js` to regenerate the icon subset after changing the selection.

## Development

Each release must update the version in both package files, [version.json](version.json), the first entry in [updates.js](updates.js) and the script and stylesheet query strings in [index.html](index.html). The packer checks the release markers. Update [CHANGELOG.md](CHANGELOG.md) and test both the offline build and hosted upgrade path. GitHub Pages serves the repository root on `main`.

The standalone build stores each painting, song, film clip and compass in a single inert data block. [scripts/pack.js](scripts/pack.js) derives the image selectors from the stylesheets. The first matching view creates a local blob URL that CSS and canvas can share. The game releases the base64 block at that point. Only the chosen track gets a source when playback starts. All bytes still travel inside the one HTML file.

[living.js](living.js) runs the optional world simulation, captain progression, crew and treasure charts. [cabin.js](cabin.js) draws their screens. [craft.js](craft.js) handles production and trade concessions. [haven.js](haven.js) and [tables.js](tables.js) handle island and match rules. [guild.js](guild.js), [island.js](island.js), [cove.js](cove.js) and [salon.js](salon.js) draw their screens.

[engine.js](engine.js), [economy.js](economy.js), [world.js](world.js), [company.js](company.js) and [naval.js](naval.js) contain the simulation. [game.js](game.js), [adventure.js](adventure.js), [action.js](action.js) and [tutorial.js](tutorial.js) handle the interface, saves and guidance. The chart, distances and journey times are fictional.

Run the following from the repository root with Node.js 22 and npm. Installing development dependencies and test browsers requires a connection.

```sh
npm ci
npm test
npm run build
npx playwright install chromium firefox webkit
for browser in chromium firefox webkit; do
  for suite in portable adventure passage guided browser motion island gestures mobile living polish atmosphere cinema audio saves empire tactics portraits updates; do
    BROWSER="$browser" node "tests/$suite.js" "dist/Caribbean Trader.html" || exit 1
  done
done
node tests/balance.js
node tests/timing.js "dist/Caribbean Trader.html"
```

The cinema test checks actual H.264 playback and a simulated decoder failure. On Linux, WebKit needs GStreamer’s MP4 demultiplexer and H.264 decoder for the playback check.

The timing script accepts multiple standalone HTML paths and alternates between them. It reports local Chromium medians over five fresh contexts at 390 × 844. The slider check times handler work for 240 synthetic input events. Firefox uses touch input and viewport resizing because Playwright does not support its mobile layout flag.

Run `node tests/curve.js` to replay the day 60 trading check. Each run chooses one good with the highest forecast net return, buys as many units as possible after setting aside the fare, sells on arrival and reinvests in staff and ships. Eight fixed seeds on Direct crossings gave these cash balances after purchases in 2.4.

| Difficulty | Day 60 cash | Example cargo capacity (seed 1) |
| --- | --- | --- |
| Relaxed | 114,507–116,109 | 432 |
| Captain | 2,318–5,286 | 132 |
| Cutthroat | 3,786–4,130 | 72 |

These figures exclude the ships’ resale value. The test also runs Cautious crossings when invoked from the command line. The unit suite checks the 70,000 gold threshold and uses Relaxed as a control.

### Balance checks · 3.4

Run `node tests/balance.js` to compare 64 fixed seeds per difficulty. Pass an optional previous engine module path to run the same scenarios against that release. These are scripted strategies. They measure repeatable outcomes and do not predict player win rates.

| Scenario | Relaxed | Captain | Cutthroat |
| --- | ---: | ---: | ---: |
| Direct trading, median gold on day 60 | 115,343 | 4,964 | 3,825.5 |
| Median fleet on day 100, one route, 3.3 → 3.4 | 60 → 60 | 60 → 12.5 | 60 → 10 |
| Day-one silver prizes in 64 solo raids, 3.3 → 3.4 | 64 → 64 | 64 → 15 | 64 → 0 |
| Silver prizes in 64 raids with a brig escort, 3.4 | 64 | 64 | 64 |

The trading test uses the same strategy as `tests/curve.js`. The automation test trades rum to Havana, returns home, works dock shifts and reinvests in fast captains on the Cartagena route. The raid test clears escorts before boarding and sells the prize. The escort comparison supplies the purchase cost of the extra ship to isolate its effect. Each median averages the two middle runs.

The simulations include full campaigns from the original sloop and a separate 365-day, 60-ship scenario. Playwright opens local files with networking disabled. It exercises trades, guidance, music, quests, save transfers, combat, fleet orders and multiple viewport sizes. The touch suite also checks rotation, button visibility and narrow screens in emulated mobile browsers. Screenshots go to `test-results/`.
