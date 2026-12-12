# Hero pictures for the pathway pages, in the Hushless storefront's room: a cast
# concrete wall in late window light (or at night in the brand's blue and
# violet), one object on the wall to the right, and space on the left for type.
#
#   blender -b --factory-startup -P scripts/art/pathways.py -- <out.png> <shot> <day|night> [scale] [samples]
#   shots: hire (clock), collaborate (linked rings), products (boxes on a shelf),
#          services (laptop and phone), improve (tools on pegs), start (a pinned sketch)
import bpy, math, random, sys
from mathutils import Vector

a = sys.argv[sys.argv.index("--") + 1:]
OUT, SHOT, MOOD = a[:3]
SCALE = float(a[3]) if len(a) > 3 else 1
SAMPLES = int(a[4]) if len(a) > 4 else 96
NIGHT = MOOD == "night"
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
rnd = random.Random(7)
rad = math.radians


# ---- Materials ------------------------------------------------------------------
def mat(name, rough=.5, metal=0, colour=(.5, .5, .5), coat=0, glow=0, glow_colour=None):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (*colour, 1)
    b.inputs["Roughness"].default_value = rough
    b.inputs["Metallic"].default_value = metal
    b.inputs["Coat Weight"].default_value = coat
    b.inputs["Coat Roughness"].default_value = .05
    if glow:
        b.inputs["Emission Color"].default_value = (*(glow_colour or colour), 1)
        b.inputs["Emission Strength"].default_value = glow
    return m, m.node_tree, b


def node(nt, kind, **inputs):
    n = nt.nodes.new(kind)
    for k, v in inputs.items():
        n.inputs[k.replace("_", " ")].default_value = v
    return n


def ramp(nt, src, stops):
    r = nt.nodes.new("ShaderNodeValToRGB")
    for i, (p, c) in enumerate(stops):
        e = r.color_ramp.elements[i] if i < 2 else r.color_ramp.elements.new(p)
        e.position, e.color = p, (*c, 1)
    nt.links.new(src, r.inputs[0])
    return r.outputs[0]


def bump(nt, b, src, strength, distance):
    n = node(nt, "ShaderNodeBump", Strength=strength, Distance=distance)
    nt.links.new(src, n.inputs["Height"])
    nt.links.new(n.outputs[0], b.inputs["Normal"])


def coords(nt, scale=(1, 1, 1)):
    c = nt.nodes.new("ShaderNodeTexCoord")
    m = nt.nodes.new("ShaderNodeMapping")
    m.inputs["Scale"].default_value = scale
    nt.links.new(c.outputs["Object"], m.inputs["Vector"])
    return m.outputs[0]


def concrete():
    m, nt, b = mat("concrete", .78)
    v = coords(nt)
    big = node(nt, "ShaderNodeTexNoise", Scale=1.3, Detail=12, Roughness=.68)
    fine = node(nt, "ShaderNodeTexNoise", Scale=26, Detail=10, Roughness=.75)
    pit = nt.nodes.new("ShaderNodeTexVoronoi")
    pit.inputs["Scale"].default_value = 34
    for t in (big, fine, pit):
        nt.links.new(v, t.inputs["Vector"])
    nt.links.new(ramp(nt, big.outputs[0], [(.3, (.19, .18, .17)), (.72, (.40, .385, .365)), (.5, (.29, .28, .265))]), b.inputs["Base Color"])
    add = node(nt, "ShaderNodeMath")
    add.operation = "MULTIPLY_ADD"
    nt.links.new(fine.outputs[0], add.inputs[0])
    add.inputs[1].default_value = .6
    nt.links.new(ramp(nt, pit.outputs["Distance"], [(.0, (0, 0, 0)), (.09, (.5, .5, .5))]), add.inputs[2])
    bump(nt, b, add.outputs[0], .45, .006)
    return m


def wood(name, dark, light, rough=.4, along=(1, 9, 9)):
    m, nt, b = mat(name, rough)
    oi = nt.nodes.new("ShaderNodeObjectInfo")
    c = nt.nodes.new("ShaderNodeTexCoord")
    mp = nt.nodes.new("ShaderNodeMapping")
    mp.inputs["Scale"].default_value = along
    off = nt.nodes.new("ShaderNodeVectorMath")
    off.operation = "SCALE"
    off.inputs[0].default_value = (40, 23, 11)
    nt.links.new(oi.outputs["Random"], off.inputs["Scale"])
    nt.links.new(c.outputs["Object"], mp.inputs["Vector"])
    nt.links.new(off.outputs[0], mp.inputs["Location"])
    n = node(nt, "ShaderNodeTexNoise", Scale=2.2, Detail=9, Roughness=.62, Distortion=1.1)
    nt.links.new(mp.outputs[0], n.inputs["Vector"])
    mid = tuple((x + y) / 2 for x, y in zip(dark, light))
    col = ramp(nt, n.outputs[0], [(.32, dark), (.68, light), (.5, mid)])
    hsv = nt.nodes.new("ShaderNodeHueSaturation")
    val = nt.nodes.new("ShaderNodeMapRange")
    val.inputs["To Min"].default_value, val.inputs["To Max"].default_value = .72, 1.2
    nt.links.new(oi.outputs["Random"], val.inputs["Value"])
    nt.links.new(val.outputs[0], hsv.inputs["Value"])
    nt.links.new(col, hsv.inputs["Color"])
    nt.links.new(hsv.outputs[0], b.inputs["Base Color"])
    bump(nt, b, n.outputs[0], .12, .003)
    return m


OAK = wood("oak", (.11, .055, .026), (.34, .19, .095), .34)
SHELF = wood("shelf", (.30, .16, .07), (.52, .31, .16), .35, (9, 1, 9))
STEEL = mat("steel", .38, .9, (.03, .03, .032))[0]
BRASS = mat("brass", .26, 1, (.62, .40, .16))[0]
CHROME = mat("chrome", .08, 1, (.80, .82, .88))[0]
INK = mat("ink", .22, 0, (.012, .013, .018), 1)[0]
IVORY = mat("ivory", .45, 0, (.80, .76, .68))[0]
PAPER = mat("paper", .9, 0, (.86, .84, .80))[0]
LINE = mat("line", .7, 0, (.03, .03, .035))[0]
BLUE = (.07, .22, 1)
VIOLET = (.28, .16, 1)


# ---- Geometry helpers -------------------------------------------------------------
def box(size, loc, m, bevel=.004, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc, rotation=rot)
    o = bpy.context.object
    o.scale = size
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    o.data.materials.append(m)
    if bevel:
        bv = o.modifiers.new("b", "BEVEL")
        bv.width, bv.segments = bevel, 3
    return o


def cyl(r, depth, loc, m, rot=(rad(90), 0, 0), verts=96, bevel=0):
    bpy.ops.mesh.primitive_cylinder_add(vertices=verts, radius=r, depth=depth, location=loc, rotation=rot)
    o = bpy.context.object
    o.data.materials.append(m)
    for p in o.data.polygons:
        p.use_smooth = True
    if bevel:
        bv = o.modifiers.new("b", "BEVEL")
        bv.width, bv.segments, bv.limit_method = bevel, 3, "ANGLE"
    return o


def torus(major, minor, loc, rot, m):
    bpy.ops.mesh.primitive_torus_add(major_radius=major, minor_radius=minor, major_segments=160, minor_segments=40, location=loc, rotation=rot)
    o = bpy.context.object
    o.data.materials.append(m)
    for p in o.data.polygons:
        p.use_smooth = True
    return o


def tube(points, r, m, smooth=False):
    c = bpy.data.curves.new("tube", "CURVE")
    c.dimensions, c.bevel_depth, c.bevel_resolution = "3D", r, 6
    s = c.splines.new("BEZIER" if smooth else "POLY")
    (s.bezier_points if smooth else s.points).add(len(points) - 1)
    for i, q in enumerate(points):
        if smooth:
            bp = s.bezier_points[i]
            bp.co, bp.handle_left_type, bp.handle_right_type = q, "AUTO", "AUTO"
        else:
            s.points[i].co = (*q, 1)
    o = bpy.data.objects.new("tube", c)
    scene.collection.objects.link(o)
    c.materials.append(m)
    return o


def peg(x, z, length=.12, m=BRASS):
    tube([(x, 0, z), (x, -length, z)], .011, m)
    cyl(.018, .01, (x, -length, z), m)


def area(loc, target, size, power, colour=(1, 1, 1), size_y=None):
    l = bpy.data.lights.new("area", "AREA")
    l.size, l.energy, l.color = size, power, colour
    if size_y:
        l.shape, l.size_y = "RECTANGLE", size_y
    o = bpy.data.objects.new("area", l)
    o.location = loc
    o.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
    scene.collection.objects.link(o)


def camera(loc, target, lens):
    c = bpy.data.cameras.new("cam")
    c.lens = lens
    o = bpy.data.objects.new("cam", c)
    o.location = loc
    o.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
    scene.collection.objects.link(o)
    scene.camera = o


def shelf(x, z, width, depth=.24):
    """An oak shelf on two hidden steel brackets; returns the top surface height."""
    box((width, depth, .035), (x, -depth / 2, z), SHELF, .004)
    for dx in (-width * .32, width * .32):
        box((.012, depth * .8, .05), (x + dx, -depth * .4, z - .042), STEEL, .002)
    return z + .0175


# ---- The room: wall at y = 0, the camera on the negative side ----------------------
bpy.ops.mesh.primitive_plane_add(size=1, location=(0, 0, 2), rotation=(rad(90), 0, 0))
wall = bpy.context.object
wall.scale = (12, 5, 1)
bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
wall.data.materials.append(concrete())
joint = mat("joint", .9, 0, (.10, .095, .09))[0]
for x in (-3.6, -1.2, 1.2, 3.6):  # cast panels: a seam and tie holes
    box((.008, .004, 5), (x, 0, 2), joint, 0)
for x in (-3.3, -1.5, -.9, .9, 1.5, 3.3):
    for z in (.5, 2.3):
        cyl(.022, .006, (x, 0, z), joint, verts=40)
box((12, .02, .09), (0, -.01, .045), mat("skirting", .4, 0, (.02, .02, .02))[0])
for y in [-.07 - i * .14 for i in range(40)]:
    x = -5 - rnd.random() * 1.4
    while x < 5:
        l = rnd.uniform(.9, 1.7)
        box((l - .002, .138, .02), (x + l / 2, y, -.01), OAK, .0015)
        x += l

world = bpy.data.worlds.new("w")
scene.world = world
world.use_nodes = True
bg = world.node_tree.nodes["Background"]

if NIGHT:
    # After dark: a cool blue wash from the left, violet from the right, a warm pin light on the object.
    bg.inputs[0].default_value, bg.inputs[1].default_value = (.20, .26, .6, 1), .02
    area((-3.4, -2.8, 2.6), (-.6, 0, 1.3), 2.4, 26, (.30, .45, 1), 1.6)
    area((3.6, -2.0, 2.4), (.8, 0, 1.3), 1.4, 22, (.55, .30, 1))
else:
    # Late sun through a paned window out of frame to the left: the Hushless light.
    sun = bpy.data.lights.new("sun", "SUN")
    sun.energy, sun.angle, sun.color = 5.2, rad(1.2), (1, .80, .58)
    so = bpy.data.objects.new("sun", sun)
    direction = Vector((.80, .86, -.52))
    so.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()
    scene.collection.objects.link(so)
    shade = mat("shade", 1, 0, (.4, .4, .4))[0]
    sx = -4.6

    def blind(y0, y1, z0, z1):
        o = box((.04, y1 - y0, z1 - z0), (sx, (y0 + y1) / 2, (z0 + z1) / 2), shade, 0)
        o.visible_camera = False

    t = sx / direction.x
    cy, cz = t * direction.y, 1.5 - (-t) * direction.z
    W, Hh = 4.6, 2.6
    blind(-30, cy - W / 2, -2, 14); blind(cy + W / 2, 20, -2, 14)
    blind(cy - W / 2, cy + W / 2, -2, cz - Hh / 2); blind(cy - W / 2, cy + W / 2, cz + Hh / 2, 14)
    for k in (-1 / 6, 1 / 6):
        blind(cy + W * k - .035, cy + W * k + .035, -2, 14)
    blind(cy - W / 2, cy + W / 2, cz - .035, cz + .035)
    bg.inputs[0].default_value, bg.inputs[1].default_value = (.62, .74, 1, 1), .12
    area((-3.2, -3.4, 2.8), (0, 0, 1.3), 2.4, 85, (.82, .90, 1), 2.0)
    area((2.8, -3.2, 3.2), (.3, 0, 1.2), 1.6, 62, (1, .86, .70))

X = .50  # the object's centre, right of the type


def spot(target, power=70, colour=(1, .78, .52)):
    """A small warm spot from the ceiling, so the object reads at night."""
    if not NIGHT:
        return
    l = bpy.data.lights.new("spot", "SPOT")
    l.energy, l.color, l.spot_size, l.spot_blend, l.shadow_soft_size = power, colour, rad(38), .6, .05
    o = bpy.data.objects.new("spot", l)
    o.location = (target[0] - .2, -1.6, 3.4)
    o.rotation_euler = (Vector(target) - Vector(o.location)).to_track_quat("-Z", "Y").to_euler()
    scene.collection.objects.link(o)


# ---- The object ---------------------------------------------------------------------
if SHOT == "hire":
    # A wall clock: an ink face in a brass rim, brass hour marks, two hands.
    z = 1.5
    cyl(.40, .05, (X, -.03, z), INK, bevel=.006)
    torus(.405, .022, (X, -.055, z), (rad(90), 0, 0), BRASS)
    for i in range(12):
        ang = rad(i * 30)
        long = i % 3 == 0
        box((.012 if long else .007, .008, .07 if long else .035), (X + math.sin(ang) * .33, -.058, z + math.cos(ang) * .33), BRASS, .002, (0, ang, 0))
    box((.016, .008, .21), (X + math.sin(rad(-50)) * .095, -.066, z + math.cos(rad(-50)) * .095), IVORY, .003, (0, rad(-50), 0))
    box((.010, .008, .30), (X + math.sin(rad(68)) * .135, -.072, z + math.cos(rad(68)) * .135), IVORY, .002, (0, rad(68), 0))
    cyl(.022, .02, (X, -.076, z), BRASS, bevel=.003)
    spot((X, 0, z))
elif SHOT == "collaborate":
    # Two rings, chrome and brass, linked, hanging from a brass peg.
    # The brass ring passes through the bottom of the chrome one, turned to show the link.
    peg(X, 1.86, .16)
    tube([(X, -.15, 1.86), (X, -.155, 1.79)], .003, STEEL)
    torus(.20, .028, (X, -.16, 1.57), (rad(90), 0, 0), CHROME)
    torus(.20, .028, (X + .03, -.16, 1.37), (rad(90), 0, rad(62)), BRASS)
    spot((X, 0, 1.45))
elif SHOT == "products":
    # Packages: three boxed projects on an oak shelf, one tall, one wide, one small.
    X = .40
    top = shelf(X, 1.30, 1.08)
    WHITE_BOX = mat("box-white", .5, 0, (.82, .80, .76))[0]
    INK_BOX = mat("box-ink", .35, 0, (.02, .02, .025), .4)[0]
    GOLD_BOX = mat("box-gold", .4, .2, (.55, .38, .17))[0]
    box((.32, .20, .44), (X - .36, -.12, top + .22), INK_BOX, .006)
    box((.42, .20, .26), (X + .04, -.12, top + .13), WHITE_BOX, .006)
    box((.22, .18, .17), (X + .40, -.11, top + .085), GOLD_BOX, .006)
    box((.18, .002, .02), (X - .36, -.221, top + .36), BRASS, 0)  # the mark on the tall box
    box((.12, .002, .012), (X + .04, -.221, top + .18), LINE, 0)
    spot((X, 0, top + .2))
elif SHOT == "services":
    # The tools of the work: an open laptop showing a page being built, and a phone.
    X = .42
    top = shelf(X, 1.22, 1.12)
    ALU = mat("alu", .32, 1, (.55, .56, .6))[0]
    tilt = (rad(-12), 0, 0)
    lx, W, H = X - .08, .68, .44
    box((W, .46, .02), (lx, -.18, top + .01), ALU, .005)  # base
    box((W * .9, .30, .002), (lx, -.20, top + .021), INK, 0)  # keyboard well
    box((W, .014, H), (lx, -.03, top + .02 + H / 2), ALU, .005, tilt)  # lid
    glow = 1.6 if NIGHT else .7
    box((W - .04, .002, H - .04), (lx, -.0385, top + .02 + H / 2), mat("screen", .25, 0, (.01, .02, .05), 0, glow * .5, (.05, .12, .7))[0], 0, tilt)
    ui = mat("ui", .4, 0, (.9, .88, .84), 0, glow, (.95, .92, .86))[0]
    accent = mat("ui-accent", .4, 0, (.3, .2, 1), 0, glow * 1.4, VIOLET)[0]
    for i, (ux, uz, uw, uh, m) in enumerate([(-.2, .14, .16, .025, ui), (-.12, .08, .32, .012, ui), (-.15, .05, .26, .012, ui), (-.19, -.01, .10, .035, accent), (.17, 0, .2, .2, ui), (-.12, -.11, .32, .012, ui), (-.16, -.14, .24, .012, ui)]):
        dz = uz * math.cos(rad(12))
        box((uw, .001, uh), (lx + ux, -.0405 - uz * math.sin(rad(12)), top + .02 + H / 2 + dz), m, 0, tilt)
    px = X + .42
    box((.09, .01, .19), (px, -.07, top + .098), INK, .006, (rad(-8), 0, 0))
    box((.08, .002, .175), (px, -.0765, top + .099), mat("phone-screen", .25, 0, (.04, .02, .1), 0, glow, VIOLET)[0], 0, (rad(-8), 0, 0))
    spot((X, 0, top + .25), 30)
elif SHOT == "improve":
    # Tools on brass pegs: a hammer resting by its head, a screwdriver and a spirit level hanging by their ends.
    X = .40
    pz = 1.86
    xs = (X - .40, X + .02, X + .40)
    for px in xs:
        peg(px, pz, .13)
    HANDLE = wood("handle", (.30, .16, .07), (.52, .31, .16), .35, (1, 1, 9))
    hx = xs[0]
    box((.30, .075, .075), (hx, -.10, pz + .052), STEEL, .01)  # the head rests on the peg
    cyl(.026, .66, (hx, -.10, pz + .015 - .33), HANDLE, (0, 0, 0))
    sx_ = xs[1]
    tube([(sx_ - .016, -.10, pz + .012), (sx_, -.115, pz + .03), (sx_ + .016, -.10, pz + .012)], .004, STEEL, True)  # hanging loop
    cyl(.034, .20, (sx_, -.10, pz - .10), mat("grip", .45, 0, (.62, .09, .04), .5)[0], (0, 0, 0), bevel=.01)
    cyl(.008, .40, (sx_, -.10, pz - .40), CHROME, (0, 0, 0))
    lx_ = xs[2]
    box((.085, .04, 1.0), (lx_, -.075, pz - .44), mat("level", .4, .25, (.62, .44, .12))[0], .008)
    cyl(.016, .05, (lx_, -.075, pz + .0), mat("hole", 1, 0, (.01, .01, .01))[0])  # hung through its end hole
    box((.045, .008, .11), (lx_, -.097, pz - .52), mat("vial", .05, 0, (.35, .9, .3), 0, .6)[0], .005)
    spot((X, 0, pz - .3))
elif SHOT == "work":
    # A small gallery: three framed prints, hung as a cluster.
    def frame(cx, cz, w, h):
        box((w, .03, h), (cx, -.016, cz), INK, .004)
        box((w - .06, .002, h - .06), (cx, -.032, cz), IVORY, 0)
        return -.0335
    X = .44
    y = frame(X - .30, 1.52, .50, .68)  # tall: a brass sun over a horizon
    cyl(.09, .002, (X - .30, y, 1.62), BRASS)
    box((.32, .001, .010), (X - .30, y, 1.40), LINE, 0)
    box((.32, .001, .16), (X - .30, y, 1.31), mat("print-earth", .8, 0, (.30, .20, .12))[0], 0)
    y = frame(X + .17, 1.72, .36, .36)  # square: bars like a chart
    for i, hgt in enumerate((.10, .16, .22, .13)):
        box((.035, .001, hgt), (X + .07 + i * .065, y, 1.62 + hgt / 2), INK if i % 2 else BRASS, 0)
    y = frame(X + .17, 1.25, .36, .26)  # wide: a page layout
    box((.14, .001, .03), (X + .10, y, 1.31), INK, 0)
    box((.20, .001, .008), (X + .13, y, 1.27), LINE, 0)
    box((.08, .001, .10), (X + .26, y, 1.25), BRASS, 0)
    spot((X - .05, 0, 1.5), 90)
elif SHOT == "about":
    # The studio's corner: a lit brass wall lamp over a shelf with books and a mug.
    X = .42
    lx, lz = X - .22, 1.86
    cyl(.05, .02, (lx, -.01, lz), BRASS, bevel=.004)
    tube([(lx, -.01, lz), (lx, -.20, lz), (lx, -.24, lz - .05)], .009, BRASS)
    bpy.ops.mesh.primitive_cone_add(vertices=96, radius1=.13, radius2=.045, depth=.16, location=(lx, -.24, lz - .12))
    shade = bpy.context.object
    shade.data.materials.append(BRASS)
    for p in shade.data.polygons:
        p.use_smooth = True
    sm = shade.modifiers.new("s", "SOLIDIFY")
    sm.thickness = .004
    bulb = bpy.data.lights.new("bulb", "POINT")
    bulb.energy, bulb.color, bulb.shadow_soft_size = (30 if NIGHT else 8), (1, .74, .45), .03
    bo = bpy.data.objects.new("bulb", bulb)
    bo.location = (lx, -.24, lz - .17)
    scene.collection.objects.link(bo)
    top = shelf(X + .05, 1.20, .86)
    for i, (w, h, m) in enumerate(((.05, .30, INK), (.04, .27, IVORY), (.055, .32, mat("book-red", .6, 0, (.35, .07, .04))[0]))):
        box((w, .20, h), (X - .28 + i * .062, -.13, top + h / 2), m, .004)
    box((.30, .20, .045), (X - .02, -.13, top + .0225), mat("book-olive", .6, 0, (.18, .17, .09))[0], .004)  # lying flat
    cx = X + .30
    cyl(.055, .12, (cx, -.13, top + .06), IVORY, (0, 0, 0), bevel=.004)
    torus(.035, .009, (cx + .065, -.13, top + .065), (rad(90), 0, 0), IVORY)
    spot((X, 0, 1.45))
elif SHOT == "contact":
    # A brass letterbox on the wall, a letter waiting in its slot.
    z, k = 1.40, 1.4
    box((.46 * k, .15 * k, .34 * k), (X, -.075 * k, z), BRASS, .014)
    box((.30 * k, .004, .022 * k), (X, -.152 * k, z + .10 * k), INK, .004)  # the slot
    box((.22 * k, .006, .05 * k), (X, -.153 * k, z - .06 * k), IVORY, .002)  # name plate, blank
    box((.26 * k, .004, .17 * k), (X + .03, -.13 * k, z + .22 * k), PAPER, .001, (rad(-12), 0, rad(3)))  # the letter
    box((.26 * k, .001, .08 * k), (X + .03, -.133 * k, z + .25 * k), mat("flap", .9, 0, (.78, .75, .70))[0], 0, (rad(-12), 0, rad(3)))
    spot((X, 0, z), 80)
elif SHOT == "legal":
    # A clipboard on a peg: a page of plain terms, set in neat lines.
    z, k = 1.40, 1.3
    peg(X, z + .40 * k, .06)
    box((.48 * k, .014, .66 * k), (X, -.03, z), SHELF, .01)
    box((.40 * k, .002, .56 * k), (X, -.039, z - .03 * k), PAPER, .001)
    box((.14 * k, .03, .05 * k), (X, -.05, z + .31 * k), STEEL, .008)
    box((.20 * k, .001, .026 * k), (X - .09 * k, -.0405, z + .19 * k), INK, 0)
    for i in range(14):
        w = (.34 if i % 5 != 4 else .18) * k
        box((w, .001, .007 * k), (X - .17 * k + w / 2, -.0405, z + (.13 - i * .03) * k), LINE, 0)
    spot((X, 0, z))
elif SHOT == "start":
    # A blank sheet pinned to the wall, with the first lines of a page drawn on it.
    S_W, S_H, z = .62, .82, 1.48
    sheet = box((S_W, .003, S_H), (X, -.008, z), PAPER, .001, (0, rad(-2), 0))
    clip = box((.09, .02, .05), (X, -.02, z + S_H / 2 - .01), BRASS, .006)
    lines = [(-.17, .30, .20, .05), (.0, .19, .54, .012), (.0, .155, .54, .012), (-.12, -.02, .30, .22), (.17, .06, .2, .012), (.17, .03, .2, .012), (.17, 0, .14, .012), (-.21, -.21, .12, .04)]
    for lx, lz, lw, lh in lines:
        box((lw, .001, lh), (X + lx, -.0105, z + lz), LINE, 0, (0, rad(-2), 0))
    box((S_W, .002, S_H), (X + .05, -.004, z - .03), mat("paper2", .9, 0, (.74, .72, .68))[0], .001, (0, rad(4), 0))  # an earlier sheet behind
    spot((X, 0, z))

# Slightly right of centre: the object at about three quarters across, type on the left.
camera((-.42, -3.75, 1.42), (-.42, 0, 1.40), 44)
r = scene.render
r.resolution_x, r.resolution_y = 2400, 1200
r.engine = "CYCLES"
scene.cycles.samples = SAMPLES
scene.cycles.use_denoising = True
scene.cycles.max_bounces = 6
scene.view_settings.view_transform = "AgX"
scene.view_settings.look = "AgX - Medium High Contrast"
r.resolution_percentage = int(100 * SCALE)
r.threads_mode, r.threads = "FIXED", 3
r.image_settings.file_format = "PNG"
r.filepath = OUT
bpy.ops.render.render(write_still=True)
print("RENDERED", OUT)
