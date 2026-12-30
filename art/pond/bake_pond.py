import math
import sys
import tempfile
from pathlib import Path

ART = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ART))

import bmesh
import bpy
import common
from mathutils import Matrix, Vector
from sprites import atlas, stage
from sprites.centre import fit_centre, mesh_points
from sprites.night import moonlit
from sprites.nodes import map_range, mix_rgb, position, ramp, set_wet, shade, waterline

TIN = 0x7A8196
LABEL = 0x2E6C78
LABEL_INK = 0xE6DCC0
LABEL_STRIPE = 0xE8706A
POND_RIM = 0x08283C
LEAF = 0x16452B
REED = 0x1E4A2E
CATTAIL = 0x6B4A32
PETAL = 0xFFC2D4
PETAL_TIP = 0xFF5F7E
POLLEN = 0xFFD166

CAN_FRAME = (132, 168)
CAN_PITCH = 18.0
CAN_YAW = -30.0
CAN_MARGIN = 0.005
CAN_WASH = 0.75
CAN_WATERLINE = (0.34, 0.0)
CAN_SEGMENTS = 28
CAN_PROFILE = (
    (0.44, 0.0), (0.49, 0.02), (0.5, 0.07), (0.47, 0.1), (0.5, 0.13),
    (0.5, 0.97), (0.47, 1.0), (0.5, 1.03), (0.5, 1.08), (0.47, 1.11), (0.44, 1.09), (0.43, 1.06),
)
LABEL_BAND = (0.3, 0.76)

LILY_FRAME = (160, 160)
LILY_PITCH = 60.0
LILY_YAWS = (0.0, 90.0, 180.0, 270.0)
LILY_NOTCH = 32.0
LILY_RINGS = (0.18, 0.45, 0.72, 0.9, 1.0)
LILY_STEPS = 40
VEINS = 11.0
VEIN = 0.55

REED_FRAME = (192, 300)
REED_PITCH = 10.0
BLADES = (
    (-0.4, 0.1, -0.42, 1.6, 0.12, False),
    (-0.34, 0.05, -0.32, 2.0, 0.13, False),
    (-0.22, -0.1, -0.08, 2.5, 0.11, False),
    (-0.14, -0.06, 0.12, 2.9, 0.12, True),
    (0.04, 0.08, -0.1, 2.4, 0.14, False),
    (0.12, -0.12, 0.22, 2.1, 0.11, False),
    (0.2, -0.04, 0.34, 2.8, 0.12, True),
    (0.36, 0.06, 0.2, 1.8, 0.13, False),
    (0.42, -0.08, 0.46, 1.4, 0.11, False),
)


def tin_material():
    return common.material("Tin", TIN, 0.32, metallic=0.75)


def label_material():
    mat = bpy.data.materials.new("Label")
    mat.use_nodes = True
    tree = mat.node_tree
    bsdf = tree.nodes["Principled BSDF"]
    bsdf.inputs["Roughness"].default_value = 0.7
    height = map_range(tree, position(tree)["Z"], *LABEL_BAND)
    ink = common.srgb(LABEL_INK)
    base = common.srgb(LABEL)
    stripe = common.srgb(LABEL_STRIPE)
    stripes = ramp(tree, height, ((0.0, base), (0.3, ink), (0.62, stripe), (0.72, ink), (0.78, base)), "CONSTANT")
    tree.links.new(waterline(tree, stripes, CAN_WATERLINE, POND_RIM), bsdf.inputs["Base Color"])
    return mat


def wet_tin_material():
    mat = tin_material()
    tree = mat.node_tree
    bsdf = tree.nodes["Principled BSDF"]
    tree.links.new(waterline(tree, common.srgb(TIN), CAN_WATERLINE, POND_RIM), bsdf.inputs["Base Color"])
    return mat


def dent(angle, z):
    around = math.cos(angle - math.radians(-50))
    if around < 0.6 or not 0.3 < z < 0.8:
        return 1.0
    depth = (around - 0.6) / 0.4 * math.sin(math.pi * (z - 0.3) / 0.5)
    return 1.0 - 0.45 * depth


def can():
    bm = bmesh.new()
    sections = []
    for radius, z in CAN_PROFILE:
        ring = []
        for k in range(CAN_SEGMENTS):
            a = 2 * math.pi * k / CAN_SEGMENTS
            r = radius * dent(a, z)
            ring.append((r * math.cos(a), r * math.sin(a), z))
        sections.append(ring)
    common.loft(bm, sections)
    obj = common.mesh_object("Can", bm, [wet_tin_material(), label_material()])
    for poly in obj.data.polygons:
        side = abs(poly.normal.z) < 0.5
        poly.material_index = 1 if side and LABEL_BAND[0] < poly.center.z < LABEL_BAND[1] else 0
    common.finish(obj, sharp_degrees=50.0)
    tab = bmesh.new()
    bmesh.ops.create_cube(tab, size=1.0)
    bmesh.ops.scale(tab, vec=(0.18, 0.1, 0.02), verts=tab.verts)
    bmesh.ops.translate(tab, vec=(0.12, 0.0, 1.075), verts=tab.verts)
    tab_obj = common.mesh_object("PullTab", tab, [tin_material()])
    joined = common.join([obj, tab_obj], "Can")
    joined.rotation_euler = (0, 0, math.radians(CAN_YAW))
    return joined


def leaf_material():
    mat = bpy.data.materials.new("Leaf")
    mat.use_nodes = True
    tree = mat.node_tree
    bsdf = tree.nodes["Principled BSDF"]
    bsdf.inputs["Roughness"].default_value = 0.45
    bsdf.inputs["Coat Weight"].default_value = 0.5
    radial = tree.nodes.new("ShaderNodeTexGradient")
    radial.gradient_type = "RADIAL"
    tree.links.new(tree.nodes.new("ShaderNodeNewGeometry").outputs["Position"], radial.inputs["Vector"])
    spokes = tree.nodes.new("ShaderNodeMath")
    spokes.operation = "PINGPONG"
    times = tree.nodes.new("ShaderNodeMath")
    times.operation = "MULTIPLY"
    times.inputs[1].default_value = VEINS
    tree.links.new(radial.outputs["Fac"], times.inputs[0])
    tree.links.new(times.outputs[0], spokes.inputs[0])
    spokes.inputs[1].default_value = 0.5
    veins = ramp(tree, spokes.outputs[0], ((0.0, (VEIN, VEIN, VEIN, 1.0)), (0.05, (0.0, 0.0, 0.0, 1.0))))
    xyz = position(tree)
    centre = tree.nodes.new("ShaderNodeVectorMath")
    centre.operation = "LENGTH"
    combine = tree.nodes.new("ShaderNodeCombineXYZ")
    tree.links.new(xyz["X"], combine.inputs["X"])
    tree.links.new(xyz["Y"], combine.inputs["Y"])
    tree.links.new(combine.outputs[0], centre.inputs[0])
    reach = map_range(tree, centre.outputs["Value"], 0.0, 1.0)
    tone = ramp(tree, reach, ((0.0, common.srgb(shade(LEAF, -0.45))), (0.75, common.srgb(LEAF)), (1.0, common.srgb(shade(LEAF, 0.15)))))
    from_centre = ramp(tree, reach, ((0.2, (0.0, 0.0, 0.0, 1.0)), (0.35, (1.0, 1.0, 1.0, 1.0))), "LINEAR")
    mask = tree.nodes.new("ShaderNodeMath")
    mask.operation = "MULTIPLY"
    tree.links.new(veins, mask.inputs[0])
    tree.links.new(from_centre, mask.inputs[1])
    lit_vein = common.srgb(shade(LEAF, 0.2))
    tree.links.new(mix_rgb(tree, mask.outputs[0], tone, lit_vein), bsdf.inputs["Base Color"])
    return mat


def pad_height(r):
    curl = max(0.0, (r - 0.82) / 0.18)
    return 0.05 * (1 - r * r) + 0.06 * curl * curl


def lily_pad():
    bm = bmesh.new()
    half = math.radians(LILY_NOTCH) / 2
    centre = bm.verts.new((0.0, 0.0, pad_height(0.0)))
    angles = [half + (2 * math.pi - 2 * half) * i / LILY_STEPS for i in range(LILY_STEPS + 1)]
    rings = [[bm.verts.new((r * math.cos(a), r * math.sin(a), pad_height(r))) for a in angles] for r in LILY_RINGS]
    for i in range(LILY_STEPS):
        bm.faces.new((centre, rings[0][i], rings[0][i + 1]))
    for inner, outer in zip(rings, rings[1:]):
        for i in range(LILY_STEPS):
            bm.faces.new((inner[i], outer[i], outer[i + 1], inner[i + 1]))
    obj = common.mesh_object("Pad", bm, [leaf_material()])
    solid = obj.modifiers.new("Solidify", "SOLIDIFY")
    solid.thickness = 0.035
    return common.finish(obj, sharp_degrees=70.0)


def petal(angle, tilt, length, mats, lift):
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=10, v_segments=6, radius=1.0)
    for v in bm.verts:
        v.co = Vector((v.co.x * length * 0.5 + length * 0.5, v.co.y * length * 0.22, v.co.z * 0.03 + (v.co.x + 1) ** 2 * 0.02))
    matrix = Matrix.Translation((0, 0, lift)) @ Matrix.Rotation(angle, 4, "Z") @ Matrix.Rotation(-tilt, 4, "Y")
    bmesh.ops.transform(bm, matrix=matrix, verts=bm.verts)
    return common.finish(common.mesh_object("Petal", bm, [mats]), sharp_degrees=180.0)


def petal_material():
    mat = bpy.data.materials.new("Petal")
    mat.use_nodes = True
    tree = mat.node_tree
    bsdf = tree.nodes["Principled BSDF"]
    bsdf.inputs["Roughness"].default_value = 0.5
    bsdf.inputs["Subsurface Weight"].default_value = 0.3
    xyz = position(tree)
    combine = tree.nodes.new("ShaderNodeCombineXYZ")
    tree.links.new(xyz["X"], combine.inputs["X"])
    tree.links.new(xyz["Y"], combine.inputs["Y"])
    reach = tree.nodes.new("ShaderNodeVectorMath")
    reach.operation = "LENGTH"
    tree.links.new(combine.outputs[0], reach.inputs[0])
    tone = ramp(tree, map_range(tree, reach.outputs["Value"], 0.05, 0.42), ((0.0, common.srgb(PETAL)), (1.0, common.srgb(PETAL_TIP))))
    tree.links.new(tone, bsdf.inputs["Base Color"])
    return mat


def bloom():
    mat = petal_material()
    parts = []
    for ring, (count, tilt, length, lift, offset) in enumerate(((8, 0.35, 0.42, 0.06, 0.0), (6, 0.85, 0.32, 0.08, 0.5))):
        for k in range(count):
            parts.append(petal(2 * math.pi * (k + offset) / count, tilt, length, mat, lift))
    heart = bmesh.new()
    bmesh.ops.create_uvsphere(heart, u_segments=10, v_segments=6, radius=0.08)
    bmesh.ops.scale(heart, vec=(1, 1, 0.6), verts=heart.verts)
    bmesh.ops.translate(heart, vec=(0, 0, 0.12), verts=heart.verts)
    parts.append(common.mesh_object("Heart", heart, [common.material("Pollen", POLLEN, 0.6, emission=POLLEN, strength=0.6)]))
    return common.join(parts, "Bloom")


def blade(base_x, base_y, lean, length, width, mat):
    bm = bmesh.new()
    sections = []
    steps = 9
    for i in range(steps + 1):
        t = i / steps
        x = base_x + lean * t * t
        z = length * t
        half = width * (1 - t) ** 0.8 * 0.5 + 0.012
        twist = 0.6 * t
        sections.append([
            (x - half * math.cos(twist), base_y - half * math.sin(twist), z),
            (x + half * math.cos(twist), base_y + half * math.sin(twist), z),
        ])
    for a, b in zip(sections, sections[1:]):
        bm.faces.new([bm.verts.new(p) for p in (a[0], a[1], b[1], b[0])])
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-6)
    obj = common.mesh_object("Blade", bm, [mat])
    obj.modifiers.new("Solidify", "SOLIDIFY").thickness = 0.02
    return common.finish(obj, sharp_degrees=80.0), Vector((base_x + lean, base_y, length))


def reed_material():
    mat = bpy.data.materials.new("Reed")
    mat.use_nodes = True
    tree = mat.node_tree
    bsdf = tree.nodes["Principled BSDF"]
    bsdf.inputs["Roughness"].default_value = 0.6
    tone = ramp(tree, map_range(tree, position(tree)["Z"], 0.0, 2.9), (
        (0.0, common.srgb(shade(REED, -0.55))), (0.55, common.srgb(REED)), (1.0, common.srgb(shade(REED, 0.3))),
    ))
    tree.links.new(tone, bsdf.inputs["Base Color"])
    return mat


def reeds():
    mat = reed_material()
    head_mat = common.material("Cattail", CATTAIL, 0.85)
    parts = []
    for base_x, base_y, lean, length, width, head in BLADES:
        obj, tip = blade(base_x, base_y, lean, length, width, mat)
        parts.append(obj)
        if head:
            capsule = bmesh.new()
            bmesh.ops.create_uvsphere(capsule, u_segments=10, v_segments=8, radius=0.085)
            bmesh.ops.scale(capsule, vec=(1, 1, 3.0), verts=capsule.verts)
            bmesh.ops.translate(capsule, vec=tip - Vector((lean * 0.08, 0, 0.42)), verts=capsule.verts)
            parts.append(common.finish(common.mesh_object("Cattail", capsule, [head_mat]), sharp_degrees=180.0))
    return common.join(parts, "Reeds")


def render(obj_builder, size, pitch, name, out, fit, wash=0.0, glb=None):
    common.reset()
    obj = obj_builder()
    if glb:
        common.export(ART / "pond" / f"{glb}.glb", animations=False)
    stage.configure(*size)
    stage.ray_traced()
    moonlit()
    cam = stage.ortho_camera(pitch)
    fit(cam, obj)
    set_wet(wash)
    path = Path(out) / f"{name}.png"
    stage.render_to(path)
    return name, path


def centred(margin):
    return lambda cam, obj: fit_centre(cam, mesh_points(obj), margin)


def bottom_centre(cam, obj):
    stage.fit_bottom_centre(cam, obj)


def lily(yaw, with_bloom):
    def build():
        pad = lily_pad()
        parts = [pad, bloom()] if with_bloom else [pad]
        joined = common.join(parts, "Lily") if with_bloom else pad
        joined.rotation_euler = (0, 0, math.radians(yaw))
        return joined

    return build


def lily_fit(cam, obj):
    reach = [Vector((math.cos(a) * 1.02, math.sin(a) * 1.02, z)) for a in (2 * math.pi * k / 32 for k in range(32)) for z in (0.0, 0.35)]
    fit_centre(cam, reach, 0.02)


def main():
    preview = common.args()
    frames = []
    with tempfile.TemporaryDirectory() as tmp:
        frames.append(render(can, CAN_FRAME, CAN_PITCH, "can", tmp, centred(CAN_MARGIN), CAN_WASH, glb="can"))
        for index, yaw in enumerate(LILY_YAWS):
            frames.append(render(lily(yaw, False), LILY_FRAME, LILY_PITCH, f"lily-{index}", tmp, lily_fit))
        frames.append(render(lily(LILY_YAWS[1], True), LILY_FRAME, LILY_PITCH, "lily-bloom", tmp, lily_fit, glb="lily"))
        frames.append(render(reeds, REED_FRAME, REED_PITCH, "reeds", tmp, bottom_centre, glb="reeds"))
        atlas.pack(frames, "pond", out_dir=Path(preview[0]) if preview else atlas.SPRITES)


main()
