"""Imprimes de l'integration : les autres CD, l'autocollant du chat, le mot de Mamie Josette."""
import os; os.makedirs(os.path.join(os.path.dirname(os.path.abspath(__file__)), '.work', 'tex'), exist_ok=True); os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), '.work'))
import math, random
from PIL import Image, ImageDraw, ImageFont, ImageFilter
F = 'C:/Windows/Fonts/'; f = lambda n, s: ImageFont.truetype(F + n, int(s)); N = 2400; K = N / 120; SS = 2
def ring(im):
    m = Image.new('L', im.size, 0); d = ImageDraw.Draw(m); c = im.width / 2; k = K * SS
    d.ellipse([c - 58.2 * k, c - 58.2 * k, c + 58.2 * k, c + 58.2 * k], fill=255); d.ellipse([c - 22.8 * k, c - 22.8 * k, c + 22.8 * k, c + 22.8 * k], fill=0); return m
def save(im, name):
    if im.mode == 'RGBA': from PIL import ImageChops; im.putalpha(ImageChops.multiply(im.getchannel('A'), ring(im)))
    im.resize((N, N), Image.LANCZOS).save(f'tex/{name}.png')
k = K * SS; X = lambda v: v * k
def bez(p, n=30):
    (a, b, c, d) = p; return [tuple((1 - t) ** 3 * a[i] + 3 * (1 - t) ** 2 * t * b[i] + 3 * (1 - t) * t * t * c[i] + t ** 3 * d[i] for i in (0, 1)) for t in [j / n for j in range(n + 1)]]
def flag(d, x, y, s):
    """Quatre pans qui ondulent."""
    for (u, v), c in (((0, 0), (236, 92, 38)), ((1, 0), (122, 184, 46)), ((0, 1), (42, 116, 214)), ((1, 1), (250, 190, 30))):
        w, h, g = .47, .43, .06; x0, y0 = u * (w + g) - v * .10, v * (h + g) + (0 if u == 0 else .02); wave = .075 * (1 if u == 0 else -1)
        top = bez(((x0, y0), (x0 + w * .33, y0 - wave), (x0 + w * .66, y0 - wave), (x0 + w, y0 - .0))); bot = [(px - .08, py + h) for px, py in top][::-1]
        d.polygon([(X(x + px * s), X(y + py * s)) for px, py in top + bot], fill=(*c, 255))
# --- CD de Windows : encre sur un disque holographique
im = Image.new('RGBA', (N * SS, N * SS), (0, 0, 0, 0)); d = ImageDraw.Draw(im); ink = (16, 17, 22, 255)
flag(d, 24.5, 17.5, 15); d.text((X(43.6), X(20.5)), 'Microsoft', ink, font=f('arialbd.ttf', X(4.0)), anchor='ls'); d.text((X(43), X(31.5)), 'Windows', ink, font=f('trebucbd.ttf', X(11)), anchor='ls')
wl = f('trebucbd.ttf', X(11)).getlength('Windows') / k; d.text((X(43.6 + wl), X(26.6)), 'xp', (228, 92, 24, 255), font=f('trebucbd.ttf', X(7)), anchor='ls')
d.text((X(60), X(92)), 'Professionnel', ink, font=f('trebucbd.ttf', X(6.2)), anchor='ms')
for j, t in enumerate(('Comprend le Service Pack 3', 'Ne prêtez pas ce CD et ne le copiez pas.')): d.text((X(60), X(98.5 + j * 4)), t, ink, font=f('arial.ttf', X(2.6)), anchor='ms')
d.text((X(60), X(110)), '© Microsoft Corporation', ink, font=f('arial.ttf', X(1.8)), anchor='ms'); save(im, 'cd_windows')
# --- CD de pilotes : imprime en plein
im = Image.new('RGBA', (N * SS, N * SS), (236, 238, 240, 255)); d = ImageDraw.Draw(im)
d.rectangle([0, 0, X(120), X(46)], fill=(18, 62, 128, 255)); d.rectangle([0, X(46), X(120), X(48.2)], fill=(236, 146, 24, 255))
for i in range(-20, 60): d.line([(X(i * 4), X(0)), (X(i * 4 + 26), X(46))], fill=(30, 78, 150, 255), width=int(X(.35)))
d.text((X(60), X(23)), 'Pilotes et utilitaires', (255, 255, 255, 255), font=f('verdanab.ttf', X(5.9)), anchor='ms'); d.text((X(60), X(31)), 'Carte mère · Son · Réseau · Vidéo', (208, 222, 240, 255), font=f('verdana.ttf', X(3.0)), anchor='ms')
d.text((X(60), X(94)), 'A8N-SLI Premium', (20, 26, 36, 255), font=f('verdanab.ttf', X(4.8)), anchor='ms'); d.text((X(60), X(100.5)), 'Windows 2000 / XP', (60, 66, 76, 255), font=f('verdana.ttf', X(2.9)), anchor='ms')
d.text((X(60), X(108)), 'Rev. 482.03   06/2005', (90, 96, 106, 255), font=f('verdana.ttf', X(2.1)), anchor='ms'); save(im, 'cd_pilotes')
# --- CD-RW : la face des CD-R, un autre nom
src = Image.open('tex/cd_face.png').convert('L').transpose(Image.FLIP_TOP_BOTTOM) if False else Image.open('tex/cd_face.png').convert('L'); d = ImageDraw.Draw(src)
d.rectangle([14 * K, 54.2 * K, 34.5 * K, 60.6 * K], fill=0); d.text((12.5 * K, 57.5 * K), 'CD-RW', 255, font=f('verdanab.ttf', 5.0 * K), anchor='lm')
d.rectangle([88.8 * K, 57.9 * K, 106.6 * K, 63.4 * K], fill=0); d.text((90 * K, 49 * K + 8.2 * K + 5.6 * K), '4x-12x', 255, font=f('verdanab.ttf', 4.0 * K), anchor='ls'); src.save('tex/cd_rw.png')
# --- le chat, colle sur la facade
n = 1200; im = Image.new('RGBA', (n, n), (0, 0, 0, 0)); d = ImageDraw.Draw(im); c = n / 2; d.ellipse([10, 10, n - 10, n - 10], fill=(250, 249, 246, 255)); d.ellipse([44, 44, n - 44, n - 44], outline=(214, 70, 58, 255), width=36)
g = (52, 50, 52, 255); d.polygon([(330, 500), (318, 232), (520, 380)], fill=g); d.polygon([(870, 500), (882, 232), (680, 380)], fill=g); d.ellipse([300, 330, 900, 880], fill=g); d.polygon([(365, 420), (358, 300), (452, 372)], fill=(224, 150, 150, 255)); d.polygon([(835, 420), (842, 300), (748, 372)], fill=(224, 150, 150, 255))
for x in (470, 730): d.ellipse([x - 62, 520, x + 62, 660], fill=(150, 200, 70, 255)); d.ellipse([x - 20, 530, x + 20, 650], fill=(14, 14, 14, 255)); d.ellipse([x - 4, 546, x + 24, 574], fill=(255, 255, 255, 255))
d.ellipse([500, 660, 700, 810], fill=(238, 236, 232, 255)); d.polygon([(560, 690), (640, 690), (600, 732)], fill=(226, 120, 120, 255)); d.arc([528, 700, 602, 776], 10, 160, fill=g, width=10); d.arc([598, 700, 672, 776], 20, 170, fill=g, width=10)
for s in (-1, 1):
    for q in (-26, 6, 38): d.line([(c + s * 80, 740 + q * .4), (c + s * 260, 716 + q * 1.5)], fill=(210, 208, 204, 255), width=7)
im.save('tex/minou.png')
# --- son mot, au stylo
im = Image.new('RGB', (900, 900), (247, 230, 130)); d = ImageDraw.Draw(im); y = 160
for t, s in (('En panne.', 150), ('Merci', 142), ('mon grand !', 142), ('Mamie', 150)): d.text((450 if t != 'Mamie' else 610, y), t, (34, 46, 122), font=f('Inkfree.ttf', s), anchor='mm', stroke_width=5, stroke_fill=(34, 46, 122)); y += 190
im.rotate(-2, fillcolor=(247, 230, 130), resample=Image.BICUBIC).save('tex/mot_mamie.png')
# --- marquages de son lecteur
im = Image.new('L', (1400, 200), 0); d = ImageDraw.Draw(im); d.text((20, 150), 'compact', 255, font=f('arialbd.ttf', 60), anchor='ls'); d.text((20, 100), 'disc', 255, font=f('ariblk.ttf', 78), anchor='ls'); d.text((1380, 128), '52X MAX', 255, font=f('arialbi.ttf', 92), anchor='rs'); im.save('tex/cd52.png')
# ce que montre l'ecran : rien, ou le curseur du BIOS
im = Image.new('RGB', (1024, 768)); im.save('tex/noir.png'); im.paste((9, 10, 12), (0, 0, 1024, 768)); im.paste((190, 190, 190), (18, 34, 27, 37)); im.save('tex/curseur.png')
