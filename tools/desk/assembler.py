"""Des rendus aux images du site : finition, decoupe des morceaux qui changent, positions, films. python assembler.py [images|films] [lumieres...]"""
import os; os.makedirs(os.path.join(os.path.dirname(os.path.abspath(__file__)), '.work', 'tex'), exist_ok=True); os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), '.work'))
import os; os.environ["OPENBLAS_NUM_THREADS"] = "2"
import sys, json, glob, subprocess, numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter, maximum_filter
import fini
ROOT = os.path.abspath(__file__).replace(chr(92), '/').rsplit('/tools/', 1)[0]; OUT = ROOT + '/src/assets/desk/'; CODE = ROOT + '/src/components/templates/Desk/scene.json'; os.makedirs(OUT, exist_ok=True)
MOODS = {'jour': 'day', 'volets': 'blinds', 'soir': 'evening', 'nuit': 'night'}; VIEWS = {'chaise': 'room', 'telephone': 'tall', 'tour': 'tower'}
PIECES = {'elle': 'hers', 'voyants': 'lit', 'sanscd': 'noDisc', 'sansdisquette': 'noFloppy', 'pleine': 'floppyIn', 'vide': 'trayEmpty', 'musique': 'trayAudio', 'windows': 'traySystem', 'pilotes': 'trayDrivers', 'cdr': 'trayCdr', 'cdrw': 'trayCdrw'}
what = sys.argv[1]; moods = sys.argv[2:] or list(MOODS)
def finish(im): fini.rng = np.random.default_rng(1); return fini.finish(im, 1.)     # meme grain partout : un morceau se fond dans la photo
def load(p): return Image.open(p).convert('RGBA')
def lum(a): return np.abs(a).max(-1)
def smooth(x, a, b): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
if what == 'images':
    scene = json.load(open(CODE)) if os.path.exists(CODE) else {'ratio': {}, 'spots': {}, 'patches': {}}
    for v, V in VIEWS.items():
        q = json.load(open(f'salle/points-{v}-eteint.json')); names = dict(marche='power', graveur='disc', disquettes='floppy', tube='tube', postit='note', elle='hers', cd='looseDisc', disquette='looseFloppy'); sp = {}
        for k, n in names.items():
            a, b, c, d = q[k]; a, c = max(0, a), min(1, c)
            if v == 'tour' and n not in ('power', 'disc', 'floppy') or c - a < .01 or v == 'telephone' and n.startswith('loose'): continue
            sp[n] = [round(x, 5) for x in (a, b, c - a, d - b)]
        if v != 'tour': sp['tower'] = [round(x, 5) for x in ((.727, .125, .157, .610) if v == 'chaise' else (.629, .366, .172, .228))]
        scene['spots'][V] = sp; scene['ratio'][V] = round(1350 / 2400 if v == 'telephone' else 16 / 9, 5)
    tray, tow = (np.asarray(Image.open(f'salle/masque-{k}.png').convert('L'), np.float32) / 255 for k in ('tiroir', 'tour'))
    for m in moods:
        for v, V in VIEWS.items():
            f0 = f'salle/{m}-{v}.png'
            if not os.path.exists(f0): print('manque', f0); continue
            raw = load(f0).convert('RGB'); base = finish(raw); base.save(f'{OUT}{MOODS[m]}-{V}.webp', quality=92, method=6); A = np.asarray(base, np.float32); R = np.asarray(raw, np.float32)
            for p, P in PIECES.items():
                f = f'salle/{m}-{v}-{p}.png'
                if not os.path.exists(f): continue
                im = load(f); cover = np.asarray(im.getchannel('A'), np.float32) / 255; full = raw.copy(); full.paste(im.convert('RGB'), (0, 0), im.getchannel('A')); fin = finish(full); D = np.asarray(fin, np.float32); F = np.asarray(full, np.float32)
                # la ou l'image change vraiment ; le bruit d'un calcul a l'autre ne compte pas
                d = gaussian_filter(lum(gaussian_filter(F - R, (1.2, 1.2, 0))), 2.2); al = gaussian_filter(maximum_filter(smooth(d, 1.6, 4.5), 9), 3.5)
                if p in ('vide', 'musique', 'windows', 'pilotes', 'cdr', 'cdrw'): al = np.maximum(tray, al) * tow
                if p == 'pleine': al = al * tow
                if p == 'voyants':      # le tube s'eclaire dans le film ; ici, un morceau de tube clair se verrait
                    q = json.load(open(f'salle/points-{v}-eteint.json'))['tube']; al[int((q[1] - .015) * raw.height):int((q[3] + .015) * raw.height), int((q[0] - .015) * raw.width):int((q[2] + .015) * raw.width)] = 0
                edge = gaussian_filter((cover > .99).astype(np.float32), 5); inner = np.clip(edge * 2 - 1, 0, 1); H, W = al.shape; yy, xx = np.nonzero(cover > .5)
                # au bord du cadre calcule, le morceau s'efface, sauf la ou la photo s'arrete aussi
                pad = 14; x0, x1, y0, y1 = xx.min(), xx.max() + 1, yy.min(), yy.max() + 1; fx = np.ones(W, np.float32); fy = np.ones(H, np.float32); r = np.linspace(0, 1, pad)
                fx[:x0] = 0; fx[x1:] = 0; fy[:y0] = 0; fy[y1:] = 0
                if x0 > 0: fx[x0:x0 + pad] = r
                if x1 < W: fx[x1 - pad:x1] = r[::-1]
                if y0 > 0: fy[y0:y0 + pad] = r
                if y1 < H: fy[y1 - pad:y1] = r[::-1]
                al = al * fy[:, None] * fx[None]; al[al < .012] = 0; yy, xx = np.nonzero(al)
                if not len(xx): print('vide', f); continue
                x0, x1, y0, y1 = xx.min(), xx.max() + 1, yy.min(), yy.max() + 1; o = Image.fromarray(np.dstack([D, al * 255]).clip(0, 255).round().astype('uint8'), 'RGBA').crop((x0, y0, x1, y1)); k = f'{MOODS[m]}-{V}-{P}'; o.save(f'{OUT}{k}.webp', quality=92, method=6, alpha_quality=90)
                scene['patches'][k] = [round(float(x), 5) for x in (x0 / W, y0 / H, (x1 - x0) / W, (y1 - y0) / H)]; print(k, o.size, os.path.getsize(f'{OUT}{k}.webp') // 1024, 'Ko')
            print(m, V, os.path.getsize(f'{OUT}{MOODS[m]}-{V}.webp') // 1024, 'Ko')
    scene['patches'] = dict(sorted(scene['patches'].items())); json.dump(scene, open(CODE, 'w', newline='\n'), indent=2); open(CODE, 'a', newline='\n').write('\n')
else:
    for m in moods:
        for way, W in (('entree', 'in'), ('sortie', 'out')):
            d = f'salle/{m}-{way}/'; n = 54 if way == 'entree' else 72; order = range(n + 1) if way == 'entree' else range(n, -1, -1)
            for hers in (0, 1):
                name = f"{OUT}{MOODS[m]}-{W}{'-hers' if hers else ''}.mp4"; p = subprocess.Popen(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', '1920x1080', '-r', '30', '-i', '-', '-c:v', 'libx264', '-crf', '20', '-preset', 'veryslow', '-tune', 'film', '-aq-mode', '3', '-pix_fmt', 'yuv420p', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-vf', 'scale=out_color_matrix=bt709:out_range=tv', '-movflags', '+faststart', '-an', name], stdin=subprocess.PIPE)
                for f in order:
                    a = np.asarray(Image.open(f'{d}f_{f:04d}.png').convert('RGB'), np.float32); e = f'{d}e_{f:04d}.png'
                    if hers and os.path.exists(e):
                        b = load(e); c = np.asarray(b.getchannel('A'), np.float32)[540] > 250; x0 = int(np.argmax(c)); w = np.zeros(1920, np.float32); w[x0:] = 1; r = min(90, 1920 - x0); w[x0:x0 + r] = np.linspace(0, 1, r); a = a + (np.asarray(b.convert('RGB'), np.float32) - a) * w[None, :, None]
                    im = np.asarray(fini.finish(Image.fromarray(a.round().astype('uint8')), 1.), np.float32)
                    k = 1 - max(0, (f - (n - 11)) / 11)      # le noir du tube, au plus pres
                    p.stdin.write((im * k + .5).astype('uint8').tobytes())
                p.stdin.close(); p.wait(); print(os.path.basename(name), os.path.getsize(name) // 1024, 'Ko', flush=True)
