"""blender -b --factory-startup -P piece.py -- nom_du_blend ecran(png) puissance_ecran allume(0/1) tiroir(0/1)"""
import sys; sys.path.insert(0, __file__.replace(chr(92), '/').rsplit('/', 1)[0])
from lib import *
from moniteur import monitor; from tour import tower; from objets import *
from disques import disc, spindle
from elle import her_tower
from peripheriques import keyboard, mouse, speaker
out, screen, power, lit, tray = sys.argv[sys.argv.index('--') + 1:]; power = float(power); lit = lit == '1'; tray = tray == '1'
for o in list(bpy.data.objects): bpy.data.objects.remove(o)
bpy.data.use_autopack = False
# --- le bureau et le mur
wood = Mat('hetre', rough=.36, spec=.45, coat=.10, coat_rough=.2); sp = wood.n('SeparateXYZ'); wood.l(wood.coord(), sp.inputs[0]); cb = wood.n('CombineXYZ'); wood.l(sp.outputs[0], cb.inputs[0]); wood.l(wood.math('ADD', sp.outputs[1], wood.math('MULTIPLY', sp.outputs[2], 1.7)), cb.inputs[1]); c = cb.outputs[0]
wood.into(wood.image('hetre.png', coord=c, scale=(1 / 1.6, 1 / .8, 1), loc=(.5, .5, 0)).outputs[0], 'color'); hs = wood.n('HueSaturation'); hs.inputs['Saturation'].default_value = .80; hs.inputs['Value'].default_value = 1.04; wood.l(wood.p.inputs['Base Color'].links[0].from_socket, hs.inputs['Color']); wood.into(hs.outputs[0], 'color')
h = wood.image('hetre_h.png', coord=c, scale=(1 / 1.6, 1 / .8, 1), loc=(.5, .5, 0), raw=True)
wood.surface(grain=700, depth=.000015, edge=.0008, spread=.10); b2 = wood.n('Bump'); b2.inputs['Distance'].default_value = .00005; wood.l(h.outputs[0], b2.inputs['Height']); wood.l(wood.normal.outputs[0], b2.inputs['Normal']); wood.l(b2.outputs[0], wood.p.inputs['Normal'])
round_box('plateau', (1.56, .84, .028), .004, (0, .03, -.014), wood.m, axis='z', bevel=.0016)
wall = Mat('mur', color=(.40, .455, .47), rough=.62, spec=.3)
geo = wall.n('SeparateXYZ'); wall.l(wall.coord(), geo.inputs[0]); comb = wall.n('CombineXYZ'); wall.l(geo.outputs[0], comb.inputs[0]); wall.l(geo.outputs[2], comb.inputs[1])
t = wall.image('toile.png', coord=comb.outputs[0], scale=(1 / .3, 1 / .3, 1), raw=True)
b = wall.n('Bump'); b.inputs['Distance'].default_value = .00075; b.inputs['Strength'].default_value = .8; wall.l(t.outputs[0], b.inputs['Height']); wall.l(b.outputs[0], wall.p.inputs['Normal'])
wall.into(wall.mix(wall.noise(1.6, 5), (.385, .44, .455), (.425, .475, .485)), 'color')
def quad(name, mat, *pts):
    bm = bmesh.new(); bm.faces.new([bm.verts.new(p) for p in pts]); return from_bm(name, bm, mat, None, 0)
X0, X1, Y0, Y1, Z0, Z1 = -1.95, 2.0, -3.1, .47, -.74, 1.76
WY0, WY1, WZ0, WZ1 = -1.62, -.42, .18, 1.46                     # la fenetre, a gauche
paint = Mat('mur_simple', color=(.40, .455, .47), rough=.7); white = Mat('blanc', color=(.72, .72, .70), rough=.5); floor = Mat('moquette', color=(.20, .165, .13), rough=.95)
quad('mur', wall.m, (X0, Y1, Z0), (X1, Y1, Z0), (X1, Y1, Z1), (X0, Y1, Z1)); quad('fond', paint.m, (X0, Y0, Z0), (X1, Y0, Z0), (X1, Y0, Z1), (X0, Y0, Z1)); quad('droite', paint.m, (X1, Y0, Z0), (X1, Y1, Z0), (X1, Y1, Z1), (X1, Y0, Z1))
quad('sol', floor.m, (X0, Y0, Z0), (X1, Y0, Z0), (X1, Y1, Z0), (X0, Y1, Z0)); quad('plafond', white.m, (X0, Y0, Z1), (X1, Y0, Z1), (X1, Y1, Z1), (X0, Y1, Z1))
for a, b, c_, d in ((Y0, Y1, Z0, WZ0), (Y0, Y1, WZ1, Z1), (Y0, WY0, WZ0, WZ1), (WY1, Y1, WZ0, WZ1)): quad('gauche', paint.m, (X0, a, c_), (X0, b, c_), (X0, b, d), (X0, a, d))
# menuiserie de la fenetre : deux battants
def bar(a, b, c_, d, dx=.05): round_box('huisserie', (dx, b - a, d - c_), .004, (X0 - .02, (a + b) / 2, (c_ + d) / 2), white.m, axis='z', bevel=.003)
mid = (WY0 + WY1) / 2
for a, b in ((WY0, WY0 + .06), (mid - .05, mid + .05), (WY1 - .06, WY1)): bar(a, b, WZ0, WZ1)
bar(WY0, WY1, WZ0, WZ0 + .07); bar(WY0, WY1, WZ1 - .06, WZ1)
# derriere vous : une porte, une etagere, un lit. On ne les voit que dans le tube.
round_box('porte', (.83, .04, 2.04), .002, (-.62, Y0 + .03, Z0 + 1.03), white.m, bevel=.004); round_box('poignee', (.12, .05, .02), .008, (-.30, Y0 + .07, Z0 + 1.02), Mat('laiton', color=(.6, .55, .45), metal=1., rough=.3).m)
random.seed(11); shelf = Mat('etagere', color=(.45, .31, .18), rough=.5)
for k in range(5): round_box('tablette', (.90, .26, .022), .001, (.95, Y0 + .15, Z0 + .10 + k * .40), shelf.m, bevel=.001)
for x in (.49, 1.41): round_box('montant', (.02, .26, 1.75), .001, (x, Y0 + .15, Z0 + .88), shelf.m, bevel=.001)
for k in range(4):
    x = .52
    while x < 1.36:
        w_, h_ = random.uniform(.015, .045), random.uniform(.18, .29); round_box('livre', (w_, .18, h_), .001, (x + w_ / 2, Y0 + .14, Z0 + .111 + k * .40 + h_ / 2), Mat('livre', color=tuple(random.uniform(.03, .5) for _ in range(3)), rough=.6).m, bevel=.001); x += w_ + random.choice((.001, .001, .06))
round_box('lit', (.95, 1.5, .42), .05, (1.42, -1.5, Z0 + .22), Mat('couette', color=(.10, .16, .30), rough=.9).m, axis='z', bevel=.05)
# --- les objets
mon = empty('MONITEUR', (-.07, .0, .268), (0, 0, -2.2)); monitor(mon, screen, power)
tow = empty('TOUR', (.430, -.045, .0), (0, 0, -9)); tower(tow, lit, tray)
kb = empty('CLAVIER', (-.075, -.232, .0035), (3.2, 0, 1.2)); keyboard(kb)
pad = Mat('tapis', color=(.030, .045, .075), rough=.88, sheen=.3).surface(grain=1500, depth=.00012, edge=.0006, dust=.15)
round_box('tapis', (.225, .190, .0032), .014, (.305, -.238, .0016), pad.m, axis='z', bevel=.0008)
ms = empty('SOURIS', (.300, -.232, .0032), (0, 0, 9)); mouse(ms, lit)
for x, y, rz, k in ((-.372, .055, 10, False), (.236, .070, -8, True)): speaker(empty('ENCEINTE', (x, y, .0), (0, 0, rz)), k, lit)
spindle(empty('BOITE', (-.520, .012, 0), (0, 0, -180)))
def tag(root, name):
    for o in [root, *root.children_recursive]: o['etat'] = name
if tray:
    for name, face in (('musique', 'ecrit'), ('windows', 'windows'), ('pilotes', 'pilotes'), ('cdr', 'face'), ('cdrw', 'rw')): tag(disc(tow, tuple(tow['cd']), (0, 0, 6), face=face), name)
tag(disc(None, (-.440, -.182, .0012), (0, .75, 10), hand=True), 'bureau_musique')
hers = empty('ELLE', (.660, .062, .0), (0, 0, -5)); her_tower(hers); tag(hers, 'elle')
disc(None, (-.536, -.214, .0013), (180, 0, 20))
pen(empty('FEUTRE', (-.575, -.302, .0056), (0, 90, 8)))
fl = empty('DISQUETTE', (-.604, -.100, 0), (0, 0, -12)); floppy(fl); tag(fl, 'bureau_disquette')
lamp(empty('LAMPE', (-.665, .165, 0), (0, 0, 8)), False)
mug(empty('MUG', (.600, -.105, 0), (0, 0, -52)))
# --- les fils
wire = Mat('fil', color=(.018, .018, .02), rough=.45); wire2 = Mat('fil_ivoire', color=(.42, .40, .34), rough=.5)
cable('fil_clavier', [(-.02, -.150, .012), (-.015, -.115, .0026), (.10, -.06, .0026), (.165, .05, .0026), (.175, .25, .0026), (.20, .43, .0026)], .0021, wire.m)
cable('fil_souris', [(.3095, -.168, .0125), (.318, -.142, .0070), (.300, -.100, .0024), (.306, -.03, .0024), (.292, .10, .0024), (.285, .43, .0024)], .0017, wire.m)
cable('fil_enceinte', [(-.375, .15, .02), (-.35, .22, .003), (-.28, .32, .003), (-.1, .43, .003)], .0014, wire.m)
cable('fil_ecran', [(-.05, .425, .22), (-.03, .452, .12), (.05, .447, .006), (.24, .43, .005), (.40, .452, .006)], .0038, wire2.m)
bpy.ops.wm.save_as_mainfile(filepath=S + out)
print('OBJETS', len(bpy.data.objects), 'FACES', sum(len(m.polygons) for m in bpy.data.meshes))
