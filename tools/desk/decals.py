"""Marquages redessines d'apres photos : aucune image reprise. L = encre, RGBA = autocollant."""
import os; os.makedirs(os.path.join(os.path.dirname(os.path.abspath(__file__)), '.work', 'tex'), exist_ok=True); os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), '.work'))
import math, random, numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter
F = 'C:/Windows/Fonts/'
f = lambda n, s: ImageFont.truetype(F + n, s)
def mask(name, w, h, draw, ss=2):
    im = Image.new('L', (w * ss, h * ss), 0); draw(ImageDraw.Draw(im), ss, im); im.resize((w, h), Image.LANCZOS).save(f'tex/{name}.png')
def word(d, x, y, text, font, size, gap=0, fill=255, anchor='ls', stretch=None):
    ft = f(font, size)
    for c in text: d.text((x, y), c, fill, font=ft, anchor='ls'); x += ft.getlength(c) + gap
    return x
def squeezed(im, box, text, font, size, k, gap=0):
    """Texte etroit : on le dessine large, puis on le resserre."""
    t = Image.new('L', (int(size * len(text) * 1.2), int(size * 1.4)), 0); e = word(ImageDraw.Draw(t), 4, size, text, font, size, gap); t = t.crop((0, 0, int(e) + 6, t.height)); t = t.resize((max(1, int(t.width * k)), t.height), Image.LANCZOS); im.paste(255, box, t); return t.width
# --- Samsung : A sans barre
def samsung(d, s, im):
    x = 10 * s
    for c in 'SΛMSUNG':
        if c == 'Λ':
            w = 88 * s; d.polygon([(x, 130 * s), (x + 33 * s, 26 * s), (x + 55 * s, 26 * s), (x + w, 130 * s), (x + 62 * s, 130 * s), (x + 44 * s, 62 * s), (x + 26 * s, 130 * s)], fill=255); x += w + 12 * s
        else: d.text((x, 130 * s), c, 255, font=f('arialbd.ttf', 146 * s), anchor='ls', stroke_width=2 * s, stroke_fill=255); x += f('arialbd.ttf', 146 * s).getlength(c) + 16 * s
mask('samsung', 900, 160, samsung)
def sync(d, s, im): w = squeezed(im, (4 * s, 0), 'SyncMaster', 'arialbi.ttf' if False else 'arialbd.ttf', 100 * s, .80); w2 = squeezed(im, (w + 34 * s, 0), '959', 'arialbd.ttf', 100 * s, .84); squeezed(im, (w + w2 + 40 * s, 38 * s), 'NF', 'arialbd.ttf', 62 * s, .9)
mask('syncmaster', 760, 140, sync)
# --- pastilles du Samsung
def tco():
    n = 1200; im = Image.new('RGBA', (n, n), (0, 0, 0, 0)); d = ImageDraw.Draw(im); R = 500
    yy, xx = np.mgrid[:n, :n]; h = np.hypot; m = ((h(xx - 600, yy - 600 - 380) < 700) & (h(xx - 600, yy - 600 + 380) < 700)) | (h(xx - 600, yy - 600) < 490); im.paste((168, 40, 48, 255), (0, 0), Image.fromarray((m * 255).astype('uint8')))
    for r, col in ((455, (238, 232, 226)), (440, (168, 40, 48)), (300, (240, 236, 230))): d.ellipse([600 - r, 600 - r, 600 + r, 600 + r], fill=(*col, 255))
    txt = 'ERGONOMIE · ECOLOGIE · EMISSIONS · ENERGIE · '
    for i, ch in enumerate(txt):
        t = Image.new('RGBA', (120, 120), (0, 0, 0, 0)); ImageDraw.Draw(t).text((60, 60), ch, (245, 240, 235, 255), font=f('arialbd.ttf', 84), anchor='mm'); an = i / len(txt) * 360; t = t.rotate(-an, resample=Image.BICUBIC); q = math.radians(an - 90); im.alpha_composite(t, (int(600 + 370 * math.cos(q) - 60), int(600 + 370 * math.sin(q) - 60)))
    d.rectangle([370, 430, 830, 600], fill=(42, 66, 130, 255)); d.text((600, 514), 'TCO', (245, 245, 245), font=f('ariblk.ttf', 170), anchor='mm'); d.text((600, 700), "99", (42, 66, 130), font=f('ariblk.ttf', 190), anchor='mm')
    im.resize((600, 600), Image.LANCZOS).save('tex/tco.png')
tco()
def zone():
    n = 1200; im = Image.new('RGBA', (n, n), (0, 0, 0, 0)); d = ImageDraw.Draw(im); d.ellipse([20, 20, 1180, 1180], fill=(225, 226, 222, 150), outline=(200, 200, 196, 255), width=8)
    d.polygon([(330, 420), (560, 330), (560, 700), (330, 760)], fill=(38, 110, 196, 255)); d.polygon([(560, 330), (560, 420), (780, 330), (780, 700), (870, 740), (870, 210)], fill=(214, 74, 40, 255)); d.polygon([(330, 760), (560, 700), (800, 790), (520, 860)], fill=(28, 70, 140, 255)); d.polygon([(590, 440), (700, 400), (700, 690), (590, 690)], fill=(240, 240, 236, 255))
    d.text((600, 930), 'HighlightZone', (30, 30, 34), font=f('arialbi.ttf', 104), anchor='mm'); im.resize((600, 600), Image.LANCZOS).save('tex/zone.png')
zone()
# --- graveur
def plextor(d, s, im):
    c = (74 * s, 76 * s)
    for k, r in enumerate((60, 47, 34, 21)): d.arc([c[0] - r * s + k * 5 * s, c[1] - r * s, c[0] + r * s + k * 5 * s, c[1] + r * s], 165, 450, fill=255, width=7 * s)
    d.line([(16 * s, 58 * s), (16 * s, 138 * s), (74 * s, 138 * s)], fill=255, width=7 * s); d.line([(30 * s, 66 * s), (30 * s, 124 * s), (64 * s, 124 * s)], fill=255, width=6 * s)
    e = word(d, 152 * s, 138 * s, 'P', 'timesbd.ttf', 128 * s); word(d, e + 1 * s, 138 * s, 'LEXTOR', 'timesbd.ttf', 96 * s, 2 * s)
mask('plextor', 700, 160, plextor)
mask('px716', 420, 110, lambda d, s, im: d.text((8 * s, 88 * s), 'PX-716A', 255, font=f('segoeui.ttf', 92 * s), anchor='ls'))
def logos(d, s, im):
    # RW DVD+R DL, DVD, Compact Disc
    d.rounded_rectangle([22 * s, 14 * s, 214 * s, 126 * s], 26 * s, outline=255, width=6 * s); d.rounded_rectangle([8 * s, 30 * s, 196 * s, 142 * s], 26 * s, fill=255); d.text((102 * s, 86 * s), 'RW', 0, font=f('ariblk.ttf', 84 * s), anchor='mm'); d.text((108 * s, 168 * s), 'DVD+R DL', 255, font=f('arialbd.ttf', 34 * s), anchor='mm')
    w = squeezed(im, (268 * s, 14 * s), 'DVD', 'ariblk.ttf', 98 * s, .96, -8 * s); d.ellipse([268 * s, 106 * s, 494 * s, 140 * s], fill=255); d.ellipse([352 * s, 116 * s, 410 * s, 130 * s], fill=0); d.text((381 * s, 168 * s), 'R / RW', 255, font=f('arialbd.ttf', 34 * s), anchor='mm')
    d.text((668 * s, 24 * s), 'COMPACT', 255, font=f('arialbd.ttf', 34 * s), anchor='mm')
    for x, c in ((556, 'd'), (628, 'i'), (662, 's'), (720, 'c')): d.text((x * s, 132 * s), c, 255, font=f('ariblk.ttf', 118 * s), anchor='ls')
    d.rounded_rectangle([552 * s, 144 * s, 786 * s, 182 * s], 6 * s, outline=255, width=4 * s); d.text((669 * s, 163 * s), 'ReWritable', 255, font=f('arialbd.ttf', 32 * s), anchor='mm')
mask('logos', 810, 190, logos)
# --- boitier
mask('coolermaster', 860, 120, lambda d, s, im: (word(d, 6 * s, 88 * s, 'Cooler Master', 'segoeuib.ttf', 100 * s, 2 * s), d.text((716 * s, 46 * s), 'TM', 255, font=f('segoeui.ttf', 30 * s), anchor='ls')))
def buttons(d, s, im):   # 90 x 34 mm, 12 px/mm
    t = f('arial.ttf', 22 * s)
    for x, w in ((445, 'RESET'), (640, 'POWER')): d.text((x * s, 262 * s if w == 'RESET' else 262 * s), w, 255, font=t, anchor='mm')
    d.arc([148 * s, 238 * s, 176 * s, 266 * s], 300, 600, fill=255, width=4 * s); d.line([(162 * s, 234 * s), (162 * s, 250 * s)], fill=255, width=4 * s); d.ellipse([314 * s, 236 * s, 336 * s, 246 * s], outline=255, width=3 * s); d.arc([314 * s, 252 * s, 336 * s, 262 * s], 0, 180, fill=255, width=3 * s); d.line([(314 * s, 241 * s), (314 * s, 257 * s)], fill=255, width=3 * s); d.line([(335 * s, 241 * s), (335 * s, 257 * s)], fill=255, width=3 * s)
mask('boutons', 1080, 408, buttons)
mask('prises', 1152, 264, lambda d, s, im: [d.text((x * s, 226 * s), w, 255, font=f('arial.ttf', 22 * s), anchor='mm') for x, w in ((215, '1'), (320, 'USB 2.0'), (425, '2'), (610, 'MIC'), (765, 'HEADSET'), (955, 'IEEE 1394'))])
# --- Logitech : l'oeil et ses rayons
def logi(d, s, im, x=0, y=0, k=1.):
    P = lambda a, b: ((x + a * k) * s, (y + b * k) * s)
    big = Image.new('L', im.size, 0); e = ImageDraw.Draw(big); e.ellipse([*P(10, 10), *P(150, 170)], fill=255); e.ellipse([*P(58, -14), *P(190, 124)], fill=0); im.paste(255, (0, 0), big)
    d.ellipse([*P(84, 62), *P(136, 114)], fill=255); d.ellipse([*P(98, 76), *P(122, 100)], fill=0)
    for a, r0, r1, w in ((-78, 44, 84, 15), (-38, 44, 80, 15), (0, 44, 78, 15), (38, 44, 74, 15)):
        q = math.radians(a); d.line([P(110 + r0 * math.cos(q), 88 + r0 * math.sin(q)), P(110 + r1 * math.cos(q), 88 + r1 * math.sin(q))], fill=255, width=int(w * k * s))
mask('logitech', 460, 330, lambda d, s, im: (logi(d, s, im, 120, 6, 1.06), d.text((230 * s, 304 * s), 'Logitech', 255, font=f('segoeui.ttf', 104 * s), anchor='ms')))
mask('logitech_oeil', 220, 190, lambda d, s, im: logi(d, s, im, 6, 4, 1.02))
# --- CD-R : la face imprimee, 120 mm = 2400 px
def cdr(d, s, im):
    n = 2400 * s; k = 20 * s; C = 60 * k
    e = lambda r: [C - r * k, C - r * k, C + r * k, C + r * k]
    # filet noir : horizontal, puis il contourne le moyeu
    for off, w in ((0, 9), ): d.line([(4 * k, 41 * k), (38 * k, 41 * k), (45 * k, 36.5 * k), (75 * k, 36.5 * k), (82 * k, 41 * k), (116 * k, 41 * k)], fill=255, width=w * s, joint='curve')
    d.rectangle([35.5 * k, 21.5 * k, 44.5 * k, 30.5 * k], fill=255); d.polygon([(37 * k, 23 * k), (39 * k, 23 * k), (41 * k, 27.5 * k), (44.5 * k, 21.5 * k), (45.5 * k, 21.5 * k), (41.5 * k, 30.5 * k), (40 * k, 30.5 * k)], fill=0)
    d.text((47 * k, 30.4 * k), 'Verbatim', 255, font=f('palab.ttf', int(12.0 * k)), anchor='ls', stroke_width=int(.22 * k), stroke_fill=255); d.text((15 * k, 57.5 * k), 'CD-R', 255, font=f('verdanab.ttf', int(5.4 * k)), anchor='lm')
    d.text((17 * k, 63 * k), 'COMPACT', 255, font=f('arialbd.ttf', int(1.6 * k)), anchor='lm'); d.text((17 * k, 67.4 * k), 'disc', 255, font=f('ariblk.ttf', int(5 * k)), anchor='ls')
    for j, (a, b) in enumerate((('700', 'MB'), ('52x', 'speed'), ('80', 'min'))):
        y = (49 + j * 8.2) * k; d.rounded_rectangle([88 * k, y, 107 * k, y + 7 * k], 1.2 * k, outline=255, width=7 * s); d.text((90 * k, y + 5.6 * k), a, 255, font=f('verdanab.ttf', int(5 * k)), anchor='ls'); d.text((101 * k, y + 5.4 * k), b, 255, font=f('verdana.ttf', int(2 * k)), anchor='ls')
    for y in (81, 87.5, 94, 100.5):
        h = math.sqrt(max(0, 56 ** 2 - (y - 60) ** 2)); d.line([((60 - h) * k, y * k), ((60 + h) * k, y * k)], fill=150, width=5 * s)
    clip = Image.new('L', im.size, 0); q = ImageDraw.Draw(clip); q.ellipse(e(58.2), fill=255); q.ellipse(e(22.6), fill=0); im.paste(0, (0, 0), Image.eval(clip, lambda v: 255 - v))
mask('cd_face', 2400, 2400, cdr, 1)
def hand(d, s, im):
    t = Image.new('L', im.size, 0); e = ImageDraw.Draw(t); x = 400
    random.seed(2)
    for c in "Pour l'ordinateur":
        ft = f('Inkfree.ttf', random.randint(232, 250)); e.text((x, 1868 + random.randint(-7, 7)), c, 255, font=ft, anchor='ls', stroke_width=8, stroke_fill=255); x += ft.getlength(c) * 1.0 + 3
    im.paste(255, (0, 0), t.rotate(1.5, resample=Image.BICUBIC, center=(1200, 1200)))
mask('cd_main', 2400, 2400, hand, 1)
# --- manchon de la boite de 50 : bleu nuit, vague cyan
def sleeve():
    W, H = 6000, 900; rng = np.random.default_rng(4); x = np.linspace(0, 2, W)[None]; y = np.linspace(0, 1, H)[:, None]; from scipy.ndimage import gaussian_filter
    u = x % 1; hump = lambda c, w: 1 / (1 + np.exp((np.abs(u - c) - w) * 60))
    top = .36 - .10 * hump(.42, .22) * -1; bot = .84 - .10 * hump(.52, .10)
    mid = (y > top) & (y < bot); n = gaussian_filter(rng.standard_normal((H, W)), (26, 170), mode='wrap'); n = (n - n.min()) / np.ptp(n); streak = np.exp(-((n - .52) / .035) ** 2)
    navy = np.array([14, 34, 104.]); cy = np.stack([np.interp(n, [0, 1], [0, 60]), np.interp(n, [0, 1], [120, 205]), np.interp(n, [0, 1], [178, 232])], -1) + streak[..., None] * np.array([120, 70, 40.])
    im = np.where(mid[..., None], cy, navy * (1.12 - .25 * y)[..., None]); edge = (np.abs(y - top) < .012) | (np.abs(y - bot) < .012); im[edge] = (150, 190, 226); im = Image.fromarray(im.clip(0, 255).astype('uint8')).resize((W, H)); d = ImageDraw.Draw(im); w = (246, 248, 250)
    for k in (0, 3000):
        d.rectangle([k + 830, 56, k + 990, 216], fill=(208, 36, 42)); d.polygon([(k + 850, 80), (k + 890, 80), (k + 922, 160), (k + 985, 56), (k + 1010, 56), (k + 936, 216), (k + 906, 216)], fill=w); d.text((k + 1030, 214), 'Verbatim', w, font=f('palab.ttf', 226), anchor='ls')
        d.text((k + 1230, 590), 'CD-R', w, font=f('verdanab.ttf', 212), anchor='ms', stroke_width=5, stroke_fill=w); d.text((k + 1230, 680), 'Extra Protection', w, font=f('verdanab.ttf', 72), anchor='ms'); d.text((k + 1530, 862), '50', w, font=f('verdanab.ttf', 128), anchor='rs'); d.text((k + 1545, 810), 'pack', w, font=f('verdanab.ttf', 46), anchor='ls'); d.text((k + 1545, 858), 'unités', w, font=f('verdanab.ttf', 46), anchor='ls')
        for j, (a, b) in enumerate((('700', 'Mo'), ('52x', 'vitesse'), ('80', 'min'))): yy = 372 + j * 116; d.rounded_rectangle([k + 1980, yy, k + 2350, yy + 100], 18, outline=w, width=7); d.text((k + 2010, yy + 80), a, w, font=f('verdanab.ttf', 80), anchor='ls'); d.text((k + 2216, yy + 78), b, w, font=f('verdanab.ttf', 28), anchor='ls')
        d.rounded_rectangle([k + 320, 640, k + 600, 740], 14, outline=w, width=6); d.text((k + 460, 690), 'DATA · 700 Mo', w, font=f('verdanab.ttf', 32), anchor='mm')
    im.save('tex/manchon.png')
sleeve()
