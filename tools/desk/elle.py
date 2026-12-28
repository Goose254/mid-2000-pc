from lib import *
def her_tower(parent):
    """La tour beige de Mamie Josette, vers 1999 : jaunie, un lecteur 52x, un cache, un chat colle et son mot."""
    ivory = Mat('beige_jauni', color=(.62, .555, .405), rough=.46, spec=.42); n = ivory.noise(6, 4); ivory.into(ivory.mix(ivory.ramp(n, (.35, 0.), (.7, 1.)), (.60, .535, .385), (.645, .585, .44)), 'color'); ivory.surface(grain=1500, depth=.00009, edge=.0008, dust=.35, spread=.09)
    drivem = Mat('beige_lecteur', color=(.66, .625, .52), rough=.42, spec=.42).surface(grain=2300, depth=.00005, edge=.0005, dust=.2, spread=.07)
    sheet_ = Mat('tole_beige', color=(.58, .53, .41), rough=.50, spec=.4).surface(grain=900, depth=.00012, edge=.0008, dust=.4, spread=.08)
    pit = Mat('creux_beige', color=(.012, .011, .009), rough=.95); ink = (.13, .125, .11)
    W, H, D = .188, .400, .425
    round_box('capot', (W - .004, D - .036, H - .014), .003, (0, .034 + (D - .036) / 2, H / 2 + .004), sheet_.m, parent, bevel=.0014)
    # facade : pleine, bombee d'un rien, aretes rondes
    zc = H / 2 + .004; HF = H - .010; bow = lambda x, y, z: (x, y + (.0034 * (2 * x / W) ** 2 if y < .010 else 0), z)
    f = yloft('facade_beige', [(0, W - .0160, HF - .0160, .010, 0, zc), (.0006, W - .0110, HF - .0110, .011, 0, zc), (.0022, W - .0056, HF - .0056, .012, 0, zc), (.0050, W - .0016, HF - .0016, .013, 0, zc), (.0085, W, HF, .013, 0, zc), (.0330, W + .0008, HF + .0008, .012, 0, zc), (.0336, W - .0006, HF - .0006, .012, 0, zc)], ivory, parent, cap0=True, cap1=True)
    BW, BH = .1490, .0424; ZT = zc + HF / 2 - .0260; z1, z2 = ZT - BH / 2, ZT - BH * 1.5 - .0030; zf = z2 - BH / 2 - .0225
    for z, w, h in ((z1, BW + .0014, BH + .0008), (z2, BW + .0014, BH + .0008), (zf, .1034, .0268)): cut(f, round_box('c', (w, .030, h), .0010, (0, .004, z), None, parent, bevel=.0001))
    bx, by = -.0470, zf - .0520
    cut(f, [lathe('c', [(0, -.02), (r + .0009, -.02), (r + .0009, .0044), (r + .0024, .0062), (r + .0024, .02), (0, .02)], None, parent, (x, .0010, by), (90, 0, 0), 96) for x, r in ((bx, .0140), (bx + .0340, .0060))])
    vents = [round_box('c', (.128, .030, .0042), .0021, (0, .002, .0420 + i * .0105), None, parent, bevel=.0001) for i in range(6)]; cut(f, vents); round_box('fond_beige', (.150, .002, .36), .001, (0, .0215, zc - .010), pit.m, parent)
    # --- lecteur de CD 52x
    y0 = -.0006; d = round_box('lecteur_52x', (BW, .024, BH), .0009, (0, y0 + .012, z1), drivem.m, parent, bevel=.0005); tz = z1 + .0082
    cut(d, round_box('c', (.1330, .0016, .0148), .0010, (0, y0, tz), None, parent, bevel=.0001)); lid = round_box('tiroir_52x', (.1322, .0030, .0140), .0010, (0, y0 + .0014, tz), drivem.m, parent, bevel=.0005); decal('cd52', .118, .118 / 7, (0, y0 - .00016, tz + .0002), parent, color=ink)
    zz = z1 - .0098; cut(d, [lathe('c', [(0, -.02), (.0024, -.02), (.0030, .01), (0, .01)], None, parent, (-.0600, y0, zz), (90, 0, 0), 48), round_box('c', (.0115, .003, .0050), .0010, (-.0440, y0, zz), None, parent, bevel=.0001), round_box('c', (.0150, .0024, .0066), .0010, (.0560, y0, zz), None, parent, bevel=.0001), lathe('c', [(0, -.02), (.0007, -.02), (.0007, .01), (0, .01)], None, parent, (.0200, y0, zz), (90, 0, 0), 24)])
    lathe('prise_52x', [(.0024, .0006), (.0021, .0002), (.0018, -.001), (.0018, -.008)], pit.m, parent, (-.0600, y0, zz), (90, 0, 0), 48); w = lathe('molette_52x', [(0, .0022), (.0050, .0022), (.0054, .0018), (.0054, -.0018), (.0050, -.0022), (0, -.0022)], drivem.m, parent, (-.0440, y0 + .0044, zz), (0, 0, 0), 48)
    round_box('eject_52x', (.0142, .003, .0058), .0008, (.0560, y0 + .0012, zz), drivem.m, parent, bevel=.0005); round_box('voyant_52x', (.0040, .0012, .0018), .0004, (.0360, y0 + .0003, zz), Mat('voyant_vert_mort', color=(.10, .16, .08), rough=.3).m, parent, bevel=.0002)
    # --- cache de la seconde baie
    c = round_box('cache_beige', (BW, .010, BH), .0012, (0, .0052, z2), ivory.m, parent, bevel=.0008); cut(c, [round_box('c', (.132, .0010, .0010), .0004, (0, .0002, z2 + q), None, parent, bevel=.0001) for q in (-.0110, .0110)]); flat(c)
    # --- lecteur de disquettes
    g = round_box('disquettes_beige', (.1020, .024, .0254), .0009, (0, y0 + .0124, zf), drivem.m, parent, bevel=.0005); s = zf + .0046
    cut(g, [round_box('c', (.0930, .010, .0042), .0005, (0, y0, s), None, parent, bevel=.0001), round_box('c', (.0360, .0050, .0110), .0016, (-.001, y0, s - .0030), None, parent, bevel=.0001), round_box('c', (.0150, .010, .0062), .0006, (.0350, y0, zf - .0072), None, parent, bevel=.0001)])
    round_box('trappe_beige', (.0924, .0008, .0038), .0004, (0, y0 + .0040, s), Mat('trappe_beige', color=(.40, .37, .30), rough=.4).m, parent, bevel=.0002); round_box('eject_beige', (.0142, .010, .0054), .0006, (.0350, y0 + .0024, zf - .0072), drivem.m, parent, bevel=.0005); round_box('voyant_beige', (.0044, .0012, .0018), .0004, (-.0350, y0 + .0004, zf - .0072), Mat('voyant_vert_mort').m if False else bpy.data.materials['voyant_vert_mort'], parent, bevel=.0002)
    # --- boutons et voyants
    for x, r, name in ((bx, .0140, 'marche_beige'), (bx + .0340, .0060, 'reset_beige')): lathe(name, [(0, -.0004), (r * .5, -.0002), (r * .82, .0006), (r * .94, .0008), (r, .0002), (r, -.010)], drivem.m, parent, (x, .0022, by), (90, 0, 0), 96)
    for x, col in ((.0200, (.10, .17, .08)), (.0340, (.20, .10, .035))): round_box('voyant_b', (.0074, .0024, .0030), .0006, (x, .0010, by), Mat('voyant_mort', color=col, rough=.25).m, parent, bevel=.0004)
    for x in (-.070, .070):
        for y in (.05, .38): round_box('patin_beige', (.022, .030, .006), .004, (x, y, .003), Mat('patin', color=(.05, .048, .042), rough=.7).m, parent, axis='z', bevel=.001)
    decal('minou', .0290, .0290, (.0665, -.0003, zf - .0020), parent, rot=(90, 9, 0), sticker=True, rough=.3)
    # --- son mot, colle au scotch de Mamie : juste un Post-it qui rebique
    bm = bmesh.new(); n = 24; uv = bm.loops.layers.uv.new('uv'); s_ = .0760; gr = []
    for j in range(n + 1):
        t = 1 - j / n; gr.append([(bm.verts.new((i / n * s_ - s_ / 2, -.0005 - .0130 * t ** 2.4 * (1 + .3 * (1 - i / n)), -t * s_)), i / n, j / n) for i in range(n + 1)])
    for j in range(n):
        for i in range(n):
            qd = (gr[j][i], gr[j][i + 1], gr[j + 1][i + 1], gr[j + 1][i]); fc = bm.faces.new([a[0] for a in qd])
            for lp, a in zip(fc.loops, qd): lp[uv].uv = (a[1], a[2])
    note = Mat('mot_mamie', rough=.75, spec=.2, sss=.15); note.into(note.image('mot_mamie.png', coord=note.coord('UV')).outputs[0], 'color'); p = from_bm('mot_mamie', bm, note.m, parent, 0); p.location = (-.020, -.0002, by - .0220); p.rotation_euler = (0, rad(-4), 0)
