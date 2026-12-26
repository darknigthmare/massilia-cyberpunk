"""Coupe et drapé : une enveloppe tirée du corps, avec de l'aisance, puis la physique de tissu de Blender pour les plis."""
from kit import *


def weights(ob):
    gi = {g.index: int(g.name) for g in ob.vertex_groups if g.name.isdigit()}
    W = np.zeros((len(ob.data.vertices), 24))
    for v in ob.data.vertices:
        for g in v.groups:
            if g.group in gi:
                W[v.index, gi[g.group]] = g.weight
    return W


def coords(ob):
    P = np.empty(len(ob.data.vertices) * 3, 'f4'); ob.data.vertices.foreach_get('co', P); return P.reshape(-1, 3).astype('f8')


def put(ob, P):
    ob.data.vertices.foreach_set('co', P.astype('f4').ravel()); ob.data.update()


def neighbours(me):
    E = np.empty(len(me.edges) * 2, 'i4'); me.edges.foreach_get('vertices', E); return E.reshape(-1, 2)


def smooth(P, E, times, k=.5, hold=None):
    n = len(P); deg = np.bincount(E.ravel(), minlength=n)[:, None].clip(1)
    for _ in range(times):
        A = np.zeros_like(P)
        for q in range(3):
            A[:, q] = np.bincount(E[:, 0], P[E[:, 1], q], n) + np.bincount(E[:, 1], P[E[:, 0], q], n)
        D = (A / deg - P) * k
        if hold is not None:
            D *= (1 - hold)[:, None]
        P = P + D
    return P


def normals(ob):
    N = np.empty(len(ob.data.vertices) * 3, 'f4'); ob.data.vertices.foreach_get('normal', N); return N.reshape(-1, 3).astype('f8')


def boundary(me):
    """Sommets du bord libre."""
    c = {}
    for p in me.polygons:
        for e in p.edge_keys:
            c[e] = c.get(e, 0) + 1
    out = np.zeros(len(me.vertices), bool)
    for (a, b), k in c.items():
        if k == 1:
            out[a] = out[b] = True
    return out


def biggest(bm):
    """Garde le plus grand morceau d'un seul tenant, sans éclats."""
    bm.verts.ensure_lookup_table(); seen, best = set(), []
    for v in bm.verts:
        if v in seen:
            continue
        st, isl = [v], []
        seen.add(v)
        while st:
            q = st.pop(); isl.append(q)
            for ed in q.link_edges:
                o = ed.other_vert(q)
                if o not in seen:
                    seen.add(o); st.append(o)
        if len(isl) > len(best):
            best = isl
    keepv = set(best); bmesh.ops.delete(bm, geom=[v for v in bm.verts if v not in keepv], context='VERTS')


def shell(body, name, keep, ease, relax=12, slot='clothA', cuts=()):
    """Copie la zone `keep(P,W)` du corps et l'écarte de `ease(P,W)` mètres ; `cuts` : plans (point, normale) de coupe nette."""
    ob = link(body.copy()); ob.data = body.data.copy(); ob.name = name; ob.data.materials.clear(); ob.data.materials.append(mat(slot))
    P, W, N = coords(ob), weights(ob), normals(ob); K = keep(P, W)
    e = ease(P, W); E = neighbours(ob.data)
    e = smooth(np.repeat(np.where(K, e, e)[:, None], 3, 1), E, 8)[:, 0]
    N = smooth(N, E, 6); N /= np.linalg.norm(N, axis=1, keepdims=True) + 1e-9
    Q = P + N * e[:, None]
    put(ob, smooth(Q, E, relax, hold=None))
    bm = bmesh.new(); bm.from_mesh(ob.data); bm.verts.ensure_lookup_table()
    bmesh.ops.delete(bm, geom=[v for v in bm.verts if not K[v.index]], context='VERTS')
    for (co, no, side) in cuts:
        pick = [g for g in list(bm.verts) + list(bm.edges) + list(bm.faces) if side is None or all(side(v.co) for v in ([g] if isinstance(g, bmesh.types.BMVert) else g.verts))]
        bmesh.ops.bisect_plane(bm, geom=pick, plane_co=co, plane_no=no, clear_outer=True, dist=1e-5)
    biggest(bm)
    bm.to_mesh(ob.data); bm.free(); ob.data.update()
    return ob


def drape(ob, body, pin, frames=36, slack=.06, bend=.4, tension=12, mass=.25, gap=.004, press=0., selfhit=False, subdiv=0):
    """`pin(P)` : tenue de 0 (libre) à 1 (cousu). `slack` : surplus de tissu, c'est lui qui fait les plis."""
    sc = bpy.context.scene
    if not any(m.type == 'COLLISION' for m in body.modifiers):
        body.modifiers.new('choc', 'COLLISION')
    body.collision.thickness_outer = gap; body.collision.cloth_friction = 12
    P = coords(ob); w = np.clip(pin(P), 0, 1); vg = ob.vertex_groups.new(name='tenue')
    for i in np.nonzero(w > .001)[0].tolist():
        vg.add([i], float(w[i]), 'REPLACE')
    if subdiv:
        m = ob.modifiers.new('sub', 'SUBSURF'); m.levels = subdiv
    m = ob.modifiers.new('tissu', 'CLOTH'); s = m.settings
    s.quality = 6; s.mass = mass; s.tension_stiffness = s.compression_stiffness = tension; s.shear_stiffness = tension * .5; s.bending_stiffness = bend; s.air_damping = 2
    s.tension_damping = s.compression_damping = 8; s.bending_damping = .5
    s.vertex_group_mass = 'tenue'; s.pin_stiffness = 1.; s.shrink_min = -slack; s.shrink_max = -slack
    if press:
        s.use_pressure = True; s.uniform_pressure_force = press
    c = m.collision_settings; c.distance_min = gap; c.collision_quality = 3; c.use_self_collision = selfhit; c.self_distance_min = .004
    sc.frame_start = 1; sc.frame_end = frames; m.point_cache.frame_start = 1; m.point_cache.frame_end = frames
    for f in range(1, frames + 1):
        sc.frame_set(f)
    apply(ob); vg = ob.vertex_groups.get('tenue')
    if vg:
        ob.vertex_groups.remove(vg)
    return ob


def clear_of(ob, body, gap=.003):
    """Repousse hors du corps les sommets restés dedans."""
    dg = bpy.context.evaluated_depsgraph_get(); t = BVHTree.FromObject(body, dg); P = coords(ob)
    for i, p in enumerate(P.tolist()):
        h = t.find_nearest(Vector(p), .06)
        if h[0] is not None:
            d = (Vector(p) - h[0]).dot(h[1])
            if d < gap:
                P[i] += np.array(h[1]) * (gap - d)
    put(ob, P)


def hem(ob, t=.004, slot=None, rim_only=True):
    m = ob.modifiers.new('ourlet', 'SOLIDIFY'); m.thickness = t; m.offset = -1; m.use_rim = True; m.use_rim_only = rim_only
    if not rim_only:
        m.use_even_offset = True
    return apply(ob)


def shade(ob, angle=50):
    ob.data.polygons.foreach_set('use_smooth', [True] * len(ob.data.polygons)); ob.data.update()
    ob.data.set_sharp_from_angle(angle=math.radians(angle))
    return ob
