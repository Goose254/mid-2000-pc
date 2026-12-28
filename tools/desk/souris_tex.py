"""MX518 vue de dessus : ou est l'argent, ou est le caoutchouc, ou passent les joints. 80 x 144 mm, 16 px/mm."""
import os; os.makedirs(os.path.join(os.path.dirname(os.path.abspath(__file__)), '.work', 'tex'), exist_ok=True); os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), '.work'))
import numpy as np
from PIL import Image, ImageDraw, ImageFont
from scipy.interpolate import splprep, splev
K = 16; W, H = 80 * K, 144 * K; SS = 2
P = lambda x, y: ((x + 40) * K * SS, (y + 72) * K * SS)      # y vers l'arriere
def smooth(pts, closed=True, n=600):
    a = np.array(pts + ([pts[0]] if closed else [])).T; t, _ = splprep(a, s=0, per=closed); x, y = splev(np.linspace(0, 1, n), t); return [P(u, v) for u, v in zip(x, y)]
def new(): im = Image.new('L', (W * SS, H * SS), 0); return im, ImageDraw.Draw(im)
save = lambda im, n: im.resize((W, H), Image.LANCZOS).transpose(Image.FLIP_TOP_BOTTOM).save(f'tex/{n}.png')
shell = [(-9, -61.5), (-18.5, -57), (-22.5, -46), (-21.8, -30), (-18.2, -10), (-17.0, 6), (-19.5, 22), (-25.5, 38), (-29.5, 50), (-29.0, 60), (-22, 68), (0, 71.5), (22, 68), (30, 58), (31.0, 46), (27.8, 30), (23.2, 14), (21.0, -4), (22.2, -24), (23.4, -42), (19.5, -56.5), (10, -61.5), (0, -62.5)]
strip = [(0, -70), (-8.6, -66), (-9.8, -54), (-9.2, -38), (-7.6, -22), (-4.6, -6), (0, 2.5), (4.6, -6), (7.6, -22), (9.2, -38), (9.8, -54), (8.6, -66)]
sil, d = new(); d.polygon(smooth(shell), fill=255); d.polygon(smooth(strip), fill=0); d.ellipse([*P(-8.6, 29.4), *P(8.6, 46.6)], fill=0); save(sil, 'mx_argent')
j, d = new(); w = int(.55 * K * SS)
d.line(smooth(shell) , fill=255, width=w, joint='curve'); d.line(smooth(strip), fill=255, width=w, joint='curve'); d.ellipse([*P(-8.8, 29.2), *P(8.8, 46.8)], outline=255, width=int(.4 * K * SS))
for x, y, rx, ry in ((0, -57, 3.3, 2.5), (0, -25, 3.1, 2.3), (0, -13.5, 3.2, 3.0)): d.ellipse([*P(x - rx, y - ry), *P(x + rx, y + ry)], outline=255, width=int(.45 * K * SS))
save(j, 'mx_joints')
o, d = new(); ld = int(.5 * K * SS)
d.line([P(-1.3, -57), P(1.3, -57)], fill=255, width=ld); d.line([P(0, -58.2), P(0, -55.8)], fill=255, width=ld); d.line([P(-1.3, -25), P(1.3, -25)], fill=255, width=ld)
d.rectangle([*P(-1.5, -14.9), *P(.6, -12.8)], outline=255, width=ld); d.rectangle([*P(-.5, -14.0), *P(1.6, -11.9)], outline=255, width=ld); save(o, 'mx_orange')
l, d = new(); lg = Image.open('tex/logitech.png'); s = 12.2 / 460 * K * SS; lg = lg.resize((int(460 * s), int(330 * s)), Image.LANCZOS); c = P(0, 38); l.paste(255, (int(c[0] - lg.width / 2), int(c[1] - lg.height / 2)), lg); save(l, 'mx_logo')
