"""Images du Numéroteur téléphonique, lues dans `dialer.exe` et `avtapi.dll`.

    python tools/xp-assets/phone-dialer.py H:/I386
"""
import sys
from pathlib import Path

from PIL import Image

from source import Disc

ROOT = Path(__file__).resolve().parents[2]
TARGET = ROOT / 'src/assets/phone-dialer'

# Bandes d'icônes et leur couleur transparente.
MAGENTA, GRAY = (255, 0, 255), (192, 192, 192)
STRIPS = {295: ('toolbar', GRAY), 103: ('tree', MAGENTA), 138: ('details', MAGENTA), 205: ('keys', GRAY), 315: ('ended', MAGENTA), 325: ('about', MAGENTA)}
# Séquences animées de la fenêtre d'appel, 24 x 24 en 16 couleurs.
CLIPS = {311: 'connecting', 313: 'connected'}


def without(image, color):
    image = image.convert('RGBA')
    mask = Image.new('L', image.size)
    mask.putdata([0 if pixel[:3] == color else 255 for pixel in image.getdata()])
    image.putalpha(mask)
    return image


def frames(avi):
    """Images d'une séquence AVI sans compression, bout à bout."""
    header = avi.index(b'strf') + 8
    width, height = (int.from_bytes(avi[header + at:header + at + 4], 'little') for at in (4, 8))
    palette = [channel for color in range(16) for channel in reversed(avi[header + 40 + color * 4:header + 43 + color * 4])]
    pictures, at = [], avi.index(b'movi') + 4
    while avi[at:at + 4] in (b'00db', b'00dc'):
        size = int.from_bytes(avi[at + 4:at + 8], 'little')
        picture = Image.frombytes('P', (width, height), avi[at + 8:at + 8 + size], 'raw', 'P;4', (width + 7) // 8 * 4, -1)
        picture.putpalette(palette)
        pictures.append(picture.convert('RGB'))
        at += 8 + size + size % 2
    strip = Image.new('RGB', (width * len(pictures), height))
    for index, picture in enumerate(pictures):
        strip.paste(picture, (index * width, 0))
    return without(strip, strip.getpixel((0, 0)))


if __name__ == '__main__':
    disc = Disc(sys.argv[1], ROOT / 'node_modules/.cache/xp-assets')
    TARGET.mkdir(parents=True, exist_ok=True)
    dialer, library = disc.resources('dialer.exe'), disc.resources('avtapi.dll')
    for number, (name, color) in STRIPS.items():
        without(dialer.bitmap(number), color).save(TARGET / f'{name}.png', optimize=True)
    dialer.bitmap(197).convert('RGB').save(TARGET / 'audio.png', optimize=True)
    for number, name in CLIPS.items():
        frames(bytes(dialer.data['AVI'][number])).save(TARGET / f'{name}.png', optimize=True)
    dialer.icon(102)[32].save(TARGET / 'dialer.png', optimize=True)
    dialer.icon(118)[32].save(TARGET / 'speed-dial.png', optimize=True)
    for number, name in {116: 'tray-active', 133: 'tray-waiting'}.items():
        dialer.icon(number)[16].save(TARGET / f'{name}.png', optimize=True)
    for number, name in {202: 'dial', 236: 'lines', 237: 'audio-video'}.items():
        library.icon(number)[32].save(TARGET / f'{name}.png', optimize=True)
