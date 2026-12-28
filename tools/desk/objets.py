from lib import *
import json
def keyboard(parent):
    U = .01905; K = json.load(open(S + 'tex/clavier.json')); KW, KH = K['w'] * U, K['h'] * U
    base = Mat('clavier', color=(.030, .031, .034), rough=.42, spec=.45).surface(grain=2000, depth=.00005, edge=.0008, spread=.08, dust=.20)
    cap = Mat('touche', color=(.026, .027, .030), rough=.40, spec=.45)
    c = cap.n('TexCoord'); e = empty('repere_clavier', parent=parent); c.object = e
    im = cap.image('clavier.png', coord=c.outputs['Object'], scale=(1 / KW, 1 / KH, 1), loc=(.5, .5, 0), raw=True, extension='CLIP')
    cap.into(cap.mix(im.outputs[0], (.026, .027, .030), (.86, .87, .88)), 'color')
    cap.surface(grain=2600, depth=.000035, edge=.0005, spread=.12, dust=.14)
    x0, y0 = -KW / 2, KH / 2; objs = []; zt = .0255
    def keycap(x, y, w, h, dz=0, tall=0.):
        """Touche creusee : quatre flancs inclines, un dessus en berceau."""
        cx, cy, W, H = x0 + (x + w / 2) * U, y0 - (y + h / 2) * U, w * U - .0010, h * U - .0010
        rows = [(.0128, 0, .0011, 0), (.0150, .0004, .0013, 0), (zt - .0016 + tall, .0026, .0022, .0009), (zt - .0004 + tall, .0031, .0024, .0010), (zt + tall, .0038, .0026, .0010)]
        rings = [[(px, py, z) for px, py in rrect(W - 2 * i, H - 2 * i, r, n=5, m=5, cx=cx, cy=cy + sh)] for z, i, r, sh in rows]
        bw = W / 2 - .0038
        dish = lambda px, z: z - (.00055 * (1 - min(1, abs(px - cx) / max(bw, 1e-4)) ** 2) if w < 3 else -.0003 * (1 - ((py_ - cy) / (H / 2)) ** 2 if False else 0))
        for k in range(1, 5):
            f = 1 - k / 4.001; rings.append([(cx + (px - cx) * f, cy + .001 + (py - cy - .001) * f, dish(cx + (px - cx) * f, zt + tall)) for px, py, _ in rings[4]])
        objs.append(loft('k', rings, cap.m, parent, angle=50))
    random.seed(3)
    for x, y, w, h, kind in K['keys']:
        tall = {0: .0016, 1.35: .0012, 2.35: .0004, 3.35: 0., 4.35: .0003, 5.35: .0008}.get(round(y, 2), 0) + random.uniform(-.00012, .00012)
        if kind == 'enter': keycap(x, y, 1.5, 1, tall=tall); keycap(x + .25, y + .52, 1.25, 1.48, tall=tall)
        else: keycap(x, y, w, h, tall=tall)
    join(objs, 'touches')
    fw, fh = KW + .024, KH + .030
    case = zloft('chassis', [(.0, fw - .006, fh - .006, .010, 0, -.003), (.0010, fw - .001, fh - .001, .0115, 0, -.003), (.0030, fw, fh, .012, 0, -.003), (.0145, fw, fh, .012, 0, -.003), (.0172, fw - .0016, fh - .0016, .0115, 0, -.003), (.0184, fw - .005, fh - .005, .010, 0, -.003)], base.m, parent)
    wells = [round_box('w', (w * U + .001, h * U + .001, .02), .002, (x0 + (x + w / 2) * U, y0 - (y + h / 2) * U, .0221), None, parent, axis='z', bevel=.0001) for x, y, w, h in ((0, 0, 1, 1), (2, 0, 4, 1), (6.5, 0, 4, 1), (11, 0, 4, 1), (15.25, 0, 3, 1), (0, 1.35, 15, 5), (15.25, 1.35, 3, 2), (15.25, 5.35, 3, 1), (16.25, 4.35, 1, 1.2), (18.5, 1.35, 4, 5))]
    for w in wells: cut(case, w)
    led = Mat('voyants_clavier', color=(.05, .08, .05), rough=.3)
    for i in range(3): lathe('l', [(0, .0004), (.0011, .0003), (.0013, -.0004)], led.m, parent, (x0 + (19.1 + i * 1.1) * U, y0 - .5 * U, .0184), n=32)
    return K

def mouse(parent, lit):
    """Souris optique : une coque, une fente entre les boutons, une molette."""
    L = .116; N = 72; rings = []
    for i in range(N + 1):
        a = i / N * math.pi; t = (1 - math.cos(a)) / 2; e = max(1e-4, 1 - abs(2 * t - 1) ** 3.4) ** (1 / 2.7)
        w = (.0305 - .0035 * math.sin(math.pi * min(1, t * 1.25)) ** 2 + .0012 * t) * e; h = .0375 * e ** 1.15 * (.60 + .40 * math.sin(math.pi * (.14 + t * .66)))
        ring = []
        for k in range(48):
            b = k / 48 * 2 * math.pi; c, s = math.cos(b), math.sin(b)
            x = w * math.copysign(abs(c) ** .82, c); z = h * abs(s) ** .86 if s > 0 else -.0045 * e * abs(s) ** .5
            if s > 0: x *= 1 - .10 * abs(s)
            ring.append((x, -L / 2 + t * L, z + .0055))
        rings.append(ring)
    shell = Mat('souris', color=(.024, .025, .028), rough=.34, spec=.5)
    side = Mat('souris_flanc', color=(.23, .24, .255), rough=.32, metal=.0, spec=.5)
    co = shell.n('SeparateXYZ'); shell.l(shell.coord(), co.inputs[0]); x, y, z = co.outputs
    up = shell.math('GREATER_THAN', z, .0165)
    slit = shell.math('MULTIPLY', shell.math('LESS_THAN', shell.math('ABSOLUTE', x), .00042), shell.math('LESS_THAN', y, .004))
    arc = shell.math('ADD', y, shell.math('MULTIPLY', shell.math('MULTIPLY', x, x), -9.))
    cross = shell.math('LESS_THAN', shell.math('ABSOLUTE', shell.math('SUBTRACT', arc, .0045)), .00042)
    low = shell.math('SUBTRACT', shell.math('ADD', z, shell.math('MULTIPLY', y, .05)), .0150)
    seam = shell.math('LESS_THAN', shell.math('ABSOLUTE', low), .00042)
    line = shell.math('MAXIMUM', shell.math('MULTIPLY', up, shell.math('MAXIMUM', slit, cross)), seam)
    body = shell.mix(shell.math('LESS_THAN', low, 0.), (.024, .025, .028), (.27, .28, .30))
    shell.into(shell.mix(line, body, (.001, .001, .001)), 'color'); shell.surface(grain=2300, depth=.00003, edge=.0004, spread=.10, dust=.12)
    o = loft('souris', rings, shell.m, parent, angle=60)
    pocket = round_box('p', (.0092, .030, .05), .0046, (0, -.030, .045), None, parent, axis='z', bevel=.0001); cut(o, pocket)
    gum = Mat('gomme', color=(.018, .018, .019), rough=.7).surface(grain=1200, depth=.00004, edge=.0003)
    wheel = lathe('molette', [(.008, -.0034), (.0112, -.0034), (.0121, -.0026), (.0124, 0), (.0121, .0026), (.0112, .0034), (.008, .0034)], gum.m, parent, (0, -.030, .0258), (0, 90, 0), 72)
    cut(wheel, join([round_box('g', (.0014, .0014, .01), .0003, (.0126 * math.cos(a), .0126 * math.sin(a), 0), None, wheel, axis='z', bevel=.0001) for a in [i / 26 * 2 * math.pi for i in range(26)]], 'gorges')) if False else None
    if lit:
        l = bpy.data.lights.new('rouge', 'AREA'); l.color = (1, .03, .01); l.energy = .05; l.size = .02; lo = link(bpy.data.objects.new('rouge', l), parent); lo.location = (0, .008, .0045)
    return o

def speaker(parent, knob, lit):
    shell = Mat('enceinte', color=(.36, .37, .385), rough=.34, spec=.5).surface(grain=2300, depth=.00004, edge=.0008, spread=.08, dust=.35)
    black = Mat('enceinte_noire', color=(.018, .018, .02), rough=.42).surface(grain=2300, depth=.00004, edge=.0006)
    W, H, D = .088, .196, .112
    o = yloft('coffre', [(.0, W - .020, H - .020, .020, 0, H / 2), (.0010, W - .012, H - .012, .022, 0, H / 2), (.0040, W - .005, H - .005, .024, 0, H / 2), (.010, W - .001, H - .001, .025, 0, H / 2), (.018, W, H, .0255, 0, H / 2), (.070, W, H, .0255, 0, H / 2), (D - .006, W - .010, H - .008, .024, 0, H / 2 - .001), (D, W - .022, H - .020, .020, 0, H / 2 - .001)], shell.m, parent)
    for z, r in ((.068, .0352), (.147, .0172)):
        cut(o, lathe('c', [(0, -.03), (r, -.03), (r, .02), (0, .02)], None, parent, (0, .01, z), (90, 0, 0), 128))
        lathe('collerette', [(r + .0006, .0004), (r + .0002, .0016), (r - .0022, .0018), (r - .0030, .0004), (r - .0030, -.004)], black.m, parent, (0, .0006, z), (90, 0, 0), 128)
    rubber = Mat('suspension', color=(.014, .014, .015), rough=.55).surface(grain=900, depth=.00003, edge=.0003)
    cone = Mat('membrane', color=(.030, .031, .034), rough=.62, sheen=.15).surface(grain=1400, depth=.00007, edge=.0002, dust=.0)
    dome = Mat('cache_noyau', color=(.045, .046, .05), rough=.25).surface(grain=900, depth=.00001, edge=.0002)
    lathe('suspension', [(.0325, -.0032), (.0314, -.0026)] + [(.0292 + .0024 * math.cos(a), -.0030 + .0030 * math.sin(a)) for a in [i / 14 * math.pi for i in range(15)]] + [(.0262, -.0036)], rubber.m, parent, (0, 0, .068), (90, 0, 0), 128)
    lathe('membrane', [(.0264, -.0036), (.0225, -.0062), (.0170, -.0102), (.0105, -.0150)], cone.m, parent, (0, 0, .068), (90, 0, 0), 128)
    lathe('noyau', [(.0118, -.0140)] + [(.0118 * math.cos(a), -.0140 + .0058 * math.sin(a)) for a in [i / 14 * math.pi / 2 for i in range(15)]], dome.m, parent, (0, 0, .068), (90, 0, 0), 128)
    lathe('aigu', [(.0145, -.002), (.0120, -.0050), (.0082, -.0058)] + [(.0078 * math.cos(a), -.0058 + .0052 * math.sin(a)) for a in [i / 14 * math.pi / 2 for i in range(15)]], dome.m, parent, (0, 0, .147), (90, 0, 0), 128)
    if knob:
        lathe('volume', [(0, .0072), (.0058, .0070), (.0068, .0062), (.0074, .0010), (.0078, 0), (.0078, -.004)], black.m, parent, (.0, .0012, .0195), (90, 0, 0), 96)
        round_box('repere', (.0008, .0006, .0042), .0003, (.0022, -.0058, .0225), Mat('repere', color=(.7, .7, .7)).m, parent, bevel=.0001).rotation_euler = (0, rad(0), 0)
        round_box('led', (.0024, .0014, .0024), .0011, (.019, .0004, .0195), Mat('led_enceinte', color=(.03, .06, .03), rough=.3, emit=(.2, 1, .15), power=7. if lit else 0.).m, parent, bevel=.0003)

def thin(name, through, tint=(.95, .97, .98)):
    """Plastique clair et mince : on voit a travers, il brille, et son ombre reste claire."""
    m = Mat(name); t = m.t; tr = m.n('BsdfTransparent'); tr.inputs[0].default_value = (*tint, 1); gl = m.n('BsdfGlossy'); gl.inputs['Roughness'].default_value = .04
    fr = m.n('Fresnel'); fr.inputs[0].default_value = 1.55; add = m.math('ADD', fr.outputs[0], .05 * (1 - through)); mx = m.n('MixShader'); m.l(add, mx.inputs[0]); m.l(tr.outputs[0], mx.inputs[1]); m.l(gl.outputs[0], mx.inputs[2]); m.l(mx.outputs[0], t.nodes['Material Output'].inputs[0]); return m.m
def disc_material(name, label):
    m = Mat(name, color=(.72, .73, .74), metal=1., rough=.17, aniso=.75, coat=1., coat_rough=.03, film=0.)
    if label:
        m.set(metal=.85, rough=.30, aniso=.4)
        im = m.image('cd.png', coord=m.coord(), scale=(1 / .12, 1 / .12, 1), loc=(.5, .5, 0), raw=True, extension='CLIP')
        m.into(m.mix(im.outputs[0], (.66, .67, .69), (.015, .016, .03)), 'color'); m.into(m.math('SUBTRACT', .85, m.math('MULTIPLY', im.outputs[0], .85)), 'metal')
    tan = m.n('Tangent'); tan.direction_type = 'RADIAL'; tan.axis = 'Z'; m.l(tan.outputs[0], m.p.inputs['Tangent']); return m
def disc(parent, mat, loc=(0, 0, 0), rot=(0, 0, 0)):
    clear = bpy.data.materials.get('polycarbonate') or thin('polycarbonate', .80)
    e = empty('cd', loc, rot, parent)
    lathe('cd', [(.0225, .0006), (.0225, .0011), (.0228, .00125), (.0590, .00125), (.0596, .0011), (.0596, .0001), (.0590, 0), (.0228, 0)], mat, e, n=160, angle=40, close=True)
    lathe('cd_moyeu', [(.0075, 0), (.0075, .0012), (.0160, .0012), (.0163, .0014), (.0170, .0014), (.0173, .0012), (.0224, .0012), (.0224, 0)], clear, e, n=128, angle=40, close=True); return e

def spindle(parent):
    """La tour de CD a graver, entamee, sous sa cloche."""
    black = Mat('socle_cd', color=(.017, .017, .019), rough=.3).surface(grain=2000, depth=.00003, edge=.0006, dust=.2)
    lathe('socle_cd', [(0, 0), (.0625, 0), (.0640, .0010), (.0645, .0060), (.0640, .0105), (.0628, .0115), (.0610, .0118), (.0605, .0095), (.0180, .0095), (.0172, .0105), (.0074, .0105), (.0072, .098), (.0062, .1005), (0, .1010)], black.m, parent, n=160)
    silver = disc_material('cd_vierge', False); random.seed(5)
    for i in range(27): disc(parent, silver.m, (random.uniform(-.0002, .0002), random.uniform(-.0002, .0002), .0098 + i * .00145), (0, 0, random.uniform(0, 360)))
    clear = Mat('cloche', color=(.955, .965, .97), rough=.025, trans=1., ior=1.49)
    clear.into(clear.ramp(clear.noise(26, 8, rough=.7), (.45, .015), (.8, .10)), 'rough')
    t = .0013; R = .0632
    lathe('cloche', [(R, .0122), (R, .110), (R - .001, .1135), (R - .004, .1155), (.020, .1165), (.018, .1190), (0, .1192), (0, .1192 - t), (.0172, .1190 - t), (.019, .1165 - t), (R - .0045, .1155 - t), (R - .0018 - t * .5, .1130), (R - t, .110), (R - t, .0122)], clear.m, parent, n=160, close=False)

def floppy(parent):
    body = Mat('disquette', color=(.020, .036, .095), rough=.38).surface(grain=2300, depth=.00004, edge=.0004, dust=.1)
    metal = Mat('volet_metal', color=(.62, .62, .62), metal=1., rough=.30, aniso=.5).surface(grain=900, depth=.000008, edge=.0002)
    o = round_box('disquette', (.090, .094, .0033), .0022, (0, 0, .00165), body.m, parent, axis='z', bevel=.0005)
    cut(o, round_box('c', (.071, .0560, .0006), .002, (0, -.0165, .0033), None, parent, axis='z', bevel=.0001)); cut(o, round_box('c', (.062, .0312, .0008), .001, (.001, .0318, .0033), None, parent, axis='z', bevel=.0001))
    for x in (-.0395, .0395): cut(o, round_box('c', (.0038, .0044, .01), .0003, (x, -.0410, .002), None, parent, axis='z', bevel=.0001))
    v = round_box('volet', (.0405, .0305, .0004), .0008, (-.004, .0319, .0032), metal.m, parent, axis='z', bevel=.0001); cut(v, round_box('c', (.0118, .0240, .01), .001, (.0060, .0310, .003), None, parent, axis='z', bevel=.0001))
    round_box('volet_bord', (.0405, .0004, .0033), .0002, (-.004, .0471, .00165), metal.m, parent, bevel=.0001)
    lab = Mat('etiquette', rough=.62, spec=.25); lab.into(lab.image('disquette.png', coord=lab.coord(), scale=(1 / .0705, 1 / .0555, 1), loc=(.5, .5 + .0165 / .0555, 0), extension='EXTEND').outputs[0], 'color')
    round_box('etiquette', (.0705, .0555, .0002), .0018, (0, -.0165, .00315), lab.m, parent, axis='z', bevel=.00005)

def pen(parent):
    body = Mat('feutre', color=(.015, .015, .017), rough=.3).surface(grain=1500, depth=.00001, edge=.0002); white = Mat('feutre_blanc', color=(.62, .62, .60), rough=.35).surface(grain=1500, depth=.00001, edge=.0002)
    lathe('capuchon', [(0, .001), (.0042, .001), (.0050, .002), (.0054, .006), (.0056, .044), (.0052, .0445)], body.m, parent, n=64); lathe('corps', [(.0049, .043), (.0051, .046), (.0051, .118), (.0048, .1195)], white.m, parent, n=64); lathe('bout', [(.0050, .119), (.0050, .130), (.0046, .1325), (0, .1330)], body.m, parent, n=64)
    round_box('agrafe', (.0026, .0014, .036), .0008, (0, -.0068, .0215), body.m, parent, bevel=.0004)

def lamp(parent, lit):
    """Lampe de bureau : socle lourd, tige, abat-jour emaille."""
    paint = Mat('email', color=(.035, .085, .075), rough=.24, spec=.5, coat=.4, coat_rough=.08).surface(grain=300, depth=.00002, edge=.0006, spread=.07, dust=.3)
    inner = Mat('email_blanc', color=(.80, .78, .72), rough=.35)
    chrome = Mat('chrome', color=(.68, .68, .68), metal=1., rough=.14).surface(grain=400, depth=.000004, edge=.0003, spread=.05)
    lathe('pied', [(0, 0), (.0840, 0), (.0862, .0012), (.0868, .0060), (.0850, .0105), (.0790, .0140), (.0300, .0195), (.0150, .0225), (.0125, .0290), (.0112, .0300), (0, .0302)], paint.m, parent, n=160)
    pts = [(0, 0, .028), (0, 0, .16), (.002, -.002, .29), (.022, -.016, .376), (.064, -.044, .418), (.098, -.066, .4155)]
    cable('tige', pts, .0052, chrome.m, parent)
    h = empty('tete', (.126, -.086, .372), (-20, -31, 0), parent)
    out = [(.0135, .052), (.0165, .050), (.0185, .044), (.0190, .030), (.0240, .020), (.0420, .002), (.0640, -.026), (.0770, -.054), (.0790, -.060)]
    lathe('abat_jour', [(0, .0522)] + out + [(.0796, -.0606), (.0790, -.0612), (.0780, -.0606)], paint.m, h, n=160)
    lathe('dedans', [(r - .0012, z - .0008) for r, z in out[4:]], inner.m, h, n=160)
    lathe('douille', [(0, .030), (.0135, .030), (.0135, .004), (0, .004)], Mat('douille', color=(.6, .6, .58), rough=.4).m, h, n=64)
    bulb = Mat('ampoule', color=(.9, .88, .82), rough=.25, emit=(1, .62, .30), power=95. if lit else 0.)
    lathe('ampoule', [(.010, .004), (.011, -.004), (.0170, -.018), (.0215, -.030), (.0225, -.036), (.0205, -.0455), (.0140, -.0530), (.006, -.0562), (0, -.0567)], bulb.m, h, n=64)
    if lit:
        l = bpy.data.lights.new('lampe', 'SPOT'); l.color = (1, .66, .36); l.energy = 9.; l.spot_size = rad(128); l.spot_blend = .6; l.shadow_soft_size = .022; o = link(bpy.data.objects.new('lampe', l), h); o.location = (0, 0, -.030)

def mug(parent):
    c = Mat('faience', color=(.70, .69, .655), rough=.10, spec=.5, coat=.5, coat_rough=.04).surface(grain=60, depth=.00004, edge=.0006, spread=.05)
    co = c.n('SeparateXYZ'); c.l(c.coord(), co.inputs[0]); band = c.math('MULTIPLY', c.math('GREATER_THAN', co.outputs[2], .072), c.math('LESS_THAN', co.outputs[2], .0785)); c.into(c.mix(band, (.70, .69, .655), (.055, .12, .30)), 'color')
    lathe('mug', [(0, .003), (.029, .003), (.030, 0), (.0325, 0), (.0350, .003), (.0385, .010), (.0400, .022), (.0402, .088), (.0398, .0905), (.0386, .0912), (.0374, .0905), (.0370, .088), (.0368, .020), (.0340, .010), (0, .008)], c.m, parent, n=160)
    pts = [(.0385, 0, .076), (.052, 0, .080), (.066, 0, .068), (.067, 0, .046), (.056, 0, .028), (.0385, 0, .022)]; h = cable('anse', pts, .0048, c.m, parent); h.data.bevel_resolution = 10
    coffee = Mat('cafe', color=(.018, .007, .003), rough=.04, spec=.5); lathe('cafe', [(0, .058), (.0355, .058), (.0369, .0588)], coffee.m, parent, n=128)
