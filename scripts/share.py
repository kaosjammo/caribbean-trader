"""Package the standalone game and a plain-text quick start for sharing."""
from pathlib import Path
from zipfile import ZIP_DEFLATED, ZipFile
import json

version = json.loads(Path("package.json").read_text())["version"]
label = version.removesuffix(".0")
game = Path("dist/Caribbean Trader.html")
archive = game.with_name(f"Caribbean-Trader-{label}.zip")
guide = f"""CARIBBEAN TRADER  |  {label}

Play on a computer
------------------
1. Save this ZIP to your computer and extract the files.
2. Open Caribbean Trader.html in a desktop browser such as Chrome or Firefox.
3. Choose Story mode for Amara's guided campaign, Free play to start
   your own company, or Classic for the original campaign.
   No installation, account or internet connection is required.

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

Sound
-----
Open Tavern, then Sea songs. Choose Drunken Sailor, Wellerman or
Both songs. Music starts when you interact with the game. Use the speaker to mute
everything. The gear menu has a music volume slider and an effects switch.
Set music to zero to keep just the sound effects.

Keep your progress
------------------
Use the same browser and file location each time. Before switching
computers, moving the game or upgrading from an older version, use
Export save in the gear menu. Open the new game and choose Import save.
Earlier saves open in Classic mode. To play the new story, keep a backup
of your old save, start a new game and select Story mode.
Avoid private browsing if you want your progress saved automatically.
"""
with ZipFile(archive, "w", compression=ZIP_DEFLATED, compresslevel=9) as output:
    output.write(game, game.name)
    output.write("SEA-SONGS.txt")
    output.writestr("START HERE.txt", guide.replace("\n", "\r\n"))
print(archive, archive.stat().st_size, "bytes")
