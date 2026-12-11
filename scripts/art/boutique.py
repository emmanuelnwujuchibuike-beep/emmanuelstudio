# A clothing boutique: a realistic room for the garment cut-outs to hang in.
#
#   blender -b --factory-startup -P scripts/art/boutique.py -- <folder of cut-outs> <out.png> <shot> [scale] [samples]
#   shots: rail (the whole collection), wall (one T-shirt, room for type), and for
#   the film: grey (a dull wardrobe), tee, dark (trousers, lights off), hood, look
import bpy, math, random, sys
from mathutils import Vector

a = sys.argv[sys.argv.index("--") + 1:]
CUT, OUT, SHOT = a[:3]
SCALE = float(a[3]) if len(a) > 3 else 1
SAMPLES = int(a[4]) if len(a) > 4 else 64
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
rnd = random.Random(7)
rad = math.radians


def mat(name, rough=.5, metal=0, colour=(.5, .5, .5)):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (*colour, 1)
    b.inputs["Roughness"].default_value = rough
    b.inputs["Metallic"].default_value = metal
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


def scaled(nt, scale):
    c = nt.nodes.new("ShaderNodeTexCoord")
    m = nt.nodes.new("ShaderNodeMapping")
    m.inputs["Scale"].default_value = scale
    nt.links.new(c.outputs["Object"], m.inputs["Vector"])
    return m.outputs[0]


def concrete():
    m, nt, b = mat("concrete", .78)
    v = scaled(nt, (1, 1, 1))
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
    holes = ramp(nt, pit.outputs["Distance"], [(.0, (0, 0, 0)), (.09, (.5, .5, .5))])
    nt.links.new(holes, add.inputs[2])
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
HANG = wood("hanger", (.30, .16, .07), (.52, .31, .16), .35)
STEEL = mat("steel", .38, .9, (.03, .03, .032))[0]


def box(size, loc, m, bevel=.004, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc, rotation=rot)
    o = bpy.context.object
    o.scale = size
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    o.data.materials.append(m)
    if bevel:
        bv = o.modifiers.new("b", "BEVEL")
        bv.width, bv.segments = bevel, 2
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


def hanger(x, y, z, width, rot=0):
    """Wooden shoulders under a steel hook; z is the rail it hangs from."""
    parts = [tube([(-width / 2, 0, -.17), (-width * .3, 0, -.115), (0, 0, -.085), (width * .3, 0, -.115), (width / 2, 0, -.17)], .013, HANG, True),
             tube([(0, 0, -.085), (0, 0, -.035), (.026, 0, -.012), (.02, 0, .017), (0, 0, .024), (-.02, 0, .016), (-.023, 0, .004)], .0028, STEEL, True)]
    for p in parts:
        p.location, p.rotation_euler = (x, y, z), (0, 0, rot)


def garment(name, height, x, y, top, rot=0, bend=.03, glow=.22, neon=0):
    img = bpy.data.images.load(f"{CUT}/{name}.png")
    w = height * img.size[0] / img.size[1]
    nx, nz = 40, 40
    verts, faces, uv = [], [], []
    for j in range(nz + 1):
        for i in range(nx + 1):
            u, v = i / nx, j / nz
            px = (u - .5) * w
            wave = math.sin(u * 17 + name.__len__()) * .012 * (1 - v)  # folds open towards the hem
            verts.append((px, (abs(u - .5) * 2) ** 2 * bend + wave, -(1 - v) * height))
            uv.append((u, v))
    for j in range(nz):
        for i in range(nx):
            k = j * (nx + 1) + i
            faces.append((k, k + 1, k + nx + 2, k + nx + 1))
    me = bpy.data.meshes.new(name)
    me.from_pydata(verts, [], faces)
    layer = me.uv_layers.new()
    for loop in me.loops:
        layer.data[loop.index].uv = uv[loop.vertex_index]
    for p in me.polygons:
        p.use_smooth = True
    o = bpy.data.objects.new(name, me)
    scene.collection.objects.link(o)
    o.location, o.rotation_euler = (x, y, top), (0, 0, rot)
    m, nt, b = mat(name, .88)
    b.inputs["Specular IOR Level"].default_value = .15
    t = nt.nodes.new("ShaderNodeTexImage")
    t.image = img
    nt.links.new(t.outputs["Color"], b.inputs["Base Color"])
    nt.links.new(t.outputs["Alpha"], b.inputs["Alpha"])
    # The photograph already holds its own light, so it keeps a little of it.
    nt.links.new(t.outputs["Color"], b.inputs["Emission Color"])
    b.inputs["Emission Strength"].default_value = glow
    if neon:  # only the white lines shine
        line = ramp(nt, t.outputs["Color"], [(.45, (0, 0, 0)), (.85, (1, .97, .9))])
        nt.links.new(line, b.inputs["Emission Color"])
        b.inputs["Emission Strength"].default_value = neon
    me.materials.append(m)


def area(loc, target, size, power, colour=(1, 1, 1), size_y=None):
    l = bpy.data.lights.new("area", "AREA")
    l.size, l.energy, l.color = size, power, colour
    if size_y:
        l.shape, l.size_y = "RECTANGLE", size_y
    o = bpy.data.objects.new("area", l)
    o.location = loc
    o.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
    scene.collection.objects.link(o)


def camera(loc, target, lens, focus=None):
    c = bpy.data.cameras.new("cam")
    c.lens = lens
    if focus:
        c.dof.use_dof, c.dof.focus_distance, c.dof.aperture_fstop = True, focus, 2.8
    o = bpy.data.objects.new("cam", c)
    o.location = loc
    o.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
    scene.collection.objects.link(o)
    scene.camera = o


# ---- The room: wall at y = 0, the camera on the negative side ----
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
        bpy.ops.mesh.primitive_cylinder_add(vertices=40, radius=.022, depth=.006, location=(x, 0, z), rotation=(rad(90), 0, 0))
        bpy.context.object.data.materials.append(joint)
box((12, .02, .09), (0, -.01, .045), mat("skirting", .4, 0, (.02, .02, .02))[0])
for r, y in enumerate([-.07 - i * .14 for i in range(40)]):
    x = -5 - rnd.random() * 1.4
    while x < 5:
        l = rnd.uniform(.9, 1.7)
        box((l - .002, .138, .02), (x + l / 2, y, -.01), OAK, .0015)
        x += l
box((14, 8, .01), (0, -3, -.03), joint, 0)

# Late sun through a paned window, out of frame to the left.
sun = bpy.data.lights.new("sun", "SUN")
MOOD = {"grey": (.9, (.86, .92, 1)), "dark": (0, (1, 1, 1)), "hood": (.0, (1, 1, 1))}.get(SHOT, (5.2, (1, .80, .58)))
sun.energy, sun.angle, sun.color = MOOD[0], rad(1.2), MOOD[1]
so = bpy.data.objects.new("sun", sun)
direction = Vector((.80, .86, -.52))
so.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()
scene.collection.objects.link(so)
shade = mat("shade", 1, 0, (.4, .4, .4))[0]
sx = -5.2 if SHOT != "wall" else -4.6
def blind(y0, y1, z0, z1):
    o = box((.04, y1 - y0, z1 - z0), (sx, (y0 + y1) / 2, (z0 + z1) / 2), shade, 0)
    o.visible_camera = False
t = sx / direction.x  # where the light that lands at the wall's centre crosses the window
cy, cz = t * direction.y, 1.5 - (-t) * direction.z
W, Hh = (2.7, 2.2) if SHOT == "rail" else (4.6, 2.6)
blind(-30, cy - W / 2, -2, 14); blind(cy + W / 2, 20, -2, 14)
blind(cy - W / 2, cy + W / 2, -2, cz - Hh / 2); blind(cy - W / 2, cy + W / 2, cz + Hh / 2, 14)
for k in (-1 / 6, 1 / 6):
    blind(cy + W * k - .035, cy + W * k + .035, -2, 14)
blind(cy - W / 2, cy + W / 2, cz - .035, cz + .035)
world = bpy.data.worlds.new("w")
scene.world = world
world.use_nodes = True
world.node_tree.nodes["Background"].inputs[0].default_value = (.62, .74, 1, 1)
world.node_tree.nodes["Background"].inputs[1].default_value = .12
if SHOT == "dark":
    area((-2.6, -1.2, 3.2), (-.4, 0, 1.2), 1.2, 30, (.25, .40, 1))
    area((3.2, -2.2, 2.2), (.6, 0, 1.0), 1.0, 16, (1, .22, .10))
    world.node_tree.nodes["Background"].inputs[1].default_value = .02
elif SHOT == "hood":
    area((2.6, -1.5, 3.0), (.3, 0, 1.4), .9, 120, (1, .86, .72))
    area((-3.0, -.8, 1.2), (-.2, 0, 1.3), 1.2, 60, (1, .10, .04))
    world.node_tree.nodes["Background"].inputs[1].default_value = .05
else:
    area((-3.2, -3.4, 2.8), (0, 0, 1.3), 2.4, 85, (.82, .90, 1), 2.0)
    area((2.8, -3.2, 3.2), (.3, 0, 1.2), 1.6, 62, (1, .86, .70) if SHOT != "grey" else (.86, .92, 1))


def pendant(x, y, z):
    tube([(x, y, z + .1), (x, y, 5)], .004, STEEL)
    bpy.ops.mesh.primitive_cone_add(vertices=64, radius1=.17, radius2=.03, depth=.2, location=(x, y, z + .08), end_fill_type="NOTHING")
    o = bpy.context.object
    o.data.materials.append(STEEL)
    for p in o.data.polygons:
        p.use_smooth = True
    bpy.ops.mesh.primitive_uv_sphere_add(radius=.05, location=(x, y, z + .02))
    m, nt, b = mat("bulb")
    b.inputs["Emission Color"].default_value = (1, .72, .42, 1)
    b.inputs["Emission Strength"].default_value = 14
    bpy.context.object.data.materials.append(m)
    pl = bpy.data.lights.new("p", "SPOT")
    pl.energy, pl.color, pl.spot_size, pl.spot_blend, pl.shadow_soft_size = 70, (1, .74, .46), rad(110), .7, .06
    po = bpy.data.objects.new("p", pl)
    po.location = (x, y, z - .04)
    scene.collection.objects.link(po)


def stool(x, y, h=.46):
    bpy.ops.mesh.primitive_cylinder_add(vertices=72, radius=.19, depth=.035, location=(x, y, h))
    o = bpy.context.object
    o.data.materials.append(HANG)
    bv = o.modifiers.new("b", "BEVEL")
    bv.width, bv.segments = .008, 3
    for i in range(4):
        c, s = math.cos(rad(45 + i * 90)), math.sin(rad(45 + i * 90))
        tube([(x + c * .13, y + s * .13, h), (x + c * .20, y + s * .20, 0)], .011, STEEL)
    for i, (w, col) in enumerate([(.30, (.72, .68, .60)), (.29, (.03, .03, .035)), (.28, (.28, .07, .04))]):
        box((w, w * .8, .035), (x, y, h + .037 + i * .036), mat("folded", .95, 0, col)[0], .015, (0, 0, rad(6 * i - 5)))


r = scene.render
if SHOT == "rail":
    R = 1.92
    tube([(-1.6, -.335, .01), (-1.6, -.335, R), (1.6, -.335, R), (1.6, -.335, .01)], .016, STEEL)
    for x in (-1.6, 1.6):
        tube([(x, -.62, .014), (x, -.1, .014)], .016, STEEL)
    if SHOT == "rail":
        for x, w in ((-1.02, .5), (.04, .52)):
            hanger(x, -.36 if x > 0 else -.31, R, w)
        garment("hoodie", 1.24, -1.02, -.39, R - .05, rad(6))
        garment("flame", .95, .04, -.39, R - .1, rad(-3))
        garment("trousers", 1.46, 1.08, -.39, R - .11, rad(-6), .02)
        for x in (.97, 1.19):
            tube([(x, -.37, R + .02), (x, -.375, R - .06), (x, -.38, R - .15)], .0035, STEEL, True)
    stool(-2.0, -.5)
    pendant(1.98, -.5, 1.98)
    camera((.2, -4.7, 1.3), (.02, 0, 1.14), 39)
    r.resolution_x, r.resolution_y = 1920, 1080
elif SHOT == "grey":
    R = 1.92
    tube([(-3, -.335, R), (3, -.335, R)], .016, STEEL)
    for i in range(9):
        x = -1.9 + i * .475
        hanger(x, -.335, R, .42, rad(52))
        garment("grey", .84, x, -.335, R - .095, rad(52), .02, .1)
    camera((.0, -4.2, 1.45), (0, 0, 1.42), 40)
    r.resolution_x, r.resolution_y = 1920, 1080
elif SHOT in ("dark", "hood", "look", "tee"):
    BRASS = mat("brass", .3, 1, (.62, .40, .16))[0]
    if SHOT == "dark":
        for x in (.52, .74):
            tube([(x, -.02, 2.06), (x, -.10, 2.04), (x, -.10, 1.97)], .004, STEEL)
        garment("trousers", 1.62, .62, -.13, 1.98, rad(-3), .03, .05, 5)
        camera((0, -3.9, 1.12), (0, 0, 1.16), 40)
    elif SHOT == "hood":
        tube([(.45, 0, 2.13), (.45, -.12, 2.13)], .013, BRASS)
        hanger(.45, -.06, 2.14, .48)
        garment("hoodie2", 1.4, .45, -.13, 2.10, rad(4), .03, .1)
        camera((0, -3.4, 1.35), (0, 0, 1.45), 46)
    elif SHOT == "look":
        # The whole outfit: T-shirt over trousers, hoodie beside.
        tube([(-.6, 0, 2.2), (-.6, -.16, 2.2)], .013, BRASS)
        hanger(-.6, -.13, 2.21, .5)
        garment("trousers", 1.25, -.6, -.10, 1.50, 0, .02)
        garment("flame", .92, -.6, -.16, 2.115, rad(2))
        tube([(.75, 0, 2.2), (.75, -.12, 2.2)], .013, BRASS)
        hanger(.75, -.06, 2.21, .48)
        garment("hoodie2", 1.28, .75, -.13, 2.16, rad(-4))
        stool(1.75, -.45)
        camera((.1, -4.3, 1.25), (.1, 0, 1.2), 37)
    else:
        tube([(.55, 0, 2.02), (.55, -.12, 2.02)], .013, BRASS)
        hanger(.55, -.09, 2.03, .56)
        garment("flame", 1.12, .55, -.11, 1.925, 0, .03)
        camera((0, -3.6, 1.42), (0, 0, 1.42), 45)
    r.resolution_x, r.resolution_y = 1920, 1080
else:
    # One T-shirt on a brass peg, right of centre; the type goes to its left.
    tube([(.44, 0, 1.98), (.44, -.12, 1.98)], .013, mat("brass", .3, 1, (.62, .40, .16))[0])
    hanger(.44, -.09, 1.99, .56)
    garment("flame", 1.12, .44, -.11, 1.885, 0, .03)
    camera((-.28, -3.55, 1.42), (-.28, 0, 1.38), 46)
    r.resolution_x, r.resolution_y = 1800, 1200

r.engine = "CYCLES"
scene.cycles.samples = SAMPLES
scene.cycles.use_denoising = True
scene.cycles.max_bounces = 6
scene.cycles.transparent_max_bounces = 12
scene.view_settings.view_transform = "AgX"
scene.view_settings.look = "AgX - Medium High Contrast"
r.resolution_percentage = int(100 * SCALE)
r.threads_mode, r.threads = "FIXED", 3
r.image_settings.file_format = "PNG"
r.filepath = OUT
bpy.ops.render.render(write_still=True)
print("RENDERED", OUT)
