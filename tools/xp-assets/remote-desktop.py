"""Images de la Connexion Bureau à distance, lues dans `mstsc.exe`, `mstscax.dll` et `msgina.dll`.

    python tools/xp-assets/remote-desktop.py H:/I386
"""
import sys
from pathlib import Path

from source import Disc

ROOT = Path(__file__).resolve().parents[2]
TARGET = ROOT / 'src/assets/remote-desktop'

BITMAPS = {
    'mstsc.exe': {619: 'banner', 625: 'banner-line', 620: 'colors-15', 621: 'colors-16', 622: 'colors-8', 623: 'colors-24'},
    'msgina.dll': {101: 'logon-banner', 103: 'logon-line'},
}
ICONS = {386: 'display', 388: 'keyboard', 389: 'sound', 390: 'folder', 391: 'computer', 399: 'warning', 400: 'error', 401: 'speed', 403: 'devices', 101: 'program', 380: 'group'}

if __name__ == '__main__':
    disc = Disc(sys.argv[1], ROOT / 'node_modules/.cache/xp-assets')
    TARGET.mkdir(parents=True, exist_ok=True)
    for source, names in BITMAPS.items():
        for number, name in names.items():
            disc.resources(source).bitmap(number).convert('RGB').save(TARGET / f'{name}.png', optimize=True)
    for number, name in ICONS.items():
        disc.resources('mstsc.exe').icon(number)[32].save(TARGET / f'{name}.png', optimize=True)
    disc.resources('mstsc.exe').icon(381)[16].save(TARGET / 'computer-small.png', optimize=True)
    disc.resources('mstsc.exe').icon(380)[16].save(TARGET / 'group-small.png', optimize=True)

    # Barre de connexion : punaise et boutons, découpés et sans leur fond gris.
    for number, names in {101: ['pin-off', 'pin-on'], 102: ['minimize', 'restore', 'close']}.items():
        strip = disc.resources('mstscax.dll').bitmap(number).convert('RGBA')
        strip.putdata([(0, 0, 0, 0) if pixel[:3] == (192, 192, 192) else pixel for pixel in strip.getdata()])
        width = strip.width // len(names)
        for index, name in enumerate(names):
            strip.crop((index * width, 0, (index + 1) * width, strip.height)).save(TARGET / f'bar-{name}.png', optimize=True)
