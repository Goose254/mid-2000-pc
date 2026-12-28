from lib import *
def monitor(parent, screen_image, power):
    """Samsung SyncMaster 959NF : 19 pouces a tube plat, cadre droit, dos en selle perfore, pied rond."""
    front = Mat('ivoire', color=(.585, .575, .515), rough=.44, spec=.45).surface(grain=2300, depth=.00006, edge=.0007, dust=.16, spread=.08)
    W, H = .452, .412; SW, SH, UP = .366, .275, .0165; B = -H / 2; YD = .19
    # dos : un ton plus chaud, lisere bleu sur le plateau, trous en arcs sur les flancs
    back = Mat('ivoire_dos', color=(.60, .565, .475), rough=.50, spec=.4); co = back.n('SeparateXYZ'); back.l(back.coord(), co.inputs[0]); x, y, z = co.outputs; M = back.math
    e = M('SQRT', M('ADD', M('POWER', M('DIVIDE', x, .222), 2.), M('POWER', M('DIVIDE', M('SUBTRACT', y, .05), .150), 2.))); band = M('MULTIPLY', M('MULTIPLY', M('GREATER_THAN', e, .925), M('LESS_THAN', e, .985)), M('GREATER_THAN', z, H / 2 - .012))
    dy, dz = M('SUBTRACT', y, .52), M('SUBTRACT', z, -.30); rr = M('SQRT', M('ADD', M('MULTIPLY', dy, dy), M('MULTIPLY', dz, dz))); an = M('ARCTAN2', dz, dy); P = .0088
    q = M('DIVIDE', rr, P); ring = M('FLOOR', q); u = M('SUBTRACT', M('FRACT', q), .5); v = M('SUBTRACT', M('FRACT', M('ADD', M('MULTIPLY', an, 46.), M('MULTIPLY', ring, .5))), .5); v = M('DIVIDE', M('MULTIPLY', v, rr), 46. * P)
    dot = M('LESS_THAN', M('ADD', M('MULTIPLY', u, u), M('MULTIPLY', v, v)), .055); geo = back.n('NewGeometry'); nn = back.n('SeparateXYZ'); vt = back.n('VectorTransform'); vt.vector_type = 'NORMAL'; vt.convert_from = 'WORLD'; vt.convert_to = 'OBJECT'; back.l(geo.outputs['Normal'], vt.inputs[0]); back.l(vt.outputs[0], nn.inputs[0])
    flank = M('MULTIPLY', M('GREATER_THAN', M('ABSOLUTE', nn.outputs[0]), .6), M('MULTIPLY', M('MULTIPLY', M('GREATER_THAN', rr, .21), M('LESS_THAN', rr, .425)), M('GREATER_THAN', y, .075))); holes = M('MULTIPLY', dot, flank)
    back.into(back.mix(holes, back.mix(band, (.60, .565, .475), (.27, .33, .62)), (.004, .004, .004)), 'color'); back.surface(grain=2300, depth=.00006, edge=.0008, dust=.30, spread=.08)
    dark = Mat('vide', color=(.010, .010, .010), rough=.8); ink = (.075, .080, .10)
    fy = lambda x: 0.
    bow = lambda x, y, z: (x, y + fy(x) * (1 if y < .006 else max(0, 1 - (y - .006) / .04)), z)
    # --- facade : levre du tube, biseau, face, arete, chant
    secs = [(.020, SW - .004, SH - .004, .004, 0, UP), (.0118, SW, SH, .0045, 0, UP), (.0112, SW + .0012, SH + .0012, .0050, 0, UP), (.0030, SW + .0118, SH + .0118, .0068, 0, UP), (.0012, SW + .0140, SH + .0140, .0078, 0, UP), (.0003, SW + .0160, SH + .0160, .0086, 0, UP), (0, SW + .0184, SH + .0184, .0096, 0, UP),
            (0, W - .0090, H - .0090, .0085), (.0004, W - .0060, H - .0060, .0092), (.0016, W - .0030, H - .0030, .0100), (.0040, W - .0008, H - .0008, .0106), (.0072, W, H, .0110), (.0480, W + .0012, H + .0012, .0114), (.0486, W + .0002, H + .0002, .0110)]
    body = yloft('moniteur', secs, front, parent, cap0=False, cap1=False)
    door, knob = (0, B + .0148, .1360, .0296), (.1228, B + .0300, .0205, .0205)
    for cx, cz, w, h in (door, knob): cut(body, round_box('c', (w, .012, h), .0010, (cx, 0, cz), None, parent, bevel=.0001))
    cut(body, lathe('c', [(0, -.02), (.0017, -.02), (.0017, .02), (0, .02)], None, parent, (.1000, 0, B + .0290), (90, 0, 0), 32)); flat(body)
    d = round_box('volet_reglages', (door[2] - .0009, .010, door[3] - .0007), .0008, (door[0], .0052, door[1] - .0001), front, parent, bevel=.0005); flat(d)
    lathe('repere_volet', [(0, .0001), (.0010, .0001), (.0010, -.0004)], Mat('repere_volet', color=(.42, .41, .37), rough=.5).m, parent, (0, 0, B + .0165), (90, 0, 0), 24)
    k = round_box('marche_ecran', (knob[2] - .0010, .010, knob[3] - .0010), .0008, (knob[0], fy(knob[0]) + .0050, knob[1]), front, parent, bevel=.0006)
    cut(k, round_box('c', (.0105, .0006, .0105), .0008, (knob[0], fy(knob[0]), knob[1]), None, parent, bevel=.0001)); flat(k)
    led = Mat('voyant_ecran', color=(.02, .05, .02), rough=.3, emit=(1, .42, .05) if power == 0 else (.18, 1, .22), power=1.6 if power == 0 else 4.); lathe('voyant_e', [(0, .0004), (.0010, .0002), (.0015, -.0004), (.0015, -.003)], led.m, parent, (.1000, fy(.1), B + .0290), (90, 0, 0), 40)
    ty = lambda x: fy(x) - .00006
    decal('samsung', .0560, .0560 * 160 / 900, (-.1545, ty(-.1545), B + .0622), parent, color=ink); decal('syncmaster', .0600, .0600 * 140 / 760, (.1500, ty(.15), B + .0530), parent, color=ink)
    decal('zone', .0245, .0245, (.1310, ty(.131) - .00006, H / 2 - .0245), parent, sticker=True, rough=.18); decal('tco', .0285, .0285, (.1610, ty(.161) - .00006, H / 2 - .0245), parent, sticker=True, rough=.18)
    # --- dos : plateau en demi-lune, puis la selle qui descend vers l'arriere
    def section(y):
        t = (y - .0486) / (.415 - .0486); zt0 = H / 2
        wb = W * (1 - .30 * max(0, t) ** 1.25); zb = B + .105 * max(0, t) ** 1.15; k = min(1, max(0, (y - .05) / (YD - .05))); wd = max(.12, .444 * math.sqrt(max(0, 1 - k ** 2.4))) if y < YD else .12
        f = min(1, max(0, (y - YD * .93) / (.36 - YD * .93))); drop = .098 * (1 - (1 - f) ** 2.1); zt = zt0 - drop - .020 * max(0, (y - .36) / .055) ** 2; ws = min(wb, W - .004); s = min(1, max(0, (y - .06) / .15)); zs = zt - .006 - .060 * s * s * (3 - 2 * s) * (1 - .5 * f)
        wd = min(wd, ws - .016 - .02 * s); rs = .010 + .055 * s
        return [(px, y, pz) for px, pz in rounded([(-wb / 2, zb, .012 + .012 * t), (wb / 2, zb, .012 + .012 * t), (ws / 2, zs, rs), (wd / 2, zt, .008 + .035 * s), (-wd / 2, zt, .008 + .035 * s), (-ws / 2, zs, rs)], 12)]
    ys = [.0486 + (.415 - .0486) * i / 60 for i in range(61)]; rings = [section(y) for y in ys]; last = rings[-1]; cz = sum(p[2] for p in last) / len(last)
    for dy_, sc in ((.004, .985), (.0065, .955), (.0075, .92)): rings.append([(p[0] * sc, .415 + dy_, cz + (p[2] - cz) * sc) for p in last])
    loft('dos', rings, back, parent, angle=28)
    round_box('gorge', (W - .004, .0012, H - .004), .010, (0, .0484, 0), dark, parent, bevel=.0002)
    # --- la dalle : verre plat, et l'image juste derriere
    bm = bmesh.new(); nx, nz, R = 72, 54, 14.; uv = bm.loops.layers.uv.new('uv'); g = []
    for j in range(nz + 1):
        row = []
        for i in range(nx + 1): px, pz = (i / nx - .5) * (SW + .001), (j / nz - .5) * (SH + .001); row.append((bm.verts.new((px, .0105 + (R - math.sqrt(R * R - px * px - pz * pz)), pz + UP)), i / nx, j / nz))
        g.append(row)
    for j in range(nz):
        for i in range(nx):
            qd = (g[j][i], g[j][i + 1], g[j + 1][i + 1], g[j + 1][i]); f = bm.faces.new([a[0] for a in qd])
            for lp, a in zip(f.loops, qd): lp[uv].uv = (a[1], a[2])
    glass = Mat('tube', color=(.021, .024, .023), rough=.35, spec=.2, coat=1., coat_rough=.018); uvc = glass.coord('UV'); mp = glass.n('Mapping'); kk = 1.035; mp.inputs['Scale'].default_value = (kk, kk, 1); mp.inputs['Location'].default_value = (-(kk - 1) / 2, -(kk - 1) / 2, 0); glass.l(uvc, mp.inputs[0])
    glass.into(glass.mix(1., glass.image(screen_image, coord=mp.outputs[0], extension='CLIP').outputs[0], (1, 1, 1), 'MULTIPLY'), 'emit'); glass.set(power=power); glass.into(glass.ramp(glass.noise(16, 8, rough=.7), (.42, .012), (.75, .075)), 'coat_rough'); from_bm('tube', bm, glass.m, parent, 0)
    # --- pied : col, puis large soucoupe
    foot = Mat('ivoire_pied', color=(.555, .530, .455), rough=.48).surface(grain=2300, depth=.00006, edge=.001, dust=.45); F = B - .062
    lathe('pied_ecran', [(0, 0), (.1160, 0), (.1215, .0012), (.1235, .0040), (.1228, .0066), (.1180, .0092), (.1000, .0142), (.0830, .0205), (.0735, .0290), (.0705, .0380), (.0720, .0455), (.0760, .0520), (.0780, .0600), (0, .0600)], foot.m, parent, (0, .165, F), n=192)
    round_box('semelle', (.30, .22, .014), .02, (0, .17, B - .0035), foot.m, parent, axis='z', bevel=.004)
    # --- le Post-it, colle au coin, qui rebique
    bm = bmesh.new(); n = 24; uv = bm.loops.layers.uv.new('uv'); s = .062; g = []
    for j in range(n + 1):
        t = 1 - j / n; row = []
        for i in range(n + 1): row.append((bm.verts.new((i / n * s, -.0004 - .0105 * t ** 2.6 * (1 + .35 * (i / n)), -t * s + .0007 * t * math.sin(i / n * 3))), i / n, j / n))
        g.append(row)
    for j in range(n):
        for i in range(n):
            qd = (g[j][i], g[j][i + 1], g[j + 1][i + 1], g[j + 1][i]); f = bm.faces.new([a[0] for a in qd])
            for lp, a in zip(f.loops, qd): lp[uv].uv = (a[1], a[2])
    note = Mat('postit', rough=.75, spec=.2, sss=.15); note.into(note.image('postit.png', coord=note.coord('UV')).outputs[0], 'color'); p = from_bm('postit', bm, note.m, parent, 0); p.location = (-W / 2 - .0235, -.0006, -.030); p.rotation_euler = (0, rad(3.2), 0)
    return SW, SH, UP
