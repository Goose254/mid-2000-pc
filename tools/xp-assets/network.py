"""Images des lecteurs réseau et de « Conversation », lues dans `netplwiz.dll` et `winchat.exe`.

    python tools/xp-assets/network.py H:/I386
"""
import sys
from pathlib import Path

from source import Disc

ROOT = Path(__file__).resolve().parents[2]
TARGET = ROOT / 'src/assets/network'

if __name__ == '__main__':
    disc = Disc(sys.argv[1], ROOT / 'node_modules/.cache/xp-assets')
    TARGET.mkdir(parents=True, exist_ok=True)
    disc.resources('netplwiz.dll').bitmap(100).convert('RGB').save(TARGET / 'map-drive.png', optimize=True)

    # Barre d'outils de « Conversation » : trois boutons de 16 pixels, sans leur fond gris.
    strip = disc.resources('winchat.exe').bitmap(201).convert('RGBA')
    strip.putdata([(0, 0, 0, 0) if pixel[:3] == (192, 192, 192) else pixel for pixel in strip.getdata()])
    for index, name in enumerate(['dial', 'answer', 'hang-up']):
        strip.crop((index * 16, 0, (index + 1) * 16, strip.height)).save(TARGET / f'chat-{name}.png', optimize=True)
