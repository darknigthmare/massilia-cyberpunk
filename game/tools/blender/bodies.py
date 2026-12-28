"""Corps de référence : bases humaines réalistes de Blender Studio (CC0, « Human Base Meshes » 1.4.1), mises aux
proportions des deux squelettes du jeu et pesées sur leurs 24 os.  python bodies.py <bundle.blend> <sortie.blend>"""
import struct
from cloth import *

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../..')
CHILD = {0: 1, 1: 2, 2: 3, 3: 4, 4: 5, 5: 6, 8: 9, 9: 10, 10: 11, 12: 13, 13: 14, 14: 15, 16: 17, 17: 18, 18: 19, 20: 21, 21: 22, 22: 23}
# Articulations relevées sur les bases (côté gauche ; le droit est symétrique).
MARK = dict(
    B=dict(src='GEO-body_male_realistic', girth=1.0, limb=.94, spine=[(0, -.01, .90), (0, -.015, .99), (0, -.01, 1.10), (0, 0, 1.23), (0, .005, 1.385), (0, -.02, 1.47), (0, -.04, 1.684)],
           arm=[(.04, .01, 1.335), (.185, .02, 1.335), (.315, .045, 1.09), (.395, -.035, .875)], leg=[(.095, -.005, .845), (.14, .01, .46), (.175, .05, .085), (.225, -.075, .02)]),
    A=dict(src='GEO-body_female_realistic', girth=1.0, limb=1.0, spine=[(0, -.01, .87), (0, -.015, .96), (0, -.01, 1.07), (0, 0, 1.19), (0, .0, 1.345), (0, -.025, 1.43), (0, -.045, 1.641)],
           arm=[(.035, .005, 1.30), (.165, .015, 1.30), (.275, .04, 1.055), (.36, -.03, .86)], leg=[(.09, 0, .82), (.125, .01, .455), (.125, .045, .085), (.16, -.08, .02)]))


def rigs():
    b = open(os.path.join(ROOT, 'art/models/city-people.s79'), 'rb').read()
    h = json.loads(b[8:8 + struct.unpack('<I', b[4:8])[0]])
    out = {}
    for k, r in h['rigs'].items():
        I = np.array(r['inverse']).reshape(24, 3, 4)
        J = np.array([-(m[:, :3].T @ m[:, 3]) for m in I])
        out[k] = np.stack([J[:, 0], -J[:, 2], J[:, 1]], 1)   # repère Blender
    return out


def source(R):
    m = MARK[R]; J = np.zeros((24, 3)); J[0:7] = m['spine']; J[7] = np.array(m['spine'][5]) + (0, -.07, 0)
    flip = np.array([-1, 1, 1])
    J[8:12], J[12:16], J[16:20], J[20:24] = m['arm'], np.array(m['arm']) * flip, m['leg'], np.array(m['leg']) * flip
    return J


def tail(J, b):
    """Bout de l'os : l'articulation suivante, ou le prolongement pour la main et l'avant du pied."""
    if b in CHILD:
        return J[CHILD[b]]
    if b in (11, 15):
        d = J[b] - J[b - 1]; return J[b] + d / np.linalg.norm(d) * .17
    if b in (19, 23):
        return J[b] + np.array([0, -.06, -.005])
    return J[b] + np.array([0, -.03, .05])


def rot(a, b):
    a, b = Vector(a).normalized(), Vector(b).normalized()
    return np.array(a.rotation_difference(b).to_matrix())


WEIGHTS = []   # les deux bases partagent leur topologie : poids calculés sur la première, repris pour la seconde


def heat(ob, S, R):
    ad = bpy.data.armatures.new('os_' + R); ao = link(bpy.data.objects.new('os_' + R, ad))
    bpy.context.view_layer.objects.active = ao; bpy.ops.object.mode_set(mode='EDIT')
    for b in range(24):
        if b in (6, 7):
            continue
        e = ad.edit_bones.new(str(b)); e.head = S[b]; e.tail = tail(S, b)
    bpy.ops.object.mode_set(mode='OBJECT')
    bpy.ops.object.select_all(action='DESELECT'); ob.select_set(True); ao.select_set(True)
    bpy.ops.object.parent_set(type='ARMATURE_AUTO'); ob.parent = None; ob.modifiers.clear()
    W = np.zeros((len(ob.data.vertices), 24)); gi = {g.index: int(g.name) for g in ob.vertex_groups}
    for v in ob.data.vertices:
        for g in v.groups:
            W[v.index, gi[g.group]] = g.weight
    W[W.sum(1) < 1e-6, 5] = 1
    bpy.data.objects.remove(ao)
    return W / W.sum(1, keepdims=True)


def build(R, blend, level=1):
    with bpy.data.libraries.load(blend) as (a, b):
        b.objects = [MARK[R]['src']]
    ob = link(b.objects[0]); ob.name = 'corps_' + R; ob.parent = None; ob.matrix_world = Matrix()
    for m in ob.modifiers:
        if m.type == 'MULTIRES':
            m.levels = m.render_levels = m.sculpt_levels = level
    apply(ob); ob.data.materials.clear(); ob.data.materials.append(mat('skin'))
    S, T = source(R), rigs()[R]
    for a in (18, 22):                             # pied à plat : la cheville du squelette est plus haute que celle du corps
        T[a][2] = S[a][2]; d, e = (T[a + 1] - T[a])[:2], (S[a + 1] - S[a])[:2]; T[a + 1] = T[a] + np.r_[d / np.linalg.norm(d) * np.linalg.norm(e), S[a + 1][2] - S[a][2]]
    n = len(ob.data.vertices)
    if WEIGHTS and len(WEIGHTS[0]) == n:
        W = WEIGHTS[0]
        for b in range(24):
            ob.vertex_groups.new(name=str(b))
        for b in range(24):
            for v in np.nonzero(W[:, b] > .003)[0].tolist():
                ob.vertex_groups[b].add([v], float(W[v, b]), 'REPLACE')
    else:
        W = heat(ob, S, R)
        WEIGHTS.append(W)
    me = ob.data
    P = np.empty(n * 3, 'f4'); me.vertices.foreach_get('co', P); P = P.reshape(-1, 3).astype('f8'); Q = np.zeros_like(P); g = MARK[R]['girth']
    for b in range(24):
        if b in (6, 7):
            continue
        a, c, a2, c2 = S[b], tail(S, b), T[b], tail(T, b); d, d2 = c - a, c2 - a2; l = np.linalg.norm(d); k = np.linalg.norm(d2) / l
        if b in (5, 11, 15, 19, 23):
            k = MARK[R]['girth']
        u = d / l; r = rot(d, d2) if b >= 9 and b not in (12, 18, 19, 22, 23) else np.eye(3)
        if b in (18, 19, 22, 23):
            r = rot((c - a) * (1, 1, 0), (c2 - a2) * (1, 1, 0)); k = MARK[R]['girth']
        if b in (0, 1, 2, 3, 4, 5, 8, 12):
            a2 = a2 * (0 if b < 6 else 1, 1, 1); u = np.array([0, 0, 1.]) if b < 6 else u
        g = MARK[R]['limb' if b in (8, 9, 10, 12, 13, 14) else 'girth']; X = P - a; ax = X @ u; Y = (X - ax[:, None] * u) * g + ax[:, None] * u * k
        Q += W[:, b:b + 1] * (Y @ r.T + a2)
    c = T[16][2] - .045; m = np.clip(1.6 - np.sqrt((Q[:, 0] / .055) ** 2 + ((Q[:, 2] - c) / .075) ** 2), 0, 1) * (np.abs(Q[:, 1]) < .16)
    Q = smooth(Q, neighbours(me), 60, .5, 1 - m)   # entrejambe neutre : ces corps ne servent qu'à porter des vêtements
    me.vertices.foreach_set('co', Q.astype('f4').ravel()); me.update()
    # échelle au sol : semelles à zéro
    lo = Q[:, 2].min(); print(R, 'sol', round(lo, 4), 'taille', round(Q[:, 2].max() - lo, 3))
    return ob


if __name__ == '__main__':
    reset()
    for r in 'BA':
        build(r, sys.argv[1])
    bpy.ops.wm.save_as_mainfile(filepath=sys.argv[2])
    if len(sys.argv) > 3:
        J = rigs()
        for r, x in (('A', -.55), ('B', .55)):
            bpy.data.objects['corps_' + r].location.x = x
            for p in J[r]:
                bpy.ops.mesh.primitive_uv_sphere_add(radius=.012, location=(p[0] + x, p[1] - .16, p[2])); bpy.context.object.data.materials.append(mat('neon'))
        shot(sys.argv[3], (0, 0, .92), 4.6, 0, 3, (1000, 900), 12)
