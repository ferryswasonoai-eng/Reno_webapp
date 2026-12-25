// Membuat skrip Python Blender dari daftar kotak (render Cycles fotorealistik).
import { MATERIALS } from "./planner-model.js";

export function blenderScript(plan, boxes, lights, bounds) {
  const data = JSON.stringify({ materials: MATERIALS, boxes, lights, bounds });
  return `# Skrip Blender dari Planner 3D Renov BSI (ilustrasi desain).
# GUI: tab Scripting > Open > Run Script, lalu F12 untuk render.
# Terminal: blender -b -P planner.py -- --out render.png --samples 128 --width 1600
import bpy, json, math, sys
from mathutils import Vector

DATA = json.loads(${JSON.stringify(data)})

def arg(name, default):
    a = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    return type(default)(a[a.index(name) + 1]) if name in a else default

def lin(hexcolor):
    def f(c):
        c = int(c, 16) / 255
        return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4
    return (f(hexcolor[1:3]), f(hexcolor[3:5]), f(hexcolor[5:7]), 1)

for o in list(bpy.data.objects):
    bpy.data.objects.remove(o, do_unlink=True)

# ubin/papan: (lebar, tinggi) dalam meter
PATTERN = {"wood": (1.2, 0.18), "deck": (2.0, 0.12), "stone": (0.6, 0.6), "tile": (0.3, 0.3)}
MATS = {}
for name, (color, rough) in DATA["materials"].items():
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    bsdf = nt.nodes["Principled BSDF"]
    base = lin(color)
    bsdf.inputs["Base Color"].default_value = base
    bsdf.inputs["Roughness"].default_value = rough
    if name == "metal":
        bsdf.inputs["Metallic"].default_value = 1
    if name == "glass":
        bsdf.inputs["Transmission Weight"].default_value = 1
    if name in PATTERN:
        coord = nt.nodes.new("ShaderNodeTexCoord")
        brick = nt.nodes.new("ShaderNodeTexBrick")
        brick.inputs["Scale"].default_value = 1
        brick.inputs["Brick Width"].default_value, brick.inputs["Row Height"].default_value = PATTERN[name]
        brick.inputs["Mortar Size"].default_value = 0.004
        brick.inputs["Color1"].default_value = base
        brick.inputs["Color2"].default_value = (base[0] * 0.78, base[1] * 0.78, base[2] * 0.78, 1)
        brick.inputs["Mortar"].default_value = (base[0] * 0.45, base[1] * 0.45, base[2] * 0.45, 1)
        nt.links.new(coord.outputs["Object"], brick.inputs["Vector"])
        nt.links.new(brick.outputs["Color"], bsdf.inputs["Base Color"])
    MATS[name] = m

def cube_mesh(w, d, h):
    v = [(sx * w / 2, sy * d / 2, sz * h / 2) for sx in (-1, 1) for sy in (-1, 1) for sz in (-1, 1)]
    f = [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)]
    me = bpy.data.meshes.new("kotak")
    me.from_pydata(v, [], f)
    return me

SOFT = {"fabric", "linen", "accent", "white", "green"}
for b in DATA["boxes"]:
    me = cube_mesh(b["w"], b["d"], b["h"])
    me.materials.append(MATS[b["m"]])
    o = bpy.data.objects.new(b["m"], me)
    o.location = (b["x"], -b["y"], b["z"] + b["h"] / 2)
    bpy.context.collection.objects.link(o)
    bevel = o.modifiers.new("bevel", "BEVEL")
    bevel.width = min(0.05 if b["m"] in SOFT else 0.008, min(b["w"], b["d"], b["h"]) * 0.3)
    bevel.segments = 3

def add(name, data, loc):
    o = bpy.data.objects.new(name, data)
    o.location = loc
    bpy.context.collection.objects.link(o)
    return o

sun = bpy.data.lights.new("matahari", "SUN")
sun.energy, sun.angle, sun.color = 2.2, math.radians(8), (1, 0.95, 0.88)
add("matahari", sun, (0, 0, 10)).rotation_euler = (math.radians(40), math.radians(15), math.radians(25))
for x, y, area in DATA["lights"]:
    l = bpy.data.lights.new("lampu", "AREA")
    l.energy, l.size, l.color = 4 * area, 0.8, (1, 0.82, 0.62)
    add("lampu", l, (x, -y, 2.3))

# latar abu gelap, cahaya sekitar tetap terang
world = bpy.data.worlds.new("latar")
bpy.context.scene.world = world
world.use_nodes = True
nt = world.node_tree
out = nt.nodes["World Output"]
amb, back = nt.nodes["Background"], nt.nodes.new("ShaderNodeBackground")
amb.inputs["Color"].default_value = (0.8, 0.85, 0.95, 1)
amb.inputs["Strength"].default_value = 0.45
back.inputs["Color"].default_value = lin("#4a505a")
mix, path = nt.nodes.new("ShaderNodeMixShader"), nt.nodes.new("ShaderNodeLightPath")
nt.links.new(path.outputs["Is Camera Ray"], mix.inputs["Fac"])
nt.links.new(amb.outputs["Background"], mix.inputs[1])
nt.links.new(back.outputs["Background"], mix.inputs[2])
nt.links.new(mix.outputs["Shader"], out.inputs["Surface"])

B = DATA["bounds"]
center = Vector(((B["x0"] + B["x1"]) / 2, -(B["y0"] + B["y1"]) / 2, 0.5))
radius = math.hypot(B["x1"] - B["x0"], B["y1"] - B["y0"]) / 2
cam = bpy.data.cameras.new("kamera")
cam.type, cam.ortho_scale = "ORTHO", radius * 2.15
az, el = math.radians(arg("--azimuth", 35.0)), math.radians(arg("--elevation", 50.0))
direction = Vector((math.sin(az) * math.cos(el), -math.cos(az) * math.cos(el), math.sin(el)))
c = add("kamera", cam, center + direction * 50)
c.rotation_euler = (-direction).to_track_quat("-Z", "Y").to_euler()

sc = bpy.context.scene
sc.camera = c
sc.render.engine = "CYCLES"
sc.cycles.samples = arg("--samples", 128)
sc.cycles.use_denoising = True
sc.render.resolution_x = arg("--width", 1600)
sc.render.resolution_y = int(sc.render.resolution_x * 0.8)
sc.render.film_transparent = False
if bpy.app.background:
    sc.render.filepath = arg("--out", "//render.png")
    bpy.ops.render.render(write_still=True)
    print("Render selesai:", sc.render.filepath)
`;
}
