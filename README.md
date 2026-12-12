# Caribbean Trader

Take command of the *Sea Wren* in Port Royal in 1690. You have six sailors, 850 gold and a chart with a second coastline hidden under the ink. Follow Amara in search of her missing sister or build your own trading company across seven ports.

![Caribbean Trader title screen](docs/title.jpg)

## Play offline

Save the ZIP, extract the files and open **Caribbean Trader.html** in a browser that runs local HTML games. On a phone, use the Files app to extract the ZIP first. Some mobile file viewers only show a preview. If the controls do not respond, open the extracted file in a browser or use a computer. You can share the whole ZIP as a document. It contains the standalone game, a quick start guide and music credits. There is no installation, account or internet connection required.

From the source repository, open [index.html](index.html) and keep the files together. Run `npm run build` with Node.js 22 to create the portable file in `dist/`. Run `npm run share` with Python 3.9 or later available to build the game and package it as `dist/Caribbean-Trader-2.1.zip`.

**Keep your save when upgrading.** Open the previous game and choose **Game menu → Export save**. Open the new game, choose **Import save** and select the JSON file. Version 2.0 saves retain their mode and version 1.x saves continue in Classic. To play the new story, keep an exported backup and choose **New game**. There is one active save per browser storage location. Progress saves after each action, including each battle round. Use the same browser profile and file location each time. Avoid opening the same game in two tabs.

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

## Your first trade

In Story mode, make your first decision and choose **Ask Amara**. Her ten lessons follow your progress from reading a tip to earning money through a hired captain. You can pause them or read the syllabus in the game menu.

1. Visit the **Tavern**. A festival in Havana is driving up the price of rum until day six. Choose **Plan trade** and compare arrival dates. The pilot still wants four casks after the festival ends.
2. Choose **Cautious** and select the rum load. Confirm the quantity and buy at the market. Leave enough gold for provisions. The planner allows for the cost of restocking.
3. Choose **Plan voyage**, check Havana and the forecast, then depart. Missing provisions are bought on departure if you can afford them.
4. In Havana, open **Quests** and deliver four casks before selling any surplus. Hire Amara at the tavern and plan a trade to Nassau. If money runs short, a day of dock work earns gold, supplies and repairs.

## Find a buyer

**Logbook → Rumour book** keeps your recent tips, including sources and expiry dates. Buy a round for a private lead. A confirmed report describes conditions when it was heard. Prices, bans and weather can change before you reach port. The planner marks estimated bids with ≈. Hire Tomás or recruit an informant at the destination for better information.

Try **Tavern → Side jobs** to race the Marlin Line, meet the chartmaker or smuggle silk. Gather chart fragments to reveal expedition sites. Sea encounters can change your plans, cost supplies or reveal new leads.

## Build a company

- Buy sloops, brigs and galleons at the **Shipyard**. Your convoy shares hull condition and can grow to 60 ships. Rename vessels, choose pennant colours and fit upgrades. Ships become veterans after ten crossings. Officers gain loyalty bonuses after five voyages together.
- Choose **Fleet → Trade route** for a spare ship. A captain charges 180 gold and uses a refundable cargo bond. Choose a captain’s speciality and either automatic or fixed cargo. Recall the ship to return the bond and cancel its current run.
- Open **Logbook → Company** to change career, check rival activity and faction relations, or open a warehouse, plantation or trading house. Check for blockades before committing cargo. Time advances through actions such as sailing, working and waiting. Closing the game pauses time.
- **Raid** challenges a merchant escort. At wanted level three, Crown patrols may intercept you. A pardon clears your record. In battle, watch the opponent’s next move. Bracing reduces damage and strengthens your next attack. Losing costs cargo and gold but leaves a way to rebuild.

## Music and artwork

Choose **Tavern → Sea songs** to hear *Drunken Sailor* or *Wellerman*, or select **Both songs** to alternate them. The battle theme takes over during encounters. Use the speaker to mute all audio or the game menu to adjust music and effects independently. [Sea song credits](SEA-SONGS.txt) include the performers, sources and recording details.

The original score features [The Sea Wren](assets/the-sea-wren.mp3) in port and [Black Reef](assets/black-reef.mp3) in battle. To regenerate these instrumentals, run `python3 scripts/score.py` with NumPy and FFmpeg installed.

[Artwork notes](ART.md) record the built-in image generation prompts and asset paths. [Cinzel](assets/cinzel-LICENSE.txt) and [Source Sans 3](assets/source-sans-3-LICENSE.txt) are bundled under the SIL Open Font Licence. The [Lucide licence](assets/lucide-LICENSE.txt) covers the line icons. Run `node scripts/icons.js` to regenerate the icon subset after changing the selection.

## Development

[engine.js](engine.js) and [world.js](world.js) contain the simulation. [game.js](game.js), [adventure.js](adventure.js) and [tutorial.js](tutorial.js) handle the interface, saves and guidance. The chart, distances and journey times are fictional.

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
```

The simulations include full campaigns from the original sloop and a separate 365-day, 60-ship scenario. Playwright opens local files with networking disabled. It exercises trades, guidance, music, quests, save transfers, combat, fleet orders and multiple viewport sizes. The touch suite also checks rotation, button visibility and narrow screens in emulated mobile browsers. Screenshots go to `test-results/`.
