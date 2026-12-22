"""Construit les polices en pixels de l'interface (src/assets/fonts/xp-*.woff2).

    pip install fonttools brotli
    python3 tools/pixel-fonts/build.py <dossier des .sfd de Wine>
    node tools/pixel-fonts/sharpen.mjs

Windows XP n'adoucit pas ses petits caractères : chaque lettre est dessinée au point près.
- Tahoma et MS Sans Serif : les dessins en points du projet Wine (LGPL 2.1), fichiers
  `fonts/tahoma.sfd`, `tahomabd.sfd` et `ms_sans_serif.sfd` de son dépôt, avec quelques
  lettres retouchées (RETOUCHES).
- Titres : le dessin du projet, `title.txt`.
- Console : Perfect DOS VGA (déjà livrée), ramenée de 16 à 12 rangées.
Chaque point devient un carré : à la taille prévue (11 ou 13 px), la lettre tombe juste.
"""
import re
import sys
import unicodedata
from pathlib import Path

from fontTools.fontBuilder import FontBuilder
from fontTools.pens.pointInsidePen import PointInsidePen
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.ttLib import TTFont, newTable

HERE = Path(__file__).parent
OUT = HERE.parent.parent / 'src' / 'assets' / 'fonts'
UNIT = 100
WANTED = [*range(0x20, 0x7F), *range(0xA0, 0x180), 0x192, *range(0x2010, 0x2027), 0x2030, 0x2039, 0x203A, 0x20AC, 0x2122, 0x2190, 0x2191, 0x2192, 0x2193, 0x2212]

# Lettres dont le dessin de Wine s'écarte d'un point ou deux de celui de Windows.
RETOUCHES = {
    'tahoma': {
        '1': ['..#..', '.##..', '..#..', '..#..', '..#..', '..#..', '..#..', '.###.'],
        'J': ['.###.', '...#.', '...#.', '...#.', '...#.', '...#.', '...#.', '###..'],
    },
    'tahomabd': {
        '?': ['.###..', '#..##.', '...##.', '..##..', '.##...', '......', '.##...', '.##...'],
        'C': ['.#####', '##....', '##....', '##....', '##....', '##....', '##....', '.#####'],
        'F': ['#####', '##...', '##...', '#####', '##...', '##...', '##...', '##...'],
        'M': ['##.....##', '###...###', '####.####', '##.###.##', '##..#..##', '##.....##', '##.....##', '##.....##'],
        'N': ['##...##', '###..##', '####.##', '##.####', '##..###', '##...##', '##...##', '##...##'],
        'O': ['.#####.', '##...##', '##...##', '##...##', '##...##', '##...##', '##...##', '.#####.'],
        'S': ['.#####', '##....', '##....', '#####.', '.#####', '....##', '....##', '#####.'],
        'W': ['##..##..##', '##..##..##', '##..##..##', '.##.##.##.', '.########.', '.###..###.', '..##..##..', '..##..##..'],
        'e': ['.####.', '##..##', '######', '##....', '##....', '.#####'],
        'f': ['.###', '##..', '##..', '###.', '##..', '##..', '##..', '##..', '##..'],
        'k': ['##....', '##....', '##....', '##..##', '##.##.', '####..', '####..', '##.##.', '##..##'],
        'm': ['#####.###.', '##..##..##', '##..##..##', '##..##..##', '##..##..##', '##..##..##'],
        'r': ['##.#', '####', '##..', '##..', '##..', '##..'],
        's': ['.####', '##...', '####.', '.####', '...##', '####.'],
        'w': ['##.##.##', '##.##.##', '##.##.##', '########', '.##..##.', '.##..##.'],
    },
}

Glyph = tuple  # (chasse, points)


def points(rows, left=0, bottom=0):
    height = len(rows)
    return {(left + x, bottom + height - 1 - y) for y, row in enumerate(rows) for x, dot in enumerate(row) if dot == '#'}


def decode(text):
    """Base 85 des fichiers SFD."""
    out, group = bytearray(), []

    def flush(count):
        value = 0
        for digit in group:
            value = value * 85 + digit
        out.extend((value & 0xFFFFFFFF).to_bytes(4, 'big')[:count])
        group.clear()

    for char in text:
        if char == 'z' and not group:
            out.extend(bytes(4))
            continue
        group.append(ord(char) - 33)
        if len(group) == 5:
            flush(4)
    if group:
        count = len(group) - 1
        group.extend([84] * (5 - len(group)))
        flush(count)
    return bytes(out)


def read_strike(path, size, space):
    """Dessin en points d'une taille : {caractère: (chasse, points)}."""
    lines = path.read_text(encoding='utf-8', errors='replace').split('\n')
    codes = {}
    for index, line in enumerate(lines):
        if line.startswith('StartChar:'):
            head = lines[index:index + 14]
            _, code, glyph = (int(v) for v in next(l for l in head if l.startswith('Encoding:')).split()[1:4])
            codes[glyph] = [code]
            for other in next((l for l in head if l.startswith('AltUni2:')), '').split()[1:]:
                codes[glyph].append(int(other.split('.')[0], 16))
    index = next(i for i, line in enumerate(lines) if line.startswith(f'BitmapFont: {size} ')) + 1
    glyphs = {}
    while not lines[index].startswith('EndBitmapFont'):
        if not lines[index].startswith('BDFChar:'):
            index += 1
            continue
        glyph, _, width, x0, x1, y0, y1 = (int(v) for v in lines[index].split()[1:8])
        index += 1
        text = ''
        while not lines[index].startswith(('BDFChar:', 'EndBitmapFont')):
            text += lines[index].strip()
            index += 1
        data, stride = decode(text), (x1 - x0) // 8 + 1
        dots = {
            (x0 + x, y1 - y)
            for y in range(y1 - y0 + 1)
            for x in range(x1 - x0 + 1)
            if y * stride + x // 8 < len(data) and data[y * stride + x // 8] >> (7 - x % 8) & 1
        }
        for code in codes.get(glyph, []):
            if code >= 0:
                glyphs[code] = (width, dots)
    glyphs[0x20] = glyphs[0xA0] = (space, set())
    return glyphs


def retouch(glyphs, changes):
    """Remplace des lettres, et la lettre de base de leurs formes accentuées."""
    for char, rows in changes.items():
        width, old = glyphs[ord(char)]
        left = min(x for x, _ in old)
        new = points(rows, left)
        for code, (_, dots) in list(glyphs.items()):
            base = unicodedata.normalize('NFD', chr(code))[0]
            if code != ord(char) and base == char and old <= dots:
                glyphs[code] = (width, (dots - old) | new)
        glyphs[ord(char)] = (max(width, max(x for x, _ in new) + 2), new)


ACCENTS = {
    '\u0300': ['##..', '.##.'], '\u0301': ['..##', '.##.'], '\u0302': ['.##.', '#..#'], '\u0303': ['.#.#', '#.#.'],
    '\u0308': ['#..#', '#..#'], '\u030A': ['.##.', '#..#', '.##.'], '\u030C': ['#..#', '.##.'],
}


def read_title():
    glyphs = {0x20: (4, set()), 0xA0: (4, set())}
    for block in re.split(r'^= (?=\S)', (HERE / 'title.txt').read_text(encoding='utf-8'), flags=re.M)[1:]:
        head, *rows = [line for line in block.split('\n') if line]
        char, *numbers = head.split()
        left, bottom, right = [*(int(v) for v in numbers), *(0, 0, 1)[len(numbers):]]
        glyphs[ord(char)] = (left + len(rows[0]) + right, points(rows, left, bottom))
    dotless = {(x, y) for x, y in glyphs[ord('i')][1] if y < 7}
    for code in range(0xC0, 0x180):
        base, *marks = unicodedata.normalize('NFD', chr(code))
        if code in glyphs or len(marks) != 1 or marks[0] not in ACCENTS or ord(base) not in glyphs:
            continue
        width, dots = glyphs[ord(base)]
        dots = dotless if base == 'i' else dots
        ink = [x for x, _ in dots]
        rows = ACCENTS[marks[0]]
        left = (min(ink) + max(ink) + 1 - 4) // 2 + (base == 'i')
        glyphs[code] = (width, dots | points(rows, max(0, left), max(y for _, y in dots) + 2))
    return glyphs


def read_console():
    """Perfect DOS VGA (8 x 16) ramenée aux 8 x 12 points de la console de Windows."""
    font = TTFont(OUT / 'perfect-dos.ttf')
    drawings, codes, dot = font.getGlyphSet(), font.getBestCmap(), font['head'].unitsPerEm // 16

    def is_inked(name, x, y):
        pen = PointInsidePen(drawings, (x * dot + dot // 2, y * dot + dot // 2))
        drawings[name].draw(pen)
        return bool(pen.getResult())

    def drop(rows, preferred):
        """Retire une rangée, de préférence le double de sa voisine."""
        rows.pop(next((index for index in preferred if rows[index] == rows[index - 1]), preferred[0]))

    glyphs = {0x20: (8, set()), 0xA0: (8, set())}
    for code, name in codes.items():
        if code in glyphs or code not in WANTED:
            continue
        rows = [''.join('#' if is_inked(name, x, y) else '.' for x in range(8)) for y in range(11, -5, -1)]
        drop(rows, [13, 12, 14])
        drop(rows, [8, 9, 7, 10, 6])
        glyphs[code] = (8, points(rows[1:13], 0, -3))
    return glyphs


def embolden(glyphs):
    """Le gras de MS Sans Serif : la même lettre, redoublée un point à droite."""
    return {code: (width + bool(dots), dots | {(x + 1, y) for x, y in dots}) for code, (width, dots) in glyphs.items()}


def outline(dots):
    """Des rectangles : suites horizontales de points, réunies quand elles se superposent."""
    pen, runs, rows = TTGlyphPen(None), {}, {}
    for x, y in dots:
        rows.setdefault(y, []).append(x)
    for y, xs in rows.items():
        xs.sort()
        start = previous = xs[0]
        for x in [*xs[1:], None]:
            if x is None or x != previous + 1:
                runs.setdefault((start, previous + 1), []).append(y)
                start = x
            previous = x
    for (left, right), ys in runs.items():
        ys.sort()
        start = previous = ys[0]
        for y in [*ys[1:], None]:
            if y is None or y != previous + 1:
                corners = [(left, start), (left, previous + 1), (right, previous + 1), (right, start)]
                pen.moveTo(tuple(v * UNIT for v in corners[0]))
                for corner in corners[1:]:
                    pen.lineTo(tuple(v * UNIT for v in corner))
                pen.closePath()
                start = y
            previous = y
    return pen.glyph()


def build(glyphs, size, ascent, descent, family, bold, file, credit):
    wanted = [code for code in WANTED if code in glyphs]
    names = ['.notdef', *(f'u{code:04X}' for code in wanted)]
    box = (6, points(['####', '#..#', '#..#', '#..#', '#..#', '#..#', '#..#', '####'], 1))
    drawn = dict(zip(names, [box, *(glyphs[code] for code in wanted)]))
    font = FontBuilder(size * UNIT, isTTF=True)
    font.setupGlyphOrder(names)
    font.setupCharacterMap(dict(zip(wanted, names[1:])))
    font.setupGlyf({name: outline(dots) for name, (_, dots) in drawn.items()})
    font.setupHorizontalMetrics({name: (width * UNIT, min((x for x, _ in dots), default=0) * UNIT) for name, (width, dots) in drawn.items()})
    font.setupHorizontalHeader(ascent=ascent * UNIT, descent=-descent * UNIT)
    font.setupNameTable({'familyName': family, 'styleName': 'Bold' if bold else 'Regular', 'licenseDescription': credit})
    font.font['head'].macStyle = int(bold)
    font.setupOS2(
        version=4, sTypoAscender=ascent * UNIT, sTypoDescender=-descent * UNIT, sTypoLineGap=0, usWinAscent=ascent * UNIT,
        usWinDescent=descent * UNIT, usWeightClass=700 if bold else 400, fsSelection=0x80 | (0x20 if bold else 0x40),
    )
    font.setupPost(underlinePosition=-UNIT, underlineThickness=UNIT)
    # Aucun lissage demandé, à toutes les tailles : Windows en tient compte.
    font.font['gasp'] = newTable('gasp')
    font.font['gasp'].version = 1
    font.font['gasp'].gaspRange = {0xFFFF: 0x0001}
    font.font.flavor = 'woff2'
    font.save(OUT / file)
    print(file, len(wanted), 'caractères,', (OUT / file).stat().st_size, 'octets')


if __name__ == '__main__':
    wine = Path(sys.argv[1])
    credit = 'Wine project, LGPL 2.1'
    # (fichier de Wine, gras, taille du dessin, espace, corps en px, ascendante, police obtenue)
    strikes = [
        ('tahoma', False, 9, 3, 9, 9, 'xp-tahoma-9'),
        ('tahoma', False, 11, 3, 11, 11, 'xp-tahoma-11'),
        ('tahomabd', True, 11, 3, 11, 11, 'xp-tahoma-11-bold'),
        ('tahoma', False, 12, 4, 12, 12, 'xp-tahoma-12'),
        ('tahomabd', True, 12, 4, 12, 12, 'xp-tahoma-12-bold'),
        ('tahoma', False, 13, 4, 13, 13, 'xp-tahoma-13'),
        ('tahomabd', True, 13, 4, 13, 13, 'xp-tahoma-13-bold'),
        ('ms_sans_serif', False, 13, 3, 11, 11, 'xp-sans-11'),
    ]
    for source, bold, size, space, body, ascent, file in strikes:
        strike = read_strike(wine / f'{source}.sfd', size, space)
        if size == 11:
            retouch(strike, RETOUCHES[source])
        build(strike, body, ascent, 3 if body > 12 else 2, file.removesuffix('-bold'), bold, f'{file}.woff2', credit)
    sans = read_strike(wine / 'ms_sans_serif.sfd', 13, 3)
    build(embolden(sans), 11, 11, 2, 'xp-sans-11', True, 'xp-sans-11-bold.woff2', credit)
    build(read_title(), 13, 13, 4, 'xp-title-13', True, 'xp-title-13-bold.woff2', 'mid-2000-pc, MIT')
    build(read_console(), 12, 9, 3, 'xp-console-12', False, 'xp-console-12.woff2', 'Perfect DOS VGA 437, Zeh Fernando')
