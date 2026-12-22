"""Lecture d'un CD de Windows XP : fichiers compressés et ressources des programmes.

Rien n'est installé ni exécuté : `expand.exe` décompresse les fichiers utiles
dans un cache, puis les ressources (icônes, bitmaps, images) en sont lues.
Nécessite Windows (pour `expand.exe`), `pip install pefile pillow`.
"""
import io
import struct
import subprocess
from functools import lru_cache
from pathlib import Path

import pefile
from PIL import Image

EXPAND = r'C:\Windows\System32\expand.exe'
RT_BITMAP, RT_ICON, RT_GROUP_ICON = 2, 3, 14


def read_rle4(data, offset, width, height, colors):
    """Bitmap de seize couleurs compressé (RLE4), que PIL décode mal."""
    image = Image.new('RGB', (width, height), colors[0])
    x, y = 0, height - 1
    while offset + 1 < len(data):
        count, value = data[offset], data[offset + 1]
        offset += 2
        if count:
            run = [(value >> 4, value & 15)[i % 2] for i in range(count)]
        elif value == 0:
            x, y = 0, y - 1
            continue
        elif value == 1:
            break
        elif value == 2:
            x, y, offset = x + data[offset], y - data[offset + 1], offset + 2
            continue
        else:
            run = [data[offset + i // 2] >> (0 if i % 2 else 4) & 15 for i in range(value)]
            offset += (value + 3) // 4 * 2
        for color in run:
            if x < width and y >= 0:
                image.putpixel((x, y), colors[color])
            x += 1
    return image


def read_dib(data):
    """Bitmap sans en-tête de fichier ; l'alpha des 32 bits, que PIL ignore, est relu à la main."""
    size, = struct.unpack_from('<I', data)
    if size == 12:
        bpp, = struct.unpack_from('<H', data, 10)
        offset = 14 + size + ((1 << bpp) * 3 if bpp <= 8 else 0)
        compression = 0
    else:
        bpp, compression = struct.unpack_from('<HI', data, 14)
        used, = struct.unpack_from('<I', data, 32)
        palette = 4 * (used or (1 << bpp)) if bpp <= 8 else (12 if compression == 3 and size == 40 else 0)
        offset = 14 + size + palette
    if bpp == 32 and compression == 0:
        w, h = struct.unpack_from('<ii', data, 4)
        image = Image.frombuffer('RGBA', (w, abs(h)), data[size:size + abs(w * h) * 4], 'raw', 'BGRA', 0, -1 if h > 0 else 1)
        if image.getchannel('A').getextrema() != (0, 0):
            return image.copy()
    if size >= 40 and compression == 2:
        w, h = struct.unpack_from('<ii', data, 4)
        colors = [(data[i + 2], data[i + 1], data[i]) for i in range(size, size + palette, 4)]
        return read_rle4(data, size + palette, w, h, colors)
    image = Image.open(io.BytesIO(b'BM' + struct.pack('<IHHI', 14 + len(data), 0, 0, offset) + data))
    image.load()
    return image


class Resources:
    """Ressources d'un programme, par type puis par numéro ou par nom."""

    def __init__(self, path):
        pe = pefile.PE(str(path), fast_load=True)
        pe.parse_data_directories([2])
        self.data = {}
        for kind in pe.DIRECTORY_ENTRY_RESOURCE.entries:
            table = self.data.setdefault(str(kind.name) if kind.name is not None else kind.id, {})
            for name in kind.directory.entries:
                entry = name.directory.entries[0].data.struct
                table[str(name.name) if name.name is not None else name.id] = pe.get_data(entry.OffsetToData, entry.Size)

    def bitmap(self, name):
        return read_dib(self.data[RT_BITMAP][name])

    def icon_image(self, number, width, height, bpp):
        """Une seule image d'icône, prise par son numéro."""
        data = self.data[RT_ICON][number]
        header = struct.pack('<HHH', 0, 1, 1) + struct.pack('<BBBBHHII', width, height, 0, 0, 1, bpp, len(data), 22)
        return Image.open(io.BytesIO(header + data)).convert('RGBA')

    def icon(self, name):
        """Toutes les tailles carrées d'une icône, chacune à sa meilleure profondeur : {16: image, …}."""
        groups = self.data[RT_GROUP_ICON]
        group, best = groups[name] if name in groups else groups[str(name)], {}
        for i in range(struct.unpack_from('<H', group, 4)[0]):
            w, h, colors, _, planes, bpp, _, number = struct.unpack_from('<BBBBHHIH', group, 6 + 14 * i)
            if number not in self.data[RT_ICON] or w != h or (w in best and best[w][0] >= bpp):
                continue
            best[w] = (bpp, self.icon_image(number, w, h, bpp))
        if not best:
            # Icône plus haute que large (Restauration du système) : centrée dans un carré.
            for i in range(struct.unpack_from('<H', group, 4)[0]):
                w, h, _, _, _, bpp, _, number = struct.unpack_from('<BBBBHHIH', group, 6 + 14 * i)
                square = Image.new('RGBA', (h, h))
                square.paste(self.icon_image(number, w, h, bpp), ((h - w) // 2, 0))
                best[h] = (bpp, square)
        return {size: image for size, (_, image) in sorted(best.items())}


class Disc:
    """Dossier I386 du CD, et le cache où ses fichiers sont décompressés."""

    def __init__(self, i386, cache):
        self.root, self.cache = Path(i386), Path(cache)
        self.cache.mkdir(parents=True, exist_ok=True)
        self.names = {f.name.lower(): f for f in self.root.iterdir() if f.is_file()}

    def _expand(self, *arguments):
        done = subprocess.run([EXPAND, *map(str, arguments)], capture_output=True)
        if done.returncode:
            raise RuntimeError(done.stdout.decode('cp850', 'replace'))

    def file(self, name):
        """Chemin du fichier décompressé (`shell32.dll` est rangé en `SHELL32.DL_`)."""
        name = name.lower()
        if name in self.names:
            return self.names[name]
        target = self.cache / name
        if not target.exists():
            self._expand(self.names[name[:-1] + '_'], target)
        return target

    def cabinet(self, name, source, offset=0):
        """Dossier du cache où l'archive `source` est ouverte ; `offset` si elle est noyée dans un .msi."""
        folder = self.cache / f'_{name}'
        if not folder.exists():
            data = Path(source).read_bytes()[offset:]
            size, = struct.unpack_from('<I', data, 8)
            archive = self.cache / f'_{name}.cab'
            archive.write_bytes(data[:size])
            folder.mkdir()
            self._expand('-F:*', archive, folder)
        return folder

    @lru_cache(maxsize=None)
    def resources(self, name):
        """Ressources d'un fichier du CD, ou d'un chemin déjà ouvert."""
        return Resources(name if isinstance(name, Path) else self.file(name))


def keyed(image, color):
    """Rend transparente la couleur `color` (« rose » des bitmaps de Windows)."""
    if color is None or (image.mode == 'RGBA' and image.getchannel('A').getextrema()[0] < 255):
        return image.convert('RGBA')
    image = image.convert('RGBA')
    pixels = image.load()
    for y in range(image.height):
        for x in range(image.width):
            if pixels[x, y][:3] == color:
                pixels[x, y] = (0, 0, 0, 0)
    return image


def cell(image, index, width, height=None):
    """Case d'une bande d'images."""
    return image.crop((index * width, 0, (index + 1) * width, height or image.height))
