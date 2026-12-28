"""blender -b fichier.blend -P rendu.py -- ambiance camera largeur hauteur echantillons sortie"""
import sys; sys.path.insert(0, __file__.replace(chr(92), '/').rsplit('/', 1)[0])
from lib import *
import time
mood, cam, w, hgt, spp, out = sys.argv[sys.argv.index('--') + 1:]; mood, _, mood_extra = mood.partition('+')
sc = bpy.context.scene; sc.render.engine = 'CYCLES'; pr = bpy.context.preferences.addons['cycles'].preferences; pr.compute_device_type = 'HIP'; pr.get_devices()
for d in pr.devices: d.use = d.type == 'HIP'
cy = sc.cycles; cy.device = 'GPU'; cy.samples = int(spp); cy.use_adaptive_sampling = True; cy.adaptive_threshold = .008; cy.use_denoising = True; cy.denoiser = 'OPENIMAGEDENOISE'; cy.denoising_use_gpu = True
cy.max_bounces = 14; cy.transmission_bounces = 12; cy.glossy_bounces = 8; cy.diffuse_bounces = 6; cy.sample_clamp_indirect = 6; cy.caustics_refractive = False; cy.blur_glossy = .5
sc.render.resolution_x, sc.render.resolution_y = int(w), int(hgt); sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = 'AgX - Medium High Contrast'
# --- lumieres
def world(file, strength, rot=0, tint=(1, 1, 1)):
    wd = bpy.data.worlds.new('w'); sc.world = wd; wd.use_nodes = True; t = wd.node_tree; [t.nodes.remove(n) for n in list(t.nodes)]; bg = t.nodes.new('ShaderNodeBackground'); wo = t.nodes.new('ShaderNodeOutputWorld'); t.links.new(bg.outputs[0], wo.inputs[0]); bg.inputs[1].default_value = strength
    im = t.nodes.new('ShaderNodeTexEnvironment'); im.image = bpy.data.images.load(bpy.utils.resource_path('LOCAL').replace(chr(92), '/') + '/datafiles/studiolights/world/' + file)
    mp = t.nodes.new('ShaderNodeMapping'); mp.inputs['Rotation'].default_value = (0, 0, rad(rot)); tc = t.nodes.new('ShaderNodeTexCoord'); mul = t.nodes.new('ShaderNodeMix'); mul.data_type = 'RGBA'; mul.blend_type = 'MULTIPLY'; mul.inputs[0].default_value = 1; mul.inputs[7].default_value = (*tint, 1)
    t.links.new(tc.outputs[0], mp.inputs[0]); t.links.new(mp.outputs[0], im.inputs[0]); t.links.new(im.outputs[0], mul.inputs[6]); t.links.new(mul.outputs[2], bg.inputs[0])
X0, WY0, WY1, WZ0, WZ1 = -1.95, -1.62, -.42, .18, 1.46
def plain(name, color, power):
    m = Mat(name); e = m.n('Emission'); e.inputs[0].default_value = (*color, 1); e.inputs[1].default_value = power; m.l(e.outputs[0], m.t.nodes['Material Output'].inputs[0]); return m
def sheet(name, mat, *pts):
    bm = bmesh.new(); bm.faces.new([bm.verts.new(p) for p in pts]); return from_bm(name, bm, mat, None, 0)
def window(color, power):
    """Le ciel derriere la vitre."""
    x = X0 - .30; o = sheet('ciel', plain('ciel', color, power).m, (x, WY0 - .5, WZ0 - .4), (x, WY1 + .5, WZ0 - .4), (x, WY1 + .5, WZ1 + .5), (x, WY0 - .5, WZ1 + .5)); o.visible_shadow = False
def corridor(power):
    """Le couloir est allume : un trait de lumiere sous la porte."""
    y = -3.1 + .055; m = plain('couloir', (1, .62, .30), power).m; sheet('sous_porte', m, (-1.03, y, -.738), (-.21, y, -.738), (-.21, y, -.724), (-1.03, y, -.724)); sheet('cote_porte', m, (-.205, y, -.72), (-.197, y, -.72), (-.197, y, 1.30), (-.205, y, 1.30))
def open_door(power):
    """La porte du couloir est restee ouverte derriere vous."""
    y = -3.1 + .056; o = sheet('couloir_ouvert', plain('couloir_ouvert', (1, .70, .42), power).m, (-1.03, y, -.73), (-.21, y, -.73), (-.21, y, 1.30), (-1.03, y, 1.30)); o.visible_camera = False
    # sa lumiere eclaire tout, sauf le tube : lui n'en montre qu'un trait
    k = bpy.data.collections.new('sauf_tube'); k.objects.link(bpy.data.objects['tube']); k.collection_objects[0].light_linking.link_state = 'EXCLUDE'; o.light_linking.receiver_collection = k
    sheet('porte_entrouverte', plain('entrouverte', (1, .70, .42), power * .75).m, (-1.03, y + .02, -.73), (-.955, y + .02, -.73), (-.955, y + .02, 1.30), (-1.03, y + .02, 1.30))
def shutter():
    """Volet roulant baisse : le soleil passe par les fentes entre les lames."""
    m = Mat('volet_roulant', color=(.45, .45, .43), rough=.6).m; bm = bmesh.new(); x = X0 - .06; y0, y1, z0, z1 = WY0 - .1, WY1 + .1, WZ0 - .1, WZ1 + .1; pz, sz, py, sy = .043, .0062, .033, .0205
    def quad(a, b, c, d): bm.faces.new([bm.verts.new((x, yy, zz)) for yy, zz in ((a, c), (b, c), (b, d), (a, d))])
    z = z0
    while z < z1:
        quad(y0, y1, z, z + pz - sz); yy = y0
        while yy < y1: quad(yy, yy + py - sy, z + pz - sz, z + pz); yy += py
        z += pz
    from_bm('volet_roulant', bm, m, None, 0)
def shutter_half():
    """La nuit, volet a moitie baisse : le lampadaire de la rue passe dessous."""
    m = Mat('volet_bas', color=(.3, .3, .29), rough=.6).m; x = X0 - .06; sheet('volet_bas', m, (x, WY0 - .1, .98), (x, WY1 + .1, .98), (x, WY1 + .1, WZ1 + .1), (x, WY0 - .1, WZ1 + .1))
def sun(color, energy, d, angle=.53):
    l = bpy.data.lights.new('soleil', 'SUN'); l.color = color; l.energy = energy; l.angle = rad(angle); o = link(bpy.data.objects.new('soleil', l)); o.rotation_euler = Vector(d).to_track_quat('-Z', 'Y').to_euler()
def lamp_on(k=1.):
    bpy.data.materials['ampoule'].node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value = 60 * k
    l = bpy.data.lights.new('lampe', 'SPOT'); l.color = (1, .64, .34); l.energy = 15 * k; l.spot_size = rad(150); l.spot_blend = .5; l.shadow_soft_size = .022; o = link(bpy.data.objects.new('lampe', l), bpy.data.objects['tete']); o.location = (0, 0, -.058)
exposure = 0
world('studio.exr', .0)
if mood == 'jour': window((.90, .95, 1), 17.); exposure = .45
elif mood == 'volets': window((1, .93, .82), 6.); shutter(); sun((1, .82, .58), 52., (2.15, 1.42, -.60)); exposure = 1.85
elif mood == 'soir': window((.24, .36, .70), 5.); lamp_on(1.1); open_door(3.4); exposure = .45
elif mood == 'nuit': window((.16, .24, .46), .75); shutter_half(); sun((1, .50, .14), .55, (2.15, 1.36, -.34), 1.6); exposure = 2.3
if cam == 'tour': exposure += {'nuit': 1.7, 'volets': .9}.get(mood, .5)      # l'oeil s'habitue
if mood == 'nuit':
    for k in ('voyant_marche', 'voyant_hdd', 'voyant_ecran', 'led_enceinte'): bpy.data.materials[k].node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value *= .33
sc.view_settings.exposure = exposure
# --- cameras : (position, point vise, focale, point net, ouverture)
CAMS = {'flanc': ((-.25, -.75, .55), (.38, .15, .20), 40, (.33, .1, .25), 14.), 'face': ((.33, -.95, .32), (.415, -.05, .222), 58, (.41, -.055, .3), 14.), 'telephone': ((.15, -1.62, .74), (.178, .0, .205), 27.8, (.1, -.04, .22), 15.), 'chaise': ((.05, -1.53, .60), (.018, .06, .158), 40, (-.06, -.04, .22), 15.), 'tour': ((.20, -.70, .74), (.352, -.05, .292), 46, (.40, -.12, .37), 11.), 'souris': ((.10, -.56, .26), (.292, -.225, .012), 60, (.285, -.225, .03), 11.), 'enceinte': ((.17, -.55, .20), (.236, .06, .112), 62, (.236, .06, .12), 9.), 'dos': ((-.75, .02, .72), (-.10, .16, .27), 32, (-.25, .1, .3), 14.), 'moniteur': ((-.42, -.86, .42), (-.085, .02, .272), 41, (-.10, 0, .25), 7.), 'gauche': ((-.30, -.74, .40), (-.49, -.06, .055), 52, (-.47, -.19, .01), 8.), 'clavier': ((.16, -.72, .33), (.02, -.17, .02), 55, (.0, -.22, .02), 8.)}
film = cam.split(':') if cam.startswith('film') else None
p, tgt, lens, foc, fst = CAMS['chaise' if film else cam]; cd = bpy.data.cameras.new('c'); co = link(bpy.data.objects.new('c', cd)); cd.lens = lens; cd.clip_start = .01; cd.dof.use_dof = True; cd.dof.aperture_blades = 7; sc.camera = co; co.rotation_mode = 'QUATERNION'
def aim(p, tgt, foc, fst):
    co.location = p; co.rotation_quaternion = (Vector(tgt) - Vector(p)).to_track_quat('-Z', 'Y'); cd.dof.focus_distance = (Vector(foc) - Vector(p)).length; cd.dof.aperture_fstop = fst
def show(states, full=False):
    """Ce qui change d'une image a l'autre : la tour de Josette, le CD et la disquette."""
    for o in bpy.data.objects:
        n = o.name; e = o.get('etat')
        if e: o.hide_render = e not in states
        elif n.startswith('etat_plein'): o.hide_render = not full
        elif n.startswith('etat_vide'): o.hide_render = full
DESK = ('bureau_musique', 'bureau_disquette')
show(DESK + (('elle',) if 'elle' in mood_extra else ()) + (('musique',) if cam == 'tour' else ()))
sc.render.image_settings.file_format = 'PNG'; t0 = time.time()
if not film:
    aim(p, tgt, foc, fst)
    from bpy_extras.object_utils import world_to_camera_view as wcv
    bpy.context.view_layer.update(); pb = max((o for o in bpy.data.objects if o.name.startswith('bouton') and 'p' not in o.name[6:7] and '_' not in o.name), key=lambda o: o.dimensions.x); q = wcv(sc, co, pb.matrix_world.translation); print('RENDU bouton', round(q.x * 1920), round((1 - q.y) * 1080))
    sc.render.filepath = S + 'out/' + out; bpy.ops.render.render(write_still=True)
else:
    # la plongee : on vise le tube de face, et l'on s'arrete quand ses bords ont quitte l'image
    n, a0, a1 = int(film[1]), int(film[2]), int(film[3]); C = Vector((-.0695, .0105, .2845)); d0 = Vector(p) - C; d1 = Vector((math.sin(rad(-2.2)), -math.cos(rad(-2.2)), 0)) * .335
    for f in range(n + 1):
        t = f / n; s_ = t * t * t * (t * (6 * t - 15) + 10); L = math.exp(math.log(d0.length) * (1 - s_) + math.log(d1.length) * s_); dr = d0.normalized().slerp(d1.normalized(), s_)
        k = min(1, s_ * 1.6); k = k * k * (3 - 2 * k); aim(C + dr * L, Vector(tgt).lerp(C, k), C, 15 + 8 * s_)
        for o_, path in ((co, 'location'), (co, 'rotation_quaternion'), (cd.dof, 'focus_distance'), (cd.dof, 'aperture_fstop')): (o_ if o_ is co else cd).keyframe_insert(path if o_ is co else 'dof.' + path, frame=f)
    sc.render.use_motion_blur = True; sc.render.motion_blur_shutter = .4; sc.render.use_persistent_data = True; sc.frame_start, sc.frame_end = a0, a1; sc.render.filepath = S + 'out/' + out; bpy.ops.render.render(animation=True)
print('RENDU', out, round(time.time() - t0, 1), 's')
