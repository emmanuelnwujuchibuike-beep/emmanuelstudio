# Link Hub background: an original sculpture in a charcoal gallery.
#
# Two interlocked Möbius ribbons (polished chrome, satin champagne) orbit a fan
# of three iridescent glass fins on a chrome spine, on a honed basalt plinth.
# The room: dark polished concrete, a wall of charcoal fins washed from a
# champagne floor cove, restrained blue and violet rim light. Each shot leaves
# a calm area for the profile and links.
#
#   blender -b --factory-startup -P scripts/art/link-hub/sculpture.py -- <out.png> <desktop|tablet|mobile> [scale] [samples] [save.blend]
import bpy, bmesh, math, sys
from mathutils import Vector, Matrix

a = sys.argv[sys.argv.index("--") + 1:]
OUT, SHOT = a[0], a[1]
SCALE = float(a[2]) if len(a) > 2 else 1
SAMPLES = int(a[3]) if len(a) > 3 else 128
SAVE = a[4] if len(a) > 4 else None
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
rad = math.radians


# ---- Materials --------------------------------------------------------------------
def principled(name):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    return m, m.node_tree, m.node_tree.nodes["Principled BSDF"]


def setin(b, key, value):
    if key in b.inputs:
        b.inputs[key].default_value = value


def node(nt, kind, **inputs):
    n = nt.nodes.new(kind)
    for k, v in inputs.items():
        n.inputs[k.replace("_", " ")].default_value = v
    return n


def obj_coords(nt, scale=1.0):
    c = nt.nodes.new("ShaderNodeTexCoord")
    m = nt.nodes.new("ShaderNodeMapping")
    m.inputs["Scale"].default_value = (scale, scale, scale)
    nt.links.new(c.outputs["Object"], m.inputs["Vector"])
    return m.outputs[0]


def maprange(nt, src, lo, hi):
    r = nt.nodes.new("ShaderNodeMapRange")
    r.inputs["To Min"].default_value, r.inputs["To Max"].default_value = lo, hi
    nt.links.new(src, r.inputs["Value"])
    return r.outputs[0]


def chrome():
    m, nt, b = principled("chrome")
    setin(b, "Base Color", (.93, .94, .96, 1))
    setin(b, "Metallic", 1)
    # Polished, with faint polishing swirls that break up the reflections.
    n = node(nt, "ShaderNodeTexNoise", Scale=38, Detail=6, Roughness=.5)
    nt.links.new(obj_coords(nt), n.inputs["Vector"])
    nt.links.new(maprange(nt, n.outputs[0], .025, .06), b.inputs["Roughness"])
    # A whisper of thin-film colour, as on real polished steel.
    setin(b, "Thin Film Thickness", 90)
    setin(b, "Thin Film IOR", 1.45)
    return m


def champagne():
    m, nt, b = principled("champagne")
    setin(b, "Base Color", (.86, .70, .50, 1))
    setin(b, "Metallic", 1)
    setin(b, "Roughness", .17)
    setin(b, "Anisotropic", .6)
    return m


def glass():
    m, nt, b = principled("glass")
    setin(b, "Base Color", (.80, .84, 1, 1))
    setin(b, "Transmission Weight", 1)
    setin(b, "Roughness", .035)
    setin(b, "IOR", 1.52)
    setin(b, "Dispersion", .35)
    # Iridescence: a thin film whose thickness drifts across the fin.
    n = node(nt, "ShaderNodeTexNoise", Scale=1.6, Detail=3, Roughness=.4)
    nt.links.new(obj_coords(nt), n.inputs["Vector"])
    if "Thin Film Thickness" in b.inputs:
        nt.links.new(maprange(nt, n.outputs[0], 260, 640), b.inputs["Thin Film Thickness"])
        setin(b, "Thin Film IOR", 1.38)
    return m


def basalt():
    m, nt, b = principled("basalt")
    v = obj_coords(nt, 1)
    n = node(nt, "ShaderNodeTexNoise", Scale=60, Detail=12, Roughness=.7)
    nt.links.new(v, n.inputs["Vector"])
    nt.links.new(maprange(nt, n.outputs[0], .012, .03), b.inputs["Base Color"])
    nt.links.new(maprange(nt, n.outputs[0], .32, .5), b.inputs["Roughness"])
    bm = node(nt, "ShaderNodeBump", Strength=.15, Distance=.002)
    nt.links.new(n.outputs[0], bm.inputs["Height"])
    nt.links.new(bm.outputs[0], b.inputs["Normal"])
    return m


def concrete(name, base, rough_lo, rough_hi, scale=1.2):
    m, nt, b = principled(name)
    v = obj_coords(nt, 1)
    big = node(nt, "ShaderNodeTexNoise", Scale=scale, Detail=10, Roughness=.62)
    fine = node(nt, "ShaderNodeTexNoise", Scale=48, Detail=8, Roughness=.7)
    for t in (big, fine):
        nt.links.new(v, t.inputs["Vector"])
    nt.links.new(maprange(nt, big.outputs[0], base * .7, base * 1.35), b.inputs["Base Color"])
    mix = node(nt, "ShaderNodeMath", Value=0)
    mix.operation = "MULTIPLY_ADD"
    nt.links.new(big.outputs[0], mix.inputs[0])
    mix.inputs[1].default_value = .7
    nt.links.new(fine.outputs[0], mix.inputs[2])
    nt.links.new(maprange(nt, mix.outputs[0], rough_lo, rough_hi), b.inputs["Roughness"])
    bm = node(nt, "ShaderNodeBump", Strength=.08, Distance=.003)
    nt.links.new(fine.outputs[0], bm.inputs["Height"])
    nt.links.new(bm.outputs[0], b.inputs["Normal"])
    return m


def emitter(name, colour, strength):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    nt.nodes.remove(nt.nodes["Principled BSDF"])
    e = nt.nodes.new("ShaderNodeEmission")
    e.inputs["Color"].default_value = (*colour, 1)
    e.inputs["Strength"].default_value = strength
    nt.links.new(e.outputs[0], nt.nodes["Material Output"].inputs["Surface"])
    return m


CHROME, CHAMP, GLASS, BASALT = chrome(), champagne(), glass(), basalt()
FLOOR = concrete("floor", .012, .13, .3, 1.4)
WALL = concrete("wall", .016, .62, .82, .9)
FIN = concrete("fin", .022, .45, .65, 2.5)
COVE = emitter("cove", (1, .74, .45), 6)


# ---- Geometry helpers -------------------------------------------------------------
def link(o):
    scene.collection.objects.link(o)
    return o


def mesh_object(name, verts, faces, m):
    me = bpy.data.meshes.new(name)
    me.from_pydata(verts, [], faces)
    me.update()
    for p in me.polygons:
        p.use_smooth = True
    o = link(bpy.data.objects.new(name, me))
    o.data.materials.append(m)
    return o


def box(size, loc, m, bevel=.004, rot=(0, 0, 0), segments=3):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc, rotation=rot)
    o = bpy.context.object
    o.scale = size
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    o.data.materials.append(m)
    if bevel:
        bv = o.modifiers.new("b", "BEVEL")
        bv.width, bv.segments, bv.limit_method = bevel, segments, "NONE"
    bpy.ops.object.shade_smooth()
    return o


def cyl(r, depth, loc, m, verts=96, bevel=0, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_cylinder_add(radius=r, depth=depth, location=loc, vertices=verts, rotation=rot)
    o = bpy.context.object
    o.data.materials.append(m)
    if bevel:
        bv = o.modifiers.new("b", "BEVEL")
        bv.width, bv.segments, bv.limit_method = bevel, 3, "ANGLE"
    bpy.ops.object.shade_smooth()
    return o


def sphere(r, loc, m):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=r, location=loc, segments=64, ring_count=32)
    o = bpy.context.object
    o.data.materials.append(m)
    bpy.ops.object.shade_smooth()
    return o


def mobius(name, R, W, T, m, twists=1, n=420, k=10):
    """A Möbius band of width W and thickness T around a circle of radius R (in the XZ plane)."""
    verts, faces = [], []
    for i in range(n):
        u = 2 * math.pi * i / n
        c = Vector((R * math.cos(u), 0, R * math.sin(u)))
        radial = Vector((math.cos(u), 0, math.sin(u)))
        axis = Vector((0, 1, 0))
        ang = twists * u / 2
        d = radial * math.cos(ang) + axis * math.sin(ang)
        for j in range(k):
            v = (j / (k - 1) - .5) * W
            verts.append(c + d * v)
    for i in range(n):
        i2 = (i + 1) % n
        for j in range(k - 1):
            a0, a1 = i * k + j, i * k + j + 1
            if i2 == 0 and twists % 2:
                # The odd twist joins the last ring to the first one flipped.
                b0, b1 = (k - 1 - j), (k - 2 - j)
            else:
                b0, b1 = i2 * k + j, i2 * k + j + 1
            faces.append((a0, b0, b1, a1))
    o = mesh_object(name, [tuple(v) for v in verts], faces, m)
    s = o.modifiers.new("thick", "SOLIDIFY")
    s.thickness, s.offset = T, 0
    bv = o.modifiers.new("edge", "BEVEL")
    bv.width, bv.segments, bv.limit_method = T * .45, 4, "ANGLE"
    sub = o.modifiers.new("smooth", "SUBSURF")
    sub.levels = sub.render_levels = 1
    return o


def knot_ribbon(name, m, p=2, q=3, R=.42, A=.2, W=(.05, .2), T=.016, half_twists=3, n=900, k=12):
    """A ribbon along a (p, q) torus-knot path, twisting as it goes; its width swells and narrows.

    The cross-section follows a parallel-transported frame, so it never flips;
    the leftover rotation at the seam is spread along the length so it closes.
    """
    def point(u):
        rr = R + A * math.cos(q * u)
        return Vector((rr * math.cos(p * u), A * 1.3 * math.sin(q * u), rr * math.sin(p * u)))

    pts = [point(2 * math.pi * i / n) for i in range(n)]
    tans = [(pts[(i + 1) % n] - pts[i - 1]).normalized() for i in range(n)]
    # Parallel transport a normal around the loop.
    t0 = tans[0]
    nrm = t0.cross(Vector((0, 1, 0)) if abs(t0.y) < .9 else Vector((1, 0, 0))).normalized()
    frames = [nrm]
    for i in range(1, n + 1):
        t_prev, t = tans[i - 1], tans[i % n]
        axis = t_prev.cross(t)
        if axis.length > 1e-9:
            ang = math.asin(max(-1, min(1, axis.length)))
            nrm = Matrix.Rotation(ang, 3, axis.normalized()) @ nrm
        nrm = (nrm - t * nrm.dot(t)).normalized()
        frames.append(nrm)
    # Holonomy: the angle between where the normal ended and where it started.
    end, start = frames[n], frames[0]
    binorm0 = tans[0].cross(start)
    holo = math.atan2(end.dot(binorm0), end.dot(start))
    verts, faces = [], []
    for i in range(n):
        u = i / n
        t = tans[i]
        b = t.cross(frames[i])
        ang = -holo * u + half_twists * math.pi * u
        d = frames[i] * math.cos(ang) + b * math.sin(ang)
        w = W[0] + (W[1] - W[0]) * (.5 + .5 * math.cos(2 * math.pi * u * 3 + .6)) ** 1.6
        for j in range(k):
            verts.append(tuple(pts[i] + d * ((j / (k - 1) - .5) * w)))
    for i in range(n):
        i2 = (i + 1) % n
        for j in range(k - 1):
            if i2 == 0 and half_twists % 2:
                b0, b1 = k - 1 - j, k - 2 - j
            else:
                b0, b1 = i2 * k + j, i2 * k + j + 1
            faces.append((i * k + j, b0, b1, i * k + j + 1))
    o = mesh_object(name, verts, faces, m)
    s = o.modifiers.new("thick", "SOLIDIFY")
    s.thickness, s.offset = T, 0
    bv = o.modifiers.new("edge", "BEVEL")
    bv.width, bv.segments, bv.limit_method = T * .45, 4, "ANGLE"
    sub = o.modifiers.new("smooth", "SUBSURF")
    sub.levels = sub.render_levels = 1
    return o


def fin(width, height, thick, angle, z0, m):
    """An elliptical glass blade standing edge-on to the spine."""
    bpy.ops.mesh.primitive_cylinder_add(radius=.5, depth=1, vertices=160, location=(0, 0, 0), rotation=(rad(90), 0, 0))
    o = bpy.context.object
    o.scale = (width, height, thick)
    bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)
    o.location = (width / 2 + .03, 0, 0)
    bpy.ops.object.transform_apply(location=True, rotation=False, scale=False)
    o.data.materials.append(m)
    bv = o.modifiers.new("b", "BEVEL")
    bv.width, bv.segments, bv.limit_method = thick * .45, 5, "ANGLE"
    bpy.ops.object.shade_smooth()
    o.location = (0, 0, z0 + height / 2)
    o.rotation_euler = (0, 0, angle)
    return o


# ---- The room ---------------------------------------------------------------------
bpy.context.scene.cursor.location = (0, 0, 0)
floor = box((40, 40, .1), (0, 0, -.05), FLOOR, 0)
wall_y = 3.4
box((40, .2, 9), (0, wall_y + .1, 4.5), WALL, 0)
# A rhythm of charcoal fins standing off the wall, washed from below.
for i in range(-18, 19):
    x = i * .62
    box((.16, .34, 5.2), (x, wall_y - .17, 2.6), FIN, .01)
box((40, .05, .06), (0, wall_y - .45, .04), COVE, 0)        # champagne floor cove
box((40, .5, .06), (0, wall_y - .3, .1), WALL, .01)          # the cove's lip hides the strip
# A dark soffit overhead closes the room for the reflections.
box((40, 9, .2), (0, 0, 5.4), WALL, 0)

# ---- The sculpture ----------------------------------------------------------------
before = set(bpy.data.objects)
plinth_h = .52
box((.86, .86, plinth_h), (0, 0, plinth_h / 2), BASALT, .012, segments=4)
box((.872, .872, .012), (0, 0, plinth_h - .05), CHAMP, .003)                   # champagne inlay band
box((.78, .78, .02), (0, 0, plinth_h + .01), BASALT, .006)                      # a recessed top step
top = plinth_h + .02

# Chrome spine with collars, a finial and a fine base disc.
cyl(.15, .016, (0, 0, top + .008), CHROME, bevel=.004)
cyl(.016, 1.42, (0, 0, top + .71), CHROME)
for z in (.18, .62, 1.06, 1.38):
    cyl(.028, .018, (0, 0, top + z), CHROME, bevel=.004)
    cyl(.022, .006, (0, 0, top + z + .014), CHAMP)
sphere(.034, (0, 0, top + 1.45), CHROME)

# Three glass fins radiating from the spine, each held by small chrome pins.
for k, (ang, w, h, z0) in enumerate([(rad(-34), .5, 1.22, .1), (rad(62), .42, 1.0, .2), (rad(168), .46, 1.12, .15)]):
    fin(w, h, .05, ang, top + z0, GLASS)
    for zz in (z0 + h * .5,):
        p = cyl(.007, .07, (0, 0, top + zz), CHROME, verts=24, rot=(0, rad(90), 0))
        p.location = (math.cos(ang) * .045, math.sin(ang) * .045, top + zz)
        p.rotation_euler = (0, rad(90), ang)

# A twisting chrome ribbon knots itself around the fins, with a slimmer
# champagne ribbon threaded through it on the inside.
big = knot_ribbon("ribbon", CHROME, R=.42, A=.19, W=(.045, .2), T=.016, half_twists=3)
big.location = (0, 0, top + .84)
big.rotation_euler = (rad(12), rad(-18), rad(24))
thin = knot_ribbon("ribbon2", CHAMP, p=3, q=2, R=.3, A=.1, W=(.012, .04), T=.01, half_twists=1, n=700, k=6)
thin.location = (0, 0, top + .86)
thin.rotation_euler = (rad(70), rad(14), rad(-40))

# The sculpture's own collection: the accent lights touch only it (light linking),
# so they shape the metal without spilling coloured pools onto the floor.
SCULPT = bpy.data.collections.new("sculpture")
scene.collection.children.link(SCULPT)
for o in set(bpy.data.objects) - before:
    SCULPT.objects.link(o)
    scene.collection.objects.unlink(o)

# ---- Light ------------------------------------------------------------------------
def area(loc, target, size, power, colour=(1, 1, 1), size_y=None, camera=False, only_sculpture=False):
    l = bpy.data.lights.new("area", "AREA")
    l.size, l.energy, l.color = size, power, colour
    if size_y:
        l.shape, l.size_y = "RECTANGLE", size_y
    o = link(bpy.data.objects.new("area", l))
    o.location = loc
    o.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
    o.visible_camera = camera
    if only_sculpture:
        o.light_linking.receiver_collection = SCULPT
    return o


aim = (0, 0, 1.05)
area((-2.4, -2.8, 3.8), aim, 2.2, 380, (1, .95, .88), 1.2)         # key: a large warm softbox, high left
area((2.6, -1.2, 1.9), aim, .35, 260, (.95, .97, 1), 2.8, only_sculpture=True)           # tall strip, right: the chrome's long highlight
area((-2.6, -.4, 1.6), aim, .3, 140, (.85, .9, 1), 2.6, only_sculpture=True)             # tall strip, left
area((-1.6, 1.8, 3.2), aim, 1.0, 320, (.16, .30, 1), only_sculpture=True)                # blue rim, behind left
area((1.8, 1.6, 2.8), aim, .9, 260, (.50, .30, 1), only_sculpture=True)                 # violet rim, behind right
spot = bpy.data.lights.new("spot", "SPOT")
spot.energy, spot.spot_size, spot.spot_blend, spot.color = 650, rad(14), .5, (1, .93, .84)
s = link(bpy.data.objects.new("spot", spot))
s.location = (.3, -.9, 5.2)
s.rotation_euler = (Vector((0, 0, 1.0)) - s.location).to_track_quat("-Z", "Y").to_euler()

wash = bpy.data.lights.new("wash", "SPOT")
wash.energy, wash.spot_size, wash.spot_blend, wash.color = 9000, rad(30), 1.0, (.86, .86, 1)
wash.shadow_soft_size = .6
w = link(bpy.data.objects.new("wash", wash))
w.location = (0, -.6, 4.9)
w.rotation_euler = (Vector((0, wall_y - .35, 1.6)) - w.location).to_track_quat("-Z", "Y").to_euler()

world = bpy.data.worlds.new("w")
scene.world = world
world.use_nodes = True
world.node_tree.nodes["Background"].inputs["Color"].default_value = (.004, .0045, .006, 1)

# ---- Camera per layout ------------------------------------------------------------
c = bpy.data.cameras.new("cam")
cam = link(bpy.data.objects.new("cam", c))
scene.camera = cam
r = scene.render
if SHOT == "desktop":
    # Landscape: the sculpture right of centre, the left half calm for the links.
    r.resolution_x, r.resolution_y = 2560, 1440
    cam.location, target, c.lens = (0, -5.6, 1.35), (0, 0, 1.0), 40
    c.shift_x, c.shift_y = -.2, .02
elif SHOT == "tablet":
    r.resolution_x, r.resolution_y = 1640, 2186
    cam.location, target, c.lens = (0, -5.0, 1.45), (0, 0, 1.0), 36
    c.shift_x, c.shift_y = -.06, -.16
else:
    # Phone portrait: the sculpture in the upper third, dark floor below for the links.
    r.resolution_x, r.resolution_y = 1170, 2532
    cam.location, target, c.lens = (0, -4.6, 1.45), (0, 0, 1.05), 40
    c.shift_x, c.shift_y = 0, -.18
cam.rotation_euler = (Vector(target) - cam.location).to_track_quat("-Z", "Y").to_euler()
c.dof.use_dof = True
c.dof.focus_distance = (Vector(target) - cam.location).length
c.dof.aperture_fstop = 5.6

r.engine = "CYCLES"
scene.cycles.device = "CPU"
scene.cycles.samples = SAMPLES
scene.cycles.use_denoising = True
scene.cycles.max_bounces = 10
scene.cycles.transmission_bounces = 10
scene.cycles.glossy_bounces = 6
scene.cycles.caustics_reflective = False
scene.cycles.caustics_refractive = False
scene.cycles.blur_glossy = .6
scene.view_settings.view_transform = "AgX"
try:
    scene.view_settings.look = "AgX - Medium High Contrast"
except TypeError:
    pass
r.resolution_percentage = int(100 * SCALE)
r.threads_mode, r.threads = "FIXED", 4
r.image_settings.file_format = "PNG"
r.image_settings.color_depth = "16"
r.filepath = OUT
if SAVE:
    bpy.ops.wm.save_as_mainfile(filepath=SAVE)
bpy.ops.render.render(write_still=True)
print("RENDERED", OUT)
