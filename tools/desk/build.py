"""Refait la photo du bureau : textures, scene 3D, rendus, puis images et films du site.

python tools/desk/build.py --blender "C:/Program Files/Blender Foundation/Blender 5.1/blender.exe" [--lights day,night] [--only images|films]

Blender 5.1, une carte AMD (rendu.py choisit HIP), ffmpeg, numpy, scipy, pillow et les polices de Windows.
Compter deux heures pour tout. Ce qui est deja calcule dans .work/ n'est pas refait : effacer un fichier pour le recalculer."""
import argparse, os, subprocess, sys
HERE = os.path.dirname(os.path.abspath(__file__)); WORK = os.path.join(HERE, '.work'); LIGHTS = {'day': 'jour', 'blinds': 'volets', 'evening': 'soir', 'night': 'nuit'}
a = argparse.ArgumentParser(); a.add_argument('--blender', default='blender'); a.add_argument('--lights', default=','.join(LIGHTS)); a.add_argument('--only', choices=['images', 'films']); a = a.parse_args(); lights = [LIGHTS[k] for k in a.lights.split(',')]
os.makedirs(os.path.join(WORK, 'salle'), exist_ok=True)
def python(name, *args): subprocess.run([sys.executable, os.path.join(HERE, name), *args], check=True)
def blender(*args, until=None):
    for _ in range(6):      # la carte manque parfois de memoire : on reprend ou l'on en etait
        out = subprocess.run([a.blender, '-b', '--factory-startup', *args], capture_output=True, text=True, encoding='utf-8', errors='replace').stdout; print('\n'.join(l for l in out.split('\n') if l.startswith(('RENDU', 'FINI', 'OBJETS'))), flush=True)
        if not until or until in out: return
    raise SystemExit(out)
scene = lambda n: os.path.join(WORK, n + '.blend'); script = lambda n: os.path.join(HERE, n)
for n in ('textures', 'decals', 'souris_tex', 'decals2'): python(n + '.py')
for n, args in (('eteint', ('noir.png', '0', '0', '0')), ('allume', ('curseur.png', '.55', '1', '0')), ('tiroir', ('noir.png', '0', '0', '1'))):
    if not os.path.exists(scene(n)): blender('-P', script('piece.py'), '--', n + '.blend', *args, until='OBJETS')
def shoot(n, *args, until='FINI'): blender(scene(n), '-P', script('salle.py'), '--', *args, until=until)
if a.only != 'films':
    for v in ('chaise', 'telephone', 'tour'): shoot('eteint', 'jour', 'points', v, until=None)
    for w in ('tiroir', 'tour'):
        if not os.path.exists(os.path.join(WORK, 'salle', f'masque-{w}.png')): blender(scene('tiroir'), '-P', script('masque.py'), '--', w)
    for m in lights:
        for v in ('chaise', 'telephone', 'tour'): shoot('eteint', m, 'base', v); shoot('eteint', m, 'details', v)
        for v in ('chaise', 'telephone'): shoot('allume', m, 'details', v)
        shoot('tiroir', m, 'details', 'tour')
    python('assembler.py', 'images', *lights)
if a.only != 'images':
    for m in lights:
        for who in ('seul', 'elle'): shoot('allume', m, f'film:54:entree:{who}', 'chaise'); shoot('eteint', m, f'film:72:sortie:{who}', 'chaise')
    python('assembler.py', 'films', *lights)
