"""Silhouettes de la tour et du tiroir vus de pres, au processeur : elles decoupent les morceaux d'image."""
import sys
HERE = __file__.replace(chr(92), '/').rsplit('/', 1)[0] + '/'; P = HERE + '.work/'
what = sys.argv[sys.argv.index('--') + 1]
src = open(HERE + 'rendu.py', encoding='utf-8').read(); head = src[:src.index("sc.render.image_settings.file_format = 'PNG'; t0")]
sys.argv = sys.argv[:sys.argv.index('--') + 1] + ['jour', 'tour', '2560', '1440', '32', 'x.png']; exec(compile(head, 'rendu', 'exec'))
aim(p, tgt, foc, fst); show(DESK + (('cdr',) if what == 'tiroir' else ()))
def em(v):
    m = bpy.data.materials.new('m'); m.use_nodes = True; n = m.node_tree.nodes; n.clear(); e = n.new('ShaderNodeEmission'); e.inputs[0].default_value = (v, v, v, 1); o = n.new('ShaderNodeOutputMaterial'); m.node_tree.links.new(e.outputs[0], o.inputs[0]); return m
W, K = em(1), em(0)
def inside(o):
    while o:
        if o.name == 'TOUR': return True
        o = o.parent
    return False
for o in bpy.data.objects:
    if o.type not in ('MESH', 'CURVE', 'FONT'): 
        if o.type == 'LIGHT': o.hide_render = True
        continue
    hit = inside(o) if what == 'tour' else (o.name.startswith(('plateau', 'tiroir', 'front_tiroir')) and o.name != 'tiroir_52x' or o.get('etat') == 'cdr'); o.data = o.data.copy(); o.data.materials.clear(); o.data.materials.append(W if hit else K); print('MASQUE', o.name) if hit else None
sc.cycles.device = 'CPU'; sc.cycles.samples = 48; sc.cycles.use_denoising = False; sc.view_settings.view_transform = 'Raw'; sc.view_settings.look = 'None'; sc.view_settings.exposure = 0; sc.world = None; sc.use_nodes = False if hasattr(sc, 'use_nodes') else None
sc.render.image_settings.file_format = 'PNG'; sc.render.filepath = P + f'salle/masque-{what}.png'; bpy.ops.render.render(write_still=True)
