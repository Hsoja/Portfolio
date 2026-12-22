"""Renders the original 3D characters of the city (Blender/Cycles) into PNG frames.
usage: python3 render.py OUTDIR [only-name ...]"""
import bpy, math, sys, os
from mathutils import Vector, Matrix

OUT = sys.argv[1]; ONLY = sys.argv[2:]
ELEV = math.radians(24.5)
SS = 1.5                         # sharpness: source pixels per displayed design pixel
PPU = 100.0 * SS                      # pixels per world unit (a person is about 1 unit tall)
os.makedirs(OUT, exist_ok=True)

def lin(c):
    c = c.lstrip('#'); v = [int(c[i:i+2], 16) / 255 for i in (0, 2, 4)]
    return [x / 12.92 if x <= .04045 else ((x + .055) / 1.055) ** 2.4 for x in v] + [1]

MATS = {}
def mat(col, rough=.55, metal=0.0, emit=0.0):
    k = (col, rough, metal, emit)
    if k in MATS: return MATS[k]
    m = bpy.data.materials.new('m'); m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = lin(col); b.inputs['Roughness'].default_value = rough
    b.inputs['Metallic'].default_value = metal
    if emit:
        b.inputs['Emission Color'].default_value = lin(col); b.inputs['Emission Strength'].default_value = emit
    MATS[k] = m; return m

def link(o, parent=None):
    bpy.context.scene.collection.objects.link(o)
    if parent: o.parent = parent
    return o

def empty(parent=None, loc=(0, 0, 0)):
    e = bpy.data.objects.new('e', None); e.location = loc; return link(e, parent)

def mesh_obj(name, verts, faces, m, parent):
    me = bpy.data.meshes.new(name); me.from_pydata(verts, [], faces); me.update()
    for p in me.polygons: p.use_smooth = True
    me.materials.append(m)
    return link(bpy.data.objects.new(name, me), parent)

def ball(parent, loc, r, m, scale=(1, 1, 1), seg=24):
    verts = [(0, 0, r)]; faces = []; rings = seg // 2
    for i in range(1, rings):
        a = math.pi * i / rings
        for j in range(seg):
            b = 2 * math.pi * j / seg
            verts.append((r * math.sin(a) * math.cos(b), r * math.sin(a) * math.sin(b), r * math.cos(a)))
    verts.append((0, 0, -r)); last = len(verts) - 1
    for j in range(seg): faces.append((0, 1 + j, 1 + (j + 1) % seg))
    for i in range(rings - 2):
        for j in range(seg):
            a = 1 + i * seg + j; b = 1 + i * seg + (j + 1) % seg
            faces.append((a, a + seg, b + seg, b))
    base = 1 + (rings - 2) * seg
    for j in range(seg): faces.append((last, base + (j + 1) % seg, base + j))
    o = mesh_obj('ball', verts, faces, m, parent); o.location = loc; o.scale = scale; return o

def capsule(parent, p0, p1, r0, r1, m, seg=16, squash=(1, 1)):
    """Rounded tapered limb from p0 to p1."""
    p0 = Vector(p0); p1 = Vector(p1); d = p1 - p0; L = d.length
    q = d.to_track_quat('Z', 'Y')
    prof = []
    for i in range(0, 5):
        a = -math.pi / 2 + (math.pi / 2) * i / 4; prof.append((r0 * math.cos(a), r0 * math.sin(a)))
    for i in range(0, 5):
        a = (math.pi / 2) * i / 4; prof.append((r1 * math.cos(a), L + r1 * math.sin(a)))
    verts = []; faces = []
    for rr, z in prof:
        for j in range(seg):
            b = 2 * math.pi * j / seg
            v = Vector((max(rr, .0005) * math.cos(b) * squash[0], max(rr, .0005) * math.sin(b) * squash[1], z))
            verts.append(tuple(p0 + q @ v))
    for i in range(len(prof) - 1):
        for j in range(seg):
            a = i * seg + j; b = i * seg + (j + 1) % seg
            faces.append((a, b, b + seg, a + seg))
    return mesh_obj('cap', verts, faces, m, parent)

def rbox(parent, loc, size, m, bevel=.02, rot=(0, 0, 0)):
    x, y, z = (s / 2 for s in size)
    v = [(-x,-y,-z),(x,-y,-z),(x,y,-z),(-x,y,-z),(-x,-y,z),(x,-y,z),(x,y,z),(-x,y,z)]
    f = [(0,3,2,1),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)]
    o = mesh_obj('box', v, f, m, parent); o.location = loc; o.rotation_euler = rot
    md = o.modifiers.new('b', 'BEVEL'); md.width = bevel; md.segments = 3
    return o

# ---------------------------------------------------------------- people
def eyes(head, r, z=0.0):
    for sx in (-1, 1):
        x = sx * r * .37
        ball(head, (x, -r * .87, z + r * .03), r * .19, mat('#fbf7f2', .3), (1, .55, 1.15), 16)
        ball(head, (x * .98, -r * .97, z + r * .01), r * .12, mat('#2b1a12', .15), (1, .5, 1.15), 14)
        ball(head, (x * .98 + r * .035, -r * 1.03, z + r * .09), r * .04, mat('#ffffff', .1, 0, 2.0), seg=8)
        capsule(head, (x - r * .15, -r * .9, z + r * .31), (x + r * .15, -r * .9, z + r * .33), r * .035, r * .035, mat('#3a241a'), 8)
    ball(head, (0, -r * 1.0, z - r * .2), r * .1, mat('#d99672', .6), (1, .8, .8), 10)
    for i in range(-3, 4):
        a = i / 3 * .85
        ball(head, (math.sin(a) * r * .24, -r * .93, z - r * .42 - math.cos(a) * r * .07), r * .032, mat('#8c3b34', .5), seg=8)
    for sx in (-1, 1):
        ball(head, (sx * r * .62, -r * .72, z - r * .24), r * .13, mat('#e8927c', .7), (1, .35, .7), 10)

def hair(head, r, style, col):
    h = mat(col, .45)
    def cap(sc, off):
        o = ball(head, off, r * 1.07, h, sc, 28)
        me = o.data
        # cut the face out of the hair shell
        keep = []
        for p in me.polygons:
            c = p.center; wy = c.y * sc[1] + off[1]; wz = c.z * sc[2] + off[2]
            if not (wy < -r * .42 and wz < r * .50 - abs(c.x) * .15) and not (wz < -r * .45): keep.append(p.index)
        verts = [tuple(v.co) for v in me.vertices]; faces = [tuple(me.polygons[i].vertices) for i in keep]
        bpy.data.objects.remove(o)
        n = mesh_obj('hair', verts, faces, h, head); n.location = off; n.scale = sc
        n.modifiers.new('s', 'SOLIDIFY').thickness = r * .07
    cap((1.0, 1.02, 1.0), (0, r * .03, r * .04))
    if style in ('short', 'quiff'):
        for i in range(5):
            x = (i - 2) * r * .3
            ball(head, (x, -r * .62 - (0.1 * r if style == 'quiff' else 0), r * (.78 if style == 'quiff' else .7) - abs(x) * .18), r * (.34 if style == 'quiff' else .27), h, (1, 1, .7), 14)
    if style == 'bun':
        ball(head, (0, r * .35, r * 1.12), r * .46, h)
        ball(head, (-r * .35, -r * .6, r * .72), r * .34, h, (1.4, .8, .6))
    if style == 'long':
        capsule(head, (0, r * .5, r * .2), (0, r * .42, -r * 1.25), r * .85, r * .6, h, 20, (1.05, .6))
        for sx in (-1, 1):
            capsule(head, (sx * r * .86, -r * .1, r * .2), (sx * r * .84, -r * .05, -r * .85), r * .28, r * .2, h, 12)
        ball(head, (-r * .3, -r * .62, r * .74), r * .36, h, (1.5, .8, .55))
    if style == 'pony':
        capsule(head, (0, r * .9, r * .6), (0, r * 1.35, -r * .7), r * .36, r * .14, h)
        ball(head, (r * .25, -r * .62, r * .74), r * .34, h, (1.5, .8, .55))
    if style == 'curly':
        import random; rnd = random.Random(7)
        for i in range(70):
            a = rnd.uniform(0, 2 * math.pi); b = rnd.uniform(-.1, 1.45)
            p = Vector((math.cos(a) * math.cos(b), math.sin(a) * math.cos(b), math.sin(b))) * r * 1.08
            if p.y < -r * .5 and p.z < r * .66: continue
            ball(head, p, r * rnd.uniform(.23, .3), h, seg=10)

def person(cfg, sit=False):
    root = empty(); body = empty(root)
    skin = mat(cfg['skin'], .6); top = mat(cfg['top'], .65); pants = mat(cfg['pants'], .7); shoe = mat(cfg['shoe'], .35)
    hipz = .34
    hips = empty(body, (0, 0, hipz)); J = {'root': root, 'body': body, 'hips': hips}
    for side, sx in (('L', -1), ('R', 1)):
        hip = empty(hips, (sx * .072, 0, 0)); J['hip' + side] = hip
        capsule(hip, (0, 0, 0), (0, 0, -.16), .066, .052, pants)
        knee = empty(hip, (0, 0, -.16)); J['knee' + side] = knee
        capsule(knee, (0, 0, 0), (0, 0, -.135), .052, .042, pants)
        foot = empty(knee, (0, 0, -.145)); J['foot' + side] = foot
        rbox(foot, (0, -.033, -.012), (.088, .15, .058), shoe, .027)
        rbox(foot, (0, -.033, -.037), (.092, .156, .016), mat('#f2ede4', .5), .006)
    torso = empty(hips, (0, 0, 0)); J['torso'] = torso
    ball(torso, (0, 0, .0), .112, pants, (1.08, .82, .68))
    capsule(torso, (0, 0, .045), (0, 0, .2), .112, .128, top, 24, (1, .76))
    if cfg.get('jacket'):
        rbox(torso, (0, -.094, .15), (.05, .012, .15), mat('#f6f1ea', .6), .004)
    if cfg.get('apron'):
        rbox(torso, (0, -.102, .09), (.15, .016, .2), mat(cfg['apron'], .7), .006)
    if cfg.get('badge'):
        rbox(torso, (.055, -.099, .17), (.035, .008, .045), mat('#fdfaf3', .4), .004)
    if cfg.get('pack'):
        rbox(torso, (0, .12, .13), (.16, .08, .19), mat(cfg['pack'], .6), .035)
    for side, sx in (('L', -1), ('R', 1)):
        sh = empty(torso, (sx * .137, 0, .215)); J['sh' + side] = sh
        capsule(sh, (0, 0, 0), (sx * .016, 0, -.115), .05, .038, top)
        el = empty(sh, (sx * .016, 0, -.115)); J['el' + side] = el
        capsule(el, (0, 0, 0), (0, 0, -.095), .037, .029, top if cfg.get('long', True) else skin)
        ball(el, (0, 0, -.122), .036, skin, (1, .85, 1.05), 14)
    capsule(torso, (0, 0, .22), (0, 0, .29), .04, .04, skin, 12)
    r = .168
    head = empty(torso, (0, -.006, .29 + r * .9)); J['head'] = head
    ball(head, (0, 0, 0), r, skin, (1, .96, 1.02), 32)
    for sx in (-1, 1): ball(head, (sx * r * .98, 0, -r * .08), r * .17, skin, (.55, .8, 1), 12)
    eyes(head, r)
    hair(head, r, cfg['hair'], cfg['hairc'])
    if cfg.get('glasses'):
        g = mat('#2c2c34', .3, .5)
        for sx in (-1, 1):
            for i in range(16):
                a = i / 16 * 2 * math.pi; b = (i + 1) / 16 * 2 * math.pi
                capsule(head, (sx * r * .37 + math.cos(a) * r * .27, -r * 1.07, r * .02 + math.sin(a) * r * .27),
                        (sx * r * .37 + math.cos(b) * r * .27, -r * 1.07, r * .02 + math.sin(b) * r * .27), r * .022, r * .022, g, 6)
    return J

def pose_walk(J, ph, amp=1.0):
    """ph in [0,1): one full stride (two steps)."""
    t = ph * 2 * math.pi
    for side, off in (('L', 0.0), ('R', math.pi)):
        s = math.sin(t + off); c = math.cos(t + off)
        J['hip' + side].rotation_euler = (-.52 * s * amp, 0, 0)        # -x swings the foot forward (-Y)
        bend = max(0.0, c) * .95 * amp                                   # knee folds only while the leg swings
        J['knee' + side].rotation_euler = (bend, 0, 0)
        J['foot' + side].rotation_euler = (.52 * s * amp - bend * .75, 0, 0)
        J['sh' + side].rotation_euler = (.46 * s * amp, 0, 0)
        J['el' + side].rotation_euler = (-.2 - .2 * max(0, -s) * amp, 0, 0)
    J['hips'].location.z = .34 - .022 * amp * (1 - abs(math.cos(t)))
    J['torso'].rotation_euler = (.05 * amp, 0, .07 * math.sin(t) * amp)
    J['head'].rotation_euler = (-.03 * amp, .025 * math.sin(t) * amp, -.05 * math.sin(t) * amp)

def pose_idle(J):
    pose_walk(J, .25, 0.0)
    for side, sx in (('L', -1), ('R', 1)):
        J['sh' + side].rotation_euler = (0, -sx * .05, 0)

def pose_talk(J, k):
    """standing and speaking: one hand gestures, the head nods (4 frames)."""
    pose_idle(J)
    lift = (.55, 1.0, .8, .35)[k]
    J['shR'].rotation_euler = (-.55 * lift - .15, -.14, 0); J['elR'].rotation_euler = (-1.0 - .55 * lift, 0, 0)
    J['shL'].rotation_euler = (-.12 * (1 - lift), .08, 0); J['elL'].rotation_euler = (-.25 - .35 * (1 - lift), 0, 0)
    J['head'].rotation_euler = ((.09, -.03, .05, -.05)[k], (0, .04, 0, -.04)[k], 0)
    J['torso'].rotation_euler = (.03 * lift, 0, -.05 * lift)

def pose_talk_robot(J, k):
    pose_robot(J, .25, 0)
    lift = (.6, 1.0, .75, .4)[k]
    J['shR'].rotation_euler = (-1.5 * lift, -.25 * lift, 0)
    J['head'].rotation_euler = ((.1, -.04, .06, -.06)[k], (0, .08, 0, -.08)[k], 0)

# ---------------------------------------------------------------- robots and dogs
def robot(cfg):
    root = empty(); body = empty(root); J = {'root': root, 'body': body, 'cfg': cfg}
    shell = mat(cfg['shell'], .28, cfg.get('metal', 0)); dark = mat('#2a2f3a', .35, .4); glow = mat(cfg['glow'], .4, 0, 3.0)
    hips = empty(body, (0, 0, .24)); J['hips'] = hips
    for side, sx in (('L', -1), ('R', 1)):
        hip = empty(hips, (sx * .085, 0, 0)); J['hip' + side] = hip
        ball(hip, (0, 0, -.01), .045, dark)
        capsule(hip, (0, 0, -.03), (0, 0, -.16), .048, .055, shell)
        foot = empty(hip, (0, 0, -.19)); J['foot' + side] = foot
        rbox(foot, (0, -.022, -.018), (.115, .16, .062), shell, .03)
        sh = empty(hips, (sx * .175, 0, .21)); J['sh' + side] = sh
        ball(sh, (0, 0, 0), .046, dark)
        capsule(sh, (sx * .022, 0, -.02), (sx * .04, 0, -.15), .04, .048, shell)
        ball(sh, (sx * .042, 0, -.19), .034, dark)
    capsule(hips, (0, 0, .04), (0, 0, .17), .115, .148, shell, 28, (1, .85))
    ball(hips, (0, -.122, .12), .036, glow, (1, .35, 1))
    ball(hips, (0, 0, .262), .06, dark, (1, 1, .6))
    head = empty(hips, (0, 0, .45)); J['head'] = head
    ball(head, (0, 0, 0), .2, shell, (1.1, .94, .9), 36)
    ball(head, (0, -.075, -.004), .15, mat('#10141f', .12), (1.12, .82, .8), 32)
    for sx in (-1, 1):
        for i in range(7):
            a = math.pi * (.12 + .76 * i / 6)
            ball(head, (sx * .062 + math.cos(a) * .033, -.2, -.012 + math.sin(a) * .03), .0105, glow, seg=8)
        ball(head, (sx * .215, 0, 0), .048, shell, (.55, 1, 1))
        ball(head, (sx * .242, 0, 0), .022, glow, (.5, 1, 1))
    capsule(head, (0, 0, .17), (0, 0, .235), .01, .01, dark, 8)
    ball(head, (0, 0, .25), .027, glow)
    return J

def pose_robot(J, ph, amp=1.0):
    t = ph * 2 * math.pi
    for side, off in (('L', 0.0), ('R', math.pi)):
        s = math.sin(t + off); c = math.cos(t + off)
        J['hip' + side].rotation_euler = (-.5 * s * amp, 0, 0)
        J['hip' + side].location.z = max(0, c) * .032 * amp
        J['foot' + side].rotation_euler = (.5 * s * amp, 0, 0)
        J['sh' + side].rotation_euler = (.55 * s * amp, 0, 0)
    J['hips'].location.z = .24 + .016 * abs(math.cos(t)) * amp
    J['hips'].rotation_euler = (0, .045 * math.sin(t) * amp, 0)
    J['head'].rotation_euler = (0, -.05 * math.sin(t) * amp, 0)

def dog(cfg):
    root = empty(); body = empty(root); J = {'root': root, 'body': body}
    rob = cfg.get('robot', False)
    fur = mat(cfg['fur'], .3 if rob else .85); light = mat(cfg['light'], .3 if rob else .85); dark = mat('#2a2f3a' if rob else '#2b1c14', .35)
    hips = empty(body, (0, 0, .2)); J['hips'] = hips
    capsule(hips, (0, .15, .02), (0, -.11, .04), .105, .12, fur, 24, (1, 1))
    ball(hips, (0, -.13, .01), .085, light, (1, .8, 1.05))
    for name, sx, y in (('FL', -1, -.11), ('FR', 1, -.11), ('BL', -1, .14), ('BR', 1, .14)):
        leg = empty(hips, (sx * .072, y, 0)); J[name] = leg
        if rob: ball(leg, (sx * .018, 0, 0), .044, dark)
        capsule(leg, (0, 0, 0), (0, 0, -.165), .048, .033, fur)
        ball(leg, (0, -.018, -.172), .041, light, (1, 1.3, .7))
    neck = empty(hips, (0, -.14, .09)); J['neck'] = neck
    capsule(neck, (0, .02, -.02), (0, -.05, .09), .07, .065, fur)
    head = empty(neck, (0, -.075, .16)); J['head'] = head
    ball(head, (0, 0, 0), .128, fur, (1.04, .95, .96), 28)
    if rob:
        ball(head, (0, -.055, .012), .097, mat('#10141f', .12), (1.1, .76, .72))
        for sx in (-1, 1): ball(head, (sx * .038, -.129, .022), .018, mat(cfg['glow'], .4, 0, 3.0), (1, .5, 1.15), 10)
        capsule(neck, (-.001, .012, 0), (.001, -.022, .048), .077, .075, mat(cfg['glow'], .4, 0, 1.4))
    else:
        for sx in (-1, 1):
            ball(head, (sx * .047, -.104, .03), .025, mat('#20130c', .12), (1, .7, 1.15), 14)
            ball(head, (sx * .047 + .007, -.125, .041), .008, mat('#ffffff', .1, 0, 2.0), seg=8)
        capsule(neck, (-.001, .012, 0), (.001, -.022, .048), .076, .074, mat(cfg['collar'], .5))
    ball(head, (0, -.112, -.033), .064, light, (1, 1.05, .76))
    ball(head, (0, -.178, -.014), .023, dark, (1.25, .9, .9), 12)
    if not rob: ball(head, (.006, -.15, -.072), .022, mat('#ee8a8e', .5), (1, .7, 1.2), 10)
    for sx in (-1, 1):
        ear = empty(head, (sx * .103, .012, .062)); J['ear' + str(sx)] = ear
        capsule(ear, (0, 0, 0), (sx * .038, -.012, -.112), .033, .047, mat(cfg['ear'], .3 if rob else .85), 14, (.62, 1))
    tail = empty(hips, (0, .22, .06)); J['tail'] = tail
    capsule(tail, (0, 0, 0), (0, .075, .13), .032, .019, fur)
    return J

def pose_dog(J, ph, amp=1.0):
    t = ph * 2 * math.pi
    for name, off in (('FL', 0), ('BR', .25), ('FR', math.pi), ('BL', math.pi + .25)):
        s = math.sin(t + off); c = math.cos(t + off)
        J[name].rotation_euler = (-.55 * s * amp, 0, 0)
        J[name].location.z = max(0, c) * .045 * amp
    J['hips'].location.z = .2 + .012 * abs(math.sin(t)) * amp
    J['neck'].rotation_euler = (.04 * math.sin(2 * t) * amp, 0, 0)
    J['head'].rotation_euler = (0, .03 * math.sin(t) * amp, 0)
    J['tail'].rotation_euler = (0, .45 * math.sin(2 * t), 0)

# ---------------------------------------------------------------- desk with a seated person (faces -Y)
def desk(cfg):
    J = person(cfg)
    pose_walk(J, .25, 0.0)
    J['hips'].location.z = .255
    J['body'].location.y = .13
    for side in 'LR':
        J['hip' + side].rotation_euler = (-1.45, 0, 0); J['knee' + side].rotation_euler = (1.45, 0, 0); J['foot' + side].rotation_euler = (0, 0, 0)
    J['torso'].rotation_euler = (.1, 0, 0)
    root = J['root']
    wood = mat(cfg.get('wood', '#c9935c'), .45); leg = mat('#3b3f4a', .4, .5); chair = mat(cfg.get('chair', '#44505f'), .7)
    rbox(root, (0, .15, .22), (.25, .24, .05), chair, .02)
    rbox(root, (0, .285, .37), (.26, .05, .27), chair, .025)
    capsule(root, (0, .16, .02), (0, .16, .2), .018, .018, leg, 8)
    rbox(root, (0, .16, .018), (.24, .045, .025), leg, .008); rbox(root, (0, .16, .018), (.045, .24, .025), leg, .008)
    rbox(root, (0, -.155, .355), (.66, .31, .04), wood, .012)
    for sx in (-1, 1):
        rbox(root, (sx * .29, -.155, .17), (.035, .25, .34), leg, .01)
    # laptop-style monitor, low so the face stays visible
    rbox(root, (.13, -.21, .462), (.2, .022, .13), mat('#23262f', .3, .5), .01, (-.08, 0, -.22))
    rbox(root, (.13, -.198, .463), (.175, .006, .105), mat(cfg.get('screen', '#7fd8ff'), .3, 0, 1.6), .002, (-.08, 0, -.22))
    rbox(root, (.13, -.215, .39), (.03, .03, .05), leg, .006)
    rbox(root, (-.02, -.075, .382), (.2, .09, .014), mat('#e9e6df', .4), .006)
    capsule(root, (-.235, -.1, .378), (-.235, -.1, .44), .03, .033, mat(cfg.get('mug', '#e2574c'), .3), 14)
    capsule(root, (-.25, -.24, .378), (-.25, -.24, .42), .033, .04, mat('#b96a45', .7), 12)
    for i, (dx, dy, dz) in enumerate(((0, 0, .09), (-.035, .01, .065), (.035, -.01, .068))):
        ball(root, (-.25 + dx, -.24 + dy, .42 + dz - .02), .042, mat('#4f9a52', .8), seg=12)
    return J

def pose_type(J, i):
    for side, k in (('L', 0), ('R', 1)):
        J['sh' + side].rotation_euler = (-.62, 0, 0)
        tap = .1 if (i + k) % 2 == 0 else -.02
        J['el' + side].rotation_euler = (-.95 + tap, 0, 0)
    J['head'].rotation_euler = (.1 + (.02 if i % 4 < 2 else -.01), 0, (.07 if i >= 2 else -.03))

def plant(cfg):
    root = empty(); J = {'root': root}
    capsule(root, (0, 0, .02), (0, 0, .17), .08, .11, mat('#b8643f', .7), 24)
    import random; rnd = random.Random(3)
    for i in range(38):
        a = rnd.uniform(0, 6.283); z = rnd.uniform(.2, .55); rr = .15 * (1 - abs(z - .34) / .28)
        ball(root, (math.cos(a) * rr * rnd.random() ** .4, math.sin(a) * rr * rnd.random() ** .4, z), rnd.uniform(.045, .075), mat(rnd.choice(['#3f8a4a', '#4f9f52', '#62ad58']), .8), seg=10)
    return J

PEOPLE = {
    'ana':  dict(skin='#f0bd93', hair='long',  hairc='#4a2a1c', top='#e86a5c', pants='#34466e', shoe='#8a3b35', badge=1),
    'leo':  dict(skin='#c98a5e', hair='quiff', hairc='#20150f', top='#3f7fd0', pants='#3b4150', shoe='#4a3a2e', pack='#e0a12f'),
    'mia':  dict(skin='#ffd2ad', hair='bun',   hairc='#b4622c', top='#f2b134', pants='#2f6d6a', shoe='#3b3b46', glasses=1),
    'omar': dict(skin='#8d5a3b', hair='curly', hairc='#1b120d', top='#3f9d78', pants='#2e3550', shoe='#eee5d8', badge=1),
    'sofi': dict(skin='#e5a97f', hair='pony',  hairc='#161012', top='#8d6bd1', pants='#e8ddc8', shoe='#6b4a9e'),
    'teo':  dict(skin='#f6c7a0', hair='short', hairc='#7a4a24', top='#f3ede3', pants='#6b4f3a', shoe='#33333b', apron='#2f7d5b', long=False, glasses=1),
    'lucia': dict(skin='#c98a5e', hair='bun',   hairc='#241612', top='#2e9bb5', pants='#353a52', shoe='#c8553d', badge=1, jacket=1),
    'diego': dict(skin='#f0bd93', hair='short', hairc='#1f1712', top='#c8453c', pants='#2d3f63', shoe='#eee5d8', pack='#3b4150'),
    'nina':  dict(skin='#8d5a3b', hair='long',  hairc='#140d0a', top='#f08ab4', pants='#3d4a6b', shoe='#f2ede4'),
    'hugo':  dict(skin='#ffd2ad', hair='quiff', hairc='#c98a2c', top='#4b4f8f', pants='#8a7a62', shoe='#3b3b46', glasses=1, jacket=1),
    'vale':  dict(skin='#f6c7a0', hair='pony',  hairc='#8a3f24', top='#7bb04a', pants='#3b4150', shoe='#7a4a9e', long=False),
    'bruno': dict(skin='#e5a97f', hair='curly', hairc='#3a2416', top='#e08a2e', pants='#3f5648', shoe='#33333b'),
}
ROBOTS = {'bibo': dict(shell='#f3f1ec', glow='#4fd8ff'), 'nova': dict(shell='#c3cbd8', glow='#ffb347', metal=.55)}  # nosec B604 - "shell" is the robot body material, not a subprocess
DOGS = {'canela': dict(fur='#c97f3c', light='#f7dcae', ear='#9a5424', collar='#d8463c'),
        'pixel': dict(fur='#eef0f2', light='#ffffff', ear='#8c96a8', glow='#54e6c8', robot=True)}
DESKS = {'ana': dict(screen='#8fe0ff'), 'leo': dict(screen='#9dffc4', chair='#8a4b4b', mug='#f2c14e'), 'mia': dict(screen='#ffd98a', chair='#3f6660'),
         'lucia': dict(screen='#9dffc4', chair='#2f5f6d'), 'diego': dict(screen='#ffd98a', chair='#40507a'), 'nina': dict(screen='#d6b3ff', mug='#f2c14e'),
         'hugo': dict(screen='#8fe0ff', chair='#7a5238'), 'vale': dict(screen='#ffd98a', mug='#5aa0e0'), 'bruno': dict(screen='#9dffc4', chair='#8a4b4b'),
         'omar': dict(screen='#8fe0ff', mug='#5aa0e0'), 'sofi': dict(screen='#d6b3ff', chair='#514a78'), 'teo': dict(screen='#9dffc4', chair='#6a5140')}
ANGLES = [90, 45, 0, -45, -90]   # screen-ground heading: 90 = towards the viewer
NF = 8

def setup(w, h, ax, ay):
    """Fresh scene with an orthographic camera; world origin lands on pixel (ax, ay)."""
    bpy.ops.wm.read_factory_settings(use_empty=True); MATS.clear()
    sc = bpy.context.scene
    sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.samples = 64; sc.cycles.use_denoising = False
    sc.cycles.max_bounces = 3; sc.render.film_transparent = True
    sc.render.resolution_x = w; sc.render.resolution_y = h; sc.render.use_persistent_data = True
    sc.view_settings.view_transform = 'Standard'
    cam = bpy.data.cameras.new('c'); cam.type = 'ORTHO'; cam.ortho_scale = max(w, h) / PPU
    cam.shift_x = (w / 2 - ax) / max(w, h); cam.shift_y = (ay - h / 2) / max(w, h)
    co = link(bpy.data.objects.new('c', cam)); d = 10
    co.location = (d * math.cos(ELEV) / math.sqrt(2), -d * math.cos(ELEV) / math.sqrt(2), d * math.sin(ELEV))
    co.rotation_euler = (math.pi / 2 - ELEV, 0, math.pi / 4)
    sc.camera = co
    wd = bpy.data.worlds.new('w'); sc.world = wd; wd.use_nodes = True
    bg = wd.node_tree.nodes['Background']; bg.inputs['Color'].default_value = (.55, .6, .85, 1); bg.inputs['Strength'].default_value = .62
    def sun(rx, rz, col, e, ang):
        L = bpy.data.lights.new('s', 'SUN'); L.color = col; L.energy = e; L.angle = math.radians(ang)
        o = link(bpy.data.objects.new('s', L)); o.rotation_euler = (math.radians(rx), 0, math.radians(rz))
    sun(48, 8, (1.0, .9, .76), 3.0, 25)     # warm key from the front-left
    sun(62, 165, (1.0, .72, .45), 2.6, 10)  # sunset rim from behind
    return sc

def shoot(path):
    bpy.context.scene.render.filepath = path
    bpy.ops.render.render(write_still=True)

def heading(beta):
    b = math.radians(beta); R = Vector((1, 1, 0)).normalized(); F = Vector((-1, 1, 0)).normalized()
    v = R * math.cos(b) - F * math.sin(b)
    return math.atan2(v.y, v.x) + math.pi / 2

def cell(w, h, ax, ay): return setup(int(w * SS), int(h * SS), ax * SS, ay * SS)

def walkers(name, maker, cfg, poser, idle, talk=None):
    cell(88, 120, 44, 108)
    J = maker(cfg)
    for d, beta in enumerate(ANGLES):
        J['root'].rotation_euler = (0, 0, heading(beta))
        for f in range(NF):
            poser(J, f / NF); shoot(f'{OUT}/{name}_{d}_{f}.png')
        idle(J); shoot(f'{OUT}/{name}_{d}_i.png')
        if talk and d in (1, 2):
            for k in range(4):
                talk(J, k); shoot(f'{OUT}/{name}_{d}_t{k}.png')

def want(n): return not ONLY or n in ONLY

for n, c in PEOPLE.items():
    if want(n): walkers(n, person, c, pose_walk, pose_idle, pose_talk)
for n, c in ROBOTS.items():
    if want(n): walkers(n, robot, c, pose_robot, lambda J: pose_robot(J, .25, 0), pose_talk_robot)
for n, c in DOGS.items():
    if want(n): walkers(n, dog, c, pose_dog, lambda J: pose_dog(J, .0, 0))
for n, extra in DESKS.items():
    if want('desk_' + n):
        cell(144, 136, 72, 106)
        J = desk({**PEOPLE[n], **extra})
        J['root'].rotation_euler = (0, 0, math.pi / 2)          # seated person faces +X: down-right on screen
        for f in range(4):
            pose_type(J, f); shoot(f'{OUT}/desk_{n}_{f}.png')
if want('plant'):
    cell(64, 80, 32, 68); plant({}); shoot(f'{OUT}/plant.png')
