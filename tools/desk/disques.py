from lib import *
# teintes des longueurs d'onde, et de combien le sillon de 1,6 micron incline leur reflet
WAVES = [(.420, (.16, .02, .62)), (.460, (.03, .10, .95)), (.495, (.0, .50, .55)), (.530, (.06, .90, .06)), (.565, (.42, .80, .0)), (.595, (.85, .42, .0)), (.635, (.95, .06, .0)), (.670, (.42, .0, .0))]
def rainbow(m, base, rough, first, pitch=1.6, streak=.09):
    """Somme de reflets : l'ordre 0, blanc, et l'ordre 1 de chaque couleur, de part et d'autre."""
    geo = m.n('NewGeometry'); N = geo.outputs['Normal']; sep = m.n('SeparateXYZ'); m.l(m.coord(), sep.inputs[0]); cb = m.n('CombineXYZ'); m.l(sep.outputs[0], cb.inputs[0]); m.l(sep.outputs[1], cb.inputs[1])
    vt = m.n('VectorTransform'); vt.vector_type = 'VECTOR'; vt.convert_from = 'OBJECT'; vt.convert_to = 'WORLD'; m.l(cb.outputs[0], vt.inputs[0]); nz = m.n('VectorMath', operation='NORMALIZE'); m.l(vt.outputs[0], nz.inputs[0]); R = nz.outputs[0]
    def lobe(color, r, tilt=None):
        g = m.n('BsdfGlossy'); g.inputs['Roughness'].default_value = r
        if isinstance(color, tuple): g.inputs[0].default_value = (*color, 1)
        else: m.l(color, g.inputs[0])
        if tilt is not None:
            sc = m.n('VectorMath', operation='SCALE'); m.l(R, sc.inputs[0]); sc.inputs['Scale'].default_value = tilt; ad = m.n('VectorMath', operation='ADD'); m.l(N, ad.inputs[0]); m.l(sc.outputs[0], ad.inputs[1]); nn = m.n('VectorMath', operation='NORMALIZE'); m.l(ad.outputs[0], nn.inputs[0]); m.l(nn.outputs[0], g.inputs['Normal'])
        return g.outputs[0]
    tot = lobe(base, rough)
    for lam, c in WAVES:
        for s, g_ in ((-1, 1.), (1, 1.), (-2, 1.), (2, 1.)):
            a = m.n('AddShader'); m.l(tot, a.inputs[0]); m.l(lobe(tuple(first * g_ * x for x in c), streak, s * lam / (2 * pitch)), a.inputs[1]); tot = a.outputs[0]
    return tot
def coat(m, shader, ior=1.55, rough=.02):
    """Le polycarbonate par-dessus."""
    g = m.n('BsdfGlossy'); g.inputs['Roughness'].default_value = rough; fr = m.n('Fresnel'); fr.inputs[0].default_value = ior; mx = m.n('MixShader'); m.l(fr.outputs[0], mx.inputs[0]); m.l(shader, mx.inputs[1]); m.l(g.outputs[0], mx.inputs[2]); return mx.outputs[0]
def out(m, shader): m.l(shader, m.t.nodes['Material Output'].inputs[0]); return m.m
def fresnel(m, ior):
    """La meme brillance des deux cotes de la paroi."""
    g = m.n('NewGeometry'); fr = m.n('Fresnel'); m.l(m.math('ADD', m.math('MULTIPLY', g.outputs['Backfacing'], 1 / ior - ior), ior), fr.inputs[0]); return fr.outputs[0]
_M = {}
def materials():
    if _M: return _M
    # face gravee : le colorant bleu-vert, sous un miroir d'argent
    d = Mat('cd_donnees'); _M['data'] = out(d, coat(d, rainbow(d, (.11, .20, .20), .035, .46, streak=.032)))
    # face imprimee : vernis argente ; les sillons se devinent dessous
    def printed(name, hand, file='cd_face.png'):
        m = Mat(name); xy = m.coord(); im = m.image(file, coord=xy, scale=(1 / .12, 1 / .12, 1), loc=(.5, .5, 0), raw=True, extension='CLIP').outputs[0]
        if hand: im2 = m.image('cd_main.png', coord=xy, scale=(1 / .12, 1 / .12, 1), loc=(.5, .5, 0), raw=True, extension='CLIP').outputs[0]; im = m.math('MAXIMUM', im, m.math('MULTIPLY', im2, .96))
        silver = rainbow(m, (.50, .505, .51), .22, .10, streak=.16); df = m.n('BsdfDiffuse'); df.inputs[0].default_value = (.60, .61, .62, 1); mx = m.n('MixShader'); mx.inputs[0].default_value = .30; m.l(silver, mx.inputs[1]); m.l(df.outputs[0], mx.inputs[2])
        ink = m.n('BsdfDiffuse'); ink.inputs[0].default_value = (.012, .013, .018, 1); m2 = m.n('MixShader'); m.l(im, m2.inputs[0]); m.l(mx.outputs[0], m2.inputs[1]); m.l(ink.outputs[0], m2.inputs[2]); return out(m, coat(m, m2.outputs[0], 1.40, .10))
    _M['face'] = printed('cd_face', False); _M['ecrit'] = printed('cd_ecrit', True)
    _M['rw'] = printed('cd_rw', False, 'cd_rw.png')
    # disque holographique : le reflet fait presque tout, l'encre flotte dessus
    def painted(name, file, holo):
        m = Mat(name); t = m.image(file, coord=m.coord(), scale=(1 / .12, 1 / .12, 1), loc=(.5, .5, 0), extension='CLIP'); df = m.n('BsdfDiffuse'); m.l(t.outputs[0], df.inputs[0])
        if holo:
            base = rainbow(m, (.42, .44, .46), .10, .34, streak=.12); bk = m.n('BsdfDiffuse'); bk.inputs[0].default_value = (.46, .50, .52, 1); mb = m.n('MixShader'); mb.inputs[0].default_value = .28; m.l(base, mb.inputs[1]); m.l(bk.outputs[0], mb.inputs[2]); mx = m.n('MixShader'); m.l(t.outputs[1], mx.inputs[0]); m.l(mb.outputs[0], mx.inputs[1]); m.l(df.outputs[0], mx.inputs[2]); return out(m, coat(m, mx.outputs[0], 1.40, .05))
        return out(m, coat(m, df.outputs[0], 1.42, .12))
    _M['windows'] = painted('cd_windows', 'cd_windows.png', True); _M['pilotes'] = painted('cd_pilotes', 'cd_pilotes.png', False)
    # plastique clair, mince
    m = Mat('polycarbonate'); tr = m.n('BsdfTransparent'); tr.inputs[0].default_value = (.93, .955, .955, 1); gl = m.n('BsdfGlossy'); gl.inputs['Roughness'].default_value = .035; k = m.math('ADD', m.math('MULTIPLY', fresnel(m, 1.58), 1.5), .015); mx = m.n('MixShader'); m.l(k, mx.inputs[0]); m.l(tr.outputs[0], mx.inputs[1]); m.l(gl.outputs[0], mx.inputs[2]); _M['clair'] = out(m, mx.outputs[0])
    e = Mat('cd_tranche', color=(.30, .40, .39), rough=.12, spec=.6, alpha=.75); _M['bord'] = e.m
    _M['bande'] = Mat('cd_bande', color=(.52, .54, .55), metal=1., rough=.10).m
    return _M
def flat_ring(name, r0, r1, z, mat, parent, up=True, n=192):
    bm = bmesh.new(); a = [[bm.verts.new((r * math.cos(2 * math.pi * i / n), r * math.sin(2 * math.pi * i / n), z)) for i in range(n)] for r in (r0, r1)]
    for i in range(n):
        q = (a[0][i], a[1][i], a[1][(i + 1) % n], a[0][(i + 1) % n]); bm.faces.new(q if up else q[::-1])
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free(); return finish(link(bpy.data.objects.new(name, me), parent), mat, 0)
def disc(parent, loc=(0, 0, 0), rot=(0, 0, 0), hand=False, full=True, face=None):
    """120 mm, trou de 15, moyeu clair avec son jonc d'empilage, bande miroir, puis la couche."""
    M = materials(); e = empty('cd', loc, rot, parent); t = .0012
    flat_ring('cd_dessus', .0228, .0586, t + .00001, M[face or ('ecrit' if hand else 'face')], e); flat_ring('cd_dessous', .0228, .0586, .00001, M['data'], e, False)
    lathe('cd_tranche', [(.0586, 0), (.0597, 0), (.0600, .0003), (.0600, .0009), (.0597, t), (.0586, t)], M['bord'], e, n=192, angle=40)
    if full:
        flat_ring('cd_miroir', .0205, .0228, t + .00001, M['bande'], e); flat_ring('cd_miroir2', .0205, .0228, .00001, M['bande'], e, False)
        lathe('cd_moyeu', [(.0075, .0001), (.0075, .0011), (.0076, t), (.0165, t), (.0166, t - .0002), (.0171, t - .0002), (.0172, t), (.0205, t), (.0205, 0), (.0183, 0), (.0181, -.0002), (.0174, -.0002), (.0172, 0), (.0076, 0)], M['clair'], e, n=160, angle=40, close=True)
    return e
def spindle(parent):
    """Boite de 50 CD-R : socle evase bleu nuit, manchon imprime, cloche claire, axe noir."""
    base = Mat('socle_cd', color=(.010, .022, .105), rough=.26, spec=.5).surface(grain=2000, depth=.00002, edge=.0005, spread=.05, dust=.12)
    lathe('socle_cd', [(0, .001), (.0665, .001), (.0672, 0), (.0692, 0), (.0702, .0008), (.0704, .0024), (.0697, .0036), (.0684, .0046), (.0672, .0064), (.0664, .0092), (.0660, .0128), (.0655, .0140), (.0644, .0142), (.0640, .0132), (.0612, .0130), (.0200, .0130), (.0196, .0136), (0, .0136)], base.m, parent, n=192)
    post = Mat('axe_cd', color=(.012, .012, .014), rough=.3).surface(grain=2000, depth=.00002, edge=.0004, spread=.05)
    lathe('axe_cd', [(.0071, .012), (.0071, .0800), (.0066, .0822), (.0052, .0830), (0, .0831)], post.m, parent, n=96)
    random.seed(5); N = 41
    for i in range(N): disc(parent, (random.uniform(-.0002, .0002), random.uniform(-.0002, .0002), .0134 + i * .00135), (0, 0, random.uniform(0, 360) if i < N - 1 else -28), full=i > N - 3)
    # manchon de papier brillant, juste derriere la cloche
    n = 192; H0, H1, R = .0150, .0745, .0621; bm = bmesh.new(); uv = bm.loops.layers.uv.new('uv'); v = [[bm.verts.new((R * math.cos(2 * math.pi * i / n), R * math.sin(2 * math.pi * i / n), z)) for i in range(n)] for z in (H0, H1)]
    for i in range(n):
        j = (i + 1) % n; fc = bm.faces.new((v[0][i], v[0][j], v[1][j], v[1][i]))
        for lp, c in zip(fc.loops, ((i / n, 0), ((i + 1) / n, 0), ((i + 1) / n, 1), (i / n, 1))): lp[uv].uv = c
    p = Mat('manchon', rough=.30, spec=.5); p.into(p.image('manchon.png', coord=p.coord('UV')).outputs[0], 'color'); me = bpy.data.meshes.new('manchon'); bm.to_mesh(me); bm.free(); finish(link(bpy.data.objects.new('manchon', me), parent), p, 0)
    c = Mat('cloche'); tr = c.n('BsdfTransparent'); tr.inputs[0].default_value = (.955, .965, .97, 1); gl = c.n('BsdfGlossy'); c.l(c.ramp(c.noise(30, 8, rough=.7), (.45, .018), (.82, .11)), gl.inputs['Roughness']); k = c.math('ADD', c.math('MULTIPLY', fresnel(c, 1.5), 1.25), .008); mx = c.n('MixShader'); c.l(k, mx.inputs[0]); c.l(tr.outputs[0], mx.inputs[1]); c.l(gl.outputs[0], mx.inputs[2]); shell = out(c, mx.outputs[0])
    lathe('cloche', [(.0638, .0136), (.0634, .0160), (.0630, .0820), (.0626, .0846), (.0612, .0862), (.0590, .0868), (.0560, .0862), (.0140, .0862), (.0128, .0868), (.0122, .0884), (.0108, .0894), (0, .0896)], shell, parent, n=192)
    lathe('cloche_bord', [(.0640, .0136), (.0648, .0137), (.0648, .0150), (.0638, .0153)], shell, parent, n=192)
