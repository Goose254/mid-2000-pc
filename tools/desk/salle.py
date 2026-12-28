"""blender -b --factory-startup X.blend -P salle.py -- ambiance lot : toutes les images d'une lumiere, en une seule session.
lots : base (grands plans fixes), details (ce qui change), film:N:sens (images manquantes seulement), points (positions des objets)"""
import sys, json, os
argv = sys.argv[sys.argv.index('--') + 1:]; MOOD, LOT = argv[:2]
HERE = __file__.replace(chr(92), '/').rsplit('/', 1)[0] + '/'; P = HERE + '.work/'
src = open(HERE + 'rendu.py', encoding='utf-8').read(); head = src[:src.index("sc.render.image_settings.file_format = 'PNG'; t0")]
VIEW = argv[2] if len(argv) > 2 else 'chaise'
sys.argv = sys.argv[:sys.argv.index('--') + 1] + [MOOD, VIEW, '2560', '1440', '400', 'x.png']; exec(compile(head, 'rendu', 'exec'))
sc.render.image_settings.file_format = 'PNG'; sc.render.use_persistent_data = False; OUT = P + 'salle/'; os.makedirs(OUT, exist_ok=True)
SIZE = {'chaise': (2560, 1440), 'telephone': (1350, 2400), 'tour': (2560, 1440)}
BLEND = os.path.basename(bpy.data.filepath)[:-6]
from bpy_extras.object_utils import world_to_camera_view as wcv
def box_of(objs, pad=.006):
    """Boite des objets dans l'image, en fractions, origine en haut a gauche."""
    bpy.context.view_layer.update(); xs, ys = [], []
    for o in objs:
        for c in o.bound_box if o.type in ('MESH', 'CURVE') else ():
            q = wcv(sc, co, o.matrix_world @ Vector(c)); xs.append(q.x); ys.append(1 - q.y)
    return [max(0, min(xs) - pad), max(0, min(ys) - pad * 1.6), min(1, max(xs) + pad), min(1, max(ys) + pad * 1.6)]
def shot(name, states, full=False, box=None, spp=400):
    path = OUT + name + '.png'
    if os.path.exists(path): return
    show(states, full); cy.samples = spp; sc.render.use_border = box is not None; sc.render.use_crop_to_border = False
    if box: sc.render.border_min_x, sc.render.border_max_x = box[0], box[2]; sc.render.border_min_y, sc.render.border_max_y = 1 - box[3], 1 - box[1]
    sc.render.filepath = path; t = time.time(); bpy.ops.render.render(write_still=True); print('RENDU', name, round(time.time() - t, 1), 's', flush=True)
import atexit
view = VIEW; sc.render.resolution_x, sc.render.resolution_y = SIZE[view]; aim(p, tgt, foc, fst)
of = lambda e: [o for o in bpy.data.objects if o.get('etat') == e]
named = lambda *n: [o for o in bpy.data.objects if o.get('etat') != 'elle' and any(o.name.startswith(k) for k in n)]
key = f'{MOOD}-{view}'
if LOT == 'points':
    show(DESK + ('elle',)); lum = [o for o in bpy.data.objects if o.name.startswith('bouton') and o.parent and o.parent.name == 'TOUR' and o.dimensions.x > .02]
    pts = dict(marche=box_of(lum, 0), graveur=box_of(named('graveur', 'tiroir'), 0), disquettes=box_of([bpy.data.objects['lecteur_a']], 0), tube=box_of([bpy.data.objects['tube']], 0), postit=box_of([bpy.data.objects['postit']], 0), elle=box_of(of('elle'), 0), cd=box_of(of('bureau_musique'), 0), disquette=box_of(of('bureau_disquette'), 0), boite=box_of([bpy.data.objects['cloche'], bpy.data.objects['socle_cd']], 0))
    json.dump(pts, open(OUT + f'points-{view}-{BLEND}.json', 'w'), indent=1)
elif LOT == 'base': shot(key, DESK)
elif LOT == 'details':
    leds = named('voyant_', 'led', 'halo', 'platine')
    if BLEND == 'eteint':
        e = box_of(of('elle'), .03); e[0] = max(0, e[0] - .10); shot(key + '-elle', DESK + ('elle',), box=[e[0], max(0, e[1] - .05), 1, 1])
        if view == 'chaise': shot(key + '-sanscd', ('bureau_disquette',), box=box_of(of('bureau_musique'), .02)); shot(key + '-sansdisquette', ('bureau_musique',), box=box_of(of('bureau_disquette'), .02))
        if view == 'telephone': shot(key + '-sanscd', ('bureau_disquette',), box=box_of(of('bureau_musique'), .02))
        if view == 'tour': shot(key + '-pleine', DESK, True, box=box_of([bpy.data.objects['lecteur_a']], .02))
    if BLEND == 'allume': b = box_of([o for o in leds if o.type == 'MESH'], .03); shot(key + '-voyants', DESK, box=b)
    if BLEND == 'tiroir':
        b = box_of(named('graveur', 'tiroir', 'plateau'), .02); b[3] = min(1, b[3] + .30)
        for n in ('vide', 'musique', 'windows', 'pilotes', 'cdr', 'cdrw'): shot(f'{key}-{n}', DESK + (n,), box=b, spp=256)
else:
    # la plongee, avec ou sans la tour de Josette ; memes images que rendu.py
    _, N, sens, qui = LOT.split(':'); n = int(N); sc.render.resolution_x, sc.render.resolution_y = 1920, 1080
    loop = src[src.index("    n, a0, a1 = int(film[1])"):src.index("    sc.render.use_motion_blur = True")]; film = ['film', N, '0', N]; exec(compile('if True:\n' + loop, 'film', 'exec'))
    sc.render.use_motion_blur = True; sc.render.motion_blur_shutter = .4; sc.render.use_persistent_data = True; cy.samples = 128; d = f'{OUT}{MOOD}-{sens}/'; os.makedirs(d, exist_ok=True); done = 0; t = time.time()
    show(DESK + (('elle',) if qui == 'elle' else ()))
    for f in range(n + 1):
        sc.frame_set(f); path = f"{d}{'e' if qui == 'elle' else 'f'}_{f:04d}.png"
        if os.path.exists(path): continue
        if qui == 'elle':
            b = box_of(of('elle'), .04)
            if b[0] > .985: continue
            sc.render.use_border = True; sc.render.border_min_x, sc.render.border_max_x = max(0, b[0] - .08), 1; sc.render.border_min_y, sc.render.border_max_y = 0, 1
        sc.render.filepath = path; bpy.ops.render.render(write_still=True); done += 1
    print('FINI', LOT, done, 'images', round(time.time() - t, 1), 's', flush=True)

if LOT in ('base', 'details'): print('FINI', MOOD, LOT, view, BLEND, flush=True)
