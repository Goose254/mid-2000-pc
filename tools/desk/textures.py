"""Textures dessinees : hetre stratifie, toile de verre peinte, legendes AZERTY, papiers ecrits a la main."""
import os; os.makedirs(os.path.join(os.path.dirname(os.path.abspath(__file__)), '.work', 'tex'), exist_ok=True); os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), '.work'))
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter
from scipy.ndimage import gaussian_filter
rng = np.random.default_rng(7)
F = 'C:/Windows/Fonts/'

def smooth(shape, sigma):
    n = gaussian_filter(rng.standard_normal(shape), sigma, mode='wrap')
    return (n - n.min()) / (n.max() - n.min())

# --- hetre : 1,6 m x 0,8 m
W, H = 5120, 2560
bands = smooth((H, W), (22, 900)) * .55 + smooth((H, W), (5, 500)) * .28 + smooth((H, W), (90, 1400)) * .5
bands = (bands - bands.min()) / (bands.max() - bands.min())
fibre = smooth((H, W), (.7, 26))
light, dark = np.array([214, 172, 122.]), np.array([186, 138, 90.])
img = light * (1 - bands[..., None]) + dark * bands[..., None]
img += (fibre[..., None] - .5) * 26
fleck = Image.new('L', (W, H), 0); d = ImageDraw.Draw(fleck)
for _ in range(52000):
    x, y = rng.integers(0, W), rng.integers(0, H)
    l = rng.gamma(4, 3.4); t = rng.uniform(.5, 1.5)
    d.ellipse([x - l, y - t, x + l, y + t], fill=int(rng.integers(60, 190)))
fl = np.asarray(fleck.filter(ImageFilter.GaussianBlur(.7)), float)[..., None] / 255
img = img * (1 - fl * .34) + np.array([128, 80, 46.]) * fl * .34
Image.fromarray(img.clip(0, 255).astype('uint8')).save('tex/hetre.png')
Image.fromarray((255 * (fibre * .5 + (1 - fl[..., 0]) * .5)).clip(0, 255).astype('uint8')).save('tex/hetre_h.png')

# --- toile de verre : maille tissee, sous deux couches de peinture ; 0,30 m
N, k = 2048, 75
u, v = np.meshgrid(np.arange(N) / N * k, np.arange(N) / N * k)
warp = smooth((N, N), 9) * .5
cx, cy = np.floor(u), np.floor(v)
over = ((cx + cy) % 2 == 0)
bx, by = np.sin(np.pi * ((u + warp * .25) % 1)), np.sin(np.pi * ((v + warp * .25) % 1))
h = np.where(over, by ** .7 * (.55 + .45 * bx), bx ** .7 * (.55 + .45 * by))
thick = rng.uniform(.72, 1, (k, k))
h = h * thick[(cy % k).astype(int), (cx % k).astype(int)]
h = gaussian_filter(h, 4.2, mode='wrap') + smooth((N, N), 3) * .10 + smooth((N, N), 60) * .15
h = (h - h.min()) / (h.max() - h.min())
Image.fromarray((h * 65535).astype('uint16')).save('tex/toile.png')

# --- legendes du clavier : 23 x 6,5 unites
U = 178
kb = Image.new('L', (int(23 * U), int(6.6 * U)), 0); d = ImageDraw.Draw(kb)
big, mid, small, tiny = (ImageFont.truetype(F + 'arial.ttf', s) for s in (52, 40, 29, 25))
keys = []
def key(x, y, w=1, tl='', bl='', br='', word='', h=1, kind=''):
    keys.append((x, y, w, h, kind))
    X, Y = (x + .235) * U, (y + .15) * U
    if word:
        for i, line in enumerate(word.split('\n')): d.text((X, Y + 4 + i * 27), line, 255, font=tiny)
    elif bl == '' and br == '':
        d.text((X, Y - 6), tl, 255, font=big)
    else:
        d.text((X, Y - 2), tl, 255, font=mid); d.text((X, Y + 52), bl, 255, font=mid); d.text((X + 58, Y + 56), br, 255, font=small)
key(0, 0, word='Echap')
for i in range(12): key(2 + i + (i // 4) * .5, 0, word=f'F{i + 1}')
for i, n in enumerate(('Impr\nécran', 'Arrêt\ndéfil', 'Pause\nAttn')): key(15.25 + i, 0, word=n)
R = 1.35
for i, (a, b, c) in enumerate([('²', '', ''), ('1', '&', ''), ('2', 'é', '~'), ('3', '"', '#'), ('4', "'", '{'), ('5', '(', '['), ('6', '-', '|'), ('7', 'è', '`'), ('8', '_', '\\'), ('9', 'ç', '^'), ('0', 'à', '@'), ('°', ')', ']'), ('+', '=', '}')]): key(i, R, 1, a, b or ' ', c)
key(13, R, 2, word='←')
key(0, R + 1, 1.5, word='Tab')
for i, c in enumerate('AZERTYUIOP'): key(1.5 + i, R + 1, 1, c, '', '€' if c == 'E' else '')
key(11.5, R + 1, 1, '¨', '^'); key(12.5, R + 1, 1, '£', '$', '¤')
key(13.5, R + 1, 1.5, word='Entrée', kind='enter')
key(0, R + 2, 1.75, word='Verr\nMaj')
for i, c in enumerate('QSDFGHJKLM'): key(1.75 + i, R + 2, 1, c)
key(11.75, R + 2, 1, '%', 'ù'); key(12.75, R + 2, 1, 'µ', '*')
key(0, R + 3, 1.25, word='Maj'); key(1.25, R + 3, 1, '>', '<')
for i, c in enumerate('WXCVBN'): key(2.25 + i, R + 3, 1, c)
for i, (a, b) in enumerate([('?', ','), ('.', ';'), ('/', ':'), ('§', '!')]): key(8.25 + i, R + 3, 1, a, b)
key(12.25, R + 3, 2.75, word='Maj')
x = 0
for w, n in ((1.25, 'Ctrl'), (1.25, ''), (1.25, 'Alt'), (6.25, ''), (1.25, 'Alt Gr'), (1.25, ''), (1.25, 'Menu'), (1.25, 'Ctrl')): key(x, R + 4, w, word=n or ' '); x += w
for i, n in enumerate(('Inser', '↖', 'Page\npréc', 'Suppr', 'Fin', 'Page\nsuiv')): key(15.25 + i % 3, R + i // 3, word=n.replace('↖', 'Orig'))
for x, y, c in ((16.25, 3, '↑'), (15.25, 4, '←'), (16.25, 4, '↓'), (17.25, 4, '→')): key(x, R + y, word=c)
for i, n in enumerate(('Verr\nnum', '/', '*', '-')): key(18.5 + i, R, **({'word': n} if i == 0 else {'tl': n}))
for r, row in enumerate(('789', '456', '123')):
    for i, c in enumerate(row): key(18.5 + i, R + 1 + r, 1, c)
key(18.5, R + 4, 2, '0'); key(20.5, R + 4, 1, '.'); key(21.5, R + 1, 1, '+', h=2); key(21.5, R + 3, 1, word='Entr', h=2)
kb.save('tex/clavier.png')
import json; json.dump({'keys': keys, 'w': 23, 'h': 6.6}, open('tex/clavier.json', 'w'))

# --- papiers
def paper(name, size, ground, lines, font, ink, angle=0, extra=None):
    im = Image.new('RGB', size, ground); d = ImageDraw.Draw(im)
    if extra: extra(d)
    for (x, y, text, s) in lines: d.text((x, y), text, ink, font=ImageFont.truetype(F + font, s))
    im.rotate(angle, fillcolor=ground, resample=Image.BICUBIC).save(f'tex/{name}.png')
paper('postit', (900, 900), (247, 226, 92), [(90, 150, 'Suppr = BIOS', 118), (90, 340, 'F12 = CD', 118), (90, 540, 'F8 = sans échec', 100)], 'Inkfree.ttf', (28, 42, 120), 1.5)
def rules(d):
    d.rectangle([0, 0, 1000, 120], fill=(196, 52, 44))
    for y in range(230, 640, 100): d.line([40, y, 960, y], fill=(150, 170, 200), width=3)
paper('disquette', (1000, 700), (244, 243, 236), [(70, 126, 'démarrage MS-DOS', 96), (70, 330, 'ne pas effacer !!', 84)], 'Inkfree.ttf', (22, 24, 30), 0, rules)
cd = Image.new('L', (2048, 2048), 0); d = ImageDraw.Draw(cd)
f = ImageFont.truetype(F + 'Inkfree.ttf', 210); d.text((560, 330), 'été 2005', 255, font=f)
f = ImageFont.truetype(F + 'Inkfree.ttf', 130); d.text((640, 1430), 'photos + film', 255, font=f)
cd.rotate(-9, resample=Image.BICUBIC).save('tex/cd.png')
