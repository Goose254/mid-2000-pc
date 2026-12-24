#!/usr/bin/env python3
"""Dessine les images du site http://vincent.douay.pc/ (faux Web d'Internet Explorer).

    python tools/portfolio/build.py

Demande Pillow. Le bandeau est un vrai labyrinthe : le point jaune avance d'une
rubrique à l'autre, de l'accueil jusqu'à la sortie, à la page de contact.
"""
import random
from pathlib import Path

from PIL import Image, ImageChops, ImageDraw, ImageFilter, ImageFont

ROOT = Path(__file__).resolve().parents[2]
FONTS = ROOT / 'src' / 'assets' / 'fonts'
OUT = ROOT / 'src' / 'assets' / 'portfolio'

NIGHT = (10, 14, 40)
DUSK = (38, 47, 122)
WALL = (143, 155, 240)
YELLOW = (246, 200, 76)
WHITE = (255, 255, 255)
SECTIONS = 8

# Bandeau : grille de cases de 18 pixels, dont une pièce vide à gauche pour le nom.
SCALE = 4
CELL = 18
COLUMNS, ROWS = 40, 6
ROOM = 15


def save(image, name, colors=128):
    # MAXCOVERAGE garde les couleurs rares, comme le jaune des points.
    image.convert('RGB').quantize(colors, method=Image.Quantize.MAXCOVERAGE).save(OUT / f'{name}.png', optimize=True)


def gradient(size, top, bottom):
    image = Image.new('RGB', size)
    draw = ImageDraw.Draw(image)
    for y in range(size[1]):
        ratio = y / max(1, size[1] - 1)
        draw.line([(0, y), (size[0], y)], fill=tuple(round(a + (b - a) * ratio) for a, b in zip(top, bottom)))
    return image


def carve(seed):
    """Passages ouverts d'un labyrinthe parfait, et son chemin de la pièce à la sortie."""
    rng = random.Random(seed)
    start, end = (ROOM, ROWS - 2), (COLUMNS - 1, 1)
    parents = {start: None}
    stack = [start]
    while stack:
        x, y = stack[-1]
        around = [(x + dx, y + dy) for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1))]
        around = [c for c in around if ROOM <= c[0] < COLUMNS and 0 <= c[1] < ROWS and c not in parents]
        if not around:
            stack.pop()
            continue
        chosen = rng.choice(around)
        parents[chosen] = (x, y)
        stack.append(chosen)
    path = [end]
    while parents[path[-1]]:
        path.append(parents[path[-1]])
    return parents, path[::-1]


def maze():
    """Le labyrinthe dont le chemin occupe le mieux le bandeau, sans tout remplir."""
    return min((carve(seed) for seed in range(400)), key=lambda found: abs(len(found[1]) - 78))


def walls(parents):
    opened = {frozenset((cell, parent)) for cell, parent in parents.items() if parent}
    lines = []
    for x in range(ROOM, COLUMNS):
        for y in range(ROWS):
            if x + 1 < COLUMNS and frozenset(((x, y), (x + 1, y))) not in opened:
                lines.append(((x + 1, y), (x + 1, y + 1)))
            if y + 1 < ROWS and frozenset(((x, y), (x, y + 1))) not in opened:
                lines.append(((x, y + 1), (x + 1, y + 1)))
    lines += [((0, 0), (COLUMNS, 0)), ((0, ROWS), (COLUMNS, ROWS)), ((0, 0), (0, ROWS))]
    # Une porte dans la pièce du nom, une autre vers l'extérieur.
    lines += [((ROOM, y), (ROOM, y + 1)) for y in range(ROWS) if y != ROWS - 2]
    lines += [((COLUMNS, y), (COLUMNS, y + 1)) for y in range(ROWS) if y != 1]
    return lines


def header(parents, path, section):
    margin = 4
    size = (COLUMNS * CELL + 2 * margin, ROWS * CELL + 2 * margin)
    big = tuple(side * SCALE for side in size)
    point = lambda x, y: ((margin + x * CELL) * SCALE, (margin + y * CELL) * SCALE)

    def strokes(width):
        mask = Image.new('L', big)
        draw = ImageDraw.Draw(mask)
        for a, b in walls(parents):
            a, b = point(*a), point(*b)
            draw.line([a, b], fill=255, width=round(width * SCALE))
            for x, y in (a, b):
                radius = width * SCALE / 2
                draw.ellipse([x - radius, y - radius, x + radius, y + radius], fill=255)
        return mask

    # Un mur est une ligne double : un trait épais, évidé par un trait plus fin.
    tube = ImageChops.subtract(strokes(6), strokes(3.4)).resize(size, Image.Resampling.LANCZOS)
    image = gradient(size, NIGHT, DUSK)
    halo = tube.filter(ImageFilter.GaussianBlur(3)).point(lambda value: min(255, value))
    image.paste(WALL, mask=halo.point(lambda value: value * 2 // 5))
    image.paste(WALL, mask=tube)

    marker = round(section * (len(path) - 1) / (SECTIONS - 1))
    dots = Image.new('L', big)
    draw = ImageDraw.Draw(dots)

    def disc(cell, radius):
        x, y = point(cell[0] + 0.5, cell[1] + 0.5)
        draw.ellipse([x - radius * SCALE, y - radius * SCALE, x + radius * SCALE, y + radius * SCALE], fill=255)

    for cell in path[marker + 1:]:
        disc(cell, 1.7)
    disc(path[marker], 5.5)
    dots = dots.resize(size, Image.Resampling.LANCZOS)
    glow = dots.filter(ImageFilter.GaussianBlur(4))
    image.paste(YELLOW, mask=glow.point(lambda value: value // 2))
    image.paste(YELLOW, mask=dots)

    font = ImageFont.truetype(str(FONTS / 'fira-sans-bold.woff2'), 35)
    shadow = Image.new('L', size)
    ImageDraw.Draw(shadow).text((21, 62), 'Vincent Douay', font=font, fill=255, anchor='lm')
    image.paste((4, 6, 20), mask=shadow.filter(ImageFilter.GaussianBlur(1.5)))
    text = ImageDraw.Draw(image)
    text.text((18, 58), 'Vincent Douay', font=font, fill=WHITE, anchor='lm')
    text.ellipse([18 + text.textlength('Vincent Douay', font=font) + 3, 64, 18 + text.textlength('Vincent Douay', font=font) + 10, 71], fill=YELLOW)

    # Lignes de balayage, une rangée sur trois.
    for y in range(0, size[1], 3):
        row = image.crop((0, y, size[0], y + 1))
        image.paste(Image.blend(row, Image.new('RGB', row.size, NIGHT), 0.16), (0, y))
    return image


def pixel_text(image, position, text, color, bold=True, anchor='la'):
    draw = ImageDraw.Draw(image)
    draw.fontmode = '1'
    draw.text(position, text, font=ImageFont.truetype(str(FONTS / f"xp-tahoma-11{'-bold' if bold else ''}.woff2"), 11), fill=color, anchor=anchor)


def bevel(draw, box, light, dark):
    left, top, right, bottom = box
    draw.line([(left, bottom), (left, top), (right, top)], fill=light)
    draw.line([(right, top), (right, bottom), (left, bottom)], fill=dark)


def button(top, bottom, lines, color, light, dark):
    """Bannière de 88 × 31 pixels."""
    image = gradient((88, 31), top, bottom)
    draw = ImageDraw.Draw(image)
    bevel(draw, (0, 0, 87, 30), light, dark)
    for index, line in enumerate(lines):
        y = 9 if len(lines) == 1 else 3 + index * 12
        width = ImageDraw.Draw(image).textlength(line, font=ImageFont.truetype(str(FONTS / 'xp-tahoma-11-bold.woff2'), 11))
        pixel_text(image, (round((88 - width) / 2), y), line, color)
    return image


def banners():
    mine = button(NIGHT, DUSK, ['Vincent', 'Douay'], WHITE, WALL, (4, 6, 20))
    draw = ImageDraw.Draw(mine)
    for x in range(4, 86, 8):
        draw.rectangle([x, 28, x + 1, 28], fill=YELLOW)
    save(mine, 'bouton-vincent', 32)
    save(button((0, 51, 153), (102, 153, 230), ['Toile2000'], (255, 204, 0), (153, 204, 255), (0, 20, 80)), 'bouton-toile', 32)
    save(button((74, 146, 184), (0, 86, 130), ['Bidouille', 'PC'], (255, 200, 150), (170, 210, 230), (0, 50, 80)), 'bouton-bidouille', 32)
    save(button((90, 90, 96), (30, 30, 34), ['800 x 600', '16 bits'], (190, 240, 190), (170, 170, 176), (0, 0, 0)), 'bouton-ecran', 32)
    save(button((255, 255, 255), (205, 208, 222), ['100 %', 'HTML'], (40, 48, 120), (255, 255, 255), (110, 114, 140)), 'bouton-html', 32)


def tile():
    """Fond de page : les points d'un couloir de labyrinthe, très sombres."""
    image = Image.new('RGB', (18, 18), NIGHT)
    ImageDraw.Draw(image).rectangle([8, 8, 9, 9], fill=(36, 43, 92))
    save(image, 'fond', 4)


def bullets():
    for name, ground in (('puce', (244, 245, 253)), ('puce-menu', (20, 26, 70))):
        image = Image.new('RGB', (9 * SCALE, 9 * SCALE), ground)
        draw = ImageDraw.Draw(image)
        draw.ellipse([4, 4, 32, 32], fill=(176, 124, 20))
        draw.ellipse([6, 5, 29, 28], fill=YELLOW)
        save(image.resize((9, 9), Image.Resampling.LANCZOS), name, 16)


def vignette(paint):
    """Petite image de projet, 120 × 90, dessinée en grand puis réduite."""
    image = gradient((480, 360), (18, 24, 66), (52, 62, 150))
    paint(image, ImageDraw.Draw(image))
    image = image.resize((120, 90), Image.Resampling.LANCZOS)
    bevel(ImageDraw.Draw(image), (0, 0, 119, 89), WALL, NIGHT)
    return image


def jalon(image, draw):
    """Le jalon de l'arpenteur, piquet rayé planté sur sa ligne."""
    draw.rectangle([0, 270, 480, 360], fill=(70, 104, 62))
    for x in range(0, 480, 48):
        draw.line([(240, 262), (x * 3 - 480, 360)], fill=(88, 126, 78), width=5)
    for left, bottom, width in ((90, 292, 14), (232, 330, 26), (392, 284, 11)):
        height = width * 10
        for band in range(6):
            top = bottom - height + band * height // 6
            draw.rectangle([left, top, left + width, top + height // 6], fill=(214, 62, 34) if band % 2 == 0 else (250, 250, 250))
        draw.polygon([(left, bottom), (left + width, bottom), (left + width // 2, bottom + width)], fill=(90, 90, 96))


def tandem(image, draw):
    """Le même son sur trois sorties, chacune avec son retard."""
    rng = random.Random(7)
    wave = [rng.randint(8, 42) if 12 < step % 40 < 34 else rng.randint(2, 7) for step in range(60)]
    for index, delay in enumerate((0, 56, 24)):
        y = 78 + index * 102
        draw.rectangle([24, y - 44, 456, y + 44], fill=(8, 12, 36))
        for step, height in enumerate(wave):
            x = 34 + delay + step * 8
            if x < 448:
                draw.rectangle([x, y - height, x + 4, y + height], fill=(120, 230, 150))
        draw.line([(34 + delay + 13 * 8 - 6, y - 44), (34 + delay + 13 * 8 - 6, y + 44)], fill=YELLOW, width=5)


def retro(image, draw):
    """Des octets d'un côté, le relief qu'on en tire de l'autre."""
    rng = random.Random(3)
    font = ImageFont.truetype(str(FONTS / 'fira-sans-bold.woff2'), 34)
    draw.rectangle([0, 0, 480, 360], fill=(6, 18, 14))
    for row in range(8):
        for column in range(4):
            draw.text((18 + column * 52, 16 + row * 42), f'{rng.randint(0, 255):02X}', font=font, fill=(70, 170, 110))
    draw.rectangle([232, 0, 480, 360], fill=(22, 30, 80))
    grid = [[(232 + x * 62 + y * 4, 130 + y * 58 - rng.randint(0, 70)) for x in range(5)] for y in range(5)]
    for y in range(4):
        for x in range(4):
            a, b, c, d = grid[y][x], grid[y][x + 1], grid[y + 1][x], grid[y + 1][x + 1]
            shade = 70 + max(-40, min(90, b[1] - a[1] + 40))
            draw.polygon([a, b, d, c], fill=(shade // 2, shade, shade // 2 + 10))
            draw.line([a, b, d, c, a, d], fill=(150, 220, 170), width=3)


def tetris(image, draw):
    """Un QR code auquel il manque une pièce, celle qui tombe. Il ne mène nulle part."""
    rng = random.Random(11)
    side, left, top = 14, 93, 58
    piece = [(9, 9), (10, 9), (11, 9), (10, 10)]
    draw.rectangle([left - side, top - side, left + 22 * side, top + 22 * side], fill=WHITE)

    def module(x, y, fill, outline=None):
        draw.rectangle([left + x * side, top + y * side, left + (x + 1) * side - 1, top + (y + 1) * side - 1], fill=fill, outline=outline, width=2)

    for y in range(21):
        for x in range(21):
            corners = [(cx, cy) for cx, cy in ((0, 0), (14, 0), (0, 14)) if -1 <= x - cx <= 7 and -1 <= y - cy <= 7]
            if corners:
                ring = max(abs(x - corners[0][0] - 3), abs(y - corners[0][1] - 3))
                dark = ring in (0, 1, 3)
            else:
                dark = rng.random() < 0.5
            if dark:
                module(x, y, (16, 18, 40))
    for x, y in piece:
        module(x, y, (178, 186, 236))
        module(x, y - 12, YELLOW, (176, 124, 20))


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    parents, path = maze()
    for section in range(SECTIONS):
        save(header(parents, path, section), f'bandeau-{section}')
    banners()
    tile()
    bullets()
    for name, paint in (('jalon', jalon), ('tandem', tandem), ('retro', retro), ('tetris', tetris)):
        save(vignette(paint), name)


if __name__ == '__main__':
    main()
