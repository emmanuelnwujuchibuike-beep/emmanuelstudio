# The guide's orb from the owner's reference picture: the cut-out (cutout.mjs)
# laid on a 3D pillow made from its depth map, rocking slowly in 3D with a
# gentle breathing ripple and a soft highlight gliding over the folds. The
# picture's own colours are shown exactly (emission, Standard view).
# The last frame meets the first, so it loops.
#
#   blender -b --factory-startup -P scripts/art/substance/orb-3d.py -- <cutout folder> <out folder> [size] [samples] [first] [last]
import bpy, math, sys
import numpy as np
from mathutils import Vector

a = sys.argv[sys.argv.index("--") + 1:]
SRC, OUT = a[0], a[1]
SIZE = int(a[2]) if len(a) > 2 else 640
SAMPLES = int(a[3]) if len(a) > 3 else 24
FPS, N = 24, 240  # ten seconds a loop
FIRST = int(a[4]) if len(a) > 4 else 0
LAST = int(a[5]) if len(a) > 5 else N - 1
RES = 360       # grid cells a side
THICK = .42     # how far the middle stands out, for a 2-unit-wide picture

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene

colour = bpy.data.images.load(f"{SRC}/colour.png")
depth_img = bpy.data.images.load(f"{SRC}/depth.png")
depth_img.colorspace_settings.name = "Non-Color"
dw, dh = depth_img.size
dpx = np.array(depth_img.pixels[:], np.float32).reshape(dh, dw, -1)[:, :, 0]  # row 0 is the bottom


def blur(img, r):
    """Box blur three times, about a Gaussian: smooths the depth's ridges."""
    k = 2 * r + 1
    for _ in range(3):
        for axis in (0, 1):
            pad = np.pad(img, [(r, r) if i == axis else (0, 0) for i in range(2)], mode="edge")
            c = np.cumsum(pad, axis=axis, dtype=np.float64)
            c = np.insert(c, 0, 0, axis=axis)
            img = ((np.take(c, range(k, c.shape[axis]), axis=axis) - np.take(c, range(0, c.shape[axis] - k), axis=axis)) / k).astype(np.float32)
    return img


dpx = blur(dpx, max(4, dw // 70))

# ---- The pillow: a grid facing the camera (-y), pushed out by the depth ----
bpy.ops.mesh.primitive_grid_add(x_subdivisions=RES, y_subdivisions=RES, size=2)
orb = bpy.context.object
me = orb.data
for p in me.polygons:
    p.use_smooth = True
co = np.empty(len(me.vertices) * 3, np.float32)
me.vertices.foreach_get("co", co)
co = co.reshape(-1, 3)
gx, gz = co[:, 0].copy(), co[:, 1].copy()  # grid x, y become x (right), z (up)
# Bilinear: blends the four nearest pixels, so the surface has no steps.
fx = np.clip((gx + 1) / 2 * (dw - 1), 0, dw - 1.001)
fy = np.clip((gz + 1) / 2 * (dh - 1), 0, dh - 1.001)
ix, iy = fx.astype(int), fy.astype(int)
tx, ty = fx - ix, fy - iy
D = (dpx[iy, ix] * (1 - tx) * (1 - ty) + dpx[iy, ix + 1] * tx * (1 - ty)
     + dpx[iy + 1, ix] * (1 - tx) * ty + dpx[iy + 1, ix + 1] * tx * ty)


def place(t):
    breathe = 1 + .05 * math.sin(2 * t)
    ripple = .010 * np.sin(3.0 * gx + 2.2 * gz - t) + .006 * np.sin(-2.4 * gx + 3.4 * gz + 2 * t)
    y = -(D * THICK * breathe + ripple * np.minimum(1, D * 4))
    me.vertices.foreach_set("co", np.stack([gx, y, gz], 1).astype(np.float32).ravel())
    me.update()


# ---- Surface: the picture itself, plus a faint gloss that catches the lights
m = bpy.data.materials.new("picture")
m.use_nodes = True
m.surface_render_method = "BLENDED"
m.use_backface_culling = True
nt = m.node_tree
nt.nodes.clear()
tex = nt.nodes.new("ShaderNodeTexImage")
tex.image = colour
tex.interpolation = "Cubic"
emit = nt.nodes.new("ShaderNodeEmission")
gloss = nt.nodes.new("ShaderNodeBsdfGlossy")
gloss.inputs["Roughness"].default_value = .32
gw = nt.nodes.new("ShaderNodeMixShader")  # mostly picture, a little gloss
gw.inputs[0].default_value = .08
add = nt.nodes.new("ShaderNodeAddShader")
clear = nt.nodes.new("ShaderNodeBsdfTransparent")
cut = nt.nodes.new("ShaderNodeMixShader")
out = nt.nodes.new("ShaderNodeOutputMaterial")
nt.links.new(tex.outputs["Color"], emit.inputs["Color"])
nt.links.new(tex.outputs["Color"], gloss.inputs["Color"])
nt.links.new(emit.outputs[0], add.inputs[0])
nt.links.new(gloss.outputs[0], gw.inputs[2])
black = nt.nodes.new("ShaderNodeEmission")  # nothing: the gloss is added, not mixed in
black.inputs["Strength"].default_value = 0
nt.links.new(black.outputs[0], gw.inputs[1])
nt.links.new(gw.outputs[0], add.inputs[1])
nt.links.new(tex.outputs["Alpha"], cut.inputs[0])
nt.links.new(clear.outputs[0], cut.inputs[1])
nt.links.new(add.outputs[0], cut.inputs[2])
nt.links.new(cut.outputs[0], out.inputs["Surface"])
me.materials.append(m)


# ---- Lights that orbit slowly: the gloss slides over the folds as it rocks.
def strip(power):
    l = bpy.data.lights.new("s", "AREA")
    l.shape = "RECTANGLE"
    l.size, l.size_y, l.energy = 4, .5, power
    o = bpy.data.objects.new("s", l)
    scene.collection.objects.link(o)
    return o


lights = [strip(500), strip(380)]


def move_lights(t):
    for k, o in enumerate(lights):
        ang = t + k * math.pi
        o.location = (3.6 * math.cos(ang), -3.2, 2.4 * math.sin(ang) + (1 if k == 0 else -1))
        o.rotation_euler = (-Vector(o.location)).to_track_quat("-Z", "Y").to_euler()


w = bpy.data.worlds.new("w")
scene.world = w
w.use_nodes = True
w.node_tree.nodes["Background"].inputs[1].default_value = 0

cam = bpy.data.cameras.new("c")
cam.lens = 85
cam_o = bpy.data.objects.new("c", cam)
cam_o.location = (0, -5.6, 0)
cam_o.rotation_euler = (-Vector(cam_o.location)).to_track_quat("-Z", "Y").to_euler()
scene.collection.objects.link(cam_o)
scene.camera = cam_o

r = scene.render
r.engine = "BLENDER_EEVEE"
r.resolution_x = r.resolution_y = SIZE
r.film_transparent = True
scene.eevee.taa_render_samples = SAMPLES
scene.view_settings.view_transform = "Standard"
scene.view_settings.look = "None"
r.image_settings.file_format, r.image_settings.color_mode = "PNG", "RGBA"

for f in range(FIRST, LAST + 1):
    t = 2 * math.pi * f / N
    place(t)
    move_lights(t)
    # Rocks round the vertical and tips toward and away: about 12 and 6 degrees.
    orb.rotation_euler = (.10 * math.sin(t + 1.3), 0, .21 * math.sin(t))
    r.filepath = f"{OUT}/{f:04d}.png"
    bpy.ops.render.render(write_still=True)
print("RENDERED", FIRST, LAST)
