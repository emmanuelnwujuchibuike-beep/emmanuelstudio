# The hero's picture wall: one square 3D picture per digital service.
#
#   blender -b --factory-startup -P scripts/art/wall/wall.py -- <earth.png> <out.png> <shot> [size] [samples]
#   shots: globe, send, robot, girl, laptop, phone, play, rocket
import bpy, math, random, sys
from mathutils import Vector

a = sys.argv[sys.argv.index("--") + 1:]
EARTH, OUT, SHOT = a[:3]
SIZE = int(a[3]) if len(a) > 3 else 720
SAMPLES = int(a[4]) if len(a) > 4 else 48
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
rnd = random.Random(4)
rad = math.radians
BLUE, VIOLET, GOLD, WHITE = (.07, .22, 1), (.28, .16, 1), (.85, .58, .22), (.9, .9, .92)


def mat(name, colour, rough=.35, metal=0, glow=0, coat=0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (*colour, 1)
    b.inputs["Roughness"].default_value = rough
    b.inputs["Metallic"].default_value = metal
    b.inputs["Coat Weight"].default_value = coat
    b.inputs["Coat Roughness"].default_value = .06
    if glow:
        b.inputs["Emission Color"].default_value = (*colour, 1)
        b.inputs["Emission Strength"].default_value = glow
    return m


CHROME = mat("chrome", (.75, .78, .85), .12, 1)
INK = mat("ink", (.008, .009, .014), .16, 0, 0, 1)
SHELL = mat("shell", (.82, .83, .86), .28, 0, 0, .8)
CYAN = mat("cyan", (.04, .35, 1), .4, 0, 5)
GLOWV = mat("glowv", (.22, .07, 1), .4, 0, 5)
GLOWG = mat("glowg", (1, .36, .06), .4, 0, 4)


def add(o, m, smooth=True):
    o.data.materials.append(m)
    if smooth and o.type == "MESH":
        for p in o.data.polygons:
            p.use_smooth = True
    return o


def ball(loc, s, m, rot=(0, 0, 0)):
    s = (s, s, s) if isinstance(s, (int, float)) else s
    bpy.ops.mesh.primitive_uv_sphere_add(segments=64, ring_count=40, radius=1, location=loc, rotation=rot)
    o = bpy.context.object
    o.scale = s
    return add(o, m)


def rbox(size, loc, m, bevel=.1, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc, rotation=rot)
    o = bpy.context.object
    o.scale = size
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    b = o.modifiers.new("b", "BEVEL")
    b.width, b.segments = min(bevel, min(size) * .499), 8
    return add(o, m)


def cyl(loc, r, depth, m, rot=(0, 0, 0), r2=None, bevel=.02):
    bpy.ops.mesh.primitive_cone_add(vertices=96, radius1=r, radius2=r if r2 is None else r2, depth=depth, location=loc, rotation=rot)
    o = bpy.context.object
    if bevel:
        b = o.modifiers.new("b", "BEVEL")
        b.width, b.segments = bevel, 4
    return add(o, m, False)


def torus(loc, R, r, m, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_torus_add(major_radius=R, minor_radius=r, major_segments=96, minor_segments=24, location=loc, rotation=rot)
    return add(bpy.context.object, m)


def tube(pts, r, m, radii=None):
    c = bpy.data.curves.new("t", "CURVE")
    c.dimensions, c.bevel_depth, c.bevel_resolution, c.use_fill_caps, c.resolution_u = "3D", r, 8, True, 24
    s = c.splines.new("BEZIER")
    s.bezier_points.add(len(pts) - 1)
    for i, q in enumerate(pts):
        p = s.bezier_points[i]
        p.co, p.handle_left_type, p.handle_right_type = q, "AUTO", "AUTO"
        if radii:
            p.radius = radii[i]
    o = bpy.data.objects.new("t", c)
    scene.collection.objects.link(o)
    c.materials.append(m)
    return o


def mesh(verts, faces, m, solid=0, bevel=0, smooth=False):
    me = bpy.data.meshes.new("m")
    me.from_pydata(verts, [], faces)
    o = bpy.data.objects.new("m", me)
    scene.collection.objects.link(o)
    if solid:
        s = o.modifiers.new("s", "SOLIDIFY")
        s.thickness, s.offset = solid, 0
    if bevel:
        b = o.modifiers.new("b", "BEVEL")
        b.width, b.segments, b.limit_method = bevel, 5, "ANGLE"
    return add(o, m, smooth)


def group(rot=(0, 0, 0), loc=(0, 0, 0), scale=1):
    """Gathers everything made so far under one handle."""
    e = bpy.data.objects.new("g", None)
    scene.collection.objects.link(e)
    for o in list(scene.collection.objects):
        if o is not e and o.parent is None and o.type in ("MESH", "CURVE"):
            o.parent = e
    e.rotation_euler, e.location, e.scale = rot, loc, (scale, scale, scale)


def area(loc, size, power, colour, target=(0, 0, 0)):
    l = bpy.data.lights.new("a", "AREA")
    l.size, l.energy, l.color = size, power, colour
    o = bpy.data.objects.new("a", l)
    o.location = loc
    o.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
    scene.collection.objects.link(o)


def backdrop(centre, edge):
    """A wall of soft light behind the subject."""
    bpy.ops.mesh.primitive_plane_add(size=60, location=(0, 9, 0), rotation=(rad(90), 0, 0))
    m = bpy.data.materials.new("wall")
    m.use_nodes = True
    nt = m.node_tree
    nt.nodes.clear()
    c = nt.nodes.new("ShaderNodeTexCoord")
    d = nt.nodes.new("ShaderNodeVectorMath")
    d.operation = "LENGTH"
    r = nt.nodes.new("ShaderNodeValToRGB")
    mr = nt.nodes.new("ShaderNodeMapRange")
    mr.inputs["From Max"].default_value = 9
    r.color_ramp.elements[0].color, r.color_ramp.elements[1].color = (*centre, 1), (*edge, 1)
    r.color_ramp.interpolation = "EASE"
    e = nt.nodes.new("ShaderNodeEmission")
    o = nt.nodes.new("ShaderNodeOutputMaterial")
    nt.links.new(c.outputs["Object"], d.inputs[0])
    nt.links.new(d.outputs["Value"], mr.inputs["Value"])
    nt.links.new(mr.outputs[0], r.inputs[0])
    nt.links.new(r.outputs[0], e.inputs["Color"])
    nt.links.new(e.outputs[0], o.inputs["Surface"])
    bpy.context.object.data.materials.append(m)


# ---- The subjects, each about 3 units tall, facing -y ----
HUE = "blue"
if SHOT == "globe":
    g = ball((0, 0, 0), 1.45, mat("earth", (.1, .1, .1)))
    nt = g.data.materials[0].node_tree
    b = nt.nodes["Principled BSDF"]
    img = nt.nodes.new("ShaderNodeTexImage")
    img.image = bpy.data.images.load(EARTH)
    img.image.colorspace_settings.name = "Non-Color"
    n = nt.nodes.new("ShaderNodeTexNoise")
    n.inputs["Scale"].default_value, n.inputs["Detail"].default_value = 5, 12
    land = nt.nodes.new("ShaderNodeValToRGB")
    land.color_ramp.elements[0].color, land.color_ramp.elements[0].position = (.03, .16, .05, 1), .35
    land.color_ramp.elements[1].color, land.color_ramp.elements[1].position = (.42, .30, .13, 1), .65
    mix = nt.nodes.new("ShaderNodeMixRGB")
    mix.inputs[1].default_value = (.005, .05, .22, 1)
    nt.links.new(n.outputs[0], land.inputs[0])
    nt.links.new(land.outputs[0], mix.inputs[2])
    nt.links.new(img.outputs[0], mix.inputs[0])
    nt.links.new(mix.outputs[0], b.inputs["Base Color"])
    ro = nt.nodes.new("ShaderNodeMapRange")
    ro.inputs["To Min"].default_value, ro.inputs["To Max"].default_value = .22, .85
    nt.links.new(img.outputs[0], ro.inputs["Value"])
    nt.links.new(ro.outputs[0], b.inputs["Roughness"])
    bu = nt.nodes.new("ShaderNodeBump")
    bu.inputs["Strength"].default_value, bu.inputs["Distance"].default_value = .7, .05
    nt.links.new(img.outputs[0], bu.inputs["Height"])
    nt.links.new(bu.outputs[0], b.inputs["Normal"])
    g.rotation_euler = (rad(14), 0, rad(-104))
    # clouds
    k = ball((0, 0, 0), 1.468, mat("cloud", (1, 1, 1), .9))
    nt = k.data.materials[0].node_tree
    n = nt.nodes.new("ShaderNodeTexNoise")
    n.inputs["Scale"].default_value, n.inputs["Detail"].default_value, n.inputs["Distortion"].default_value = 2.4, 12, .8
    r = nt.nodes.new("ShaderNodeValToRGB")
    r.color_ramp.elements[0].position, r.color_ramp.elements[1].position = .54, .74
    nt.links.new(n.outputs[0], r.inputs[0])
    nt.links.new(r.outputs[0], nt.nodes["Principled BSDF"].inputs["Alpha"])
    # the air, glowing at the rim
    air = ball((0, 0, 0), 1.58, mat("air", (.1, .35, 1)))
    nt = air.data.materials[0].node_tree
    lw = nt.nodes.new("ShaderNodeLayerWeight")
    lw.inputs[0].default_value = .5
    e = nt.nodes.new("ShaderNodeEmission")
    e.inputs[0].default_value, e.inputs[1].default_value = (.06, .28, 1, 1), 1.3
    tr = nt.nodes.new("ShaderNodeBsdfTransparent")
    mx = nt.nodes.new("ShaderNodeMixShader")
    cr = nt.nodes.new("ShaderNodeValToRGB")
    cr.color_ramp.elements[0].color, cr.color_ramp.elements[1].color = (0, 0, 0, 1), (0, 0, 0, 1)
    p = cr.color_ramp.elements.new(.62)
    p.color = (.5, .5, .5, 1)
    cr.color_ramp.elements[0].position = .25
    nt.links.new(lw.outputs["Facing"], cr.inputs[0])
    nt.links.new(cr.outputs[0], mx.inputs[0])
    nt.links.new(tr.outputs[0], mx.inputs[1])
    nt.links.new(e.outputs[0], mx.inputs[2])
    nt.links.new(mx.outputs[0], nt.nodes["Material Output"].inputs["Surface"])
    for tilt, m in ((rad(68), CYAN), (rad(80), GLOWG)):
        t = torus((0, 0, 0), 1.95 if m is CYAN else 1.82, .009, m, (tilt, rad(22 if m is CYAN else -28), 0))
    for ang in (205, 320, 70):
        q = Vector((1.95 * math.cos(rad(ang)), 1.95 * math.sin(rad(ang)), 0))
        q.rotate(__import__("mathutils").Euler((rad(68), rad(22), 0)))
        ball(q, .06, CYAN)
elif SHOT == "send":
    HUE = "violet"
    wing = mat("wing", (.10, .30, 1), .22, .1, 0, 1)
    wing2 = mat("wing2", (.55, .70, 1), .22, .1, 0, 1)
    nose, l, r, keel, mid = (1.5, -.1, .95), (-1.25, .2, .55), (-.2, -.1, -1.25), (-.62, -.75, -.62), (-.42, .12, -.1)
    mesh([nose, l, mid], [(0, 1, 2)], wing2, .07, .03)
    mesh([nose, mid, r], [(0, 1, 2)], wing, .07, .03)
    mesh([nose, mid, keel], [(0, 1, 2)], mat("keel", (.03, .08, .5), .3, .1, 0, 1), .06, .03)
    tube([(-.7, 0, -.5), (-1.3, .2, -1.1), (-1.9, .4, -1.0), (-2.1, .6, -.5), (-1.7, .7, -.35), (-1.6, .6, -.9), (-2.2, .8, -1.7)], .022, GLOWG)
    for z, x, w in ((.95, -1.7, .7), (1.25, -1.0, .45), (-1.15, .9, .6)):
        tube([(x, .3, z), (x + w, .3, z + w * .38)], .02, CYAN)
elif SHOT == "robot":
    rbox((1.75, 1.35, 1.3), (0, 0, .75), SHELL, .42)
    rbox((1.42, .5, .86), (0, -.50, .72), INK, .32)
    for x in (-.32, .32):
        rbox((.2, .06, .34), (x, -.76, .80), CYAN, .1)
        cyl((x * 3.02, 0, .75), .27, .2, CHROME, (0, rad(90), 0))
        ball((x * 3.35, 0, .75), (.05, .16, .16), CYAN)
    tube([(-.16, -.765, .52), (0, -.775, .45), (.16, -.765, .52)], .028, CYAN)
    tube([(0, 0, 1.38), (.02, 0, 1.75)], .03, CHROME)
    ball((.02, 0, 1.82), .11, GLOWG)
    cyl((0, 0, .02), .3, .25, CHROME)
    ball((0, 0, -.85), (.82, .66, .88), SHELL)
    torus((0, 0, -.05), .36, .07, CHROME)
    cyl((0, -.64, -.62), .2, .06, INK, (rad(82), 0, 0))
    ball((0, -.67, -.62), (.12, .05, .12), GLOWV)
    for s in (-1, 1):
        ball((s * .88, 0, -.42), .22, CHROME)
    tube([(.9, 0, -.42), (1.3, -.1, -.55), (1.42, -.25, 0)], .13, SHELL)
    ball((1.44, -.3, .18), .22, CHROME)
    for d in (-.14, 0, .14):
        tube([(1.44 + d, -.32, .3), (1.46 + d * 1.5, -.34, .5)], .055, CHROME)
    tube([(-.9, 0, -.42), (-1.25, -.1, -.75), (-1.1, -.35, -1.15)], .13, SHELL)
    ball((-1.05, -.42, -1.25), .22, CHROME)
    group((0, 0, rad(-14)), (0, 0, -.12), .92)
elif SHOT == "girl":
    HUE = "violet"
    skin = mat("skin", (.36, .16, .085), .45, 0, 0, .15)
    skin.node_tree.nodes["Principled BSDF"].inputs["Subsurface Weight"].default_value = .25
    skin.node_tree.nodes["Principled BSDF"].inputs["Subsurface Radius"].default_value = (.25, .10, .06)
    hair = mat("hair", (.012, .007, .006), .55)
    hood = mat("hoodie", (.16, .10, .95), .75)
    white = mat("white", (.95, .95, .95), .12, 0, 0, 1)
    iris = mat("iris", (.10, .035, .01), .1, 0, 0, 1)
    lip = mat("lip", (.42, .07, .06), .4, 0, 0, .4)
    Z = .62
    ball((0, 0, Z), (.80, .74, .84), skin)
    ball((0, -.1, Z - .34), (.58, .56, .5), skin)
    for s in (-1, 1):
        ball((s * .30, -.60, Z - .02), (.205, .14, .255), white)
        ball((s * .285, -.70, Z - .03), (.135, .06, .17), iris)
        ball((s * .280, -.735, Z - .03), (.085, .04, .11), hair)
        ball((s * .28 + .05, -.775, Z + .05), (.038, .02, .046), mat("spark", (1, 1, 1), .2, 0, 3))
        tube([(s * .17, -.74, Z + .36), (s * .31, -.72, Z + .41), (s * .47, -.64, Z + .33)], .034, hair, [.5, 1, .5])
        tube([(s * .15, -.72, Z + .21), (s * .30, -.765, Z + .25), (s * .49, -.64, Z + .15), (s * .56, -.58, Z + .20)], .02, hair)
        ball((s * .47, -.56, Z - .30), (.15, .05, .09), mat("cheek", (.50, .16, .11), .6))
        ball((s * .80, 0, Z - .05), (.1, .13, .17), skin)
        # two afro puffs
        puff = ball((s * .72, .12, Z + .78), (.47, .45, .45), hair)
        sub = puff.modifiers.new("s", "SUBSURF")
        sub.levels = sub.render_levels = 2
        tex = bpy.data.textures.new("n", "CLOUDS")
        tex.noise_scale = .09
        dm = puff.modifiers.new("d", "DISPLACE")
        dm.texture, dm.strength = tex, .3
        torus((s * .50, .06, Z + .56), .15, .045, GLOWG, (0, rad(s * 45), 0))
        # headphones
        cyl((s * .90, -.02, Z - .02), .29, .2, SHELL, (0, rad(90), 0), None, .06)
        cyl((s * 1.01, -.02, Z - .02), .19, .06, CYAN, (0, rad(90), 0))
    ball((0, -.78, Z - .20), (.085, .07, .07), skin)
    tube([(-.20, -.70, Z - .40), (0, -.735, Z - .50), (.20, -.70, Z - .40)], .05, lip, [.25, 1.1, .25])
    tube([(-.15, -.725, Z - .41), (0, -.765, Z - .455), (.15, -.725, Z - .41)], .027, white, [.3, 1, .3])
    cap = ball((0, .15, Z + .16), (.86, .78, .84), hair)
    for s in (-1, 1):
        tube([(0, -.52, Z + .74), (s * .38, -.54, Z + .62), (s * .72, -.36, Z + .30), (s * .80, -.15, Z - .05)], .12, hair, [.8, 1, .9, .5])
    tube([(-.90, -.02, Z + .05), (-.82, -.02, Z + .62), (0, -.02, Z + 1.03), (.82, -.02, Z + .62), (.90, -.02, Z + .05)], .065, SHELL)
    cyl((0, .02, -.32), .25, .4, skin)
    ball((0, .12, -1.35), (1.05, .62, 1.0), hood)
    torus((0, .04, -.43), .46, .17, hood, (rad(8), 0, 0))
    for s in (-1, 1):
        tube([(s * .12, -.40, -.50), (s * .14, -.56, -.75), (s * .13, -.55, -1.0)], .025, SHELL)
        tube([(s * .88, .05, -.95), (s * 1.12, -.30, -1.45), (s * .55, -.95, -1.50)], .25, hood)
        ball((s * .46, -1.05, -1.46), (.17, .19, .14), skin)
    # her laptop, seen from behind
    rbox((1.5, .05, .95), (0, -1.32, -1.28), mat("lid", (.30, .31, .34), .3, 1), .05, (rad(14), 0, 0))
    ball((0, -1.37, -1.26), (.1, .02, .1), CYAN)
    group((0, 0, rad(8)), (0, 0, .12), .92)
elif SHOT == "laptop":
    body = mat("body", (.28, .29, .32), .3, 1)
    rbox((2.9, 1.9, .10), (0, -.5, -.95), body, .05)
    rbox((2.9, .08, 1.9), (0, .48, .0), body, .06, (rad(-10), 0, 0))
    rbox((2.7, .02, 1.68), (0, .42, .02), INK, .03, (rad(-10), 0, 0))
    def screen(x, z, w, h, m):
        rbox((w, .02, h), (x, .40 + z * .176, z), m, .03, (rad(-10), 0, 0))
    code = [mat("c%d" % i, c, .5, 0, 3.4) for i, c in enumerate(((.2, .55, 1), (.45, .25, 1), (1, .62, .25), (.7, .75, .85)))]
    for i in range(8):
        x, ind = -1.15, [0, 1, 2, 2, 1, 2, 1, 0][i] * .16
        x += ind
        for w in ([.34, .5], [.28, .6, .2], [.5, .3], [.22, .22, .5], [.42], [.3, .55, .18], [.2, .4], [.3])[i]:
            screen(x + w / 2, .62 - i * .17, w, .065, code[rnd.randrange(4)])
            x += w + .07
    for i in range(5):
        h = .2 + i * .13
        screen(.62 + i * .15, -.55 + h / 2, .10, h, code[i % 3])
    for r_ in range(5):
        for c_ in range(13):
            rbox((.17, .15, .04), (-1.2 + c_ * .2, -.02 - r_ * .19, -.885), INK, .02)
    rbox((.9, .46, .012), (0, -1.15, -.895), CHROME, .01)
    group((rad(6), 0, rad(-22)), (0, 0, -.1), .86)
elif SHOT == "photo":
    # A dark laptop, half open, lit by its own screen. Modelled on the owner's picture.
    HUE = "violet"
    body = mat("body", (.10, .10, .12), .34, 1)
    rbox((3.0, 2.1, .09), (0, -.3, -.5), body, .045)
    rbox((2.5, .8, .012), (0, .12, -.456), INK, .006)
    keym = mat("key", (.012, .012, .016), .5)
    for r_ in range(5):
        n = 14 if r_ < 4 else 11
        for c_ in range(n):
            wide = 2.44 / n - .022
            x = -1.22 + (c_ + .5) * 2.44 / n
            rbox((wide, .132, .035), (x, .43 - r_ * .155, -.437), keym, .014)
    rbox((1.16, .78, .006), (0, -.86, -.453), mat("pad", (.12, .12, .14), .22, 1), .003)
    rbox((.4, .05, .03), (0, -1.35, -.46), INK, .012)
    # lid, leaning toward us over the keys
    bpy.ops.object.empty_add(location=(0, .74, -.45))
    hinge = bpy.context.object
    for size, loc, m in (((3.0, .06, 1.9), (0, 0, .95), body), ((2.94, .02, 1.84), (0, -.035, .95), INK)):
        o = rbox(size, loc, m, .03)
        o.parent = hinge
    bpy.ops.mesh.primitive_plane_add(size=1, location=(0, -.05, .96), rotation=(rad(90), 0, 0))
    o = bpy.context.object
    o.scale = (2.8, 1.72, 1)
    o.parent = hinge
    m = bpy.data.materials.new("art")
    m.use_nodes = True
    nt = m.node_tree
    nt.nodes.clear()
    tc = nt.nodes.new("ShaderNodeTexCoord")
    wa = nt.nodes.new("ShaderNodeTexNoise")
    wa.inputs["Scale"].default_value, wa.inputs["Detail"].default_value, wa.inputs["Distortion"].default_value = .62, 1.2, 1.7
    mp = nt.nodes.new("ShaderNodeMapping")
    mp.inputs["Location"].default_value = (2.2, 5.3, 0)
    mp.inputs["Rotation"].default_value = (0, 0, rad(28))
    ra = nt.nodes.new("ShaderNodeValToRGB")
    cr = ra.color_ramp
    stops = [(.22, (.005, .002, .02)), (.33, (.10, .02, .35)), (.40, (.75, .18, .95)), (.45, (.02, .01, .06)), (.50, (.95, .30, .04)), (.55, (1, .72, .35)), (.585, (.02, .01, .05)), (.63, (.20, .25, 1)), (.70, (.85, .60, 1)), (.80, (.25, .02, .30))]
    cr.elements[0].position, cr.elements[0].color = stops[0][0], (*stops[0][1], 1)
    cr.elements[1].position, cr.elements[1].color = stops[-1][0], (*stops[-1][1], 1)
    for p_, c_ in stops[1:-1]:
        cr.elements.new(p_).color = (*c_, 1)
    em = nt.nodes.new("ShaderNodeEmission")
    em.inputs["Strength"].default_value = 1.35
    ou = nt.nodes.new("ShaderNodeOutputMaterial")
    nt.links.new(tc.outputs["UV"], mp.inputs["Vector"])
    nt.links.new(mp.outputs[0], wa.inputs["Vector"])
    nt.links.new(wa.outputs[0], ra.inputs[0])
    nt.links.new(ra.outputs[0], em.inputs["Color"])
    nt.links.new(em.outputs[0], ou.inputs["Surface"])
    o.data.materials.append(m)
    hinge.rotation_euler = (rad(19), 0, 0)
    edge = rbox((2.9, .03, .03), (0, 0, 1.9), mat("edge", (1, .85, .95), .4, 0, 2.5), .012)
    edge.parent = hinge
    # the table, catching orange on one side and violet on the other
    bpy.ops.mesh.primitive_plane_add(size=40, location=(0, 0, -.56))
    bpy.context.object.data.materials.append(mat("table", (.03, .025, .045), .3))
elif SHOT == "phone":
    HUE = "gold"
    rbox((1.5, .16, 3.0), (0, 0, 0), CHROME, .22)
    rbox((1.40, .14, 2.9), (0, -.025, 0), INK, .2)
    tile = lambda x, z, w, h, c, g=1.2: rbox((w, .10, h), (x, -.11, z), mat("t", c, .35, 0, g, .5), .07)
    tile(0, .95, 1.16, .62, (.10, .25, 1))
    tile(-.31, .22, .54, .6, (.9, .55, .2))
    tile(.31, .22, .54, .6, (.35, .2, 1))
    tile(0, -.40, 1.16, .34, (.5, .55, .65), .4)
    tile(0, -.82, 1.16, .34, (.5, .55, .65), .4)
    tile(0, -1.22, .7, .24, (.9, .9, .92), 1.4)
    # what it sends: a message and a heart rate of bars
    rbox((.95, .2, .6), (1.0, -.65, .75), mat("bubble", (.9, .9, .95), .3, 0, 0, 1), .25)
    for x in (.76, 1.0, 1.24):
        ball((x, -.78, .75), .07, INK)
    rbox((.8, .18, .8), (-.98, -.6, -.65), mat("app", (.08, .2, 1), .25, 0, 0, 1), .2)
    for i, h in enumerate((.22, .4, .3)):
        rbox((.11, .06, h), (-1.17 + i * .19, -.72, -.82 + h / 2), mat("w", (1, 1, 1), .3, 0, 1), .04)
    group((rad(4), rad(8), rad(-20)), (0, 0, 0), .92)
elif SHOT == "play":
    HUE = "gold"
    # A clapperboard and a play button: film work.
    rbox((2.5, .35, 1.6), (0, .2, -.35), INK, .14)
    for i in range(7):
        rbox((.2, .1, .34), (-1.05 + i * .36, .0, .30), SHELL, .02, (0, rad(32), 0))
    rbox((2.5, .33, .36), (.02, .2, .86), INK, .08, (0, rad(-14), 0))
    for i in range(6):
        x = -.95 + i * .38
        rbox((.2, .1, .34), (x, .0, .86 + x * .25), SHELL, .02, (0, rad(-46), 0))
    ball((-1.2, .1, .56), .12, CHROME)
    cyl((0, -.32, -.42), .72, .28, mat("disc", (.85, .12, .06), .25, 0, 0, 1), (rad(90), 0, 0), None, .1)
    mesh([(-.22, 0, .36), (-.22, 0, -.36), (.42, 0, 0)], [(0, 1, 2)], mat("pl", (1, 1, 1), .25, 0, 1, 1), .16, .06).location = (0, -.55, -.42)
    group((0, 0, rad(18)), (0, 0, .05), .9)
else:  # rocket
    HUE = "blue"
    hull = mat("hull", (.88, .88, .9), .22, 0, 0, 1)
    red = mat("red", (.10, .22, 1), .25, 0, 0, 1)
    prof = [(0, 1.6), (.16, 1.38), (.34, 1.0), (.47, .5), (.5, 0), (.45, -.5), (.34, -.9), (0, -.9)]
    c = bpy.data.curves.new("p", "CURVE")
    n = 72
    pts = []
    for i in range(len(prof) - 1):
        for k in range(8):
            t = k / 8
            pts.append((prof[i][0] + (prof[i + 1][0] - prof[i][0]) * t, prof[i][1] + (prof[i + 1][1] - prof[i][1]) * t))
    verts = [(r_ * math.cos(2 * math.pi * k / n), r_ * math.sin(2 * math.pi * k / n), z) for r_, z in pts for k in range(n)]
    faces = [(i * n + k, i * n + (k + 1) % n, (i + 1) * n + (k + 1) % n, (i + 1) * n + k) for i in range(len(pts) - 1) for k in range(n)]
    o = mesh(verts, faces, hull, smooth=True)
    sm = o.modifiers.new("sm", "SMOOTH")
    sm.iterations = 12
    cone = ball((0, 0, 1.22), (.28, .28, .42), red)
    torus((0, 0, .55), .475, .035, red)
    torus((0, -.44, .35), .2, .055, CHROME, (rad(80), 0, 0))
    ball((0, -.42, .35), (.19, .1, .19), CYAN)
    for ang in (-90, 30, 150):
        e = mesh([(.40, 0, -.1), (.95, 0, -.75), (.95, 0, -1.2), (.36, 0, -.85)], [(0, 1, 2, 3)], red, .1, .04)
        e.rotation_euler = (0, 0, rad(ang))
    cyl((0, 0, -1.0), .32, .22, CHROME, (0, 0, 0), .22)
    ball((0, 0, -1.45), (.25, .25, .6), GLOWG)
    ball((0, 0, -1.3), (.14, .14, .4), mat("hot", (1, .95, .8), .5, 0, 14))
    smoke = mat("smoke", (.75, .78, .85), .95)
    for i in range(16):
        ball((rnd.uniform(-.9, .9), rnd.uniform(-.3, .9), -2.2 - rnd.random() * .5), rnd.uniform(.25, .5), smoke)
    group((0, rad(22), 0), (-.1, 0, .35), .86)
    for _ in range(36):
        ball((rnd.uniform(-5, 5), 7, rnd.uniform(-5, 5)), rnd.uniform(.012, .03), mat("star", (1, 1, 1), .5, 0, 5))

centre, edge, rim = {
    "blue": ((.018, .055, .20), (.002, .003, .010), (.25, .5, 1)),
    "violet": ((.060, .030, .20), (.004, .002, .012), (.5, .35, 1)),
    "gold": ((.13, .022, .05), (.010, .002, .006), (1, .50, .40)),
}[HUE]
backdrop(centre, edge)
if SHOT == "photo":
    area((-3.6, -2.2, 1.6), 1.6, 520, (1, .26, .08), (-.6, -.6, -.5))
    area((3.6, -2.0, 1.6), 1.6, 620, (.26, .09, 1), (.6, -.6, -.5))
    area((0, -3.6, 2.6), 1.6, 160, (.75, .55, 1), (0, -.8, -.5))
else:
  area((-3.5, -4.5, 4), 3, 330, (1, .95, .90))
  area((4.2, -1.5, 1.5), 2.2, 260, rim)
  area((-3.8, 2.2, 1.0), 2.0, 280, (.45, .4, 1) if HUE != "gold" else (1, .6, .3))
  area((0, -3, -4), 3, 60, rim)
w = bpy.data.worlds.new("w")
scene.world = w
w.use_nodes = True
w.node_tree.nodes["Background"].inputs[0].default_value = (.5, .6, 1, 1)
w.node_tree.nodes["Background"].inputs[1].default_value = .06

cam = bpy.data.cameras.new("c")
cam.lens = {"globe": 66, "girl": 74, "robot": 72, "laptop": 70, "rocket": 66}.get(SHOT, 76)
co = bpy.data.objects.new("c", cam)
co.location = (0, -7.6, 4.2) if SHOT == "photo" else (0, -8.6, .5)
co.rotation_euler = (Vector((0, 0, 0)) - Vector(co.location)).to_track_quat("-Z", "Y").to_euler()
scene.collection.objects.link(co)
scene.camera = co
r = scene.render
r.engine = "CYCLES"
r.resolution_x = r.resolution_y = SIZE
scene.cycles.samples = SAMPLES
scene.cycles.use_denoising = True
scene.cycles.max_bounces = 6
scene.view_settings.view_transform = "AgX"
scene.view_settings.look = "AgX - Medium High Contrast"
r.threads_mode, r.threads = "FIXED", 3
r.image_settings.file_format = "PNG"
r.filepath = OUT
bpy.ops.render.render(write_still=True)
print("RENDERED", OUT)
