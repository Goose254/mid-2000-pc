"""Images des Tâches planifiées, prises telles quelles dans mstask.dll.

    python tools/xp-assets/mstask.py H:/I386
"""
import sys
from pathlib import Path

from source import Disc, cell, keyed

ROOT = Path(__file__).resolve().parents[2]
GREEN = (0, 255, 0)

if __name__ == '__main__':
    dll = Disc(sys.argv[1], ROOT / 'node_modules/.cache/xp-assets').resources('mstask.dll')
    dll.bitmap(334).save(ROOT / 'src/assets/panels/mstask-wizard.png')
    icons = ROOT / 'src/assets/icons'
    for size, image in dll.icon(274).items():
        image.save(icons / f'mstask-new-{size}.png')
    # Petites images posées en bas à gauche de l'icône du programme : planifiée, désactivée.
    for number, size in ((271, 16), (272, 32)):
        marks = keyed(dll.bitmap(number), GREEN)
        for index, name in enumerate(('clock', 'off')):
            cell(marks, index, size).save(icons / f'mstask-{name}-{size}.png')
