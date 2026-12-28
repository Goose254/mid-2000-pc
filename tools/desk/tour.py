from lib import *
def tower(parent, lit, tray=False):
    """Boitier Centurion 5 noir et argent (202 x 435 x 480), graveur Plextor PX-716A, lecteur de disquettes noir."""
    black = Mat('plastique_noir', color=(.017, .0175, .019), rough=.36, spec=.5).surface(grain=2300, depth=.00003, edge=.0007, spread=.07, dust=.12)
    steel = Mat('tole_noire', color=(.020, .021, .023), rough=.40, spec=.5).surface(grain=1300, depth=.00007, edge=.0006, spread=.07, dust=.35)
    mesh = Mat('grille', color=(.016, .0165, .018), rough=.34, spec=.6)
    bezel = Mat('facade_lecteur', color=(.021, .0215, .023), rough=.40, spec=.45).surface(grain=2600, depth=.00004, edge=.0004, spread=.06, dust=.08)
    gloss = Mat('noir_brillant', color=(.010, .010, .012), rough=.10, spec=.5).surface(grain=45, depth=.0000015, edge=.0003, spread=.03)
    alu = Mat('alu', color=(.60, .605, .615), metal=1., rough=.27, aniso=.55)      # brosse dans la hauteur
    st = alu.noise(1, 5, stretch=(2600, 2600, 9), rough=.6); alu.surface(grain=900, depth=.000004, edge=.0006, spread=.05); br = alu.n('Bump'); br.inputs['Distance'].default_value = .000014; alu.l(st, br.inputs['Height']); alu.l(alu.normal.outputs[0], br.inputs['Normal']); alu.l(br.outputs[0], alu.p.inputs['Normal'])
    alu.into(alu.mix(alu.ramp(st, (.35, 0.), (.65, 1.)), (.54, .545, .555), (.66, .665, .675)), 'color')
    silver = Mat('argent_peint', color=(.50, .505, .515), metal=.75, rough=.34).surface(grain=5200, depth=.000010, edge=.0005, spread=.05)
    cage = Mat('tole_zinguee', color=(.16, .165, .17), metal=1., rough=.5)
    pit = Mat('creux', color=(.0025, .0025, .003), rough=.95)
    W, H, D = .202, .435, .480; MW = .1476; HX = MW / 2; Z0, Z1 = .012, .427
    # --- coque
    round_box('caisse', (W - .0036, D - .050, H - .0056), .003, (0, .046 + (D - .050) / 2, H / 2 + .0026), steel.m, parent, bevel=.0010)
    panel = round_box('flanc', (.0022, .424, .388), .002, (-W / 2 + .0012, .046 + .216, H / 2 + .001), steel.m, parent, bevel=.0006)
    for y, z, w, h in ((.300, .300, .090, .090), (.330, .150, .120, .066)):
        cut(panel, round_box('c', (.02, w, h), .010, (-W / 2 + .0012, y, z), None, parent, bevel=.0001)); g = grille('aeration', h, w, .0052, .0019, steel.m, parent, (0, 0, 0), depth=.0012, n=12); g.rotation_euler = (rad(90), 0, rad(-90)); g.rotation_euler = Matrix(((0, 1, 0), (0, 0, 1), (1, 0, 0))).transposed().to_euler() if False else (0, rad(90), rad(-90)); g.location = (-W / 2 + .0004, y, z)
    # --- montants : un profile d'aluminium qui tourne l'angle, avec sa gorge
    prof = rounded([(-HX, .0015, .0006), (-HX, .0002, .0006), (-.0970, .0075, .0065), (-.1006, .0300, .0003), (-.0990, .0302, .0003), (-.0990, .0325, .0003), (-.1008, .0327, .0003), (-.1012, .0480, .0008), (-.0940, .0480, .0004), (-.0940, .012, .002), (-HX, .012, .0006)], 6)
    for sgn in (-1, 1):
        p = prof if sgn < 0 else [(-x, y) for x, y in prof][::-1]; ploft('montant', [(Z0, p), (Z1, p)], alu, parent, angle=25)
    # --- plateaux du haut et du bas : le contour deborde d'un millimetre et demi, la facade bombe un peu
    def plan(o, bow=0.): return rounded([(-.1010 - o, .0475, .001), (-.1002 - o, .0290, .02), (-.0972 - o * .8, .0078 - o * .6, .0065), (-HX, .0002 - o - bow, .02), (0, -.0008 - o - bow * 1.3, .2), (HX, .0002 - o - bow, .02), (.0972 + o * .8, .0078 - o * .6, .0065), (.1002 + o, .0290, .02), (.1010 + o, .0475, .001)], 6)
    ploft('chapeau', [(Z1, plan(-.001)), (Z1, plan(.0008)), (Z1 + .0045, plan(.0010)), (Z1 + .0068, plan(.0002)), (Z1 + .0080, plan(-.0018))], black, parent)
    ploft('socle', [(.0040, plan(-.003, .001)), (.0052, plan(-.0004, .003)), (.0080, plan(.0010, .003)), (Z0, plan(.0010, .002)), (Z0, plan(-.001))], black, parent)
    for x in (-.075, .075):
        for y in (.06, .42): lathe('patin', [(0, 0), (.011, 0), (.0125, .002), (.0125, .006), (0, .006)], black.m, parent, (x, y, 0), n=48)
    # --- bandeau de la marque
    ZT = Z1 - .0140; round_box('bandeau', (MW, .010, .0138), .0006, (0, .0060, Z1 - .0070), black.m, parent, bevel=.0005); decal('coolermaster', .0535, .0535 * 120 / 860, (-.0325, .00095, Z1 - .0068), parent, color=(.20, .27, .36))
    # --- l'interieur, qu'on devine derriere la grille
    round_box('fond', (MW, .004, Z1 - Z0), .001, (0, .062, H / 2), pit.m, parent)
    for k in range(4):
        z = ZT - .0432 * (k + 1.5)
        for i in range(8):
            if (i * 7 + k * 3) % 5 < 2: lathe('alveole', [(0, 0), (.0024, 0), (.0024, .001), (0, .001)], cage.m, parent, (.040 + (i % 2) * .0085, .020, z - .012 + (i // 2) * .0085), (90, 0, 0), 20)
    fan = empty('ventilateur', (0, .040, .078), (90, 0, 0), parent); lathe('moyeu_ventilo', [(0, .004), (.018, .004), (.0195, .002), (.0195, -.01)], black.m, fan, n=64)
    # --- caches en grille : tole perforee et son pourtour plie
    def cover(z, w, h, hole=None):
        grille('grille', w - .0022, h - .0022, .00255, .00098, mesh.m, parent, (0, .0016, z), depth=.0007, n=12, keep=(lambda x, zz: not (abs(x - hole[0]) < hole[2] / 2 and abs(zz + z - hole[1]) < hole[3] / 2)) if hole else None)
        for x in (-1, 1): round_box('pli', (.0016, .008, h - .0004), .0004, (x * (w / 2 - .0008), .0051, z), black.m, parent, bevel=.0003)
        for x in (-1, 1): round_box('pli', (w - .0004, .008, .0016), .0004, (0, .0051, z + x * (h / 2 - .0008)), black.m, parent, bevel=.0003)
    bay = .0432
    for k in range(1, 5): cover(ZT - bay * (k + .5), MW, bay - .0004)
    ZL = ZT - 5 * bay; hf = ZL - Z0; FZ = ZL - .0262; cover(Z0 + hf / 2, MW, hf - .0004, (0, FZ, .1030, .0272))
    # --- Plextor PX-716A
    z = ZT - bay / 2; y0 = -.0006; BW, BH = .1474, .0416
    drive = round_box('graveur', (BW, .030, BH), .0008, (0, y0 + .015, z), bezel.m, parent, bevel=.0004)
    TZ = z + .0072; cut(drive, round_box('c', (.1326, .024 if tray else .0020, .0176), .0010, (0, y0, TZ), None, parent, bevel=.0001))
    tx = -.128 if tray else 0; lid_y = y0 + tx + .0002
    lid = round_box('tiroir', (.1318, .0040, .0168), .0009, (0, lid_y + .0020, TZ), bezel.m, parent, bevel=.0004); cut(lid, round_box('c', (.1312, .0010, .0050), .0004, (0, lid_y, TZ - .0057), None, parent, bevel=.0001)); round_box('tiroir_bas', (.1310, .0010, .0048), .0003, (0, lid_y + .0008, TZ - .0057), gloss.m, parent, bevel=.0001)
    ink = (.50, .51, .53); decal('plextor', .0215, .0215 * 160 / 700, (-.0500, lid_y - .00003, TZ + .0014), parent, color=ink); decal('px716', .0132, .0132 * 110 / 420, (.0560, lid_y - .00003, TZ + .0012), parent, color=ink)
    decal('logos', .0385, .0385 * 190 / 810, (.0215, y0 - .00003, z - .0118), parent, color=(.42, .43, .45))
    cut(drive, round_box('c', (.0168, .0024, .0064), .0009, (.0528, y0, z - .0125), None, parent, bevel=.0001)); round_box('ejection', (.0160, .0030, .0056), .0008, (.0528, y0 + .0011, z - .0125), gloss.m, parent, bevel=.0005)
    bm = bmesh.new(); bm.faces.new([bm.verts.new((x, 0, q)) for x, q in ((-.0013, 0), (.0013, 0), (0, .0011))]); from_bm('triangle', bm, Mat('gravure', color=(.09, .09, .10), rough=.4), parent, 0).location = (.0528, y0 - .00044, z - .0123); round_box('trait', (.0026, .00004, .0003), .0001, (.0528, y0 - .00042, z - .0133), Mat('gravure2', color=(.09, .09, .10), rough=.4).m, parent, bevel=.00001)
    lathe('trombone', [(0, .0001), (.0008, .0001), (.0008, -.002)], pit.m, parent, (-.0130, y0 - .0001, z - .0078), (90, 0, 0), 32)
    lathe('voyant_creux', [(.0014, .0002), (.0021, .0003), (.0023, 0)], bezel.m, parent, (-.0268, y0, z - .0128), (90, 0, 0), 40); led = lambda name, c, p, base=(.02, .02, .02): Mat(name, color=base, rough=.22, emit=c, power=p).m
    lathe('voyant', [(0, .0009), (.0008, .0007), (.0014, .0002)], led('voyant_dvd', (.25, 1, .22), 7. if tray and lit else 0., (.05, .06, .05)), parent, (-.0268, y0, z - .0128), (90, 0, 0), 40)
    if tray:
        grey = Mat('plateau', color=(.030, .031, .033), rough=.34).surface(grain=2300, depth=.00003, edge=.0004, spread=.06, dust=.05); py = lid_y + .0040; pl = .134
        plate = round_box('plateau', (.1290, pl, .0070), .0030, (0, py + pl / 2 - .002, TZ + .0014), grey.m, parent, axis='z', bevel=.0005); cy_ = lid_y + .0665; top = TZ + .0049
        cut(plate, lathe('c', [(0, -.0026), (.0607, -.0026), (.0610, .0004), (.0610, .01), (0, .01)], None, parent, (0, cy_, top), n=160)); cut(plate, lathe('c', [(0, -.0040), (.0405, -.0040), (.0410, .001), (0, .001)], None, parent, (0, cy_, top - .0022), n=128)); cut(plate, round_box('c', (.040, .100, .02), .020, (0, cy_ + .030, top - .004), None, parent, axis='z', bevel=.0001))
        parent['cd'] = (0, cy_, top - .0024)
    # --- lecteur de disquettes
    z = FZ; y1 = .0004; f = round_box('lecteur_a', (.1012, .026, .0252), .0008, (0, y1 + .013, z), bezel.m, parent, bevel=.0004); slot = z + .0048
    cut(f, round_box('c', (.0930, .012, .0040), .0005, (0, y1, slot), None, parent, bevel=.0001)); cut(f, round_box('c', (.0400, .0062, .0104), .0016, (-.002, y1, slot - .0034), None, parent, bevel=.0001)); cut(f, round_box('c', (.0930, .0016, .0062), .0006, (0, y1, slot), None, parent, bevel=.0001))
    round_box('etat_vide_trappe', (.0924, .0008, .0038), .0004, (0, y1 + .0032, slot), gloss.m, parent, bevel=.0002)
    cut(f, round_box('c', (.0166, .016, .0060), .0006, (.0345, y1, z - .0070), None, parent, bevel=.0001)); round_box('etat_vide_ejecter', (.0158, .010, .0052), .0006, (.0345, y1 + .0016, z - .0070), bezel.m, parent, bevel=.0005)
    round_box('etat_plein_ejecter', (.0158, .0140, .0052), .0006, (.0345, y1 - .0024, z - .0070), bezel.m, parent, bevel=.0005); round_box('etat_plein_disquette', (.0900, .010, .0032), .0004, (0, y1 + .0060, slot - .0001), Mat('disquette_dedans', color=(.020, .036, .095), rough=.38).surface(grain=2300, depth=.00004, edge=.0004, dust=.1).m, parent, bevel=.0004)
    round_box('voyant_a', (.0050, .0014, .0020), .0004, (-.0350, y1 + .0002, z - .0070), led('voyant_disquette', (.2, 1, .2), 0., (.10, .13, .09)), parent, bevel=.0002)
    # --- platine : voyants, reset, marche
    PZ = .1005; r = .0170; R0 = -HX + .0002; L = .0905; pts = [(R0, -r), (R0 + L - r, -r)] + [(R0 + L - r + r * math.sin(a), -r * math.cos(a)) for a in [i / 32 * math.pi for i in range(1, 32)]] + [(R0 + L - r, r), (R0, r)]
    def plate_(pts, z, mat, y=-.0026, t=.0060, e=.0006): return loft('platine', [[(x, y + d, z + q) for x, q in inset(pts, i)] for d, i in ((0, e), (e * .3, e * .3), (e, 0), (t, 0))], mat, parent)
    pl = plate_(pts, PZ, silver); X = lambda mm: R0 + mm / 1000
    for x, rr in ((36.8 + 9.2, .0054), (36.8 + 36.0, .0116)):
        cut(pl, lathe('c', [(0, -.02), (rr, -.02), (rr, .02), (0, .02)], None, parent, (X(x), 0, PZ + .0003), (90, 0, 0), 96)); lathe('fond_bouton', [(0, -.004), (rr + .001, -.004)], pit.m, parent, (X(x), 0, PZ + .0003), (90, 0, 0), 64)
        q = rr - .00045; lathe('bouton', [(0, .0052 if rr > .01 else .0040), (q * .45, .0050 if rr > .01 else .0039), (q * .8, .0044 if rr > .01 else .0036), (q * .95, .0036 if rr > .01 else .0031), (q, .0028), (q, -.003)], silver.m, parent, (X(x), 0, PZ + .0003), (90, 0, 0), 128)
    for x, n_, c, p in ((13.5, 'voyant_marche', (.02, .16, 1.), 14.), (27.0, 'voyant_hdd', (1, .20, .02), 2.4)):
        cut(pl, lathe('c', [(0, -.02), (.0013, -.02), (.0013, .02), (0, .02)], None, parent, (X(x), 0, PZ + .0004), (90, 0, 0), 32)); lathe(n_, [(0, .0027), (.0007, .0024), (.0012, .0014), (.0012, -.001)], led(n_, c, p if lit else 0., (.05, .055, .07)), parent, (X(x), 0, PZ + .0004), (90, 0, 0), 32)
    decal('boutons', .090, .034, (R0 + .045, -.00263, PZ), parent, color=(.06, .065, .08))
    if lit:   # la lueur bleue sur la platine
        l = bpy.data.lights.new('halo', 'POINT'); l.color = (.05, .22, 1); l.energy = .0035; l.shadow_soft_size = .002; o = link(bpy.data.objects.new('halo', l), parent); o.location = (X(13.5), -.0062, PZ)
    # --- le casque de la marque, en relief
    em = empty('embleme', (.0480, -.0006, PZ), (0, 0, 0), parent)
    def ribbon(name, a0, a1, r0, r1, taper=0.):
        n = 40; o_, i_ = [], []
        for k in range(n + 1): t = k / n; a = rad(a0 + (a1 - a0) * t); w = 1 - taper * t; o_.append((r1 * math.cos(a), r1 * math.sin(a))); rr = r1 - (r1 - r0) * w; i_.append((rr * math.cos(a), rr * math.sin(a)))
        pts = o_ + i_[::-1]; loft(name, [[(x * k, y, z * k) for x, z in pts] for y, k in ((0, 1), (-.0016, 1), (-.0021, .985))], silver.m, em, angle=30)
    ribbon('crete', 60, 262, .0088, .0126, .75); ribbon('arc', 40, 318, .0042, .0074, 0.)
    for k in (-1, 0, 1): round_box('barre', (.0072, .0022, .0014), .0003, (.0068, -.0011, k * .0024), silver.m, em, bevel=.0002)
    # --- prises
    IZ = .0308; IW, IH = .096, .0222; ip = round_box('prises', (IW, .0070, IH), .0010, (0, .0008, IZ), silver.m, parent, bevel=.0005); metal = Mat('metal', color=(.62, .62, .63), metal=1., rough=.25)
    cut(ip, [round_box('c', (.0142, .03, .0066), .0004, (x, 0, IZ + .0014), None, parent, bevel=.0001) for x in (-.0300, -.0124)] + [round_box('c', (.0112, .03, .0064), .0010, (.0316, 0, IZ + .0014), None, parent, bevel=.0001)])
    for x in (-.0300, -.0124):
        s_ = round_box('usb', (.0136, .012, .0060), .0004, (x, .0036, IZ + .0014), metal.m, parent, bevel=.0002); cut(s_, round_box('c', (.0124, .012, .0048), .0002, (x, .0020, IZ + .0014), None, parent, bevel=.0001)); round_box('usb_noir', (.0122, .010, .0020), .0002, (x, .0040, IZ + .0026), pit.m, parent, bevel=.0001); round_box('usb_fond', (.0124, .001, .0048), .0002, (x, .0075, IZ + .0014), pit.m, parent, bevel=.0001)
    for x, c in ((.0040, (.60, .16, .28)), (.0180, (.12, .46, .14))):
        cut(ip, lathe('c', [(0, -.02), (.0040, -.02), (.0040, .02), (0, .02)], None, parent, (x, 0, IZ + .0014), (90, 0, 0), 48)); lathe('jack', [(.0040, .0030), (.0037, .0034), (.0024, .0034), (.0021, .0028), (.0018, .0020), (.0018, -.006)], Mat('jack', color=c, rough=.35).m, parent, (x, .0006, IZ + .0014), (90, 0, 0), 64); lathe('jack_trou', [(0, -.004), (.0019, -.004)], pit.m, parent, (x, .0006, IZ + .0014), (90, 0, 0), 32)
    round_box('firewire', (.0106, .010, .0058), .0008, (.0316, .0040, IZ + .0014), pit.m, parent, bevel=.0002); round_box('firewire_l', (.0070, .008, .0018), .0002, (.0312, .0020, IZ + .0014), bezel.m, parent, bevel=.0001)
    decal('prises', IW, IH, (0, -.00275, IZ), parent, color=(.06, .065, .08))
    return W, H, D
