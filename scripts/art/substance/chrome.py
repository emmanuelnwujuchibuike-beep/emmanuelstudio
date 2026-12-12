# The studio's voice, second version: a pressed, folded sheet of iridescent
# metal on black, after the reference the owner chose. Its colour runs through
# blue, cyan, violet, magenta, red and amber as each fold turns to the light.
# It rocks and its folds drift; the last frame meets the first, so it loops.
#
#   blender -b --factory-startup -P scripts/art/substance/chrome.py -- <out folder> [size] [samples] [first] [last]
import bpy, math, sys
import numpy as np
from mathutils import Vector

a = sys.argv[sys.argv.index("--") + 1:]
OUT = a[0]
SIZE = int(a[1]) if len(a) > 1 else 720
SAMPLES = int(a[2]) if len(a) > 2 else 32
FPS, N = 24, 240  # ten seconds a loop
FIRST = int(a[3]) if len(a) > 3 else 0
LAST = int(a[4]) if len(a) > 4 else N - 1

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene

# Camera looks along +y: x is right, z is up, the face toward us is -y.
bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=7, radius=1)
blob = bpy.context.object
for p in blob.data.polygons:
    p.use_smooth = True
base = np.empty(len(blob.data.vertices) * 3, np.float32)
blob.data.vertices.foreach_get("co", base)
base = base.reshape(-1, 3).astype(np.float64)


def bump(p, centre, width):
    c = np.asarray(centre, float)
    c /= np.linalg.norm(c)
    return np.exp(-(np.linalg.norm(p - c, axis=1) / width) ** 2)


def ridge(x, round_=.01, sharp=2.0):
    """Rounded crest, soft trough: satin or soft metal pressed into a fold."""
    s = np.sqrt(np.sin(x) ** 2 + round_)
    return np.clip(1.0 - s, 0, None) ** sharp - .2


# The big fold runs from the peak at the top down to a rolled bulge at the
# lower right. Distances across it are measured on the face (x, z).
P0 = np.array([.12, .98])
ALONG = np.array([.62, -1.50])
ALONG /= np.linalg.norm(ALONG)
ACROSS = np.array([-ALONG[1], ALONG[0]])  # points up and to the right

# Smaller folds and fine wrinkles flow the same way, each turned a little.
# (turn in radians, bend, frequency, depth, phase)
FLOW = [
    (.25, .30, 3.2, .085, .0), (-.30, .25, 3.8, .070, 1.7), (.10, .35, 2.6, .060, 3.1),
    (.45, .20, 6.5, .026, .6), (-.15, .22, 7.5, .022, 2.4), (.05, .18, 9.0, .016, 4.2),
]


def shape(t):
    p = base.copy()
    sway = math.sin(t)
    # ---- Outline: round below and left, a tall peak at the top, a notch
    # tucked in on the upper left, and the rolled bulge at the lower right.
    r = 1 + .03 * np.sin(1.3 * p[:, 0] + p[:, 2] + t)
    r += (.32 + .03 * sway) * bump(p, (.12, 0, .99), .42)
    r -= .10 * bump(p, (-.62, 0, .78), .24)
    r += .07 * bump(p, (-.96, 0, .28), .30)
    r += .12 * bump(p, (.78, 0, -.56), .40)
    out = p * r[:, None]
    out[:, 1] *= .50  # a pressed pillow, flat front to back

    # ---- Folds push each face toward or away from us; the rim stays put.
    xz = out[:, [0, 2]]
    reach = np.sqrt(np.clip(1 - p[:, 0] ** 2 - p[:, 2] ** 2, 0, 1))  # 0 at the rim
    v = (xz - P0) @ ACROSS + .06 * sway * np.sin(2 * ((xz - P0) @ ALONG))
    big = .38 * np.exp(-(v / .17) ** 2) - .14 * np.exp(-((v + .30) / .13) ** 2) + .06 * np.exp(-((v - .28) / .10) ** 2)
    small = np.zeros(len(p))
    for turn, bend, freq, depth, ph in FLOW:
        c, s = math.cos(turn), math.sin(turn)
        across = np.array([ACROSS[0] * c - ACROSS[1] * s, ACROSS[0] * s + ACROSS[1] * c])
        along = np.array([-across[1], across[0]])
        u = xz @ across + bend * np.sin(1.6 * (xz @ along) + .4 * sway + ph)
        small += depth * ridge(freq * u + ph + .5 * sway)
    front = p[:, 1] < 0
    lift = np.where(front, big + small, .4 * small)
    out[:, 1] += np.where(front, -1, 1) * lift * (.2 + .8 * reach)

    # ---- A thin rolled lip where front meets back: it catches a bright line.
    lip = .035 * np.exp(-(p[:, 1] / .07) ** 2)
    out[:, 0] *= 1 + lip
    out[:, 2] *= 1 + lip
    return out


# ---- Iridescent metal: the colour follows the angle of each bit of surface,
# so it changes across every fold, as in the reference.
m = bpy.data.materials.new("iridescent")
m.use_nodes = True
nt = m.node_tree
b = nt.nodes["Principled BSDF"]
b.inputs["Metallic"].default_value = 1
b.inputs["Roughness"].default_value = .13
geo = nt.nodes.new("ShaderNodeNewGeometry")
lw = nt.nodes.new("ShaderNodeLayerWeight")
lw.inputs["Blend"].default_value = .5
sep = nt.nodes.new("ShaderNodeSeparateXYZ")
nt.links.new(geo.outputs["Normal"], sep.inputs[0])


def math_node(op, x, y):
    n = nt.nodes.new("ShaderNodeMath")
    n.operation = op
    for i, v in enumerate((x, y)):
        if isinstance(v, (int, float)):
            n.inputs[i].default_value = v
        else:
            nt.links.new(v, n.inputs[i])
    return n.outputs[0]


# hue = facing × 1.7 + normal.x × 0.5 + normal.z × 0.35, wrapped into 0–1
hue = math_node("ADD", math_node("MULTIPLY", lw.outputs["Facing"], 1.7), math_node("MULTIPLY", sep.outputs["X"], .5))
hue = math_node("ADD", hue, math_node("MULTIPLY", sep.outputs["Z"], .35))
hue = math_node("FRACT", hue, 0)
ramp_node = nt.nodes.new("ShaderNodeValToRGB")
ramp = ramp_node.color_ramp
ramp.interpolation = "EASE"
SPECTRUM = ((0, (.04, .14, 1.0)), (.16, (.0, .62, 1.0)), (.32, (.42, .05, 1.0)), (.50, (1.0, .04, .52)),
            (.66, (1.0, .12, .03)), (.82, (1.0, .45, .06)), (1.0, (.04, .14, 1.0)))
ramp.elements[0].position, ramp.elements[0].color = SPECTRUM[0][0], (*SPECTRUM[0][1], 1)
ramp.elements[1].position, ramp.elements[1].color = SPECTRUM[-1][0], (*SPECTRUM[-1][1], 1)
for pos, colour in SPECTRUM[1:-1]:
    ramp.elements.new(pos).color = (*colour, 1)
nt.links.new(hue, ramp_node.inputs[0])
nt.links.new(ramp_node.outputs[0], b.inputs["Base Color"])
blob.data.materials.append(m)


# ---- Light: white softboxes the metal mirrors, with dark gaps between them,
# and thin strips behind for the bright lines along the lip and crests.
def area(loc, size, power, shape="RECTANGLE", size_y=None, colour=(1, 1, 1)):
    l = bpy.data.lights.new("a", "AREA")
    l.shape = shape
    l.size, l.energy, l.color = size, power, colour
    if size_y:
        l.size_y = size_y
    o = bpy.data.objects.new("a", l)
    o.location = loc
    o.rotation_euler = (-Vector(loc)).to_track_quat("-Z", "Y").to_euler()
    scene.collection.objects.link(o)


area((-4.2, -2.4, 1.6), 4.5, 420, "RECTANGLE", 2.0)
area((-.8, -3.6, 3.8), 3.0, 260, "DISK")
area((4.0, -2.0, 2.2), 4.0, 380, "RECTANGLE", 1.6)
area((3.2, -2.6, -2.8), 4.2, 360, "RECTANGLE", 1.8)
area((-2.8, -1.6, -3.2), 3.4, 260, "DISK")
area((-3.4, 2.2, 1.8), 5.0, 320, "RECTANGLE", .30)
area((3.2, 2.4, -1.2), 5.0, 320, "RECTANGLE", .30)
area((0, 2.6, 3.4), 5.0, 260, "RECTANGLE", .30)

# A dim surround in bands, so the metal is never flat black between the lights.
w = bpy.data.worlds.new("w")
scene.world = w
w.use_nodes = True
wt = w.node_tree
bg = wt.nodes["Background"]
bg.inputs[1].default_value = .35
tc = wt.nodes.new("ShaderNodeTexCoord")
mp = wt.nodes.new("ShaderNodeMapping")
mp.inputs["Location"].default_value = (-.5, -.5, 0)
grad = wt.nodes.new("ShaderNodeTexGradient")
grad.gradient_type = "RADIAL"
wave = wt.nodes.new("ShaderNodeMath")
wave.operation = "SINE"
mul = wt.nodes.new("ShaderNodeMath")
mul.operation = "MULTIPLY"
mul.inputs[1].default_value = 6.28 * 5  # five bright bands round the horizon
wt.links.new(tc.outputs["Generated"], mp.inputs[0])
wt.links.new(mp.outputs[0], grad.inputs[0])
wt.links.new(grad.outputs["Fac"], mul.inputs[0])
wt.links.new(mul.outputs[0], wave.inputs[0])
lvl = wt.nodes.new("ShaderNodeMapRange")
lvl.inputs["From Min"].default_value, lvl.inputs["From Max"].default_value = -.2, 1
wt.links.new(wave.outputs[0], lvl.inputs["Value"])
wt.links.new(lvl.outputs["Result"], bg.inputs[0])

cam = bpy.data.cameras.new("c")
cam.lens = 85
co = bpy.data.objects.new("c", cam)
co.location = (0, -7.6, .1)
co.rotation_euler = (-Vector(co.location)).to_track_quat("-Z", "Y").to_euler()
scene.collection.objects.link(co)
scene.camera = co

r = scene.render
r.engine = "BLENDER_EEVEE"
r.resolution_x = r.resolution_y = SIZE
r.film_transparent = True
ev = scene.eevee
ev.taa_render_samples = SAMPLES
for name, value in (("use_raytracing", True), ("ray_tracing_method", "SCREEN")):
    if hasattr(ev, name):
        setattr(ev, name, value)
views = [v.identifier for v in scene.view_settings.bl_rna.properties["view_transform"].enum_items]
scene.view_settings.view_transform = "Khronos PBR Neutral" if "Khronos PBR Neutral" in views else "Standard"
r.image_settings.file_format, r.image_settings.color_mode = "PNG", "RGBA"

for f in range(FIRST, LAST + 1):
    t = 2 * math.pi * f / N
    blob.data.vertices.foreach_set("co", shape(t).astype(np.float32).ravel())
    blob.data.update()
    # Rocks gently, so the face and the peak stay toward us while the colour
    # slides through the folds.
    blob.rotation_euler = (.14 * math.sin(t + 1.0), .12 * math.sin(t), .30 * math.sin(t + 2.0))
    r.filepath = f"{OUT}/{f:04d}.png"
    bpy.ops.render.render(write_still=True)
print("RENDERED", FIRST, LAST)
