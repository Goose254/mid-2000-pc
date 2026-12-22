"""Performances : images de sysmon.ocx et de perfmon.msc, noms et explications des compteurs.

    python tools/xp-assets/perfmon.py H:/I386

Les noms vont dans `i18n`, chargé avec le site ; les explications, longues, dans `help`,
que la fenêtre ne charge que si on les demande.
"""
import base64
import io
import json
import re
import sys
from pathlib import Path

from PIL import Image

from source import Disc, cell, keyed

ROOT = Path(__file__).resolve().parents[2]
APP = ROOT / 'src/apps/Performance'
OUT = ROOT / 'src/assets/perfmon'
BUTTONS = ['new', 'clear', 'current', 'log', 'graph', 'histogram', 'report', 'add', 'delete', 'highlight',
           'copy', 'paste', 'properties', 'freeze', 'update', 'help']
GREY = (192, 192, 192)


def table(path):
    """Couples « numéro, texte » d'un fichier perfc/perfh."""
    parts = path.read_text('utf-16-le').lstrip('\ufeff').split('\0')
    return {int(number): re.sub(r'\s+', ' ', text).strip() for number, text in zip(parts[::2], parts[1::2]) if number.strip().isdigit()}


def console_images(path):
    """Première image de chaque liste rangée dans le .msc : une bande suivie de son masque."""
    for block in re.findall(r'<Binary(?: Name="[^"]*")?>(.*?)</Binary>', path.read_text('utf-8', 'replace'), re.S):
        data = base64.b64decode(block)
        if data[:2] != b'IL':
            continue
        size = int.from_bytes(data[10:12], 'little')
        start = data.index(b'BM')
        strip = Image.open(io.BytesIO(data[start:])).convert('RGB')
        mask = Image.open(io.BytesIO(data[data.index(b'BM', start + int.from_bytes(data[start + 2:start + 6], 'little')):])).convert('L')
        image = strip.crop((0, 0, size, size)).convert('RGBA')
        image.putalpha(mask.crop((0, 0, size, size)).point(lambda value: 0 if value else 255))
        yield size, image


if __name__ == '__main__':
    disc = Disc(sys.argv[1], ROOT / 'node_modules/.cache/xp-assets')
    strip = disc.resources('sysmon.ocx').bitmap(2)
    for index, name in enumerate(BUTTONS):
        keyed(cell(strip, index, 16), GREY).save(OUT / f'{name}.png')
    small = [image for size, image in console_images(disc.file('perfmon.msc')) if size == 16]
    for name, image in zip(('console', 'monitor', 'logs'), small):
        image.save(OUT / f'node-{name}.png')

    # Les compteurs montrés sont ceux que le programme déclare : `counter(6, …)`, `object(238, …)`….
    used = sorted({int(number) for number in re.findall(r'(?:[cC]ounter|object|wire)\(\s*(\d+)', (APP / 'counters.ts').read_text('utf-8'))})
    for language, code in (('fr', '00c'), ('en', '009')):
        names, helps = table(disc.file(f'perfc{code}.dat')), table(disc.file(f'perfh{code}.dat'))
        path = APP / f'i18n/{language}.json'
        texts = json.loads(path.read_text('utf-8'))
        texts['counter'] = {str(number): names[number] for number in used}
        path.write_text(json.dumps(texts, ensure_ascii=False, indent=2) + '\n', 'utf-8', newline='\n')
        (APP / f'help/{language}.json').write_text(
            json.dumps({str(number): helps[number + 1].replace('\\\\', '\\') for number in used}, ensure_ascii=False, indent=2) + '\n', 'utf-8', newline='\n')
