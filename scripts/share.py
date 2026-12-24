"""Package the standalone game and a plain-text quick start for sharing."""
from pathlib import Path
from zipfile import ZIP_DEFLATED, ZipFile
import json

version = json.loads(Path("package.json").read_text())["version"]
label = version.removesuffix(".0")
game = Path("dist/Caribbean Trader.html")
archive = game.with_name(f"Caribbean-Trader-{label}.zip")
guide = f"""CARIBBEAN TRADER  |  {label}

Play offline
------------
1. Save the ZIP and extract the files. On a phone, use the Files app.
2. Open Caribbean Trader.html in a browser that runs local HTML games.
   A file preview or a WhatsApp preview may only show a static page.
   If your phone cannot run it, open the same file on a computer.
3. Choose Story mode for Amara's guided campaign, Free play to start
   your own company, or Classic for the original campaign.
   No installation, account or internet connection is required.

Empire
------
Story and Free play open Empire after three crossings. On older saves
and in Classic, choose Fleet > Empire to open the ledger permanently.
Check Living markets for shortages, chart passages, hear officer requests
and dispatch spare ships. The flag in battle changes your formation.
Found a company to negotiate with five trading houses. Agree two terms,
then sign or counteroffer. A refusal locks you out for eight days.
Buy all 189 titles and all five houses to control the seven ports.
Game menu > What’s new lists changes. Offline copies never check the
network. Download your save before opening a newer game file.

Story mode
----------
The full story includes 24 episodes with 72 assignments between
Amara's seven decisions. After your first Havana delivery, open
Quests > Continue story for the voyage journal. If you prefer the
short story, choose Play short story before your first decision.
Existing short stories keep their original length.

On a phone
----------
Tap the harbour signs to visit buildings. Tap the ship's wheel to plot
a voyage. The gear opens settings, including Full screen where available.
Tap goods in the market, then drag the slider or tap + and - to set
the load. Review the total before you buy or sell. Tap the back arrow
to retrace your steps, or the cross to return to the harbour.
You can turn the phone sideways during a voyage.
Story mode has two short films, the opening and the final blockade.
Pause, skip or replay them in the picture. To see the opening again
on an existing save, use Watch introduction in the gear menu.
Your choices stay available. Reduce motion on your device to stop
automatic playback and go straight to the result of each crossing.

Choose your difficulty
----------------------
Choose Difficulty on the title screen or in the gear menu in port.
Captain is the default for new games and older saves. Try Relaxed
for the original prices and no wages or customs. Cutthroat brings
fiercer rivals, bigger losses and slower market recovery.
The tutorial uses Relaxed rules until you finish or leave it.

On Captain and Cutthroat, check the average price as you drag the
slider. Mix goods or store surplus in a warehouse if demand falls.
The planner marks estimates with ≈. Visit the tavern for fresh tips.
Keep gold for wages and provisions. Lay up idle ships to save wages.
Dock work covers the crew and pays you 35 gold. Valuable cargo
attracts hunters. Cautious crossings prevent storm damage to cargo.

Your first voyage
-----------------
Start tutorial walks you through a trade using highlighted controls.
In Story mode, follow Ask Amara on the waterfront for ten lessons.
Start in the tavern. Compare a tip with your expected arrival day.
Look for rum, plan a safe crossing to Havana, collect
the governor's reward, sell your cargo and hire your first navigator.
You keep your progress when you leave the tutorial. To try it again
without affecting an existing voyage, open the gear menu and choose
Practise your first voyage.

Cargo hold and fleet
--------------------
On Set sail, open Voyage profit to check your likely earnings after
costs. Check for late deliveries and watch the encounter risk.
Open Cargo hold on arrival or in the market to review profitable
surplus staples. Untick anything you want to keep before selling.
Deliveries are set aside. Other cargo can be sold in the market.
Once you have four ships or lay one up, filter Fleet by assignment.
Trading captains are listed in order of their next arrival.
On Captain and Cutthroat, spread them across different ports. Ships
on the same route share demand, even when sailing in opposite directions.

Your growing company
--------------------
Open Fleet, then Your company. Register your name and home port for
600 gold. Buy property in Port business on each island you visit.
Reach three, five and seven ports to increase your dividend.
Choose Crew, then Hire specialists to automate supplies, repairs,
trade, harvests and more. Pay once. Pause any duty you like.
The purser waits for you to choose Start sales.

The Living Caribbean
--------------------
Open Fleet, then Captain’s cabin. Sign your papers to add the new
systems to your current game. Sail for XP and spend points in Skills
& regalia. Follow Rival captains for pursuits and peace offers, or
War & governors to supply blockaded islands and take ports.
Plot a hunt and check the opponent on Direct before departing.

Use three fragments in Treasure charts to start a search. Follow
the compass, then bring a strong fleet to face the guardian.
Visit Crew & companions to reward officers, settle a mutiny or
spend an evening with a companion.

Trading and decorating
-----------------------------
Fleet flags lost deeds, luxury cargo ashore and available charters.
Recipes show current stock / required stock and any shortfall.
The Market shows how many crates earn the full local bid.
The numbers on the cargo tabs count crates in your hold or warehouse.

Choose Fleet, Your company, then Workshops. Open a warehouse, build
a distillery and store sugar and rum there. Each day it consumes two
of each to make one Spiced Reserve. Check Refined in the Warehouse.
Use the Dispatcher to supply workshops from other islands. Eight
crafted crates and an expedition or boss win unlock the master atelier.

After eight voyages, an expedition or a boss victory, choose Fleet,
then Stronghold. Claim your island for 950 gold. The round trip is
paid up front. Drag to pan or move a piece. Pinch to zoom, or tap
the zoom buttons and Fit. Use Build to place pieces, Style to change
your banner, and Postcard to save a picture. Choose Island for the
vault, workshops and other services. Host a rum night with four rum.
In Build, Ready filters the shop to pieces you can buy now. Owned
finds a piece in either room or lets you place a stored piece for free.

Play darts, liar's dice and the rum contest at the tavern. Choose
Games at the Stronghold to invite rivals. All stakes are in-game.
Review asset bets and bets of 500 gold or more before playing.
A loss, tie or forfeit costs your stake. To recover
a lost ship, choose Fleet and Track deed, then board the lead ship.

Battle orders
-------------
Your flagship and first two escorts fight. Reserves add power and
replace disabled ships. Captains on trade routes stay away.
Tap a red ship to target it and a friendly ship to take the next hit.
Brace against heavy assaults and use Surge to hit the whole enemy line.
Hire Ana Cruz for optional Auto command. Tap Stop to take over.
Use Fleet, then Refit & rename for cannon upgrades. Earn salvage
in fights and on expeditions. Quests opens the Bounty board.
After 20 voyages or six bounties, take three ships on a direct crossing
for a chance of meeting the Kraken. Cautious crossings avoid it.

Pirate Fantasy Pack
-------------------
Round is the default Volley. Chain disrupts enemy orders and helps
you escape. Grape weakens an enemy and improves the chance to board.
Board at 30% hull or less, or 55% while Grape is active. Choose to
capture or ransom the prize. At 60 ships you get the ransom automatically.
Auto leaves boarding to you. The Kraken cannot be boarded.
On Captain and Cutthroat, bring an escort to raid the silver convoy.
Merchants also call for help at Wanted 3. The yard pays 30% for prize
hulls on these difficulties. Bought hulls and upgrades still fetch 60%.

Visit the Shipyard for the fast Schooner, sturdy Frigate and large
East Indiaman. Choose Fleet, then Lay up or sell. Return to the same
port to launch a stored ship. Leave a ship and room for your cargo.

Sound
-----
Choose Island themes for a different tune in every port, at your
Stronghold and on expeditions. The Kraken has its own battle music.
In Tavern > Sea songs, choose a favourite or All five tunes. Tap the
selected playlist again to skip ahead. The Tavern pair alternates
Drunken Sailor and Fiddler on the Quay.

Open Game menu > Credits & licences to hear any of the 26 tracks.
Tap a title again or go back to resume your music. Listen for the
pilot’s call in each ending. The heartbeat follows your Ambience level.

Use the speaker to mute everything. In the game menu, adjust Music,
Effects and Ambience separately. Effects off silences both taps and
background sounds. Music starts with your first action.

Keep your progress
------------------
The game auto-saves to your active slot in this browser and supports
three save slots (Slot 1–3) for separate voyages or checkpoints.
Open Save slots & backups (from the title screen or gear menu) to
switch slots, copy a checkpoint, or download a .json save file.
On a phone or before moving devices or upgrading, save a backup file
(or Share / Save to Files) and use Load save file to restore it into
any slot. Avoid private browsing if you want automatic local saves.
Saves from version 1.x open in Classic mode. To play the new story,
start a voyage in another slot or back up your save first.
"""
with ZipFile(archive, "w", compression=ZIP_DEFLATED, compresslevel=9) as output:
    output.write(game, game.name)
    output.write("SEA-SONGS.txt")
    output.write("LICENCES.txt")
    output.write("assets-register.json")
    output.writestr("START HERE.txt", guide.replace("\n", "\r\n"))
print(archive, archive.stat().st_size, "bytes")
