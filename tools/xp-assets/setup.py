"""Images de l'installation de Windows, prises dans winntbbu.dll, syssetup.dll et l'accueil (oobe).

    python tools/xp-assets/setup.py H:/I386
"""
import sys
from pathlib import Path

from source import Disc

ROOT = Path(__file__).resolve().parents[2]
TARGET = ROOT / 'src/assets/setup'

# Fond d'écran de l'installation, logo, puces des étapes, voyants du bas.
BITMAPS = {102: 'logo', 104: 'step-done', 105: 'step-todo', 109: 'step-current', 185: 'light-0', 186: 'light-1', 187: 'light-2', 188: 'light-3'}
ICONS = {81: 'computer', 103: 'globe', 125: 'account', 126: 'name', 127: 'owner'}
OOBE = {'newtop8.jpg': 'oobe-top.jpg', 'newmark8.jpg': 'oobe-back.jpg', 'newbtm8.jpg': 'oobe-bottom.jpg'}

if __name__ == '__main__':
    disc = Disc(sys.argv[1], ROOT / 'node_modules/.cache/xp-assets')
    TARGET.mkdir(parents=True, exist_ok=True)
    billboard = disc.resources('winntbbu.dll')
    billboard.bitmap(103).convert('RGB').save(TARGET / 'background.jpg', quality=92)
    for number, name in BITMAPS.items():
        billboard.bitmap(number).convert('RGB').save(TARGET / f'{name}.png', optimize=True)
    pages = disc.resources('syssetup.dll')
    pages.bitmap(106).convert('RGB').save(TARGET / 'product-key.png', optimize=True)
    for number, name in ICONS.items():
        pages.icon(number)[32].save(TARGET / f'{name}.png', optimize=True)
    for name, target in OOBE.items():
        (TARGET / target).write_bytes(disc.file(name).read_bytes())
