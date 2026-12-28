from lib import *
import json, numpy as np
def keyboard(parent):
    """Logitech Internet 350 : bord avant bombe, bandeau brillant, huit touches Internet argentees."""
    U = .01905; K = json.load(open(S + 'tex/clavier.json')); KW, KH = K['w'] * U, K['h'] * U
    base = Mat('clavier', color=(.018, .0185, .020), rough=.30, spec=.5).surface(grain=2300, depth=.00003, edge=.0008, spread=.07, dust=.18)
    gloss = Mat('clavier_brillant', color=(.010, .010, .011), rough=.12, spec=.5).surface(grain=80, depth=.000002, edge=.0005, spread=.04, dust=.10)
    silver = Mat('touche_internet', color=(.52, .53, .54), metal=.8, rough=.30).surface(grain=5000, depth=.00001, edge=.0003)
    cap = Mat('touche', color=(.020, .0205, .022), rough=.36, spec=.48); c = cap.n('TexCoord'); e = empty('repere_clavier', parent=parent); c.object = e
    im = cap.image('clavier.png', coord=c.outputs['Object'], scale=(1 / KW, 1 / KH, 1), loc=(.5, .5, 0), raw=True, extension='CLIP'); cap.into(cap.mix(im.outputs[0], (.020, .0205, .022), (.86, .87, .88)), 'color'); cap.surface(grain=2600, depth=.00003, edge=.0005, spread=.11, dust=.12)
    x0, y0 = -KW / 2, KH / 2; objs = []; zt = .0262
    def keycap(x, y, w, h, tall=0., space=False):
        cx, cy, W, H = x0 + (x + w / 2) * U, y0 - (y + h / 2) * U, w * U - .0010, h * U - .0010
        rows = [(.0128, 0, .0011, 0), (.0150, .0004, .0013, 0), (zt - .0016 + tall, .0024, .0024, .0009), (zt - .0004 + tall, .0029, .0028, .0010), (zt + tall, .0037, .0030, .0010)]
        rings = [[(px, py, z) for px, py in rrect(W - 2 * i, H - 2 * i, r, n=6, m=6, cx=cx, cy=cy + sh)] for z, i, r, sh in rows]; bw = W / 2 - .0037; bh = H / 2 - .0037
        dish = lambda px, py, z: z + (.0007 * (1 - min(1, abs(py - cy - .001) / bh) ** 2) if space else -.00060 * (1 - min(1, abs(px - cx) / max(bw, 1e-4)) ** 2))
        for k in range(1, 6):
            f = 1 - k / 5.001; rings.append([(cx + (px - cx) * f, cy + .001 + (py - cy - .001) * f, dish(cx + (px - cx) * f, cy + .001 + (py - cy - .001) * f, zt + tall)) for px, py, _ in rings[4]])
        objs.append(loft('k', rings, cap.m, parent, angle=50))
    random.seed(3)
    for x, y, w, h, kind in K['keys']:
        tall = {0: .0014, 1.35: .0012, 2.35: .0004, 3.35: 0., 4.35: .0003, 5.35: .0006}.get(round(y, 2), 0) + random.uniform(-.00010, .00010)
        if kind == 'enter': keycap(x, y, 1.5, 1, tall); keycap(x + .25, y + .52, 1.25, 1.48, tall)
        else: keycap(x, y, w, h, tall, w > 4)
    join(objs, 'touches')
    w2, top, low = KW / 2 + .0135, KH / 2 + .0320, -KH / 2
    out = rounded([(-w2 + .001, top, .007), (-w2, low - .002, .040), (-.150, low - .0215, .28), (0, low - .0275, .9), (.150, low - .0215, .28), (w2, low - .002, .040), (w2 - .001, top, .007)], 14)
    case = ploft('chassis', [(.0, inset(out, .006)), (.0012, inset(out, .0022)), (.0042, inset(out, .0002)), (.0080, out), (.0130, inset(out, .0004)), (.0160, inset(out, .0017)), (.0178, inset(out, .0040)), (.0184, inset(out, .0075))], base.m, parent)
    wells = [round_box('w', (w * U + .001, h * U + .001, .02), .002, (x0 + (x + w / 2) * U, y0 - (y + h / 2) * U, .0221), None, parent, axis='z', bevel=.0001) for x, y, w, h in ((0, 0, 1, 1), (2, 0, 4, 1), (6.5, 0, 4, 1), (11, 0, 4, 1), (15.25, 0, 3, 1), (0, 1.35, 15, 5), (15.25, 1.35, 3, 2), (15.25, 5.35, 3, 1), (16.25, 4.35, 1, 1.2), (18.5, 1.35, 4, 5))]
    for w in wells: cut(case, w)
    # bandeau du haut
    by = KH / 2 + .0185; bw = 2 * w2 - .010
    band = zloft('bandeau', [(.0176, bw, .0215, .004, 0, by), (.0196, bw - .0004, .0211, .004, 0, by), (.0203, bw - .0014, .0200, .0036, 0, by), (.0206, bw - .0040, .0176, .003, 0, by)], gloss.m, parent)
    lx = .0265; cut(band, [round_box('c', (bw / 2 - .1010 - lx, .0010, .0012), .0002, (s * (lx + (bw / 2 - .1010 - lx) / 2 + .004), by - .0010, .0207), None, parent, axis='z', bevel=.0001) for s in (-1, 1)])
    for s in (-1, 1):
        for i in range(4): kx = s * (bw / 2 - .0165 - i * .0205); round_box('internet', (.0168, .0036, .0024), .0012, (kx, by - .0010, .0210), silver.m, parent, axis='z', bevel=.0005); round_box('picto', (.0026, .0022, .00004), .0006, (kx, by - .0062, .02062), Mat('picto', color=(.40, .41, .42), rough=.5).m, parent, axis='z', bevel=.00001)
    decal('logitech', .0168, .0168 * 330 / 460, (0, by + .0010, .02064), parent, rot=(0, 0, 0), color=(.55, .56, .57))
    led = Mat('voyants_clavier', color=(.05, .09, .05), rough=.3)
    for i in range(3): round_box('l', (.0040, .0014, .0006), .0005, (.0790 + i * .0120, by - .0058, .0206), led.m, parent, axis='z', bevel=.0002)
    return K

def mouse(parent, lit):
    """Logitech MX518 : coque argentee martelee, flancs de caoutchouc noir, bande centrale en pointe. 131 x 73 x 43 mm."""
    L = .131; NY, NT = 420, 360; t = np.linspace(0, 1, NY)
    def curve(xs, ys): c = np.interp(t, xs, ys); k = np.hanning(61); k /= k.sum(); return np.convolve(np.pad(c, 30, mode='edge'), k, 'valid')
    end = np.maximum(1e-5, 1 - np.abs(2 * t - 1) ** 4.2) ** (1 / 2.1)
    wr = curve([0, .10, .3, .5, .7, .86, 1], [.0300, .0305, .0310, .0312, .0345, .0360, .0350]) * end; wl = curve([0, .10, .3, .5, .7, .86, 1], [.0300, .0305, .0300, .0302, .0345, .0370, .0360]) * end; hh = curve([0, .10, .3, .5, .68, .85, 1], [.0215, .0245, .0325, .0390, .0405, .0370, .0290]) * end ** .85
    a = np.linspace(0, 2 * np.pi, NT, endpoint=False); c, s = np.cos(a), np.sin(a); up = s >= 0
    X = np.where(c >= 0, wr[:, None], wl[:, None]) * np.sign(c) * np.abs(c) ** .80; Z = np.where(up, hh[:, None] * np.abs(s) ** .92, -.0040 * end[:, None] * np.abs(s) ** .4); Y = np.repeat((L / 2 - t * L)[:, None], NT, 1)       # l'avant regarde le mur
    X = X * np.where(up, 1 - .055 * np.abs(s) ** 3, 1 - .10 * np.abs(s)); zn = Z / .040; X *= 1 - .10 * np.clip(.35 - zn, 0, 1) ** 1.2           # le bas rentre
    thumb = np.exp(-(((Y + .004) / .026) ** 2 + ((Z - .015) / .0105) ** 2)); X += np.where(X < 0, thumb * .0052, thumb * -.0014)
    # le martelage : de larges creux doux
    dents = [(-.0125, -.047, 4.6), (-.0155, -.030, 5.0), (-.0135, -.012, 5.2), (-.0095, .006, 5.0), (-.0125, .021, 5.4), (-.0185, .034, 5.0), (-.0145, .048, 5.4), (-.004, .055, 5.2), (.0075, .053, 5.0), (.0175, .046, 5.4), (.0205, .031, 5.0), (.0130, .018, 5.2), (.0100, .003, 5.0), (.0145, -.012, 5.2), (.0160, -.030, 5.0), (.0130, -.047, 4.6), (0, .0165, 4.2)]
    for dx, dy, r in dents: Z -= np.where(up, .00125 * np.exp(-(((X - dx) ** 2 + (Y + dy) ** 2) / (r * .001 * .72) ** 2)), 0)
    V = np.stack([X, Y, Z + .0052], -1).reshape(-1, 3); F = []
    for j in range(NY - 1):
        b = j * NT; q = b + NT
        for i in range(NT): k = (i + 1) % NT; F.append((b + i, b + k, q + k, q + i))
    me = bpy.data.meshes.new('souris'); me.from_pydata(V.tolist(), [], F); me.update(); o = link(bpy.data.objects.new('souris', me), parent)
    m = Mat('souris', color=(.02, .02, .02), rough=.4, spec=.45); xy = m.coord(); g = lambda n: m.image(n + '.png', coord=xy, scale=(1 / .080, -1 / .144, 1), loc=(.5, .5, 0), raw=True, extension='CLIP').outputs[0]
    top = m.math('GREATER_THAN', m.n('SeparateXYZ').outputs[2], .0135); sep = [n for n in m.t.nodes if n.type == 'SEPXYZ'][-1]; m.l(xy, sep.inputs[0])
    sil = m.math('MULTIPLY', g('mx_argent'), top); jo = m.math('MULTIPLY', g('mx_joints'), top); logo = g('mx_logo'); org = g('mx_orange')
    flake = m.ramp(m.noise(4200, 3), (.35, .82), (.70, 1.18)); col = m.mix(sil, (.0135, .0138, .0145), m.mix(1., (.31, .325, .335), flake, 'MULTIPLY')); col = m.mix(logo, col, (.62, .63, .64)); col = m.mix(org, col, (.80, .16, .03)); col = m.mix(jo, col, (.002, .002, .002)); m.into(col, 'color')
    m.into(m.math('MULTIPLY', sil, .92), 'metal'); rough = m.math('SUBTRACT', .50, m.math('MULTIPLY', sil, .20)); m.into(rough, 'rough')
    b = m.n('Bump'); b.inputs['Distance'].default_value = .00035; b.invert = True; m.l(jo, b.inputs['Height']); b2 = m.n('Bump'); b2.inputs['Distance'].default_value = .000012; m.l(m.noise(3000, 2), b2.inputs['Height']); m.l(b.outputs[0], b2.inputs['Normal']); m.l(b2.outputs[0], m.p.inputs['Normal']); finish(o, m, 0)
    bpy.context.view_layer.objects.active = o; bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.normals_make_consistent(inside=False); bpy.ops.object.mode_set(mode='OBJECT')
    top_z = lambda x, y: max(v.co.z for v in me.vertices if abs(v.co.x - x) < .0012 and abs(v.co.y - y) < .0012)
    wy = .0405; wz = top_z(0, wy); pocket = round_box('p', (.0098, .0270, .03), .0049, (0, wy, wz + .0045), None, parent, axis='z', bevel=.0001); cut(o, pocket)
    gum = Mat('gomme', color=(.012, .012, .013), rough=.62).surface(grain=1200, depth=.00004, edge=.0003); lathe('molette', [(.006, -.0036), (.0104, -.0036), (.0118, -.0028), (.0124, -.0010), (.0125, 0), (.0124, .0010), (.0118, .0028), (.0104, .0036), (.006, .0036)], gum.m, parent, (0, wy, wz - .0100), (0, 90, 0), 96)
    # deux boutons au pouce, cercles d'argent
    ring = Mat('bague_pouce', color=(.50, .51, .52), metal=.9, rough=.25); btn = Mat('bouton_pouce', color=(.014, .014, .015), rough=.35); orange = Mat('fleche', color=(.80, .16, .03), rough=.5)
    for y, rx in ((.0170, .0068), (-.0010, .0098)):
        z = .0262 if rx < .008 else .0282; px = min(v.co.x for v in o.data.vertices if abs(v.co.y - y) < .001 and abs(v.co.z - z) < .001); q = empty('pouce', (px - .0001, y, z), (0, -90 + 24, 0), parent)
        for k, mt, h in ((1., btn, .0007), (.90, ring, .0011), (.80, btn, .00135)): lathe('bouton_p', [(0, h), (.8, h * .92), (.95, h * .6), (1, -.001)], mt.m, q, n=64).scale = (.0033 * k, rx * k, 1)
    if lit: l = bpy.data.lights.new('rouge', 'AREA'); l.color = (1, .03, .01); l.energy = .05; l.size = .02; lo = link(bpy.data.objects.new('rouge', l), parent); lo.location = (0, .008, .0045)
    return o

def speaker(parent, knob, lit):
    """Satellite Logitech X-230 : dalle noire penchee, deux petits haut-parleurs a ogive grise, pied en goutte."""
    black = Mat('enceinte', color=(.016, .0165, .018), rough=.32, spec=.5).surface(grain=2300, depth=.00003, edge=.0008, spread=.07, dust=.28)
    face = Mat('enceinte_face', color=(.105, .108, .115), rough=.34, metal=.65).surface(grain=5200, depth=.000012, edge=.0006, spread=.05)
    gloss = Mat('enceinte_noire', color=(.010, .010, .011), rough=.14, spec=.5).surface(grain=80, depth=.000002, edge=.0005, spread=.04)
    rubber = Mat('suspension', color=(.012, .012, .013), rough=.5).surface(grain=900, depth=.00003, edge=.0003); cone = Mat('membrane', color=(.20, .205, .21), rough=.42, metal=.35).surface(grain=1400, depth=.00003, edge=.0002); plug = Mat('ogive', color=(.42, .43, .44), rough=.28, metal=.6).surface(grain=900, depth=.00001, edge=.0002)
    W, H = .076, .206; t = empty('incline', (0, 0, .020), (-9, 0, 0), parent)
    def contour(o, z0=0): return [(x, z + H / 2) for x, z in rounded([(-W / 2 + o, -H / 2 + o, .020), (-.010, -H / 2 - .004 + o, .12), (.010, -H / 2 - .004 + o, .12), (W / 2 - o, -H / 2 + o, .020), (W / 2 - o, H / 2 - .010 - o, .030), (.012, H / 2 + .004 - o, .06), (-.012, H / 2 + .004 - o, .06), (-W / 2 + o, H / 2 - .010 - o, .030)], 12)]
    R = lambda y, o, k=1.: [(x * k, y, (z - H / 2) * k + H / 2) for x, z in contour(o)]
    loft('coffre_x230', [R(.0016, .0040), R(.0006, .0026), R(.0010, .0012), R(.0030, .0002), R(.0065, 0), R(.020, .0004), R(.045, .0050), R(.062, .0100), R(.069, .0145), R(.0722, .0185)], black.m, t)
    fp = loft('face_x230', [R(.0022, .0040), R(.0004, .0044), R(-.0002, .0052), R(-.0003, .0065)], face.m, t, cap0=False)
    for z in (.0800, .1370):
        cut(fp, lathe('c', [(0, -.03), (.0262, -.03), (.0262, .03), (0, .03)], None, t, (0, 0, z), (90, 0, 0), 128)); cut(bpy.data.objects[[o.name for o in t.children if o.name.startswith('coffre_x230')][0]], lathe('c', [(0, -.022), (.0258, -.022), (.0258, .02), (0, .02)], None, t, (0, 0, z), (90, 0, 0), 128))
        lathe('collerette', [(.0266, .0002), (.0262, .0014), (.0250, .0020), (.0236, .0014), (.0230, -.0006), (.0228, -.006)], gloss.m, t, (0, 0, z), (90, 0, 0), 128)
        lathe('suspension', [(.0230, -.0030)] + [(.0208 + .0022 * math.cos(q), -.0030 + .0024 * math.sin(q)) for q in [i / 14 * math.pi for i in range(15)]] + [(.0184, -.0036)], rubber.m, t, (0, 0, z), (90, 0, 0), 128)
        lathe('membrane', [(.0187, -.0034), (.0160, -.0052), (.0120, -.0082), (.0080, -.0116)], cone.m, t, (0, 0, z), (90, 0, 0), 128)
        lathe('ogive', [(.0078, -.0112), (.0074, -.0070), (.0060, -.0030), (.0040, -.0008), (.0018, .0004), (0, .0006)], plug.m, t, (0, 0, z), (90, 0, 0), 96)
    b = lathe('ecusson', [(0, .0012), (.8, .0011), (.94, .0006), (1, -.0004)], gloss.m, t, (0, -.0002, .1818), (90, 0, 0), 96); b.scale = (.0150, .0110, 1); decal('logitech', .0150, .0150 * 330 / 460, (0, -.00150, .1816), t, color=(.62, .63, .64))
    if knob:
        lathe('volume', [(0, .0082), (.0050, .0080), (.0064, .0072), (.0070, .0010), (.0074, 0), (.0074, -.003)], gloss.m, t, (0, -.0002, .0330), (90, 0, 0), 96); round_box('repere', (.0007, .0005, .0036), .0002, (.0018, -.0085, .0355), Mat('repere', color=(.7, .7, .7)).m, t, bevel=.0001)
        for x in (-.0205,): lathe('prise_casque', [(.0038, .0002), (.0034, .0008), (.0022, .0007), (.0019, 0), (.0019, -.006)], gloss.m, t, (x, -.0002, .0330), (90, 0, 0), 64)
        lathe('bouton_x230', [(0, .0014), (.0024, .0012), (.0030, .0004), (.0031, -.001)], gloss.m, t, (.0205, -.0002, .0330), (90, 0, 0), 64); lathe('led', [(0, .0008), (.0008, .0006), (.0012, 0)], Mat('led_enceinte', color=(.03, .06, .03), rough=.3, emit=(.2, 1, .15), power=3. if lit else 0.).m, t, (.0128, -.0002, .0215), (90, 0, 0), 32)
    # tige et pied
    zloft('tige_x230', [(.006, .034, .030, .012, 0, .030), (.012, .026, .022, .010, 0, .030), (.024, .022, .019, .009, 0, .031), (.040, .026, .022, .010, 0, .033)], black.m, parent)
    lathe('pied_x230', [(0, .0105), (.30, .0100), (.62, .0080), (.88, .0052), (.97, .0036), (1, .0018), (.99, .0002), (0, 0)], black.m, parent, (0, .024, 0), n=128).scale = (.0480, .0400, 1)
