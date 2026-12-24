#!/usr/bin/env python3
"""Reprend les images et les sons de Windows XP sur un CD de Windows XP.

    python tools/xp-assets/build.py H:/I386 [--only icons,theme,…] [--cache dossier]

`H:/I386` est le dossier du CD ou de l'image ISO montée. Les fichiers
décompressés vont dans `node_modules/.cache/xp-assets`, hors du dépôt.
"""
import argparse
import base64
import io
import sys
from pathlib import Path

from PIL import Image

import agent
import media
import theme
from icons import ICONS, LAYERS, STRIPS
from source import Disc, cell, keyed, read_dib

ROOT = Path(__file__).resolve().parents[2]
ASSETS = ROOT / 'src' / 'assets'


def png(image, palette=False):
    """PNG le plus léger : palette si l'image a peu de couleurs (ou sur demande), sans perte sinon."""
    image = image.convert('RGBA')
    if palette:
        image = image.quantize(256, method=Image.Quantize.FASTOCTREE)
        out = io.BytesIO()
        image.save(out, 'PNG', optimize=True)
        return out.getvalue()
    if image.getchannel('A').getextrema() == (255, 255):
        image = image.convert('RGB')
        if image.getcolors(256):
            image = image.convert('P', palette=Image.Palette.ADAPTIVE, colors=len(image.getcolors(256)))
    out = io.BytesIO()
    image.save(out, 'PNG', optimize=True)
    return out.getvalue()


def write(path, data):
    """Écrit un fichier, et retire la version dessinée qui portait le même nom."""
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_bytes(data)
    for other in ('.svg', '.png', '.jpg'):
        twin = path.with_suffix(other)
        if other != path.suffix and twin.exists():
            twin.unlink()


def sizes_svg(images, natural):
    """Icône à plusieurs tailles : le SVG montre le dessin prévu pour la taille affichée.

    Chaque image est dessinée à sa taille propre ; comme dans un .ico, le 16
    pixels n'est pas le 32 réduit.
    """
    # « .99 » : une image à 19,5 pixels, sous un zoom du navigateur, ne doit pas tomber entre deux tailles.
    sizes = sorted(images)
    rules, low = [], 0
    for i, size in enumerate(sizes):
        last = i == len(sizes) - 1
        high = 9999 if last else (size + sizes[i + 1]) // 2 - 1
        if high < 9999 and low:
            rules.append(f'@media(min-width:{low}px) and (max-width:{high}.99px){{#s{size}{{display:inline}}}}')
        elif low:
            rules.append(f'@media(min-width:{low}px){{#s{size}{{display:inline}}}}')
        elif not last:
            rules.append(f'@media(max-width:{high}.99px){{#s{size}{{display:inline}}}}')
        else:
            rules.append(f'#s{size}{{display:inline}}')
        low = high + 1
    body = ''.join(
        f'<image id="s{size}" width="48" height="48" href="data:image/png;base64,{base64.b64encode(png(images[size])).decode()}"/>'
        for size in sizes)
    return (f'<svg xmlns="http://www.w3.org/2000/svg" width="{natural}" height="{natural}" viewBox="0 0 48 48">'
            f'<style>image{{display:none}}{"".join(rules)}</style>{body}</svg>\n').encode()


def icon(disc, reference):
    """`shell32.dll:4` ou `shell32.dll:4@16` : les tailles de 16 à 48 de l'icône."""
    name, number = reference.split('@')[0].split(':')
    images = disc.resources(program(disc, name)).icon(int(number) if number.isdigit() else number)
    wanted = int(reference.split('@')[1]) if '@' in reference else None
    if wanted:
        images = {wanted: images[wanted] if wanted in images else images[max(images)].resize((wanted, wanted), Image.LANCZOS)}
    return {size: image for size, image in images.items() if size in (16, 24, 32, 48)}


def program(disc, name):
    """Messenger est dans une archive, au milieu d'un .msi."""
    if name != 'msnmsgr.exe':
        return name
    installer = disc.file('msnmsgs.msi')
    inner = disc.cabinet('messenger', installer, installer.read_bytes().index(b'MSCF\0\0\0\0'))
    return next(f for f in inner.iterdir() if f.name.lower().startswith('msnmsgr') and f.read_bytes()[:2] == b'MZ')


def save_icon(name, images, natural):
    if len(images) == 1:
        write(ASSETS / 'icons' / f'{name}.png', png(next(iter(images.values()))))
    else:
        write(ASSETS / 'icons' / f'{name}.svg', sizes_svg(images, natural))


def build_icons(disc):
    for name, (reference, natural) in ICONS.items():
        save_icon(name, icon(disc, reference), natural)
    for name, (layers, natural) in LAYERS.items():
        parts = [icon(disc, layer) for layer in layers]
        images = parts[0]
        for part in parts[1:]:
            images = {size: Image.alpha_composite(image, part[size]) for size, image in images.items() if size in part}
        save_icon(name, images, natural)
    for name, (strips, index, key) in STRIPS.items():
        images = {size: keyed(cell(disc.resources(program(disc, file)).bitmap(number), index, size), key)
                  for size, (file, number) in strips.items()}
        save_icon(name, images, max(images))


class Kit:
    """Ce que reçoivent les étapes de `media.py`."""

    assets = ASSETS
    png, write = staticmethod(png), staticmethod(write)

    def __init__(self, disc):
        self.disc = disc

    def program(self, name):
        return program(self.disc, name)

    def bitmap(self, name, number):
        return self.disc.resources(self.program(name)).bitmap(number)

    def icon(self, reference):
        return icon(self.disc, reference)

    @staticmethod
    def dib_file(path):
        return read_dib(Path(path).read_bytes()[14:])


STEPS = {'icons': build_icons} | {
    name: (lambda disc, step=getattr(media, f'build_{name}'): step(Kit(disc)))
    for name in ('pictures', 'accounts', 'wallpapers', 'sounds', 'cards', 'games', 'messenger', 'toolbars', 'panels')
} | {
    'characters': lambda disc: agent.build_characters(Kit(disc)),
    'theme': lambda disc: theme.build_theme(Kit(disc)),
}


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument('i386')
    parser.add_argument('--only', default=','.join(STEPS))
    parser.add_argument('--cache', default=ROOT / 'node_modules' / '.cache' / 'xp-assets')
    options = parser.parse_args()
    disc = Disc(options.i386, options.cache)
    for step in options.only.split(','):
        STEPS[step](disc)
        print(step, 'ok')


if __name__ == '__main__':
    sys.exit(main())
