import bpy, bmesh, math, random
from mathutils import Vector, Matrix
S = __file__.replace(chr(92), '/').rsplit('/', 1)[0] + '/.work/'      # textures, scenes et rendus
rad = math.radians

def link(o, parent=None):
    bpy.context.scene.collection.objects.link(o)
    if parent: o.parent = parent
    return o
def empty(name, loc=(0, 0, 0), rot=(0, 0, 0), parent=None):
    e = bpy.data.objects.new(name, None); e.location = loc; e.rotation_euler = [rad(a) for a in rot]; return link(e, parent)
def finish(o, mat, angle=35):
    me = o.data
    if mat: me.materials.append(getattr(mat, 'm', mat))
    me.shade_smooth()
    if angle: me.set_sharp_from_angle(angle=rad(angle))
    return o
def from_bm(name, bm, mat, parent=None, angle=35):
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    return finish(link(bpy.data.objects.new(name, me), parent), mat, angle)

def rrect(w, h, r, n=10, m=5, cx=0, cy=0):
    """Contour d'un rectangle arrondi ; toujours le meme nombre de points."""
    r = min(r, w / 2 - 1e-5, h / 2 - 1e-5); out = []
    for i, (sx, sy) in enumerate(((1, 1), (-1, 1), (-1, -1), (1, -1))):
        ox, oy, a0 = sx * (w / 2 - r), sy * (h / 2 - r), i * math.pi / 2
        arc = [(ox + r * math.cos(a0 + k / n * math.pi / 2), oy + r * math.sin(a0 + k / n * math.pi / 2)) for k in range(n + 1)]
        nsx, nsy = ((-1, 1), (-1, -1), (1, -1), (1, 1))[i]
        a1 = (i + 1) * math.pi / 2
        end = (nsx * (w / 2 - r) + r * math.cos(a1), nsy * (h / 2 - r) + r * math.sin(a1))
        out += arc + [(arc[-1][0] + (end[0] - arc[-1][0]) * k / m, arc[-1][1] + (end[1] - arc[-1][1]) * k / m) for k in range(1, m)]
    return [(x + cx, y + cy) for x, y in out]

def loft(name, rings, mat, parent=None, cap0=True, cap1=True, angle=35):
    """Peau tendue entre des contours."""
    bm = bmesh.new(); vs = [[bm.verts.new(p) for p in ring] for ring in rings]; n = len(rings[0])
    for a, b in zip(vs, vs[1:]):
        for i in range(n): bm.faces.new((a[i], a[(i + 1) % n], b[(i + 1) % n], b[i]))
    if cap0: bm.faces.new(vs[0])
    if cap1: bm.faces.new(vs[-1])
    return from_bm(name, bm, mat, parent, angle)
def yloft(name, secs, mat, parent=None, **k):
    """Sections (y, w, h, r, cx, cz) le long de la profondeur."""
    return loft(name, [[(x, s[0], z) for x, z in rrect(s[1], s[2], s[3], cx=s[4] if len(s) > 4 else 0, cy=s[5] if len(s) > 5 else 0)] for s in secs], mat, parent, **k)
def zloft(name, secs, mat, parent=None, **k):
    return loft(name, [[(x, y, s[0]) for x, y in rrect(s[1], s[2], s[3], cx=s[4] if len(s) > 4 else 0, cy=s[5] if len(s) > 5 else 0)] for s in secs], mat, parent, **k)
def round_box(name, size, r, loc, mat, parent=None, bevel=.0008, axis='y', **k):
    """Boite aux coins arrondis, aux aretes adoucies ; `loc` est son centre."""
    sx, sy, sz = size; b = bevel; x, y, z = loc
    steps = [(0, b), (b * .3, b * .3), (b, 0)]
    if axis == 'y':
        secs = [(y - sy / 2 + d, sx - 2 * i, sz - 2 * i, max(r - i, 1e-4), x, z) for d, i in steps] + [(y + sy / 2 - d, sx - 2 * i, sz - 2 * i, max(r - i, 1e-4), x, z) for d, i in reversed(steps)]
        return yloft(name, secs, mat, parent, **k)
    secs = [(z - sz / 2 + d, sx - 2 * i, sy - 2 * i, max(r - i, 1e-4), x, y) for d, i in steps] + [(z + sz / 2 - d, sx - 2 * i, sy - 2 * i, max(r - i, 1e-4), x, y) for d, i in reversed(steps)]
    return zloft(name, secs, mat, parent, **k)
def lathe(name, profile, mat, parent=None, loc=(0, 0, 0), rot=(0, 0, 0), n=96, angle=30, close=False):
    """Profil (rayon, hauteur) tourne autour de z."""
    bm = bmesh.new(); rings = []
    for r, z in profile: rings.append([bm.verts.new((max(r, 1e-6) * math.cos(2 * math.pi * i / n), max(r, 1e-6) * math.sin(2 * math.pi * i / n), z)) for i in range(n)])
    pairs = list(zip(rings, rings[1:])) + ([(rings[-1], rings[0])] if close else [])
    for a, b in pairs:
        for i in range(n): bm.faces.new((a[i], a[(i + 1) % n], b[(i + 1) % n], b[i]))
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=2e-6)
    o = from_bm(name, bm, mat, parent, angle); o.location = loc; o.rotation_euler = [rad(a) for a in rot]; return o
def cut(o, cutters, solver='EXACT'):
    """Retire des formes, puis les efface."""
    for c in cutters if isinstance(cutters, (list, tuple)) else [cutters]:
        m = o.modifiers.new('cut', 'BOOLEAN'); m.object = c; m.operation = 'DIFFERENCE'; m.solver = solver
    bpy.context.view_layer.update(); dg = bpy.context.evaluated_depsgraph_get()
    me = bpy.data.meshes.new_from_object(o.evaluated_get(dg)); o.modifiers.clear(); old = o.data; o.data = me; bpy.data.meshes.remove(old)
    me.shade_smooth(); me.set_sharp_from_angle(angle=rad(32))
    for c in cutters if isinstance(cutters, (list, tuple)) else [cutters]: bpy.data.objects.remove(c)
    return o
def join(objs, name):
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs: o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]; bpy.ops.object.join(); objs[0].name = name; return objs[0]
def cable(name, pts, r, mat, parent=None):
    c = bpy.data.curves.new(name, 'CURVE'); c.dimensions = '3D'; c.bevel_depth = r; c.bevel_resolution = 4; c.resolution_u = 24
    s = c.splines.new('BEZIER'); s.bezier_points.add(len(pts) - 1)
    for p, co in zip(s.bezier_points, pts): p.co = co; p.handle_left_type = p.handle_right_type = 'AUTO'
    c.materials.append(mat); return link(bpy.data.objects.new(name, c), parent)
def text(body, size, loc, rot, mat, parent=None, font='arial.ttf', align='LEFT', extrude=.00005):
    c = bpy.data.curves.new(body, 'FONT'); c.body = body; c.size = size; c.extrude = extrude; c.align_x = align; c.font = bpy.data.fonts.load('C:/Windows/Fonts/' + font, check_existing=True)
    c.materials.append(mat); o = link(bpy.data.objects.new('t_' + body, c), parent); o.location = loc; o.rotation_euler = [rad(a) for a in rot]; return o
FRONT = (90, 0, 0)

class Mat:
    """Une matiere Principled, avec ce qui la rend vraie : grain, traces, aretes, poussiere."""
    def __init__(self, name, **v):
        self.m = bpy.data.materials.new(name); self.m.use_nodes = True; self.t = self.m.node_tree; self.p = self.t.nodes['Principled BSDF']; self.set(**v)
    NAMES = dict(color='Base Color', rough='Roughness', metal='Metallic', coat='Coat Weight', coat_rough='Coat Roughness', trans='Transmission Weight', ior='IOR', emit='Emission Color', power='Emission Strength', aniso='Anisotropic', spec='Specular IOR Level', film='Thin Film Thickness', sss='Subsurface Weight', alpha='Alpha', sheen='Sheen Weight')
    def set(self, **v):
        for k, x in v.items(): self.p.inputs[self.NAMES[k]].default_value = (*x, 1) if isinstance(x, tuple) and len(x) == 3 else x
        return self
    def n(self, kind, **props):
        node = self.t.nodes.new('ShaderNode' + kind)
        for k, x in props.items():
            if hasattr(node, k): setattr(node, k, x)
            else: node.inputs[k].default_value = x
        return node
    def l(self, a, b): self.t.links.new(a, b)
    def into(self, socket, key): self.l(socket, self.p.inputs[self.NAMES.get(key, key)])
    def ramp(self, socket, *stops):
        r = self.n('ValToRGB'); e = r.color_ramp.elements
        while len(e) < len(stops): e.new(.5)
        for el, (pos, c) in zip(e, stops): el.position = pos; el.color = (*c, 1) if isinstance(c, tuple) else (c, c, c, 1)
        self.l(socket, r.inputs[0]); return r.outputs[0]
    def coord(self, kind='Object'): return self.n('TexCoord').outputs[kind]
    def noise(self, scale, detail=4, stretch=None, rough=.55):
        t = self.n('TexNoise'); t.inputs['Scale'].default_value = scale; t.inputs['Detail'].default_value = detail; t.inputs['Roughness'].default_value = rough; c = self.coord()
        if stretch: mp = self.n('Mapping'); mp.inputs['Scale'].default_value = stretch; self.l(c, mp.inputs[0]); c = mp.outputs[0]
        self.l(c, t.inputs['Vector']); return t.outputs[0]
    def image(self, file, coord=None, scale=None, loc=None, raw=False, extension='REPEAT', interp='Cubic'):
        t = self.n('TexImage'); t.image = bpy.data.images.load(S + 'tex/' + file, check_existing=True); t.extension = extension; t.interpolation = interp
        if raw: t.image.colorspace_settings.name = 'Non-Color'
        c = coord or self.coord()
        if scale or loc: mp = self.n('Mapping'); mp.inputs['Scale'].default_value = scale or (1, 1, 1); mp.inputs['Location'].default_value = loc or (0, 0, 0); self.l(c, mp.inputs[0]); c = mp.outputs[0]
        self.l(c, t.inputs['Vector']); return t
    def mix(self, fac, a, b, kind='MIX'):
        x = self.n('Mix'); x.data_type = 'RGBA'; x.blend_type = kind; x.clamp_result = False
        for s, val in ((x.inputs[0], fac), (x.inputs[6], a), (x.inputs[7], b)):
            if isinstance(val, bpy.types.NodeSocket): self.l(val, s)
            else: s.default_value = (*val, 1) if isinstance(val, tuple) and len(val) == 3 else val
        return x.outputs[2]
    def math(self, op, a, b=0.):
        x = self.n('Math'); x.operation = op
        for s, val in zip(x.inputs, (a, b)):
            if isinstance(val, bpy.types.NodeSocket): self.l(val, s)
            else: s.default_value = val
        return x.outputs[0]
    def surface(self, grain=2600, depth=.00004, edge=.0006, rough=None, spread=.12, dust=0., extra=None):
        """Grain du moule, aretes arrondies, brillance inegale, poussiere sur ce qui regarde le plafond."""
        bev = self.n('Bevel', samples=4); bev.inputs['Radius'].default_value = edge
        b = self.n('Bump'); b.inputs['Distance'].default_value = depth; b.inputs['Strength'].default_value = 1
        self.l(self.noise(grain, 2), b.inputs['Height']); self.l(bev.outputs[0], b.inputs['Normal']); self.l(b.outputs[0], self.p.inputs['Normal']); self.normal = b
        base = self.p.inputs['Roughness'].default_value if rough is None else rough
        smear = self.ramp(self.noise(9, 6, rough=.65), (.3, max(base - spread, .02)), (.72, min(base + spread, 1)))
        self.into(smear, 'rough')
        if dust:
            geo = self.n('NewGeometry'); sep = self.n('SeparateXYZ'); self.l(geo.outputs['Normal'], sep.inputs[0])
            up = self.ramp(sep.outputs[2], (.55, 0.), (1, 1.)); fluff = self.math('ADD', self.math('MULTIPLY', self.ramp(self.noise(2600, 3), (.50, 0.), (.66, 1.)), .75), self.math('MULTIPLY', self.ramp(self.noise(7, 3), (.3, .3), (.7, .7)), .45))
            f = self.math('MULTIPLY', self.math('MULTIPLY', up, fluff), dust)
            src = self.p.inputs['Base Color']; cur = src.links[0].from_socket if src.links else tuple(src.default_value[:3])
            self.into(self.mix(f, cur, (.42, .40, .37)), 'color'); self.into(self.math('ADD', smear, self.math('MULTIPLY', f, .5)), 'rough')
        return self

# --- outils de la deuxieme version
def flat(o):
    """Les grandes faces restent planes, seules les aretes s'arrondissent."""
    m = o.modifiers.new('plan', 'WEIGHTED_NORMAL'); m.mode = 'FACE_AREA'; m.weight = 100; m.keep_sharp = True; return o
def deform(o, f):
    for v in o.data.vertices: v.co = f(*v.co)
    o.data.update(); return o
def ploft(name, secs, mat, parent=None, **k):
    """Contours quelconques (z, [(x, y)...]) empiles vers le haut."""
    return loft(name, [[(x, y, z) for x, y in pts] for z, pts in secs], mat, parent, **k)
def rounded(poly, n=6):
    """Polygone (x, y, rayon) aux coins arrondis."""
    out = []; N = len(poly)
    for i, (x, y, r) in enumerate(poly):
        P, A, B = Vector((x, y)), Vector(poly[i - 1][:2]), Vector(poly[(i + 1) % N][:2]); a, b = (A - P).normalized(), (B - P).normalized(); half = a.angle(b) / 2; d = min(r / math.tan(half), (A - P).length * .49, (B - P).length * .49); r2 = d * math.tan(half); c = P + (a + b).normalized() * (r2 / math.sin(half)) if r > 0 else P; p0, p1 = P + a * d, P + b * d
        if r <= 0: out += [(x, y)] * (n + 1); continue
        a0 = math.atan2(*(p0 - c).yx); a1 = math.atan2(*(p1 - c).yx); da = (a1 - a0 + math.pi) % (2 * math.pi) - math.pi
        out += [(c.x + r2 * math.cos(a0 + da * k / n), c.y + r2 * math.sin(a0 + da * k / n)) for k in range(n + 1)]
    return out
def inset(pts, d):
    """Decale un contour (sens direct) vers l'interieur."""
    out = []; N = len(pts)
    for i in range(N):
        a, b, j = Vector(pts[i - 1]), Vector(pts[(i + 1) % N]), i
        k = 1
        while (b - a).length < 1e-7: k += 1; b = Vector(pts[(i + k) % N])
        t = (b - a).normalized(); out.append((pts[i][0] - t.y * d, pts[i][1] + t.x * d))
    return out
DECALS = {}
def decal(file, w, h, loc, parent=None, rot=(90, 0, 0), color=(.4, .4, .42), rough=.5, metal=0., sticker=False, thick=0.):
    """Encre serigraphiee, ou pastille collee."""
    key = (file, color, rough, metal)
    if key not in DECALS:
        m = Mat('encre_' + file, color=color, rough=rough, metal=metal, spec=.4); t = m.image(file + '.png', coord=m.coord('UV'), raw=not sticker, extension='CLIP')
        if sticker: m.into(t.outputs[0], 'color'); m.into(t.outputs[1], 'alpha')
        else: m.into(t.outputs[0], 'alpha')
        DECALS[key] = m
    bm = bmesh.new(); uv = bm.loops.layers.uv.new('uv'); fc = bm.faces.new([bm.verts.new((x * w / 2, y * h / 2, 0)) for x, y in ((-1, -1), (1, -1), (1, 1), (-1, 1))])
    for lp, c in zip(fc.loops, ((0, 0), (1, 0), (1, 1), (0, 1))): lp[uv].uv = c
    me = bpy.data.meshes.new('d_' + file); bm.to_mesh(me); bm.free(); o = link(bpy.data.objects.new('d_' + file, me), parent); me.materials.append(DECALS[key].m); o.location = loc; o.rotation_euler = [rad(a) for a in rot]; o.visible_shadow = False; return o
def grille(name, w, h, pitch, hole, mat, parent, loc, depth=.0008, n=12, keep=None, dome=.00012):
    """Tole perforee en quinconce, percee pour de bon. Plan xz, face vers -y."""
    me = bpy.data.meshes.new(name); V, F = [], []; dx, dz = pitch, pitch * math.sqrt(3) / 2; R = pitch / 2 / math.cos(math.pi / 6)
    hexa = []
    for k in range(n):
        a = 2 * math.pi * k / n + math.pi / 2; q = (a - math.pi / 2 + math.pi / 6) % (math.pi / 3) - math.pi / 6; r = R * math.cos(math.pi / 6) / math.cos(((a) % (math.pi / 3)) - math.pi / 6); hexa.append((r * math.cos(a), r * math.sin(a), math.cos(a), math.sin(a)))
    nz = int(h / dz) + 2
    for j in range(-nz // 2, nz // 2 + 1):
        for i in range(-int(w / dx) // 2 - 1, int(w / dx) // 2 + 2):
            cx, cz = (i + (j % 2) * .5) * dx, j * dz
            if abs(cx) > w / 2 - R * .2 or abs(cz) > h / 2 - R * .2 or (keep and not keep(cx, cz)): continue
            b = len(V)
            for hx, hz, c, s in hexa: V.append((max(-w / 2, min(w / 2, cx + hx)), 0, max(-h / 2, min(h / 2, cz + hz))))
            for hx, hz, c, s in hexa: V.append((max(-w / 2, min(w / 2, cx + (hole + .00012) * c)), 0, max(-h / 2, min(h / 2, cz + (hole + .00012) * s))))
            for hx, hz, c, s in hexa: V.append((max(-w / 2, min(w / 2, cx + hole * c)), dome, max(-h / 2, min(h / 2, cz + hole * s))))
            for hx, hz, c, s in hexa: V.append((max(-w / 2, min(w / 2, cx + hole * c)), depth, max(-h / 2, min(h / 2, cz + hole * s))))
            for l in range(3):
                for k in range(n): k2 = (k + 1) % n; F.append((b + l * n + k, b + l * n + k2, b + (l + 1) * n + k2, b + (l + 1) * n + k))
    me.from_pydata(V, [], F); me.update(); me.validate(); o = link(bpy.data.objects.new(name, me), parent); finish(o, mat, 40); o.location = loc; return o
