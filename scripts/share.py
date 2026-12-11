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
1. Save this ZIP to your computer and extract both files.
2. Open Caribbean Trader.html in a desktop browser such as Chrome or Firefox.
3. Choose Start tutorial to sail with Amara, or Skip to trade on your own.
   No installation, account or internet connection is required.

Your first voyage
-----------------
Amara will help you buy rum, plan a safe crossing to Havana, collect
the governor's reward, sell your cargo and hire your first navigator.
You keep your progress when you leave the tutorial. To try it again
without affecting an existing voyage, open the gear menu and choose
Practise your first voyage.

Sound
-----
Music starts when you interact with the game. Use the speaker to mute
everything. The gear menu has a music volume slider and an effects switch.
Set music to zero to keep just the sound effects.

Keep your progress
------------------
Use the same browser and file location each time. Before switching
computers, moving the game or upgrading from an older version, use
Export save in the gear menu. Open the new game and choose Import save.
Avoid private browsing if you want your progress saved automatically.
"""
with ZipFile(archive, "w", compression=ZIP_DEFLATED, compresslevel=9) as output:
    output.write(game, game.name)
    output.writestr("START HERE.txt", guide.replace("\n", "\r\n"))
print(archive, archive.stat().st_size, "bytes")
