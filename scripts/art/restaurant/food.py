# The restaurant, in 3D: its food, its table and its dining room.
#
#   blender -b --factory-startup -P scripts/art/restaurant/food.py -- <printed art folder> <out.png> <shot> [scale] [samples]
#   shots: bowl, rice, skewer, bag, pepper, plantain, leaf, onion (cut out); table, macro, flat, room, booth (full scenes)
import bpy, math, random, sys
from mathutils import Vector, Euler

a = sys.argv[sys.argv.index("--") + 1:]
ART, OUT, SHOT = a[:3]
SCALE = float(a[3]) if len(a) > 3 else 1
SAMPLES = int(a[4]) if len(a) > 4 else 48
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
rnd = random.Random(11)
rad = math.radians
col = scene.collection


# ---- Materials ----
def mat(name, colour=(.5, .5, .5), rough=.5, metal=0, coat=0, sss=0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (*colour, 1)
    b.inputs["Roughness"].default_value = rough
    b.inputs["Metallic"].default_value = metal
    b.inputs["Coat Weight"].default_value = coat
    b.inputs["Coat Roughness"].default_value = .12
    if sss:
        b.inputs["Subsurface Weight"].default_value = sss
        b.inputs["Subsurface Radius"].default_value = (.06, .03, .015)
    return m


def mottle(m, stops, scale, stretch=(1, 1, 1), bump=0, detail=8, per_object=False):
    """Colour a material with noise."""
    nt = m.node_tree
    b = nt.nodes["Principled BSDF"]
    c = nt.nodes.new("ShaderNodeTexCoord")
    mp = nt.nodes.new("ShaderNodeMapping")
    mp.inputs["Scale"].default_value = stretch
    n = nt.nodes.new("ShaderNodeTexNoise")
    n.inputs["Scale"].default_value, n.inputs["Detail"].default_value, n.inputs["Roughness"].default_value = scale, detail, .65
    nt.links.new(c.outputs["Object"], mp.inputs["Vector"])
    nt.links.new(mp.outputs[0], n.inputs["Vector"])
    oi = nt.nodes.new("ShaderNodeObjectInfo")
    if per_object:
        off = nt.nodes.new("ShaderNodeVectorMath")
        off.operation = "SCALE"
        off.inputs[0].default_value = (40, 23, 11)
        nt.links.new(oi.outputs["Random"], off.inputs["Scale"])
        nt.links.new(off.outputs[0], mp.inputs["Location"])
    r = nt.nodes.new("ShaderNodeValToRGB")
    for i, (p, colour) in enumerate(stops):
        e = r.color_ramp.elements[i] if i < 2 else r.color_ramp.elements.new(p)
        e.position, e.color = p, (*colour, 1)
    nt.links.new(n.outputs[0], r.inputs[0])
    nt.links.new(r.outputs[0], b.inputs["Base Color"])
    if bump:
        bp = nt.nodes.new("ShaderNodeBump")
        bp.inputs["Strength"].default_value, bp.inputs["Distance"].default_value = bump, .02
        nt.links.new(n.outputs[0], bp.inputs["Height"])
        nt.links.new(bp.outputs[0], b.inputs["Normal"])
    return m


def picture(name, rough=.8, emit=0, alpha=False):
    m = mat(name, rough=rough)
    nt = m.node_tree
    b = nt.nodes["Principled BSDF"]
    t = nt.nodes.new("ShaderNodeTexImage")
    t.image = bpy.data.images.load(f"{ART}/{name}.png")
    nt.links.new(t.outputs["Color"], b.inputs["Base Color"])
    if alpha:
        nt.links.new(t.outputs["Alpha"], b.inputs["Alpha"])
    if emit:
        nt.links.new(t.outputs["Color"], b.inputs["Emission Color"])
        b.inputs["Emission Strength"].default_value = emit
    return m


# ---- Shapes ----
def obj(name, data, m=None, loc=(0, 0, 0), rot=(0, 0, 0), s=1, parent=None):
    o = bpy.data.objects.new(name, data)
    col.objects.link(o)
    o.location, o.rotation_euler, o.scale = loc, rot, (s, s, s) if not isinstance(s, tuple) else s
    if m and not data.materials:
        data.materials.append(m)
    o.parent = parent
    return o


def mesh(name, verts, faces, smooth=True):
    me = bpy.data.meshes.new(name)
    me.from_pydata(verts, [], faces)
    if smooth:
        for p in me.polygons:
            p.use_smooth = True
    return me


def lathe(name, profile, n=96):
    v, f = [], []
    for i in range(n):
        t = i / n * math.tau
        v += [(r * math.cos(t), r * math.sin(t), z) for r, z in profile]
    k = len(profile)
    for i in range(n):
        for j in range(k - 1):
            q, w = i * k + j, (i + 1) % n * k + j
            f.append((q, w, w + 1, q + 1))
    return mesh(name, v, f)


def polar(name, fn, nu=64, nv=32):
    """A ball whose radius is fn(angle round, angle down)."""
    v, f = [], []
    for j in range(nv + 1):
        ph = j / nv * math.pi
        for i in range(nu):
            v.append(fn(i / nu * math.tau, ph))
    for j in range(nv):
        for i in range(nu):
            f.append((j * nu + i, (j + 1) * nu + i, (j + 1) * nu + (i + 1) % nu, j * nu + (i + 1) % nu))
    return mesh(name, v, f)


def tube(points, r, m, parent=None, taper=None):
    c = bpy.data.curves.new("tube", "CURVE")
    c.dimensions, c.bevel_depth, c.bevel_resolution, c.use_fill_caps = "3D", r, 5, True
    s = c.splines.new("BEZIER")
    s.bezier_points.add(len(points) - 1)
    for i, q in enumerate(points):
        p = s.bezier_points[i]
        p.co, p.handle_left_type, p.handle_right_type = q, "AUTO", "AUTO"
        if taper:
            p.radius = taper[i]
    return obj("tube", c, m, parent=parent)


def box(size, loc, m, bevel=.01, rot=(0, 0, 0), parent=None):
    x, y, z = (d / 2 for d in size)
    v = [(i, j, k) for i in (-x, x) for j in (-y, y) for k in (-z, z)]
    o = obj("box", mesh("box", v, [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)], False), m, loc, rot, parent=parent)
    if bevel:
        b = o.modifiers.new("b", "BEVEL")
        b.width, b.segments = bevel, 3
    return o


def panel(w, h, m, loc, rot=(rad(90), 0, 0)):
    me = mesh("panel", [(-w / 2, -h / 2, 0), (w / 2, -h / 2, 0), (w / 2, h / 2, 0), (-w / 2, h / 2, 0)], [(0, 1, 2, 3)], False)
    uv = me.uv_layers.new()
    for i, c in enumerate([(0, 0), (1, 0), (1, 1), (0, 1)]):
        uv.data[i].uv = c
    return obj("panel", me, m, loc, rot)


def empty(loc, rot=(0, 0, 0), s=1, parent=None):
    o = bpy.data.objects.new("e", None)
    col.objects.link(o)
    o.location, o.rotation_euler, o.scale, o.parent = loc, rot, (s, s, s), parent
    return o


# ---- Food. A bowl is about 1.7 across. ----
def pepper(loc, rot=(0, 0, 0), s=1, colour=(.80, .022, .010), parent=None):
    g = empty(loc, rot, s, parent)
    def skin(t, ph):
        z = math.cos(ph)
        fold = abs(math.cos(2 * t + .4 + .25 * math.sin(z * 1.5))) ** .9
        r = math.sin(ph) ** .62 * (.84 + .15 * fold + .035 * math.sin(3 * t + z * 2) + .012 * math.sin(7 * t - z * 4))
        r *= 1 - .34 * max(0, -z) ** 2.2 + .05 * math.sin(z * 5 + t)
        dip = .20 * math.exp(-(r / .34) ** 2) if z > 0 else 0
        nub = .10 * math.exp(-(r / .13) ** 2) if z < 0 else 0
        return (r * .56 * math.cos(t), r * .56 * math.sin(t), z * (.44 if z > 0 else .46) - dip - nub + .05 * (fold - .5) * 2 * z * math.sin(ph))
    m = mat("pepper", colour, .16, 0, .8, .08)
    obj("pepper", polar("pepper", skin, 160, 90), m, parent=g)
    green = mottle(mat("stem", rough=.5), [(.3, (.06, .15, .02)), (.7, (.16, .28, .05))], 6)
    tube([(0, 0, .28), (.01, .01, .42), (.06, .0, .58), (.16, -.01, .68)], .042, green, g, [1.5, .9, .8, 1.1])
    obj("cap", lathe("cap", [(0, .345), (.08, .34), (.15, .325), (.17, .30)], 40), green, parent=g)
    return g


def plantain(loc, rot=(0, 0, 0), s=1, parent=None):
    m = mottle(mat("plantain", rough=.34, coat=.35, sss=.2), [(.30, (.16, .035, .006)), (.62, (.86, .40, .035)), (.44, (.62, .20, .015))], 5, bump=.5, per_object=True)
    prof = [(0, .055), (.17, .058), (.245, .045), (.265, 0), (.245, -.045), (.17, -.058), (0, -.055)]
    o = obj("plantain", lathe("plantain", prof, 48), None, loc, rot, (s * rnd.uniform(1.45, 1.7), s * rnd.uniform(.84, .95), s), parent)
    edge = mottle(mat("crust", rough=.5, coat=.1), [(.3, (.07, .016, .004)), (.7, (.30, .085, .012))], 8)
    o.data.materials.append(m)
    o.data.materials.append(edge)
    for p in o.data.polygons:
        p.material_index = int(math.hypot(p.center.x, p.center.y) > .225)
    return o


def leaf(loc, rot=(0, 0, 0), s=1, parent=None):
    v, f, nx, ny = [], [], 14, 24
    for j in range(ny + 1):
        u = j / ny
        w = .17 * math.sin(math.pi * u ** .8) ** .8
        for i in range(nx + 1):
            x = (i / nx - .5) * 2
            v.append((x * w, u * .6 - .3, .05 * abs(x) * w / .17 + .035 * math.sin(u * 5) + .008 * math.sin(u * 30 - abs(x) * 5) * (1 - .4 * abs(x))))
    for j in range(ny):
        for i in range(nx):
            k = j * (nx + 1) + i
            f.append((k, k + 1, k + nx + 2, k + nx + 1))
    m = mottle(mat("leaf", rough=.42, coat=.15, sss=.1), [(.3, (.02, .11, .015)), (.7, (.07, .25, .03))], 3)
    return obj("leaf", mesh("leaf", v, f), m, loc, rot, s, parent)


def onion(loc, rot=(0, 0, 0), s=1, parent=None):
    g = empty(loc, rot, s, parent)
    for R in (.3, .22):
        prof = [(R, -.035), (R + .03, -.03), (R + .036, 0), (R + .03, .03), (R, .035), (R - .015, 0), (R, -.035)]
        me = lathe("onion", prof, 72)
        me.materials.append(mat("onion-in", (.82, .66, .72), .25, 0, .3, .2))
        me.materials.append(mat("onion-out", (.30, .02, .13), .25, 0, .4, .1))
        for p in me.polygons:
            p.material_index = int(math.hypot(p.center.x, p.center.y) > R + .022)
        obj("ring", me, parent=g, loc=(rnd.uniform(-.02, .02), 0, rnd.uniform(0, .02)), rot=(rad(rnd.uniform(-4, 4)), 0, 0))
    return g


def skewer(loc, rot, s=1, parent=None):
    """Suya: spiced grilled beef on a stick."""
    g = empty(loc, rot, s, parent)
    tube([(-1.0, 0, 0), (1.15, 0, 0)], .018, mat("stick", (.5, .3, .13), .6), g)
    m = mottle(mat("suya", rough=.68, coat=.05), [(.36, (.035, .010, .004)), (.64, (.74, .27, .055)), (.48, (.36, .085, .020))], 24, bump=2.2, per_object=True)
    for i in range(9):
        w = [rnd.uniform(.85, 1.15) for _ in range(6)]
        fn = lambda t, ph, w=w: tuple(c * k for c, k in zip(
            [math.copysign(abs(v) ** .78, v) for v in (math.cos(t) * math.sin(ph), math.sin(t) * math.sin(ph), math.cos(ph))],
            (.088 + .012 * math.sin(5 * t + w[4] * 9), .215 * w[0] * (1 + .13 * math.sin(3 * t + w[2] * 9) + .05 * math.sin(7 * t + w[3] * 5)), .125 * w[1] * (1 + .15 * math.cos(2 * t + w[3] * 9)))))
        obj("meat", polar("meat", fn, 48, 24), m, (-.62 + i * .165, 0, 0), (rad(rnd.uniform(-26, 26)), rad(rnd.uniform(-14, 14)), rad(rnd.uniform(-10, 10))), parent=g)
    return g


def rice_bowl(parent=None, toppings=True):
    g = parent or empty((0, 0, 0))
    outer = [(0, .0), (.34, .0), (.36, -.04), (.42, -.04), (.44, .02), (.66, .18), (.80, .40), (.86, .62), (.865, .645), (.85, .655), (.835, .64), (.775, .42), (.63, .22), (.40, .10), (0, .08)]
    glaze = mottle(mat("glaze", rough=.28, coat=.5), [(.36, (.012, .045, .034)), (.62, (.018, .072, .054)), (.75, (.05, .12, .09))], 22)
    o = obj("bowl", lathe("bowl", outer, 160), glaze, parent=g)
    R = .79
    top = lambda x, y: .52 + .25 * max(0, 1 - (x * x + y * y) / (R * R)) ** .8 + .02 * math.sin(x * 9) * math.cos(y * 8)
    base = mat("rice-base", (.42, .085, .012), .5)
    pts = [(r, None) for r in ()]
    prof = [(R * i / 24, top(R * i / 24, 0) - .025) for i in range(25)]
    obj("mound", lathe("mound", prof, 96), base, parent=g)
    grain = polar("grain", lambda t, ph: (.052 * math.cos(ph), .0155 * math.sin(ph) * math.cos(t), .0145 * math.sin(ph) * math.sin(t)), 8, 10)
    m = mat("rice", (.6, .17, .02), .34, 0, .25, .12)
    nt = m.node_tree
    oi = nt.nodes.new("ShaderNodeObjectInfo")
    rp = nt.nodes.new("ShaderNodeValToRGB")
    for i, (p, c) in enumerate([(0, (.46, .05, .004)), (1, (.86, .27, .02)), (.5, (.68, .125, .008))]):
        e = rp.color_ramp.elements[i] if i < 2 else rp.color_ramp.elements.new(p)
        e.position, e.color = p, (*c, 1)
    nt.links.new(oi.outputs["Random"], rp.inputs[0])
    nt.links.new(rp.outputs[0], nt.nodes["Principled BSDF"].inputs["Base Color"])
    for _ in range(5200):
        t, q = rnd.random() * math.tau, R * .955 * math.sqrt(rnd.random())
        x, y = q * math.cos(t), q * math.sin(t)
        obj("g", grain, m, (x, y, top(x, y) - .03 + rnd.random() * .035), (rnd.uniform(-.5, .5), rnd.uniform(-.45, .45), rnd.random() * math.tau), rnd.uniform(.85, 1.12), g)
    pea = polar("pea", lambda t, ph: (.034 * math.sin(ph) * math.cos(t), .034 * math.sin(ph) * math.sin(t), .034 * math.cos(ph)), 20, 12)
    pm = mat("pea", (.10, .30, .03), .3, 0, .4, .15)
    cube = mat("carrot", (.85, .24, .015), .3, 0, .3, .1)
    for i in range(26):
        t, q = rnd.random() * math.tau, R * .86 * math.sqrt(rnd.random())
        x, y = q * math.cos(t), q * math.sin(t)
        if i % 3:
            obj("pea", pea, pm, (x, y, top(x, y) + .02), parent=g)
        else:
            box((.055, .055, .05), (x, y, top(x, y) + .02), cube, .008, (rnd.random(), rnd.random(), rnd.random()), g)
    if not toppings:
        return g
    for i in range(6):  # plantain, fanned along the left
        t = rad(150 + i * 19)
        plantain((.53 * math.cos(t), .53 * math.sin(t), .74 + (i % 2) * .012), (rad(24) * math.sin(t) * -1 + rad(8), rad(-26) * math.cos(t) * -1, t + rad(90)), .72, g)
    skewer((.18, .16, .92), (rad(4), rad(-8), rad(28)), .62, g)
    skewer((.30, -.04, .90), (rad(-6), rad(-6), rad(20)), .62, g)
    onion((-.08, .30, .84), (rad(20), rad(-8), 0), .5, g)
    onion((.02, -.36, .76), (rad(-22), rad(6), .4), .42, g)
    pepper((-.22, .05, .95), (rad(-62), rad(20), rad(35)), .36, parent=g)
    for q in [(-.02, -.10, .86, 20, 0, 40), (.10, -.22, .84, -14, 10, 130), (-.12, -.16, .86, 10, -16, 250), (.02, -.2, .90, -24, 4, 190)]:
        leaf(q[:3], tuple(rad(d) for d in q[3:]), .42, g)
    return g


def takeaway():
    # Takeaway: a kraft bag and a paper cup.
    kraft = mottle(mat("kraft", rough=.9), [(.35, (.34, .20, .095)), (.65, (.44, .27, .135))], 14)
    box((1.36, .72, 1.70), (1.75, 1.12, .81), kraft, .015, (0, 0, rad(-16)))
    q = Euler((0, 0, rad(-16))).to_matrix()
    face = q @ Vector((0, -.366, 0)) + Vector((1.75, 1.12, .81))
    panel(1.34, 1.675, picture("bag", .9), face, (rad(90), 0, rad(-16)))
    cup = obj("cup", lathe("cup", [(.0, 0), (.27, 0), (.28, .02), (.37, .86), (.385, .88), (.36, .89)], 96), picture("cup", .55), (.95, -.12, -.03))
    uv = cup.data.uv_layers.new()
    for p in cup.data.polygons:
        for li in p.loop_indices:
            v = cup.data.vertices[cup.data.loops[li].vertex_index].co
            t = (math.atan2(v.y, v.x) / math.tau + .62) % 1
            if p.center.y < 0 and abs(p.center.x) < 0:
                t = t
            uv.data[li].uv = (t * 1.0, v.z / .88)
    lid = mat("lid", (.02, .02, .02), .35)
    obj("lid", lathe("lid", [(0, .95), (.3, .95), (.33, .93), (.335, .9), (.40, .9), (.405, .86), (.39, .86)], 96), lid, (.95, -.12, -.03))


# ---- Light and camera ----
def area(loc, target, size, power, colour=(1, 1, 1)):
    l = bpy.data.lights.new("area", "AREA")
    l.size, l.energy, l.color = size, power, colour
    o = obj("area", l, None, loc)
    o.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
    return o


def camera(loc, target, lens, focus=None, stop=2.8):
    c = bpy.data.cameras.new("cam")
    c.lens = lens
    if focus:
        c.dof.use_dof, c.dof.focus_distance, c.dof.aperture_fstop = True, (Vector(focus) - Vector(loc)).length, stop
    o = bpy.data.objects.new("cam", c)
    col.objects.link(o)
    o.location = loc
    o.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
    scene.camera = o


def sky(colour, strength):
    w = bpy.data.worlds.new("w")
    scene.world = w
    w.use_nodes = True
    w.node_tree.nodes["Background"].inputs[0].default_value = (*colour, 1)
    w.node_tree.nodes["Background"].inputs[1].default_value = strength


def bulb(x, y, z, r, strength):
    m = mat("bulb")
    b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Emission Color"].default_value = (1, .62, .30, 1)
    b.inputs["Emission Strength"].default_value = strength
    obj("bulb", polar("bulb", lambda t, ph: (r * math.sin(ph) * math.cos(t), r * math.sin(ph) * math.sin(t), r * math.cos(ph)), 24, 14), m, (x, y, z))


WALNUT = mottle(mat("walnut", rough=.36, coat=.12), [(.32, (.055, .024, .010)), (.68, (.19, .092, .042)), (.5, (.11, .050, .022))], 2.2, (.6, 7, 7), .12, 10, True)
STEEL = mat("steel", (.02, .02, .02), .4, .85)
BRASS = mat("brass", (.70, .44, .16), .25, 1)
r = scene.render
cut = SHOT in ("bowl", "rice", "skewer", "bag", "pepper", "plantain", "leaf", "onion")
if cut:
    sky((1, .96, .9), .35)
    area((-2.6, 1.6, 3.4), (0, 0, .5), 1.6, 260, (1, .93, .82))
    area((2.8, -1.4, 2.4), (0, 0, .5), 1.4, 80, (1, .95, .9))
    area((.6, 3.2, 1.6), (0, 0, .5), 1.2, 110)
    r.film_transparent = True
    r.resolution_x = r.resolution_y = 1300
    if SHOT in ("bowl", "rice"):
        rice_bowl(toppings=SHOT == "bowl")
        camera((0, -4.2, 3.5), (0, 0, .46), 85)
    elif SHOT == "bag":
        takeaway()
        camera((.9, -6.2, 1.9), (1.35, .6, .75), 72)
    elif SHOT == "skewer":
        skewer((0, 0, .3), (rad(20), rad(-24), rad(8)))
        r.resolution_x, r.resolution_y = 1100, 800
        camera((0, -4.2, 1.6), (.05, 0, .3), 58)
    else:
        r.resolution_x = r.resolution_y = 600
        {"pepper": lambda: pepper((0, 0, .04), (rad(-14), rad(8), rad(20))), "plantain": lambda: plantain((0, 0, .3), (rad(38), rad(-14), 0), 1.2),
         "leaf": lambda: leaf((0, 0, .25), (rad(48), rad(16), rad(-20)), 1.7), "onion": lambda: onion((0, 0, .2), (rad(40), rad(-12), 0), 1.3)}[SHOT]()
        camera((0, -4.2, 1.4), (0, 0, .2), 100)
elif SHOT in ("table", "macro"):
    sky((.9, .75, .6), .07)
    for i in range(9):
        box((14, .62, .12), (rnd.uniform(-.5, .5), -2.1 + i * .625, -.10), WALNUT, .012)
    rice_bowl(empty((-.25, 0, 0), (0, 0, rad(8))))
    takeaway()
    pepper((-1.5, -.55, .22), (rad(80), rad(10), rad(60)), .5)
    pepper((-1.72, .12, .20), (rad(-70), rad(0), rad(-20)), .46, (.80, .30, .01))
    leaf((-1.18, -.72, .05), (0, 0, rad(60)), .6)
    tube([(.42, -1.15, -.02), (.2, -.98, -.02), (-.6, -.96, -.015)], .03, BRASS, None, [.8, .8, 1.2])
    # The dining room behind, out of focus.
    panel(22, 9, mat("back", (.010, .040, .030), .7), (0, 7.5, 2.5))
    for i in range(16):
        bulb(rnd.uniform(-6, 6), rnd.uniform(5, 7.2), rnd.uniform(-.2, 2.4), rnd.uniform(.05, .10), 30)
    area((-3, 1.8, 3.6), (0, 0, .5), 1.6, 330, (1, .86, .68))
    area((2.8, -2.6, 2.6), (.3, 0, .6), 1.8, 90, (1, .95, .9))
    area((.4, 3.8, 2.6), (0, 0, .6), 1.4, 130, (1, .72, .45))
    camera((.22, -5.4, 2.35), (.24, 0, .80), 46, (-.25, -.5, .8), 1.4)
    c = scene.camera.data
    if SHOT == "macro":
        camera((-1.3, -2.5, 1.75), (-.2, -.02, .86), 54, (-.42, -.45, .82), 1.4)
        c = scene.camera.data
    c.dof.aperture_fstop = .34 if SHOT == "macro" else .22  # everything here is ten times life size
    r.resolution_x, r.resolution_y = 1920, 1080
elif SHOT == "flat":
    # Dinner for everyone, from straight above.
    sky((.9, .8, .7), .10)
    for i in range(14):
        box((16, .66, .12), (rnd.uniform(-.5, .5), -4.4 + i * .67, -.10), WALNUT, .012)
    for x, y, turn in ((-2.35, .55, 20), (.15, -.65, 160), (2.55, .70, 265)):
        rice_bowl(empty((x, y, 0), (0, 0, rad(turn))))
    napkin = mottle(mat("napkin", rough=.95), [(.3, (.50, .10, .05)), (.7, (.60, .14, .07))], 9, bump=.3)
    box((1.0, 1.0, .03), (-1.15, 1.75, -.02), napkin, .01, (0, 0, rad(24)))
    box((1.0, 1.0, .03), (1.35, -1.85, -.02), napkin, .01, (0, 0, rad(-12)))
    for x, y, t, c in ((-.95, 1.6, 40, (.62, .015, .008)), (-1.25, 1.95, 160, (.80, .30, .01)), (3.6, -1.35, 70, (.62, .015, .008)), (-3.5, -1.3, 10, (.80, .30, .01)), (.9, 1.9, 220, (.62, .015, .008))):
        pepper((x, y, .22), (rad(80), 0, rad(t)), .48, c)
    for i in range(12):
        leaf((rnd.choice((-1, 1)) * rnd.uniform(.7, 3.8), rnd.choice((-1, 1)) * rnd.uniform(1.5, 2.1), .04), (rad(rnd.uniform(-8, 8)), 0, rnd.random() * 6.3), rnd.uniform(.5, .75))
    for x, y in ((-1.2, -1.9), (3.7, 1.9)):
        plate = mat("saucer", (.80, .74, .62), .3, 0, .4)
        obj("saucer", lathe("saucer", [(0, .02), (.38, .02), (.52, .10), (.53, .11), (.51, .115), (.37, .05), (0, .05)], 80), plate, (x, y, 0))
        for k in range(3):
            plantain((x + math.cos(k * 2.1) * .17, y + math.sin(k * 2.1) * .17, .10 + k * .03), (rad(6), rad(6), k * 2), .8)
    for x, y, t in ((-.95, -.35, 82), (1.45, .35, 96)):
        tube([(x, y - .75, .03), (x, y + .25, .03)], .035, BRASS, None, [1.3, .7])
        obj("spoon", polar("spoon", lambda a_, b_: (.15 * math.sin(b_) * math.cos(a_), .22 * math.sin(b_) * math.sin(a_), .035 * math.cos(b_)), 32, 16), BRASS, (x, y + .42, .03))
    area((-5, 3.4, 5.5), (0, 0, 0), 2.2, 1150, (1, .88, .72))
    area((5.2, -2.5, 5), (0, 0, 0), 2.6, 330, (1, .95, .9))
    camera((0, -.5, 9.2), (0, 0, 0), 52)
    r.resolution_x, r.resolution_y = 1920, 1080
else:
    # The dining room, in metres. Wall at y = 0.
    sky((.8, .85, 1), .10)
    for i in range(34):
        x = -5
        while x < 5:
            l = rnd.uniform(.9, 1.6)
            box((l - .003, .147, .02), (x + l / 2, -.08 - i * .15, -.01), WALNUT, .002)
            x += l
    plaster = mottle(mat("plaster", rough=.8), [(.3, (.011, .048, .036)), (.7, (.019, .074, .056))], 2.5, bump=.1)
    panel(12, 4, plaster, (0, 0, 2))
    slat = mottle(mat("slat", rough=.45), [(.3, (.16, .075, .032)), (.7, (.30, .15, .07))], 2, (7, 7, .6), per_object=True)
    for i in range(140):
        box((.045, .03, .95), (-4.9 + i * .07, -.015, .475), slat, .004)
    box((12, .06, .04), (0, -.03, .97), slat, .004)
    panel(4.0, 1.2, picture("mural", .85, alpha=True), (-.80, -.004, 1.70))
    # A leather bench the length of the wall.
    hide = mottle(mat("hide", rough=.45), [(.3, (.20, .045, .016)), (.7, (.31, .085, .032))], 5, bump=.15)
    for i in range(14):
        box((.69, .52, .16), (-4.55 + i * .7, -.31, .40), hide, .05)
        box((.69, .13, .42), (-4.55 + i * .7, -.09, .66), hide, .05)
    box((12, .46, .32), (0, -.28, .16), slat, .01)
    marble = mottle(mat("marble", rough=.12, coat=.4), [(.42, (.80, .78, .74)), (.52, (.62, .60, .57)), (.56, (.82, .80, .77))], 2.4)
    cream = mat("china", (.85, .80, .70), .25, 0, .5)
    for k, x in enumerate((-2.25, -.1, 2.05)):
        obj("top", lathe("top", [(0, .765), (.375, .765), (.385, .755), (.385, .745), (.375, .735), (0, .735)], 96), marble, (x, -.92, 0))
        tube([(x, -.92, 0), (x, -.92, .74)], .03, STEEL)
        obj("foot", lathe("foot", [(0, .03), (.05, .03), (.24, .012), (.25, 0)], 64), STEEL, (x, -.92, 0))
        g = empty((x + .02, -.93, .768), s=.165)
        obj("plate", lathe("plate", [(0, .02), (.8, .02), (1, .1), (1.02, .12), (1, .12), (.8, .05), (0, .05)], 80), cream, parent=g)
        if k == 1:
            rice_bowl(empty((x, -.94, .775), s=.175))
        obj("glass", lathe("glass", [(0, .77), (.03, .77), (.036, .89), (.033, .89), (.027, .78), (0, .78)], 40), cream, (x - .22, -.82, 0))
        for side in (-.30, .30):  # bentwood stools
            sx, sy = x + side * .7, -1.48
            obj("seat", lathe("seat", [(0, .47), (.17, .47), (.18, .46), (.18, .445), (.17, .435), (0, .435)], 64), slat, (sx, sy, 0))
            for q in range(4):
                c_, s_ = math.cos(rad(45 + q * 90)), math.sin(rad(45 + q * 90))
                tube([(sx + c_ * .12, sy + s_ * .12, .44), (sx + c_ * .2, sy + s_ * .2, 0)], .012, STEEL)
        # A brass pendant over each table.
        tube([(x, -.92, 2.4), (x, -.92, 4)], .005, STEEL)
        obj("shade", lathe("shade", [(.02, 1.95), (.05, 1.94), (.13, 1.86), (.17, 1.74), (.165, 1.74), (.125, 1.855), (.045, 1.93)], 72), BRASS, (x, -.92, .5))
        bulb(x, -.92, 2.29, .04, 30)
        l = bpy.data.lights.new("p", "SPOT")
        l.energy, l.color, l.spot_size, l.spot_blend, l.shadow_soft_size = 85, (1, .70, .42), rad(120), .7, .05
        obj("p", l, None, (x, -.92, 2.24))
    # The sign: lit letters standing off the wall.
    panel(1.25, .536, picture("sign", .5, 1.6, True), (2.0, -.05, 1.78))
    # A plant in the corner.
    pot = mat("pot", (.55, .16, .07), .7)
    obj("pot", lathe("pot", [(0, 0), (.16, 0), (.21, .4), (.22, .42), (.195, .42), (.18, .36), (0, .36)], 64), pot, (-2.78, -1.1, 0))
    for i in range(34):
        t, h = rnd.random() * math.tau, rnd.uniform(.5, 1.45)
        o_ = rnd.uniform(.12, .42)
        leaf((-2.78 + math.cos(t) * o_, -1.1 + math.sin(t) * o_ * .8, h), (rnd.uniform(.2, 1.2), rnd.uniform(-.6, .6), t - rad(90)), rnd.uniform(.45, .75))
    area((-4.5, -4.0, 2.8), (0, -.5, 1), 2.2, 120, (.80, .90, 1))
    area((3.5, -4.5, 3.4), (0, -.3, 1), 2.0, 110, (1, .86, .70))
    for x in (-1.9, .9):  # picture lights washing the mural
        area((x, -.75, 3.2), (x, 0, 1.75), .5, 26, (1, .84, .62))
    if SHOT == "booth":
        camera((-1.75, -2.5, 1.22), (.0, -.5, 1.0), 33, (-.1, -.94, .85), .9)
    else:
        camera((.12, -5.0, 1.38), (.08, 0, 1.16), 29)
    r.resolution_x, r.resolution_y = 1920, 1080

DEPTH = len(a) > 5 and a[5] == "depth"
if DEPTH:
    m = bpy.data.materials.new("depth")
    m.use_nodes = True
    nt = m.node_tree
    nt.nodes.clear()
    d, em, o = (nt.nodes.new(n) for n in ("ShaderNodeCameraData", "ShaderNodeEmission", "ShaderNodeOutputMaterial"))
    k = nt.nodes.new("ShaderNodeMath")
    k.operation, k.inputs[1].default_value = "DIVIDE", 12
    nt.links.new(d.outputs["View Z Depth"], k.inputs[0])
    nt.links.new(k.outputs[0], em.inputs[0])
    nt.links.new(em.outputs[0], o.inputs[0])
    scene.view_layers[0].material_override = m
    scene.camera.data.dof.use_dof = False

r.engine = "CYCLES"
scene.cycles.samples = SAMPLES
scene.cycles.use_denoising = True
scene.cycles.max_bounces = 6
scene.cycles.transparent_max_bounces = 12
scene.view_settings.view_transform = "AgX"
scene.view_settings.look = "AgX - Punchy"
scene.view_settings.exposure = .62
if DEPTH:
    scene.cycles.use_denoising = False
    scene.view_settings.view_transform, scene.view_settings.look, scene.view_settings.exposure = "Raw", "None", 0
r.resolution_percentage = int(100 * SCALE)
r.threads_mode, r.threads = "FIXED", 3
r.image_settings.file_format = "PNG"
r.image_settings.color_mode = "RGBA"
r.filepath = OUT
bpy.ops.render.render(write_still=True)
print("RENDERED", OUT)
