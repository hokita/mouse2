import math

import bmesh
import bpy
import common
from mathutils import Vector
from sprites.nodes import map_range, mix_rgb, position, ramp, shade
from sprites.shapes import sphere, tube

HULL = 0x1F2548
GUNWALE = 0x9D7BFF
JACKET = 0x343C6E
CAP = 0x5B4A9C
ROD = 0x39415C
CORK = 0x7A5C44
STEEL = 0xD7E0F5
LANTERN = 0xFFC46B
SHEER = 0x3A4C8C
SCARF = 0xD8546E

HULL_SECTIONS = (
    (-2.2, 0.55, 0.8, -0.25),
    (-1.6, 0.75, 0.93, -0.29),
    (-0.6, 0.82, 0.96, -0.31),
    (0.6, 0.78, 0.93, -0.29),
    (1.5, 0.55, 0.8, -0.2),
    (2.0, 0.28, 0.64, -0.08),
    (2.3, 0.04, 0.46, 0.04),
)
U_SHAPE = ((-1.0, 0.0), (-0.97, 0.32), (-0.82, 0.66), (-0.5, 0.9), (0.0, 1.0), (0.5, 0.9), (0.82, 0.66), (0.97, 0.32), (1.0, 0.0))

HIPS = Vector((-0.5, 0.0, -0.62))
SPINE_LENGTH = 0.9
SHOULDER_DROP = 0.12
SHOULDER_SPREAD = 0.28
UPPER_ARM = 0.42
FOREARM = 0.42
POSES = {
    "idle": {"lean": 6.0, "hand": Vector((-0.08, -0.18, 0.04)), "bend": 0.16},
    "cast": {"lean": -8.0, "hand": Vector((-0.26, -0.18, 0.52)), "bend": 0.04},
    "reel": {"lean": -16.0, "hand": Vector((-0.34, -0.18, 0.12)), "bend": 0.42},
}


def plank_material():
    mat = bpy.data.materials.new("Hull")
    mat.use_nodes = True
    tree = mat.node_tree
    bsdf = tree.nodes["Principled BSDF"]
    bsdf.inputs["Roughness"].default_value = 0.6
    seam = common.srgb(shade(HULL, -0.5))
    plank = common.srgb(HULL)
    lit = common.srgb(shade(HULL, 0.1))
    sheer = common.srgb(SHEER)
    tone = ramp(tree, map_range(tree, position(tree)["Z"], -1.25, -0.3), (
        (0.0, plank), (0.22, seam), (0.24, lit), (0.44, seam), (0.46, plank),
        (0.64, seam), (0.66, lit), (0.82, seam), (0.84, sheer), (1.0, sheer),
    ), "CONSTANT")
    tree.links.new(mix_rgb(tree, facing_inboard(tree), tone, common.srgb(shade(HULL, -0.2))), bsdf.inputs["Base Color"])
    return mat


def facing_inboard(tree):
    geometry = tree.nodes.new("ShaderNodeNewGeometry")
    normal = tree.nodes.new("ShaderNodeSeparateXYZ")
    where = tree.nodes.new("ShaderNodeSeparateXYZ")
    tree.links.new(geometry.outputs["Normal"], normal.inputs[0])
    tree.links.new(geometry.outputs["Position"], where.inputs[0])
    across = tree.nodes.new("ShaderNodeMath")
    across.operation = "MULTIPLY"
    tree.links.new(normal.outputs["Y"], across.inputs[0])
    tree.links.new(where.outputs["Y"], across.inputs[1])
    inboard = tree.nodes.new("ShaderNodeMath")
    inboard.operation = "LESS_THAN"
    tree.links.new(across.outputs[0], inboard.inputs[0])
    inboard.inputs[1].default_value = 0.0
    return inboard.outputs[0]


def hull_point(x, w, d, top, u, v):
    return (x, w * u, top - d * v)


def hull(mats):
    bm = bmesh.new()
    sections = [[hull_point(x, w, d, top, u, v) for u, v in U_SHAPE] for x, w, d, top in HULL_SECTIONS]
    common.loft(bm, sections, closed=False, cap_start=True, cap_end=False)
    obj = common.mesh_object("Hull", bm, [mats["hull"]])
    obj.modifiers.new("Subdivision", "SUBSURF").levels = 2
    solid = obj.modifiers.new("Solidify", "SOLIDIFY")
    solid.thickness = 0.06
    common.bevel(obj, 0.02, segments=2, angle=50.0)
    common.finish(obj, sharp_degrees=60.0)
    parts = [obj]
    for side in (-1.0, 1.0):
        rail = [Vector((x, side * w, top + 0.02)) for x, w, d, top in HULL_SECTIONS]
        parts.append(tube("Gunwale", rail, [0.05] * len(rail), mats["gunwale"], segments=8))
    seat = bmesh.new()
    bmesh.ops.create_cube(seat, size=1.0)
    bmesh.ops.scale(seat, vec=(0.42, 1.6, 0.07), verts=seat.verts)
    bmesh.ops.translate(seat, vec=(-0.5, 0.0, -0.69), verts=seat.verts)
    parts.append(common.mesh_object("Thwart", seat, [mats["hull"]]))
    return parts


def lantern(mats):
    post = [Vector((-2.02, 0.0, -0.3)), Vector((-2.02, 0.0, 0.18))]
    parts = [tube("Post", post, [0.03, 0.025], mats["rod"], segments=6)]
    parts.append(sphere("Glass", Vector((-2.02, 0.0, 0.3)), 0.09, mats["lantern"], (1, 1, 1.3), 10, 8))
    parts.append(sphere("Hood", Vector((-2.02, 0.0, 0.43)), 0.08, mats["rod"], (1, 1, 0.45), 10, 6))
    return parts


def spine_axis(lean_deg):
    lean = math.radians(lean_deg)
    return Vector((math.sin(lean), 0.0, math.cos(lean)))


def torso(lean_deg, mats):
    axis = spine_axis(lean_deg)
    profile = ((0.0, 0.3, 0.27), (0.25, 0.29, 0.26), (0.55, 0.34, 0.29), (0.8, 0.3, 0.27), (0.92, 0.14, 0.13), (1.0, 0.1, 0.1))
    side = Vector((0, 1, 0))
    forward = side.cross(axis)
    bm = bmesh.new()
    sections = []
    for t, rx, ry in profile:
        centre = HIPS + axis * (SPINE_LENGTH * t)
        sections.append([centre + forward * (rx * math.cos(a)) + side * (ry * math.sin(a)) for a in (2 * math.pi * k / 14 for k in range(14))])
    common.loft(bm, sections)
    body = common.mesh_object("Torso", bm, [mats["jacket"]])
    body.modifiers.new("Subdivision", "SUBSURF").levels = 1
    common.finish(body, sharp_degrees=180.0)
    neck = HIPS + axis * SPINE_LENGTH
    head_centre = neck + axis * 0.2
    head = sphere("Head", head_centre, 0.21, mats["jacket"], (1, 1, 1.08), 14, 10)
    cap = sphere("Cap", head_centre + axis * 0.06, 0.225, mats["cap"], (1.02, 1.02, 0.8), 14, 8)
    pom = sphere("Pom", head_centre + axis * 0.27, 0.075, mats["cap"], (1, 1, 1), 8, 6)
    return [body, head, cap, pom] + scarf(neck, axis, mats), neck


def scarf(neck, axis, mats):
    side = Vector((0, 1, 0))
    forward = side.cross(axis)
    collar = neck - axis * 0.03
    loop = [collar + forward * (0.15 * math.cos(a)) + side * (0.14 * math.sin(a)) for a in (2 * math.pi * k / 16 for k in range(17))]
    tail = [collar - forward * 0.13 - side * 0.06, collar - forward * 0.24 - axis * 0.12 - side * 0.08, collar - forward * 0.3 - axis * 0.3 - side * 0.05]
    return [
        tube("Scarf", loop, [0.055] * len(loop), mats["scarf"], segments=8),
        tube("ScarfTail", tail, [0.05, 0.045, 0.035], mats["scarf"], segments=6),
    ]


def elbow(shoulder, hand, pole):
    reach = hand - shoulder
    distance = min(reach.length, UPPER_ARM + FOREARM - 1e-3)
    direction = reach.normalized()
    cos_a = (UPPER_ARM ** 2 + distance ** 2 - FOREARM ** 2) / (2 * UPPER_ARM * distance)
    sin_a = math.sqrt(max(0.0, 1 - cos_a * cos_a))
    bent = (pole - direction * pole.dot(direction)).normalized()
    return shoulder + direction * (UPPER_ARM * cos_a) + bent * (UPPER_ARM * sin_a)


def arm(shoulder, hand, side, mats):
    joint = elbow(shoulder, hand, Vector((0.15, side * 0.6, -1.0)))
    sleeve = [shoulder, shoulder.lerp(joint, 0.5), joint, joint.lerp(hand, 0.5), hand]
    return [
        tube("Sleeve", sleeve, [0.1, 0.095, 0.085, 0.078, 0.07], mats["jacket"], segments=8),
        sphere("Hand", hand, 0.07, mats["jacket"], (1, 1, 1), 8, 6),
    ]


def bezier(a, control, b, count):
    return [a * (1 - t) ** 2 + control * 2 * (1 - t) * t + b * t * t for t in (i / (count - 1) for i in range(count))]


def rod(hand, tip, bend, mats):
    direction = (tip - hand).normalized()
    butt = hand - direction * 0.32
    lift = Vector((-direction.z, 0.0, direction.x)).normalized()
    control = butt.lerp(tip, 0.5) + lift * bend
    blank = bezier(butt, control, tip, 16)
    radii = [0.045 - 0.033 * (i / (len(blank) - 1)) for i in range(len(blank))]
    parts = [tube("Rod", blank, radii, mats["rod"], segments=6)]
    grip = [butt, hand + direction * 0.12]
    parts.append(tube("Grip", grip, [0.06, 0.055], mats["cork"], segments=8))
    reel_at = hand - direction * 0.08 - lift * 0.09
    parts.append(sphere("Reel", reel_at, 0.075, mats["steel"], (0.6, 1.0, 1.0), 10, 6))
    return parts


def angler(pose, tip, mats):
    settings = POSES[pose]
    body, neck = torso(settings["lean"], mats)
    axis = spine_axis(settings["lean"])
    shoulders = neck - axis * SHOULDER_DROP
    hand = settings["hand"]
    rod_dir = (tip - hand).normalized()
    near = arm(shoulders + Vector((0, -SHOULDER_SPREAD, 0)), hand, -1.0, mats)
    far = arm(shoulders + Vector((0, SHOULDER_SPREAD, 0)), hand - rod_dir * 0.2 + Vector((0, 0.08, 0)), 1.0, mats)
    return body + near + far + rod(hand, tip, settings["bend"], mats)


def boat_materials():
    return {
        "hull": plank_material(),
        "gunwale": common.material("Gunwale", GUNWALE, 0.35, emission=GUNWALE, strength=0.05),
        "jacket": common.material("Jacket", JACKET, 0.85),
        "cap": common.material("Cap", CAP, 0.9),
        "rod": common.material("Rod", ROD, 0.3, metallic=0.4),
        "cork": common.material("Cork", CORK, 0.8),
        "steel": common.material("Steel", STEEL, 0.25, metallic=0.9),
        "lantern": common.material("Lantern", LANTERN, 0.3, emission=LANTERN, strength=2.4),
        "scarf": common.material("Scarf", SCARF, 0.8),
    }

