"""Icônes du bloqueur de fenêtres publicitaires intempestives, lues dans `sprt040c.dll`.

    python tools/xp-assets/popups.py H:/I386
"""
import sys
from pathlib import Path

from source import Disc

ROOT = Path(__file__).resolve().parents[2]
TARGET = ROOT / 'src/assets/icons'
ICONS = {5410: 'popups-blocked', 5411: 'popups-allowed'}

if __name__ == '__main__':
    texts = Disc(sys.argv[1], ROOT / 'node_modules/.cache/xp-assets').resources('sprt040c.dll')
    for number, name in ICONS.items():
        for size in (16, 32):
            texts.icon(number)[size].save(TARGET / f'{name}-{size}.png', optimize=True)
    # « Avez-vous remarqué la barre d'informations ? »
    texts.icon(907)[50].save(TARGET / 'information-bar.png', optimize=True)
