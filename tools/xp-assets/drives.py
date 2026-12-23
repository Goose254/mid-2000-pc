"""Lecteurs amovibles, assistants de l'Explorateur et accueil du CD de Windows XP.

    python tools/xp-assets/drives.py H:/I386
"""
import struct
import sys
from pathlib import Path

from PIL import Image

from source import Disc, Resources

ROOT = Path(__file__).resolve().parents[2]
TARGET = ROOT / 'src/assets/drives'

# Séquences de shell32.dll : ce que montre Windows pendant une opération sur des fichiers.
CLIPS = {160: 'move', 161: 'copy', 162: 'recycle', 164: 'delete'}
WIZARDS = {('zipfldr.dll', 164): 'extract', ('appwiz.cpl', 5001): 'shortcut', ('fldrclnr.dll', 200): 'cleanup', ('shell32.dll', 369): 'burn'}
WELCOME = {110: 'top', 111: 'bottom', 112: 'left', 113: 'right'}
BUTTONS = {90: 'go', 100: 'link', 70: 'back', 80: 'exit'}


def rle8(data, width, height, pixels):
    """Image compressée, posée sur la précédente."""
    x, y, at = 0, height - 1, 0
    while at < len(data) - 1:
        count, value = data[at], data[at + 1]
        at += 2
        if count:
            pixels[y * width + x:y * width + x + count] = bytes([value]) * count
            x += count
        elif value == 0:
            x, y = 0, y - 1
        elif value == 1:
            return
        elif value == 2:
            x, y = x + data[at], y - data[at + 1]
            at += 2
        else:
            pixels[y * width + x:y * width + x + value] = data[at:at + value]
            x += value
            at += value + value % 2


def frames(avi):
    """Images d'une séquence, bout à bout ; la couleur du premier pixel devient transparente."""
    header = avi.index(b'strf') + 8
    width, height = struct.unpack_from('<ii', avi, header + 4)
    colors = [avi[header + 40 + i * 4:header + 43 + i * 4][::-1] for i in range(256)]
    pixels, pictures, at = bytearray(width * height), [], avi.index(b'movi') + 4
    while avi[at:at + 4] in (b'00db', b'00dc'):
        size, = struct.unpack_from('<I', avi, at + 4)
        if size:
            rle8(avi[at + 8:at + 8 + size], width, height, pixels)
        pictures.append(bytes(pixels))
        at += 8 + size + size % 2
    strip = Image.new('P', (width * len(pictures), height))
    strip.putpalette(b''.join(colors))
    for index, picture in enumerate(pictures):
        strip.paste(Image.frombytes('P', (width, height), picture), (index * width, 0))
    return strip, pictures[0][0], len(pictures)


if __name__ == '__main__':
    disc = Disc(sys.argv[1], ROOT / 'node_modules/.cache/xp-assets')
    TARGET.mkdir(parents=True, exist_ok=True)
    for number, name in CLIPS.items():
        strip, clear, count = frames(bytes(disc.resources('shell32.dll').data['AVI'][number]))
        strip.save(TARGET / f'{name}.png', optimize=True, transparency=clear)
        print(name, strip.width // count, strip.height, count)
    for (file, number), name in WIZARDS.items():
        disc.resources(file).bitmap(number).convert('RGB').save(TARGET / f'wizard-{name}.png', optimize=True)
    # Deux dossiers et une flèche : « Confirmer le remplacement ».
    disc.resources('shell32.dll').icon(146)[32].save(TARGET / 'replace.png', optimize=True)
    setup = Resources(Path(sys.argv[1]).parent / 'SETUP.EXE')
    for number, name in WELCOME.items():
        setup.bitmap(number).convert('RGB').save(TARGET / f'welcome-{name}.png', optimize=True)
    for number, name in BUTTONS.items():
        faces = [setup.bitmap(number + state).convert('RGB') for state in range(3)]
        strip = Image.new('RGB', (sum(face.width for face in faces), faces[0].height))
        for index, face in enumerate(faces):
            strip.paste(face, (index * face.width, 0))
        strip.save(TARGET / f'button-{name}.png', optimize=True)
