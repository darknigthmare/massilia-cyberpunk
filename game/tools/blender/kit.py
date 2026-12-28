"""Massilia v0.79 : trousse commune des modèles faits sous Blender (module `bpy`, aucune dépendance du jeu).

Repère Blender : X côté, -Y avant, Z haut, mètres. À l'export : x, y=Z, z=-Y (repère du jeu).
La matière d'une face est le nom de son matériau Blender, pris dans SLOTS ; la couleur vient du jeu.
Os : groupes de sommets nommés par numéro ('0'…'23'), deux influences gardées ; sinon tout va à l'os 0.
"""
import bpy, bmesh, json, math, os, sys
import numpy as np
from mathutils import Vector, Matrix, Euler
from mathutils.bvhtree import BVHTree

SLOTS = ['paint', 'second', 'trim', 'glass', 'metal', 'tyre', 'rim', 'head', 'tail', 'blue', 'amber', 'dark', 'neon',
         'white', 'gold', 'wood', 'skin', 'clothA', 'clothB', 'leather', 'sole', 'hair', 'eye', 'lens']
# couleur, rugosité, métal, émission : aperçu seulement
LOOK = dict(paint=('#8d1f1a', .28, .3, 0), second=('#c9c6bd', .4, 0, 0), trim=('#24262a', .6, 0, 0), glass=('#05080b', .04, 0, 0),
            metal=('#9aa0a6', .28, 1, 0), tyre=('#131315', .85, 0, 0), rim=('#8f9499', .3, 1, 0), head=('#fff4d8', .1, 0, 3),
            tail=('#ff1a10', .15, 0, 2), blue=('#2a62ff', .2, 0, 2), amber=('#ff9a2a', .2, 0, 2), dark=('#0d0e10', .6, 0, 0),
            neon=('#30e0dc', .3, 0, 4), white=('#dcd9d0', .5, 0, 0), gold=('#c9a24a', .25, 1, 0), wood=('#5e3b22', .5, 0, 0),
            skin=('#b98467', .45, 0, 0), clothA=('#38465c', .9, 0, 0), clothB=('#8b3a3a', .9, 0, 0), leather=('#30231b', .45, 0, 0),
            sole=('#d8d5cc', .8, 0, 0), hair=('#1c120d', .4, 0, 0), eye=('#eceae4', .08, 0, 0), lens=('#0f2430', .05, 0, 0))


def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def _lin(h):
    c = [int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    return [v / 12.92 if v <= .04045 else ((v + .055) / 1.055) ** 2.4 for v in c] + [1]


def mat(slot):
    m = bpy.data.materials.get(slot)
    if m:
        return m
    if slot not in SLOTS:
        raise ValueError('matière inconnue : ' + slot)
    h, r, me, em = LOOK[slot]
    m = bpy.data.materials.new(slot)
    m.use_nodes = True
    b = m.node_tree.nodes.get('Principled BSDF')
    b.inputs['Base Color'].default_value = _lin(h)
    b.inputs['Roughness'].default_value = r
    b.inputs['Metallic'].default_value = me
    if em:
        b.inputs['Emission Color'].default_value = _lin(h)
        b.inputs['Emission Strength'].default_value = em
    if slot == 'paint':
        b.inputs['Coat Weight'].default_value = 1
        b.inputs['Coat Roughness'].default_value = .04
    if slot == 'skin':
        b.inputs['Subsurface Weight'].default_value = .15
        b.inputs['Subsurface Radius'].default_value = (.01, .004, .002)
    return m


def link(ob):
    bpy.context.scene.collection.objects.link(ob)
    return ob


def mesh(name, verts, faces, slot=None):
    me = bpy.data.meshes.new(name)
    me.from_pydata(verts, [], faces)
    me.validate()
    ob = link(bpy.data.objects.new(name, me))
    if slot:
        me.materials.append(mat(slot))
    return ob


def apply(ob):
    """Fige les modificateurs et la transformation de l'objet."""
    dg = bpy.context.evaluated_depsgraph_get()
    me = bpy.data.meshes.new_from_object(ob.evaluated_get(dg), preserve_all_data_layers=True, depsgraph=dg)
    me.transform(ob.matrix_world)
    ob.modifiers.clear()
    ob.data = me
    ob.matrix_world = Matrix()
    return ob


def raw(objects, name, folder, ground=None, reach=.35, rays=40, info=None):
    """Écrit <folder>/<name>.raw : positions, normales de coin, matière, os et occlusion, prêts pour v79_blender_pack.cjs."""
    dg = bpy.context.evaluated_depsgraph_get()
    P, N, S, J, F = [], [], [], [], []
    base = 0
    for ob in objects:
        me = bpy.data.meshes.new_from_object(ob.evaluated_get(dg), preserve_all_data_layers=True, depsgraph=dg)
        me.transform(ob.matrix_world)
        if ob.matrix_world.determinant() < 0:
            me.flip_normals()
        me.calc_loop_triangles()
        nl, nt, nv = len(me.loops), len(me.loop_triangles), len(me.vertices)
        if not nt:
            continue
        co = np.empty(nv * 3, 'f4'); me.vertices.foreach_get('co', co); co = co.reshape(-1, 3)
        lv = np.empty(nl, 'i4'); me.loops.foreach_get('vertex_index', lv)
        no = np.empty(nl * 3, 'f4'); me.corner_normals.foreach_get('vector', no); no = no.reshape(-1, 3)
        tl = np.empty(nt * 3, 'i4'); me.loop_triangles.foreach_get('loops', tl)
        tm = np.empty(nt, 'i4'); me.loop_triangles.foreach_get('material_index', tm)
        slots = [SLOTS.index(m.name.split('.')[0]) for m in me.materials] or [0]
        ls = np.zeros(nl, 'i4'); ls[tl] = np.repeat(np.array(slots)[np.clip(tm, 0, len(slots) - 1)], 3)
        bone = np.zeros((nv, 3), 'f4'); bone[:, 2] = 1
        names = {g.index: int(g.name) for g in ob.vertex_groups if g.name.isdigit()}
        if names:
            for v in me.vertices:
                w = sorted(((g.weight, names[g.group]) for g in v.groups if g.group in names and g.weight > 1e-3), reverse=True)[:2]
                if w:
                    a, b = w[0], (w[1] if len(w) > 1 else (0, w[0][1]))
                    bone[v.index] = (a[1], b[1], a[0] / (a[0] + b[0]))
        P.append(co[lv]); N.append(no); S.append(ls); J.append(bone[lv]); F.append(tl.reshape(-1, 3) + base); base += nl
        bpy.data.meshes.remove(me)
    P, N, S, J, F = (np.concatenate(a) for a in (P, N, S, J, F))
    key = np.concatenate([np.round(P * 1e5), np.round(N * 100), S[:, None], np.round(J * 50)], 1).astype('i4')
    _, first, inv = np.unique(key, axis=0, return_index=True, return_inverse=True)
    inv = inv.reshape(-1)
    P, N, S, J, F = P[first], N[first], S[first], J[first], inv[F]
    F = F[(F[:, 0] != F[:, 1]) & (F[:, 1] != F[:, 2]) & (F[:, 0] != F[:, 2])]
    ao = occlusion(P, N, F, reach, rays, ground)
    G = lambda a: np.stack([a[:, 0], a[:, 2], -a[:, 1]], 1).astype('f4')
    head = json.dumps(dict(name=name, v=len(P), i=int(F.size), info=info or {})).encode()
    head += b' ' * (-len(head) % 4)
    os.makedirs(folder, exist_ok=True)
    with open(os.path.join(folder, name + '.raw'), 'wb') as f:
        f.write(len(head).to_bytes(4, 'little') + head)
        for a in (G(P), G(N), ao.astype('f4'), J.astype('f4'), S.astype('u4'), F.astype('u4')):
            f.write(a.tobytes())
    print('RAW', name, len(P), 'sommets', len(F), 'triangles', flush=True)


def occlusion(P, N, F, reach, rays, ground):
    """Part du ciel cachée par le modèle lui-même, jusqu'à `reach` mètres. Suite déterministe."""
    tree = BVHTree.FromPolygons([tuple(p) for p in P.tolist()], F.tolist(), all_triangles=True)
    i = np.arange(rays) + .5
    r, a = np.sqrt(i / rays), i * 2.399963
    D = np.stack([r * np.cos(a), r * np.sin(a), np.sqrt(1 - r * r)], 1)
    up = np.where(np.abs(N[:, 2:3]) < .9, [[0, 0, 1.]], [[1., 0, 0]])
    T = np.cross(up, N); T /= np.linalg.norm(T, axis=1, keepdims=True) + 1e-9
    B = np.cross(N, T)
    out = np.empty(len(P))
    # même position et même normale : une seule mesure
    k, first, inv = np.unique(np.round(np.concatenate([P * 2e3, N * 8], 1)).astype('i4'), axis=0, return_index=True, return_inverse=True)
    res = np.empty(len(first))
    for q, n in enumerate(first):
        o = Vector(P[n] + N[n] * max(reach * .004, .0002)); hit = 0.
        for d in (D[:, 0:1] * T[n] + D[:, 1:2] * B[n] + D[:, 2:3] * N[n]).tolist():
            h = tree.ray_cast(o, Vector(d), reach)
            if h[3] is not None:
                hit += 1 - (h[3] / reach) ** 2 * .6
        v = 1 - hit / rays
        if ground is not None:
            g = min(1, max(0, (P[n][2] - ground) / .55 + max(N[n][2], 0) * .6)); v *= .35 + .65 * g
        res[q] = v
    out = res[inv.reshape(-1)]
    return np.clip(out, .06, 1)


def shot(path, target=(0, 0, .7), dist=6, yaw=35, pitch=12, size=(960, 600), samples=24, lens=50):
    """Aperçu Cycles (processeur) : studio neutre, trois lumières et un sol. Pour juger la forme, pas le rendu du jeu."""
    sc = bpy.context.scene
    sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.samples = samples; sc.cycles.use_denoising = True
    sc.render.threads_mode = 'FIXED'; sc.render.threads = int(os.environ.get('BL_THREADS', 2))
    sc.render.resolution_x, sc.render.resolution_y = size
    sc.view_settings.view_transform = 'AgX'
    if not bpy.data.objects.get('_cam'):
        cam = link(bpy.data.objects.new('_cam', bpy.data.cameras.new('_cam'))); sc.camera = cam
        w = bpy.data.worlds.new('_w'); sc.world = w; w.use_nodes = True
        w.node_tree.nodes['Background'].inputs[0].default_value = (.42, .47, .55, 1); w.node_tree.nodes['Background'].inputs[1].default_value = .55
        for n, e, s, r in (('_k', 900, 4, (50, 0, 40)), ('_f', 260, 7, (65, 0, -70)), ('_r', 700, 3, (-60, 0, 10))):
            li = bpy.data.lights.new(n, 'AREA'); li.energy = e; li.size = s
            o = link(bpy.data.objects.new(n, li)); o.rotation_euler = Euler([math.radians(v) for v in r]); o['far'] = 6
        g = mesh('_floor', [(-60, -60, 0), (60, -60, 0), (60, 60, 0), (-60, 60, 0)], [(0, 1, 2, 3)])
        fm = bpy.data.materials.new('_floor'); fm.use_nodes = True; fm.node_tree.nodes['Principled BSDF'].inputs[0].default_value = (.2, .21, .22, 1); g.data.materials.append(fm)
    t = Vector(target); k = dist / 6
    for n in ('_k', '_f', '_r'):
        o = bpy.data.objects[n]; o.location = t + o.rotation_euler.to_matrix() @ Vector((0, 0, 6 * k)); o.data.size = {'_k': 4, '_f': 7, '_r': 3}[n] * k; o.data.energy = {'_k': 900, '_f': 260, '_r': 700}[n] * k * k
    cam = sc.camera; cam.data.lens = lens; cam.data.clip_start = .005
    y, p = math.radians(yaw), math.radians(pitch)
    cam.location = t + Vector((math.sin(y) * math.cos(p), -math.cos(y) * math.cos(p), math.sin(p))) * dist
    cam.rotation_euler = (t - cam.location).to_track_quat('-Z', 'Y').to_euler()
    sc.render.filepath = path; bpy.ops.render.render(write_still=True)
