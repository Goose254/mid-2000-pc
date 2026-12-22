"""Images du Gestionnaire de l'Album, lues dans `clipbrd.exe`.

    python tools/xp-assets/clipbook.py H:/I386
"""
import sys
from pathlib import Path

from PIL import Image

from source import Disc

ROOT = Path(__file__).resolve().parents[2]
TARGET = ROOT / 'src/assets/clipbook'
MAGENTA, GRAY = (255, 0, 255), (192, 192, 192)


def without(image, color):
    image = image.convert('RGBA')
    mask = Image.new('L', image.size)
    mask.putdata([0 if pixel[:3] == color else 255 for pixel in image.getdata()])
    image.putalpha(mask)
    return image


if __name__ == '__main__':
    program = Disc(sys.argv[1], ROOT / 'node_modules/.cache/xp-assets').resources('clipbrd.exe')
    TARGET.mkdir(parents=True, exist_ok=True)
    without(program.bitmap(6), GRAY).save(TARGET / 'toolbar.png', optimize=True)
    # Page seule, page partagée : la rangée du bas, sur fond transparent.
    pages = without(program.bitmap(7), MAGENTA)
    for index, name in enumerate(['page-shared', 'page']):
        pages.crop((index * 16, 16, index * 16 + 16, 32)).save(TARGET / f'{name}.png', optimize=True)
    for number, name in {9: 'previous', 10: 'next', 11: 'previous-off', 12: 'next-off'}.items():
        program.bitmap(number).convert('RGB').save(TARGET / f'{name}.png', optimize=True)
    program.icon(2)[32].save(TARGET / 'clipbook.png', optimize=True)
    # Le CD n'a que des icônes de 32 pixels ; Windows les réduit pour les barres de titre.
    for number, name in {3: 'clipboard', 4: 'album'}.items():
        program.icon(number)[32].convert('RGBA').resize((16, 16), Image.Resampling.LANCZOS).save(TARGET / f'{name}-small.png', optimize=True)
