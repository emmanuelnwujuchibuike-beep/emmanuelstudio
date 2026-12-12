# Superseded by chrome.py (the liquid-metal orb); kept for its first look.
# The studio's voice: a glass orb full of moving light. The last frame meets
# the first, so it loops. The site speeds it up and pulses it as it speaks.
#
#   blender -b --factory-startup -P scripts/art/substance/orb.py -- <out folder> [size] [samples] [first] [last]
import bpy, math, sys
import numpy as np
from mathutils import Vector

a = sys.argv[sys.argv.index("--") + 1:]
OUT = a[0]
SIZE = int(a[1]) if len(a) > 1 else 640
SAMPLES = int(a[2]) if len(a) > 2 else 16
FPS, N = 24, 192
FIRST = int(a[3]) if len(a) > 3 else 0
LAST = int(a[4]) if len(a) > 4 else N - 1

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
rad = math.radians
rng = np.random.default_rng(5)


def sphere(radius, detail):
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=detail, radius=radius)
    o = bpy.context.object
    for p in o.data.polygons:
        p.use_smooth = True
    return o


def light_through(name):
    """Adds its light to whatever is behind it, so the layers never hide each other."""
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    m.surface_render_method = "BLENDED"
    nt = m.node_tree
    nt.nodes.clear()
    add = nt.nodes.new("ShaderNodeAddShader")
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    clear = nt.nodes.new("ShaderNodeBsdfTransparent")
    nt.links.new(clear.outputs[0], add.inputs[0])
    nt.links.new(add.outputs[0], out.inputs["Surface"])
    return m, nt, add


# ---- The dark heart of the orb: deep indigo, lighter at the rim ----
heart = sphere(.985, 6)
m = bpy.data.materials.new("heart")
m.use_nodes = True
nt = m.node_tree
nt.nodes.clear()
lw = nt.nodes.new("ShaderNodeLayerWeight")
lw.inputs[0].default_value = .5
rp = nt.nodes.new("ShaderNodeValToRGB")
rp.color_ramp.elements[0].color, rp.color_ramp.elements[1].color = (.004, .004, .030, 1), (.10, .06, .55, 1)
rp.color_ramp.elements[0].position, rp.color_ramp.elements[1].position = .25, 1
mid = rp.color_ramp.elements.new(.72)
mid.color = (.012, .010, .12, 1)
em = nt.nodes.new("ShaderNodeEmission")
ou = nt.nodes.new("ShaderNodeOutputMaterial")
nt.links.new(lw.outputs["Facing"], rp.inputs[0])
nt.links.new(rp.outputs[0], em.inputs[0])
nt.links.new(em.outputs[0], ou.inputs[0])
heart.data.materials.append(m)

# ---- Silk: sheets of light at different depths, each turning its own way ----
silk, nt, add = light_through("silk")
at = nt.nodes.new("ShaderNodeAttribute")
at.attribute_name = "light"
em = nt.nodes.new("ShaderNodeEmission")
nt.links.new(at.outputs["Color"], em.inputs["Color"])
nt.links.new(em.outputs[0], add.inputs[1])
BLUE, CYAN, VIOLET, PINK, GOLD = np.array([.02, .16, 1]), np.array([.02, .75, 1]), np.array([.28, .05, 1]), np.array([1, .05, .42]), np.array([1, .42, .06])
SHEETS = []
for radius, turns, axis, tint, tint2, bend, thin in (
    (.990, 1, (.25, .1, 1), CYAN, BLUE, 1.5, .062),
    (.992, -1, (1, .3, .35), PINK, VIOLET, 1.8, .056),
    (.994, 1, (-.5, 1, .3), VIOLET, BLUE, 2.3, .066),
    (.996, -1, (.3, -.6, 1), GOLD, PINK, 2.0, .050),
    (.998, 1, (.9, .5, -.6), CYAN, VIOLET, 2.8, .046),
):
    o = sphere(radius, 8)
    o.data.materials.append(silk)
    co = np.empty(len(o.data.vertices) * 3, np.float32)
    o.data.vertices.foreach_get("co", co)
    co = co.reshape(-1, 3) / radius
    col = o.data.color_attributes.new("light", "FLOAT_COLOR", "POINT")
    ax = np.array(axis, float)
    SHEETS.append((o, co, col, turns, ax / np.linalg.norm(ax), tint, tint2, bend, thin, rng.uniform(0, 6.28, 4)))


def turn(points, axis, angle):
    c, s = math.cos(angle), math.sin(angle)
    return points * c + np.cross(axis, points) * s + np.outer(points @ axis, axis) * (1 - c)


def weave(sheet, t):
    o, co, col, turns, axis, tint, tint2, bend, thin, ph = sheet
    p = turn(co, axis, turns * t)
    # front of the orb only, seen as if the sheet floats inside it
    q = p + .30 * np.sin(p[:, [1, 2, 0]] * bend + np.array([t, -t, 2 * t]) + ph[:3])
    light = np.zeros(len(p))
    hue = np.zeros(len(p))
    for k, (lift, w) in enumerate(((0, 1), (.16, .6), (-.20, .45))):
        g = q[:, 2] - lift - .24 * np.sin(q[:, 0] * bend + ph[3] + k + t) - .10 * np.sin(q[:, 1] * 5 - 2 * t + k)
        fold = np.where(g > 0, np.exp(-(g / thin) ** 2 * .7), np.exp(g / .24) * .20 + np.exp(g / .05) * .80)
        fine = 1 + .22 * np.sin(g * 60) * np.exp(-np.abs(g) / .16)
        light += w * fold * fine
        hue += w * fold * np.clip(.5 + q[:, 0] + .4 * k, 0, 1)
    hue = (hue / (light + 1e-5))[:, None]
    view = np.clip(-co[:, 1], 0, 1)
    glow = light * view ** .55 * .78
    rgb = (tint * (1 - hue) + tint2 * hue) * glow[:, None] + np.clip(glow - .62, 0, 1)[:, None] * np.array([.8, .85, 1])
    col.data.foreach_set("color", np.concatenate([rgb, np.ones((len(p), 1))], 1).astype(np.float32).ravel())
    o.data.update()


# ---- The glass: reflections and a bright rim ----
glass, nt, add = light_through("glass")
gl = nt.nodes.new("ShaderNodeBsdfGlossy")
gl.inputs["Roughness"].default_value = .16
fr = nt.nodes.new("ShaderNodeFresnel")
fr.inputs[0].default_value = 1.38
nt.links.new(fr.outputs[0], gl.inputs["Color"])
add2 = nt.nodes.new("ShaderNodeAddShader")
lw = nt.nodes.new("ShaderNodeLayerWeight")
lw.inputs[0].default_value = .18
at = nt.nodes.new("ShaderNodeAttribute")
at.attribute_name = "rim"
em = nt.nodes.new("ShaderNodeEmission")
mu = nt.nodes.new("ShaderNodeMath")
mu.operation = "MULTIPLY"
mu.inputs[1].default_value = 1.5
nt.links.new(lw.outputs["Fresnel"], mu.inputs[0])
nt.links.new(mu.outputs[0], em.inputs["Strength"])
nt.links.new(at.outputs["Color"], em.inputs["Color"])
nt.links.new(gl.outputs[0], add2.inputs[0])
nt.links.new(em.outputs[0], add2.inputs[1])
nt.links.new(add2.outputs[0], add.inputs[1])
shell = sphere(1, 7)
shell.data.materials.append(glass)
sco = np.empty(len(shell.data.vertices) * 3, np.float32)
shell.data.vertices.foreach_get("co", sco)
sco = sco.reshape(-1, 3)
rim = shell.data.color_attributes.new("rim", "FLOAT_COLOR", "POINT")


# ---- Dust: hundreds of tiny beads streaming round it ----
def solid(name, colour, glow):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (*colour, 1)
    b.inputs["Emission Color"].default_value = (*colour, 1)
    b.inputs["Emission Strength"].default_value = glow
    b.inputs["Roughness"].default_value = .25
    return m


bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2, radius=1)
seed = bpy.context.object
sv = np.array([v.co[:] for v in seed.data.vertices])
sf = [tuple(p.vertices) for p in seed.data.polygons]
bpy.data.objects.remove(seed)
STREAMS = []
for R, tilt, spin, turns, colour, count in ((1.20, 68, 12, 1, (.05, .30, 1), 130), (1.30, 74, -32, -1, (.45, .08, 1), 110), (1.40, 62, 55, 1, (1, .10, .40), 80)):
    ang = np.sort(rng.beta(1.2, 1.6, count)) * 2 * math.pi * .82
    off, size = rng.normal(0, .030, (count, 2)), rng.uniform(.004, .0125, count) * (1.15 - ang / 7)
    faces = [tuple(i + k * len(sv) for i in f) for k in range(count) for f in sf]
    me = bpy.data.meshes.new("dust")
    me.from_pydata(np.zeros((count * len(sv), 3)).tolist(), [], faces)
    me.materials.append(solid("dust", colour, .6))
    o = bpy.data.objects.new("dust", me)
    o.rotation_euler = (rad(tilt), rad(spin), 0)
    scene.collection.objects.link(o)
    STREAMS.append((o, R, turns, ang, off, size))


def area(loc, size, power, colour):
    l = bpy.data.lights.new("a", "AREA")
    l.shape = "DISK"
    l.size, l.energy, l.color = size, power, colour
    o = bpy.data.objects.new("a", l)
    o.location = loc
    o.rotation_euler = (-Vector(loc)).to_track_quat("-Z", "Y").to_euler()
    scene.collection.objects.link(o)


area((-2.8, -3.4, 4.2), 1.5, 260, (1, .97, .95))
area((4.0, -.8, -1.6), 1.1, 120, (.4, .7, 1))
area((-3.6, .6, -2.2), 1.0, 90, (1, .35, .65))
w = bpy.data.worlds.new("w")
scene.world = w
w.use_nodes = True
w.node_tree.nodes["Background"].inputs[1].default_value = .0
cam = bpy.data.cameras.new("c")
cam.lens = 78
co = bpy.data.objects.new("c", cam)
co.location = (0, -6.6, .1)
co.rotation_euler = (-Vector(co.location)).to_track_quat("-Z", "Y").to_euler()
scene.collection.objects.link(co)
scene.camera = co
r = scene.render
r.engine = "BLENDER_EEVEE"
r.resolution_x = r.resolution_y = SIZE
r.film_transparent = True
scene.eevee.taa_render_samples = SAMPLES
scene.view_settings.view_transform = "Standard"
r.image_settings.file_format, r.image_settings.color_mode = "PNG", "RGBA"

for f in range(FIRST, LAST + 1):
    t = 2 * math.pi * f / N
    for sheet in SHEETS:
        weave(sheet, t)
    g = np.arctan2(sco[:, 2], sco[:, 0]) + t
    mix = (.5 + .5 * np.sin(g))[:, None]
    mix2 = np.clip(np.sin(g * 1 + 2.1), 0, 1)[:, None]
    rgb = (CYAN * mix + VIOLET * (1 - mix)) * (1 - mix2) + PINK * mix2
    rim.data.foreach_set("color", np.concatenate([rgb, np.ones((len(rgb), 1))], 1).astype(np.float32).ravel())
    shell.data.update()
    for o, R, turns, ang, off, size in STREAMS:
        th = ang + turns * t
        rr = R + off[:, 0] + .03 * np.sin(3 * ang + 2 * t)
        pos = np.stack([rr * np.cos(th), rr * np.sin(th), off[:, 1] + .05 * np.sin(2 * th + t)], 1)
        v = (pos[:, None, :] + sv[None] * size[:, None, None]).astype(np.float32)
        o.data.vertices.foreach_set("co", v.ravel())
        o.data.update()
    r.filepath = f"{OUT}/{f:04d}.png"
    bpy.ops.render.render(write_still=True)
print("RENDERED", FIRST, LAST)
