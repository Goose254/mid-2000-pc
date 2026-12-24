"""Boutons des consoles et images de l'assistant Mise à jour du matériel : Microsoft Management Console (`mmc.exe`) et Gestionnaire de périphériques (`devmgr.dll`).

    python tools/xp-assets/console.py H:/I386
"""
import sys
from pathlib import Path

from drives import frames
from source import Disc

ROOT = Path(__file__).resolve().parents[2]
TARGET = ROOT / 'src/assets/console'
MAGENTA = (255, 0, 255)

# bande : boutons gardés, par leur rang
STRIPS = {
    ('mmc.exe', 202): {0: 'back', 1: 'forward', 8: 'properties', 9: 'up', 10: 'tree', 12: 'print', 15: 'help'},
    ('devmgr.dll', 358): {0: 'scan', 1: 'enable', 2: 'uninstall', 3: 'disable', 4: 'update'},
}

if __name__ == '__main__':
    disc = Disc(sys.argv[1], ROOT / 'node_modules/.cache/xp-assets')
    TARGET.mkdir(parents=True, exist_ok=True)
    for (file, number), names in STRIPS.items():
        strip = disc.resources(file).bitmap(number).convert('RGBA')
        for index, name in names.items():
            button = strip.crop((index * 16, 0, index * 16 + 16, 16))
            button.putdata([(0, 0, 0, 0) if pixel[:3] == MAGENTA else pixel for pixel in button.getdata()])
            button.save(TARGET / f'{name}.png', optimize=True)
    wizard = disc.resources('newdev.dll')
    strip, clear, _ = frames(bytes(wizard.data['AVI'][300]))
    strip.save(TARGET / 'searching.png', optimize=True, transparency=clear)
    wizard.bitmap(101).crop((0, 0, 164, 314)).convert('RGB').save(TARGET / 'wizard-hardware.png', optimize=True)
