"""Planche des poses de Pixel, la chatte de Kévin : `src/apps/Shareware/pixel/pixel.png`.

Chaque pose est dessinée en grand avec des formes simples, puis ramenée au
pixel en gardant la couleur la plus présente de chaque carré : les bords
restent nets, sans dégradé.

    python tools/shareware/pixel.py            écrit la planche et l'ordre des poses
    python tools/shareware/pixel.py essai.png  écrit un aperçu trois fois plus grand
"""
import math
import sys
from pathlib import Path

from PIL import Image, ImageChops, ImageDraw

OUTPUT = Path(__file__).resolve().parents[2] / 'src/apps/Shareware/pixel'
# Taille d'une pose, ligne du sol, facteur de dessin.
W, H, GROUND, K = 84, 84, 66, 6
COLUMNS = 8

T = (0, 0, 0, 0)
WHITE, SHADE, DIM = (255, 253, 248, 255), (207, 196, 182, 255), (226, 217, 205, 255)
ORANGE, RUST = (232, 146, 58, 255), (196, 108, 34, 255)
DARK, SOOT = (74, 64, 60, 255), (50, 42, 40, 255)
# Paupière fermée sur une tache noire.
LID = (158, 140, 130, 255)
PINK, ROSE, GREEN, BLACK, LINE = (236, 158, 152, 255), (214, 92, 98, 255), (126, 184, 66, 255), (24, 18, 18, 255), (44, 32, 28, 255)


class Pen:
    """Dessine en unités de la pose finale sur une image K fois plus grande."""

    def __init__(self):
        self.image = Image.new('RGBA', (W * K, H * K), T)
        self.draw = ImageDraw.Draw(self.image)

    def oval(self, x, y, rx, ry, color, angle=0):
        if angle == 0:
            self.draw.ellipse([(x - rx) * K, (y - ry) * K, (x + rx) * K, (y + ry) * K], fill=color)
        else:
            a = math.radians(angle)
            points = []
            for i in range(48):
                t = 2 * math.pi * i / 48
                px, py = rx * math.cos(t), ry * math.sin(t)
                points.append(((x + px * math.cos(a) - py * math.sin(a)) * K, (y + px * math.sin(a) + py * math.cos(a)) * K))
            self.draw.polygon(points, fill=color)
        return self

    def shape(self, points, color):
        self.draw.polygon([(x * K, y * K) for x, y in points], fill=color)
        return self

    def curve(self, points, start, end, color):
        """Trait courbe (deux ou trois points de contrôle), d'une épaisseur à l'autre."""
        for i in range(61):
            t = i / 60
            row = [tuple(map(float, point)) for point in points]
            while len(row) > 1:
                row = [((1 - t) * ax + t * bx, (1 - t) * ay + t * by) for (ax, ay), (bx, by) in zip(row, row[1:])]
            radius = start + (end - start) * t
            self.oval(*row[0], radius, radius, color)
        return self


def clip(over, base):
    """Les taches ne sortent pas de la silhouette."""
    out = base.copy()
    out.paste(over, (0, 0), ImageChops.multiply(over.split()[3], base.split()[3]))
    return out


def shrink(image):
    px, out = image.load(), Image.new('RGBA', (W, H), T)
    o = out.load()
    for y in range(H):
        for x in range(W):
            counts = {}
            for i in range(0, K, 2):
                for j in range(0, K, 2):
                    color = px[x * K + i, y * K + j]
                    counts[color] = counts.get(color, 0) + 1
            o[x, y] = max(counts, key=counts.get)
    return out


def outline(image, color=LINE):
    px, out = image.load(), image.copy()
    o = out.load()
    for y in range(H):
        for x in range(W):
            if px[x, y][3]:
                continue
            if any(0 <= x + a < W and 0 <= y + b < H and px[x + a, y + b][3] for a, b in ((1, 0), (-1, 0), (0, 1), (0, -1))):
                o[x, y] = color
    return out


def part(base, spots=None, line=LINE):
    image = clip(spots.image, base.image) if spots else base.image
    return outline(shrink(image), line)


def stack(*parts):
    image = Image.new('RGBA', (W, H), T)
    for one in parts:
        if one:
            image.alpha_composite(one)
    return image


def shift(image, dx, dy):
    out = Image.new('RGBA', (W, H), T)
    out.paste(image, (dx, dy))
    return out


# --- Tête, la même dans toutes les poses ------------------------------------

def head(x, y, eyes='open', mouth='shut', turn=0, ears=0, look=0):
    """Tête de face, le museau tourné de `turn` pixels ; (x, y) est son centre."""
    e = ears
    base = (Pen()
            .shape([(x - 16, y - 16 + e), (x - 3, y - 9), (x - 14, y + 2)], DARK)
            .shape([(x + 16, y - 16 + e), (x + 3, y - 9), (x + 14, y + 2)], ORANGE)
            .oval(x, y, 15.5, 12.5, WHITE))
    spots = (Pen()
             .oval(x - 11.5 + turn * .4, y - 6.5, 9, 9, DARK).oval(x + 12 + turn * .4, y - 6.5, 9.5, 9.5, ORANGE).oval(x + 15, y - 3, 4, 6, RUST)
             .shape([(x - 13, y - 11.5 + e), (x - 7, y - 8.5), (x - 12.5, y - 4)], PINK)
             .shape([(x + 13, y - 11.5 + e), (x + 7, y - 8.5), (x + 12.5, y - 4)], PINK))
    face = shrink(clip(spots.image, base.image))
    o = face.load()
    x, y = int(x), int(y)

    def put(cells, color):
        for cx, cy in cells:
            if 0 <= cx < W and 0 <= cy < H:
                o[cx, cy] = LID if color == LINE and o[cx, cy] in (DARK, SOOT) and eyes in ('happy', 'shut') else color

    for side in (x - 8 + turn, x + 6 + turn):
        if eyes in ('open', 'wide', 'half'):
            top = y if eyes == 'half' else y - 2
            put([(side + i, cy) for cy in range(top, y + 3) for i in range(4)], GREEN)
            put([(side, y + 2), (side + 3, y + 2)], LINE)
            if eyes != 'half':
                put([(side, y - 2), (side + 3, y - 2)], LINE)
            put([(side + i, top - 1) for i in range(4)], LINE)
            pupil = range(side, side + 4) if eyes == 'wide' else (side + 1 + look, side + 2 + look)
            put([(cx, cy) for cx in pupil for cy in range(top, y + 3) if not (eyes == 'wide' and cx in (side, side + 3) and cy in (y - 2, y + 2))], BLACK)
            put([(side + 1 + look, top + (eyes != 'half'))], WHITE)
        elif eyes == 'happy':
            put([(side - 1, y + 1), (side, y), (side + 1, y - 1), (side + 2, y - 1), (side + 3, y), (side + 4, y + 1)], LINE)
        else:
            put([(side - 1, y), (side, y + 1), (side + 1, y + 1), (side + 2, y + 1), (side + 3, y + 1), (side + 4, y)], LINE)

    m = x + turn
    put([(m - 1, y + 3), (m, y + 3), (m + 1, y + 3), (m, y + 4)], PINK)
    if mouth == 'shut':
        put([(m, y + 5), (m, y + 6), (m - 2, y + 6), (m - 1, y + 7), (m + 1, y + 7), (m + 2, y + 6)], LINE)
    elif mouth == 'meow':
        put([(m, y + 5)], LINE)
        put([(m + i, y + 6 + j) for i in range(-2, 3) for j in range(3)], ROSE)
        put([(m - 2, y + 6), (m + 2, y + 6), (m - 3, y + 7), (m + 3, y + 7), (m - 2, y + 8), (m + 2, y + 8), (m - 1, y + 9), (m, y + 9), (m + 1, y + 9)], LINE)
    elif mouth == 'tongue':
        put([(m, y + 5), (m - 2, y + 6), (m - 1, y + 6), (m + 1, y + 6), (m + 2, y + 6)], LINE)
        put([(m - 1, y + 7), (m, y + 7), (m + 1, y + 7), (m, y + 8), (m - 1, y + 8), (m + 1, y + 8)], ROSE)
    out = outline(face)
    o = out.load()
    for y0, dy in ((y + 3, 0), (y + 6, 1)):
        for i in range(6):
            for cx in (x - 11 - i, x + 11 + i):
                cy = y0 + (dy * i) // 3
                if 0 <= cx < W and 0 <= cy < H:
                    o[cx, cy] = SHADE if o[cx, cy][3] and o[cx, cy] != LINE else (90, 78, 70, 255)
    return out


# --- Queue -------------------------------------------------------------------

def tail(points, start=3, end=2.6, tip=4):
    base = Pen().curve(points, start, end, ORANGE)
    return part(base, Pen().oval(*points[-1], tip, tip, DARK))


# --- Assise, de face ---------------------------------------------------------

def sitting(face, sway=0, hangs=True, lift=None, squash=0):
    g = GROUND
    x = 42
    body = Pen().oval(x, g - 13 + squash, 13, 14.5 - squash, WHITE).oval(x, g - 22 + squash, 9.5, 10, WHITE).oval(x - 10.5, g - 4, 6.5, 4.6, WHITE).oval(x + 10.5, g - 4, 6.5, 4.6, WHITE)
    spots = Pen().oval(x + 13, g - 15, 9, 12, ORANGE).oval(x + 15, g - 9, 7, 6, RUST).oval(x - 14, g - 18, 6.5, 9, DARK).oval(x - 15.5, g - 14, 4, 5, SOOT).oval(x, g + 1.5, 9, 4, SHADE)
    paws = Pen()
    if lift is None:
        paws.oval(x - 4.5, g - 9, 4, 9, WHITE)
    paws.oval(x + 4.5, g - 9, 4, 9, WHITE).oval(x + 4.5, g - 2, 4.6, 2.8, WHITE)
    if lift is None:
        paws.oval(x - 4.5, g - 2, 4.6, 2.8, WHITE)
    raised = None
    if lift is not None:
        raised = part(Pen().curve([(x - 7, g - 17), (x - 14, g - 20), lift], 3.6, 3.2, WHITE).oval(*lift, 4, 3.4, WHITE))
    if hangs:
        points = [(x + 11, g - 4), (x + 25, g - 4), (x + 20 + sway, g + 4), (x + 16 + sway, g + 14)]
    else:
        points = [(x + 11, g - 4), (x + 24, g - 1), (x + 27, g - 10), (x + 21 + sway, g - 17)]
    behind = tail(points)
    return stack(behind, part(body, spots), part(paws, line=SHADE), face, raised)


# --- De profil ---------------------------------------------------------------

def leg(pen, hip, foot, color, width=3):
    hx, hy = hip
    fx, fy = foot
    pen.curve([(hx, hy), ((hx + fx) / 2 + (fx - hx) * .15, (hy + fy) / 2), (fx, fy - 2)], width + .5, width - .4, color)
    pen.oval(fx + 1.2, fy - 2, 3.7, 2.3, color)


def profile(feet, face, lift=0, stretch=0, tilt=0, tail_points=None, crouch=0):
    """`feet` : écart et hauteur des pieds (arrière proche, avant proche, arrière loin, avant loin)."""
    g = GROUND
    y = g - 20 - lift + crouch
    back, front = 24 - stretch, 47 + stretch
    yb, yf = y + tilt, y - tilt

    def foot(x, step):
        return x + step[0], g - step[1]

    far = Pen()
    leg(far, (back + 4, yb + 4), foot(back + 4, feet[2]), DIM)
    leg(far, (front + 3, yf + 4), foot(front + 3, feet[3]), DIM)
    body = Pen().oval(back, yb, 9.5, 9.5, WHITE).oval(front, yf, 9, 9, WHITE)
    body.shape([(back, yb - 9.5), (front, yf - 9), (front, yf + 9), (back, yb + 9.5)], WHITE)
    leg(body, (back - 1, yb + 4), foot(back - 1, feet[0]), WHITE, 3.4)
    leg(body, (front - 1, yf + 4), foot(front - 1, feet[1]), WHITE)
    spots = (Pen().oval(back - 2, yb - 4, 11, 8.5, ORANGE).oval(back - 5, yb + 1, 6, 4, RUST)
             .oval(front - 5, yf - 8, 7, 6.5, DARK).oval((back + front) / 2, max(yb, yf) + 10, 11, 3, SHADE))
    points = tail_points or [(back - 8, yb - 3), (back - 17, yb - 4), (back - 15, yb - 18), (back - 12, yb - 23)]
    return stack(tail(points), part(far), part(body, spots), face)


def walking(step):
    """Six images d'un pas ; les pattes en diagonale avancent ensemble."""
    def swing(phase):
        t = (step / 6 + phase) % 1
        # La moitié du temps au sol, l'autre en l'air.
        return (7 - 28 * t, 0) if t < .5 else (-7 + 28 * (t - .5), 3.5 * math.sin((t - .5) * 2 * math.pi))
    bob = 1 if step % 3 == 1 else 0
    sway = 2 * math.sin(step / 6 * 2 * math.pi)
    g = GROUND
    y = g - 20 - bob
    return profile([swing(0), swing(.5), swing(.5), swing(0)], head(58, g - 34 - bob, turn=3), lift=bob,
                   tail_points=[(16, y - 3), (7, y - 4), (9 + sway, y - 18), (13 + sway, y - 23)])


def running(step):
    g = GROUND
    poses = [
        # Étirée, ramassée, puis entre les deux.
        dict(feet=[(-13, 5), (13, 5), (-10, 7), (10, 7)], stretch=3, lift=6, tilt=0),
        dict(feet=[(-4, 0), (4, 4), (0, 0), (8, 6)], stretch=0, lift=2, tilt=-1),
        dict(feet=[(9, 3), (-8, 0), (12, 5), (-5, 1)], stretch=-3, lift=1, tilt=1),
        dict(feet=[(-8, 0), (6, 6), (-5, 0), (9, 8)], stretch=1, lift=4, tilt=-2),
    ]
    pose = poses[step]
    y = g - 20 - pose['lift']
    back = 24 - pose['stretch']
    return profile(face=head(58 + pose['stretch'], y - 13 + step % 2, turn=4, eyes='wide', ears=2),
                   tail_points=[(back - 8, y - 3), (back - 12, y - 5), (back - 13, y - 12 + step), (12 - 3 * (step % 2) - 7, y - 10 + 2 * (step % 2))], **pose)


def crouching(wiggle):
    g = GROUND
    face = head(59, g - 22, turn=3, eyes='wide', ears=1)
    return profile([(3 + wiggle, 0), (7, 0), (3 + wiggle, 0), (8, 0)], face, crouch=8, tilt=-3,
                   tail_points=[(16, g - 14), (6, g - 11), (5 + 3 * wiggle, g - 18), (3 + 3 * wiggle, g - 22)])


def leaping():
    g = GROUND
    face = head(60, g - 45, turn=3, eyes='wide', ears=2)
    return profile([(-9, 2), (12, 24), (-5, 4), (15, 27)], face, lift=11, stretch=2, tilt=8,
                   tail_points=[(14, g - 22), (5, g - 14), (4, g - 6), (9, g - 1)])


def falling(phase):
    """Elle tombe de face, pattes écartées, queue gonflée."""
    g = GROUND
    x, y = 42, g - 20
    s = 2 if phase else 0
    limbs = Pen()
    for sx, sy in ((-17, -9 - s), (17, -9 + s), (-15, 15 + s), (15, 15 - s)):
        limbs.curve([(x + sx * .4, y + sy * .4), (x + sx * .8, y + sy * .6), (x + sx, y + sy)], 4.2, 3.4, WHITE).oval(x + sx * 1.03, y + sy, 4, 3.6, WHITE)
    body = Pen().oval(x, y, 12, 14, WHITE)
    spots = Pen().oval(x + 11, y + 2, 8, 11, ORANGE).oval(x - 11, y - 1, 6, 9, DARK).oval(x, y + 13, 8, 4, SHADE)
    behind = tail([(x + 4, y + 8), (x + 20, y + 16), (x + 27, y - 2), (x + 23 + s, y - 14)], 4, 4.6, 5)
    return stack(behind, part(limbs), part(body, spots), head(x, y - 16, eyes='wide', mouth='meow', ears=3))


def hanging(swing):
    """Portée par la peau du cou."""
    g = GROUND
    x, y = 42, g - 17
    limbs = (Pen().curve([(x - 7, y - 4), (x - 12, y), (x - 9, y + 7)], 3.6, 3.2, WHITE).oval(x - 9, y + 8, 3.8, 3.2, WHITE)
             .curve([(x + 7, y - 4), (x + 12, y), (x + 9, y + 7)], 3.6, 3.2, WHITE).oval(x + 9, y + 8, 3.8, 3.2, WHITE)
             .curve([(x - 5, y + 12), (x - 8 + swing, y + 18), (x - 7 + 2 * swing, y + 25)], 4, 3.2, WHITE).oval(x - 7 + 2 * swing, y + 26, 4, 3, WHITE)
             .curve([(x + 5, y + 12), (x + 8 + swing, y + 18), (x + 7 + 2 * swing, y + 25)], 4, 3.2, WHITE).oval(x + 7 + 2 * swing, y + 26, 4, 3, WHITE))
    body = Pen().oval(x, y, 10.5, 12, WHITE).oval(x + swing, y + 9, 10, 9, WHITE)
    spots = Pen().oval(x + 11, y + 5, 7, 12, ORANGE).oval(x - 11, y, 5.5, 9, DARK).oval(x, y + 17, 8, 3, SHADE)
    behind = tail([(x + 5, y + 14), (x + 18, y + 14), (x + 19 + 2 * swing, y + 24), (x + 14 + 3 * swing, y + 30)])
    return stack(behind, part(body, spots), part(limbs), head(x, y - 16, eyes='half', mouth='shut', ears=4))


# --- Couchée -----------------------------------------------------------------

def sleeping(breath):
    """En boule, le nez dans la queue."""
    g = GROUND
    x = 42
    body = Pen().oval(x, g - 11 - breath / 2, 23 + breath / 3, 11.5 + breath * .8, WHITE)
    spots = (Pen().oval(x + 13, g - 17 - breath, 13, 11, ORANGE).oval(x + 19, g - 8, 7, 6, RUST).oval(x - 5, g - 23 - breath, 8, 6, DARK)
             .oval(x, g + 1, 20, 3.5, SHADE))
    face = head(x - 11, g - 11, eyes='shut', ears=3)
    curl = tail([(x + 20, g - 6), (x + 14, g + 1), (x + 2, g - 1), (x - 6, g - 3)], 3.2, 2.8, 4)
    return stack(part(body, spots), face, curl)


def lying(sway, eyes='half'):
    """En sphinx, la queue dans le vide."""
    g = GROUND
    body = Pen().oval(30, g - 10, 17, 10, WHITE).oval(47, g - 11, 9, 10, WHITE).oval(30, g - 4, 18, 4.2, WHITE)
    spots = Pen().oval(19, g - 14, 12, 9, ORANGE).oval(15, g - 7, 7, 4, RUST).oval(40, g - 20, 7, 5, DARK).oval(32, g + 1, 18, 3, SHADE)
    paws = Pen().oval(56, g - 3, 7, 3, WHITE).oval(49, g - 2.6, 6, 2.8, WHITE)
    behind = tail([(16, g - 5), (6, g - 4), (8 + sway, g + 5), (10 + sway, g + 14)])
    return stack(behind, part(body, spots), part(paws), head(57, g - 22, eyes=eyes, turn=1))


def playing(reach):
    """Une patte en l'air, vers ce qui bouge au-dessus d'elle."""
    g = GROUND
    lift = (26, g - 40) if reach else (24, g - 27)
    return sitting(head(42, g - 36, eyes='wide', turn=-2, look=-1 if reach else 0, ears=1), sway=0, hangs=False, lift=lift)


def eating(bite):
    """Le museau à la hauteur des croquettes : la gamelle est dessinée devant."""
    g = GROUND
    return profile([(0, 0), (4, 0), (2, 0), (7, 0)], head(61, g - 20 + 2 * bite, turn=2, eyes='shut', mouth='tongue' if bite else 'shut', ears=1), crouch=2, tilt=-3,
                   tail_points=[(16, g - 18), (7, g - 18), (8, g - 32), (14, g - 37)])


def peeking(eyes, look=0):
    """La tête et deux pattes, posées sur un bord."""
    g = GROUND
    paws = part(Pen().oval(28, g - 1, 4.6, 4, WHITE).oval(56, g - 1, 4.6, 4, WHITE))
    face = head(42, g - 9, eyes=eyes, look=look)
    image = stack(face, paws)
    px = image.load()
    for y in range(g + 4, H):
        for x in range(W):
            px[x, y] = T
    return image


def seat(eyes='open', mouth='shut', sway=0, **more):
    options = {key: more.pop(key) for key in ('look', 'turn', 'ears') if key in more}
    return sitting(head(42, GROUND - 36, eyes=eyes, mouth=mouth, **options), sway=sway, **more)


def poses():
    g = GROUND
    yield 'sit0', seat(sway=-1)
    yield 'sit1', seat(sway=1)
    yield 'sit2', seat(sway=3)
    yield 'sit3', seat(sway=1)
    yield 'blink', seat(eyes='shut', sway=1)
    yield 'left', seat(look=-1, turn=-2, sway=1)
    yield 'right', seat(look=1, turn=2, sway=1)
    yield 'meow', seat(eyes='happy', mouth='meow', sway=1)
    yield 'purr0', seat(eyes='happy', sway=0)
    yield 'purr1', stack(shift(seat(eyes='happy', sway=2), 0, 0))
    yield 'wash0', sitting(head(42, g - 35, eyes='shut', mouth='tongue', turn=-2), sway=1, lift=(33, g - 26))
    yield 'wash1', sitting(head(42, g - 34, eyes='shut', mouth='tongue', turn=-3, ears=1), sway=1, lift=(32, g - 30))
    for step in range(6):
        yield f'walk{step}', walking(step)
    for step in range(4):
        yield f'run{step}', running(step)
    yield 'crouch0', crouching(0)
    yield 'crouch1', crouching(1)
    yield 'leap', leaping()
    yield 'fall0', falling(0)
    yield 'fall1', falling(1)
    yield 'land', sitting(head(42, g - 27, eyes='shut', ears=3), sway=2, hangs=False, squash=5)
    yield 'hang0', hanging(-1)
    yield 'hang1', hanging(1)
    yield 'sleep0', sleeping(0)
    yield 'sleep1', sleeping(1)
    yield 'sleep2', sleeping(2)
    yield 'lie0', lying(-1)
    yield 'lie1', lying(2)
    yield 'lie2', lying(1, eyes='shut')
    yield 'play0', playing(0)
    yield 'play1', playing(1)
    yield 'eat0', eating(0)
    yield 'eat1', eating(1)
    yield 'peek0', peeking('open')
    yield 'peek1', peeking('open', look=-1)
    yield 'peek2', peeking('open', look=1)
    yield 'peek3', peeking('shut')


def sheet():
    drawn = list(poses())
    rows = math.ceil(len(drawn) / COLUMNS)
    image = Image.new('RGBA', (W * COLUMNS, H * rows), T)
    for index, (_, one) in enumerate(drawn):
        image.paste(one, (index % COLUMNS * W, index // COLUMNS * H))
    return image, [name for name, _ in drawn]


if __name__ == '__main__':
    image, names = sheet()
    if len(sys.argv) > 1:
        big = image.resize((image.width * 3, image.height * 3), Image.NEAREST)
        back = Image.new('RGBA', big.size, (90, 140, 200, 255))
        for row in range(image.height // H):
            ImageDraw.Draw(back).rectangle([0, (row * H + GROUND) * 3, big.width, (row * H + GROUND) * 3 + 2], fill=(30, 60, 120, 255))
        back.alpha_composite(big)
        back.convert('RGB').save(sys.argv[1])
    else:
        image.quantize(64, method=Image.Quantize.FASTOCTREE).save(OUTPUT / 'pixel.png', optimize=True)
    print(len(names), 'poses :', ' '.join(names))
