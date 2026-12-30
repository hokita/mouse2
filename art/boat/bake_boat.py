import json
import math
import sys
import tempfile
from pathlib import Path

ART = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ART))

import bmesh
import bpy
import common
from bpy_extras.object_utils import world_to_camera_view
from mathutils import Vector
from sprites import atlas, stage
from sprites.night import moonlit
from sprites.nodes import map_range, position, ramp, set_wet, shade, waterline
from sprites.shapes import sphere, tube

DETAIL = 3
BOAT_DISPLAY = (140, 84)
ROD_TIP_DISPLAY = (56, -36)
BOAT_UNIT_PX = 28
BOAT_PITCH = 6.0
BOBBER_DISPLAY = (26, 36)
BOBBER_UNIT_PX = 11
HOOK_DISPLAY = (18, 26)
HOOK_UNIT_PX = 10
HOOK_SCALE = 1.2
HOOK_DROP = -0.3

HULL = 0x1F2548
GUNWALE = 0x9D7BFF
JACKET = 0x1A1E3A
CAP = 0x5B4A9C
ROD = 0x39415C
CORK = 0x7A5C44
STEEL = 0xD7E0F5
LANTERN = 0xFFC46B
POND_RIM = 0x08283C
BOBBER_RED = 0xE8484F
BOBBER_BELLY = 0xF3EAD9
BAIT = 0xFF5F7E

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


def boat_camera():
    width, height = (d * DETAIL for d in BOAT_DISPLAY)
    stage.configure(width, height, samples=64)
    cam = stage.ortho_camera(BOAT_PITCH)
    cam.data.ortho_scale = BOAT_DISPLAY[0] / BOAT_UNIT_PX
    bpy.context.view_layer.update()
    return cam


def rod_tip_world(cam):
    right = cam.matrix_world.to_3x3() @ Vector((1, 0, 0))
    up = cam.matrix_world.to_3x3() @ Vector((0, 1, 0))
    dx, dy = ROD_TIP_DISPLAY
    return right * (dx / BOAT_UNIT_PX) - up * (dy / BOAT_UNIT_PX)


def plank_material():
    mat = bpy.data.materials.new("Hull")
    mat.use_nodes = True
    tree = mat.node_tree
    bsdf = tree.nodes["Principled BSDF"]
    bsdf.inputs["Roughness"].default_value = 0.6
    seam = common.srgb(shade(HULL, -0.45))
    plank = common.srgb(HULL)
    lit = common.srgb(shade(HULL, 0.12))
    tone = ramp(tree, map_range(tree, position(tree)["Z"], -1.25, -0.3), (
        (0.0, plank), (0.3, plank), (0.31, seam), (0.33, plank),
        (0.6, plank), (0.61, seam), (0.63, lit), (1.0, lit),
    ), "CONSTANT")
    tree.links.new(tone, bsdf.inputs["Base Color"])
    return mat


def hull_point(x, w, d, top, u, v):
    return (x, w * u, top - d * v)


def hull(mats):
    bm = bmesh.new()
    sections = [[hull_point(x, w, d, top, u, v) for u, v in U_SHAPE] for x, w, d, top in HULL_SECTIONS]
    common.loft(bm, sections, closed=False, cap_start=True, cap_end=False)
    obj = common.mesh_object("Hull", bm, [mats["hull"]])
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
    return [body, head, cap, pom], neck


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
        "lantern": common.material("Lantern", LANTERN, 0.3, emission=LANTERN, strength=1.6),
    }


def boat(pose, out_dir, export=False):
    common.reset()
    cam = boat_camera()
    tip = rod_tip_world(cam)
    mats = boat_materials()
    parts = hull(mats) + lantern(mats) + angler(pose, tip, mats)
    common.join(parts, "Boat")
    if export:
        bpy.data.objects.remove(cam)
        common.export(ART / "boat/boat.glb", animations=False)
        cam = boat_camera()
    moonlit()
    path = Path(out_dir) / f"boat-{pose}.png"
    stage.render_to(path)
    projected = world_to_camera_view(bpy.context.scene, cam, tip)
    width, height = bpy.context.scene.render.resolution_x, bpy.context.scene.render.resolution_y
    rod_tip = {"x": round(projected.x * width, 2), "y": round((1 - projected.y) * height, 2)}
    return (path.stem, path), rod_tip


def centred_camera(display, unit_px, pitch=0.0):
    width, height = (d * DETAIL for d in display)
    stage.configure(width, height, samples=64)
    cam = stage.ortho_camera(pitch)
    cam.data.ortho_scale = stage.ortho_for(display[0] / unit_px, display[1] / unit_px, width / height)
    bpy.context.view_layer.update()
    return cam


def bobber_material():
    mat = bpy.data.materials.new("Bobber")
    mat.use_nodes = True
    tree = mat.node_tree
    bsdf = tree.nodes["Principled BSDF"]
    bsdf.inputs["Roughness"].default_value = 0.25
    bsdf.inputs["Coat Weight"].default_value = 0.8
    seam = common.srgb(shade(BOBBER_RED, -0.5))
    tone = ramp(tree, map_range(tree, position(tree)["Z"], -1.4, 0.8), (
        (0.0, common.srgb(BOBBER_BELLY)), (0.5, common.srgb(BOBBER_BELLY)), (0.51, seam), (0.535, common.srgb(BOBBER_RED)), (1.0, common.srgb(BOBBER_RED)),
    ), "CONSTANT")
    tree.links.new(waterline(tree, tone, (-0.7, -1.3), POND_RIM), bsdf.inputs["Base Color"])
    return mat


def bobber_parts():
    centre = Vector((0.0, 0.0, -3 / BOBBER_UNIT_PX))
    ring_centre = Vector((0.0, 0.0, 14.5 / BOBBER_UNIT_PX))
    ball = sphere("Ball", centre, 1.0, bobber_material(), (1, 1, 1), 20, 14)
    stem_mat = common.material("Stem", ROD, 0.4)
    stem = tube("Stem", [centre + Vector((0, 0, 0.9)), ring_centre - Vector((0, 0, 0.2))], [0.12, 0.1], stem_mat, segments=8)
    ring_points = [ring_centre + Vector((math.sin(a) * 0.22, 0.0, math.cos(a) * 0.22)) for a in (2 * math.pi * k / 16 for k in range(17))]
    ring = tube("Ring", ring_points, [0.06] * len(ring_points), common.material("Eye", STEEL, 0.25, metallic=0.9), segments=6)
    return common.join([ball, stem, ring], "Bobber")


def bobber(name, tilt_deg, out_dir, export=False):
    common.reset()
    obj = bobber_parts()
    if export:
        common.export(ART / "boat/bobber.glb", animations=False)
    obj.rotation_euler = (math.radians(tilt_deg), 0, 0)
    centred_camera(BOBBER_DISPLAY, BOBBER_UNIT_PX, pitch=8.0)
    moonlit()
    set_wet(0.35)
    path = Path(out_dir) / f"{name}.png"
    stage.render_to(path)
    return path.stem, path


def hook_parts():
    steel = common.material("Steel", STEEL, 0.2, metallic=0.95)
    unit = 1 / HOOK_UNIT_PX
    eye_c = Vector((2 * unit, 0, 10 * unit))
    eye = [eye_c + Vector((math.sin(a) * 2 * unit, 0, math.cos(a) * 2 * unit)) for a in (2 * math.pi * k / 14 for k in range(15))]
    shank = [Vector((2 * unit, 0, 8 * unit)), Vector((2 * unit, 0, 1 * unit))]
    bend_c = Vector((-2.5 * unit, 0, 1 * unit))
    bend = [bend_c + Vector((math.cos(a) * 4.5 * unit, 0, -math.sin(a) * 4.5 * unit)) for a in (math.pi * k / 10 for k in range(11))]
    point = [bend[-1], Vector((-6.4 * unit, 0, 4.5 * unit))]
    parts = [
        tube("Eye", eye, [0.85 * unit] * len(eye), steel, segments=6),
        tube("Shank", shank + bend[1:] + point[1:], [0.9 * unit] * (len(shank) + len(bend) - 1) + [0.25 * unit], steel, segments=6),
    ]
    worm_mat = worm_material()
    worm = [Vector((-6.5 * unit + 1.4 * unit * math.sin(t * 5.0), -1.0 * unit, -4.0 * unit + 4.6 * unit * t + 1.6 * unit * math.cos(t * 6.0))) for t in (k / 18 for k in range(19))]
    worm = [p + Vector((4.4 * unit * (i / 18), 0, 0)) for i, p in enumerate(worm)]
    parts.append(tube("Worm", worm, [2.1 * unit * math.sin(math.pi * (0.12 + 0.76 * i / 18)) for i in range(19)], worm_mat, segments=8))
    joined = common.join(parts, "Hook")
    joined.scale = (HOOK_SCALE,) * 3
    joined.location.z = HOOK_DROP
    return joined


def worm_material():
    mat = bpy.data.materials.new("Worm")
    mat.use_nodes = True
    tree = mat.node_tree
    bsdf = tree.nodes["Principled BSDF"]
    bsdf.inputs["Roughness"].default_value = 0.35
    bsdf.inputs["Subsurface Weight"].default_value = 0.4
    bsdf.inputs["Emission Color"].default_value = common.srgb(BAIT)
    bsdf.inputs["Emission Strength"].default_value = 0.35
    rings = tree.nodes.new("ShaderNodeTexWave")
    rings.inputs["Scale"].default_value = 14.0
    tree.links.new(tree.nodes.new("ShaderNodeNewGeometry").outputs["Position"], rings.inputs["Vector"])
    tone = ramp(tree, rings.outputs["Fac"], ((0.0, common.srgb(shade(BAIT, -0.3))), (1.0, common.srgb(BAIT))))
    tree.links.new(tone, bsdf.inputs["Base Color"])
    return mat


def hook(out_dir):
    common.reset()
    hook_parts()
    common.export(ART / "boat/hook.glb", animations=False)
    centred_camera(HOOK_DISPLAY, HOOK_UNIT_PX)
    moonlit()
    path = Path(out_dir) / "hook.png"
    stage.render_to(path)
    return path.stem, path


def main():
    frames = []
    rod_tips = {}
    with tempfile.TemporaryDirectory() as tmp:
        for pose in POSES:
            frame, rod_tip = boat(pose, tmp, export=pose == "idle")
            frames.append(frame)
            rod_tips[frame[0]] = rod_tip
        frames.append(bobber("bobber", 0.0, tmp, export=True))
        frames.append(bobber("bobber-dip", 24.0, tmp))
        frames.append(hook(tmp))
        atlas.pack(frames, "reel")
    sheet = atlas.SPRITES / "reel.json"
    document = json.loads(sheet.read_text())
    for name, tip in rod_tips.items():
        document["frames"][name]["rodTip"] = tip
    sheet.write_text(json.dumps(document, indent=1) + "\n")


main()
