# PickMyPhone logo, modelled and rendered in Blender: python logo.py <out.png> <size> <samples>   (pip install bpy)
import bpy, sys, math
from mathutils import Vector
out, size, samples = sys.argv[1], int(sys.argv[2]), int(sys.argv[3])
bpy.ops.wm.read_factory_settings(use_empty=True)
S = bpy.context.scene

def mat(name, color, rough, metal=0.0, coat=1.0, glow=0.0):
    m = bpy.data.materials.new(name); m.use_nodes = True
    b = next(n for n in m.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
    b.inputs["Base Color"].default_value = (*color, 1); b.inputs["Roughness"].default_value = rough
    b.inputs["Metallic"].default_value = metal; b.inputs["Coat Weight"].default_value = coat; b.inputs["Coat Roughness"].default_value = 0.04
    if glow: b.inputs["Emission Color"].default_value = (*color, 1); b.inputs["Emission Strength"].default_value = glow
    return m
lime = mat("lime", (0.55, 0.90, 0.045), 0.28)
glass = mat("glass", (0.006, 0.007, 0.006), 0.08)
white = mat("white", (0.9, 0.91, 0.87), 0.3, glow=0.2)

root = bpy.data.objects.new("logo", None); S.collection.objects.link(root)
def add(data, m, name):
    o = bpy.data.objects.new(name, data); o.data.materials.append(m); o.parent = root; S.collection.objects.link(o); return o

def slab(name, w, h, r, d, bevel, m, z):
    """Pillow-edged rounded slab, front face towards +Z."""
    c = bpy.data.curves.new(name, "CURVE"); c.dimensions = "2D"; c.fill_mode = "BOTH"
    c.extrude = d / 2 - bevel; c.bevel_depth = bevel; c.bevel_resolution = 12
    x, y, r = w / 2 - bevel, h / 2 - bevel, max(0.02, r - bevel)
    s = c.splines.new("POLY"); pts = []
    for cx, cy, a in ((x - r, y - r, 0), (-x + r, y - r, 90), (-x + r, -y + r, 180), (x - r, -y + r, 270)):
        pts += [(cx + r * math.cos(math.radians(a + t * 90 / 24)), cy + r * math.sin(math.radians(a + t * 90 / 24))) for t in range(25)]
    s.points.add(len(pts) - 1)
    for p, (px, py) in zip(s.points, pts): p.co = (px, py, 0, 1)
    s.use_cyclic_u = True
    o = add(c, m, name); o.location.z = z; return o

slab("body", 1.62, 2.30, 0.50, 0.56, 0.17, lime, 0)
slab("screen", 1.26, 1.94, 0.33, 0.10, 0.045, glass, 0.25)

# The pick: a fat inflated tick that breaks out of the screen
TICK, Z, pts = 0.185, 0.50, [(-0.36, 0.0), (-0.08, -0.32), (0.50, 0.42)]
def finish(o):
    o.data.materials.append(white); o.parent = root
    for f in o.data.polygons: f.use_smooth = True
for x, y in pts:
    bpy.ops.mesh.primitive_uv_sphere_add(segments=64, ring_count=32, radius=TICK, location=(x, y, Z)); finish(bpy.context.object)
for p, q in zip(pts, pts[1:]):
    p, q = Vector((*p, Z)), Vector((*q, Z))
    bpy.ops.mesh.primitive_cylinder_add(vertices=64, radius=TICK, depth=(q - p).length, end_fill_type="NOTHING", location=(p + q) / 2, rotation=(q - p).to_track_quat("Z", "Y").to_euler()); finish(bpy.context.object)
root.rotation_euler = (math.radians(-10), math.radians(24), math.radians(-9))

# Studio: big soft key, side strip, rim
def light(loc, w, h, power):
    l = bpy.data.lights.new("a", "AREA"); l.shape = "RECTANGLE"; l.size, l.size_y, l.energy = w, h, power
    o = bpy.data.objects.new("a", l); S.collection.objects.link(o); o.location = loc
    o.rotation_euler = (-Vector(loc)).to_track_quat("-Z", "Y").to_euler()
light((-3, 4, 5), 3, 3, 330); light((5.2, 0.5, -0.4), 1, 5, 170); light((0, 2, -5), 5, 2, 260)
S.world = bpy.data.worlds.new("w"); S.world.use_nodes = True
bg = next(n for n in S.world.node_tree.nodes if n.type == "BACKGROUND"); bg.inputs[0].default_value = (0.5, 0.5, 0.5, 1); bg.inputs[1].default_value = 0.45
cam = bpy.data.cameras.new("c"); cam.lens = 85; co = bpy.data.objects.new("c", cam); S.collection.objects.link(co); co.location = (0.0, 0, 6.0); S.camera = co
S.render.engine = "CYCLES"; S.cycles.samples = samples; S.cycles.use_denoising = True; S.cycles.device = "CPU"
S.render.film_transparent = True; S.view_settings.view_transform = "Standard"
S.render.resolution_x = S.render.resolution_y = size; S.render.image_settings.file_format = "PNG"; S.render.image_settings.color_mode = "RGBA"
S.render.filepath = out; bpy.ops.render.render(write_still=True)
