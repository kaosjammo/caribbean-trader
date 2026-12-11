# Caribbean Trader

Take command of the *Sea Wren* in Port Royal in 1690. Start with six sailors and 850 gold, earn a charter across seven ports and build a trading company of up to 60 ships.

![Port Royal on the first morning](docs/port-royal.jpg)

## Play offline

Download and extract the repository, then open [index.html](index.html) in a desktop browser. Keep the files together. The game runs directly from disk with no installation, account or internet connection.

To make a single portable copy, run `node scripts/pack.js` from the project folder with Node.js 22. Open or copy `dist/Caribbean Trader.html`. This file includes the artwork, scripts, fonts and music. To bundle the game and a quick start guide into a ZIP, run `npm run share` with Python 3.9 or later available.

Progress saves in the current browser after each action, including each round of battle. Browser storage for local files can depend on the path and profile. Use **Game menu → Export save** before moving the game, switching browsers or clearing local data. Use **Import save** to restore a copy. Avoid opening the same save in two tabs at once.

## Your first voyage

Choose **Start tutorial** in Port Royal and follow Amara’s highlighted controls. The lesson saves as you play, and you keep your earnings even if you leave early. Choose **Skip** to explore on your own. Once your campaign is under way, **Game menu → Practise your first voyage** replays the lesson without changing your save.

Music begins with your first action. The speaker mutes all audio. The gear menu lets you adjust the music volume and switch sound effects on or off separately.

1. Open **Market** in Port Royal, choose **Rum**, then **Max buy** and **Buy**. The market lists today’s best bid. Prices change every three days, and a regional event shifts demand every six days.
2. Choose **Plan voyage** and select **Havana**. Check the forecast, encounter risk and supplies. The cautious route takes two extra days and reduces risk. Departure automatically buys missing provisions if you have enough gold.
3. In Havana, open **Quests** and turn in four casks before selling the rest. Campaign quests stay active until completed. Optional contracts have a deadline and pay only when you deliver the cargo.
4. Hire a navigator at the **Tavern**. If you run short of gold, work at the docks for a day to earn gold, provisions and repairs.

## Build a company

- Buy sloops, brigs and galleons at the **Shipyard**. Convoy ships share hull condition and add cargo space, crew and battle strength. Repairs restore the whole convoy.
- Choose **Fleet → Trade route** for a spare ship. A captain charges 180 gold and uses a refundable cargo bond. The ship leaves the convoy and trades in both directions, choosing goods on each leg. Recall the ship to recover the bond and cancel the current run.
- Time advances only when you sail, work or wait. Captains settle their trades on arrival and report earnings in the **Logbook**. Closing the game pauses time.
- **Raid** challenges a merchant escort. At wanted level three, Crown patrols may intercept you. A pardon clears your record. In battle, watch the opponent’s next move. Bracing reduces damage and strengthens your next attack. Losing costs cargo and gold but leaves a way to rebuild.
- Complete the seven chapters of *The Free Sea* and keep playing in the open-ended trading game.

## Development

Game rules live in [engine.js](engine.js). The interface and save handling live in [game.js](game.js). The chart is fictional and distances and travel times are game abstractions.

Run the following from the repository root with Node.js 22 and npm. Only the browser test setup and development dependencies need downloads.

```sh
npm ci
npm test
npm run build
npx playwright install chromium firefox
npm run test:ui
BROWSER=firefox npm run test:ui
npm run test:guided
BROWSER=firefox npm run test:guided
```

The simulation tests include a complete campaign starting from the original sloop and a separate 365-day, 60-ship scenario. The Playwright suite opens the source and portable versions from disk with networking disabled. It exercises trades, quests, save transfers, combat, fleet orders and multiple viewport sizes. Screenshots go to `test-results/`.

## Artwork and credits

The original score features [The Sea Wren](assets/the-sea-wren.mp3) in port and [Black Reef](assets/black-reef.mp3) in battle. The recordings ship with the game. To regenerate them, run `python3 scripts/score.py` with NumPy and FFmpeg installed.

[Artwork notes](ART.md) record the built-in image generation prompts and asset paths. [Cinzel](assets/cinzel-LICENSE.txt) and [Source Sans 3](assets/source-sans-3-LICENSE.txt) are bundled under the SIL Open Font Licence. The [Lucide licence](assets/lucide-LICENSE.txt) covers the line icons. Run `node scripts/icons.js` to regenerate the icon subset after changing the selection.
