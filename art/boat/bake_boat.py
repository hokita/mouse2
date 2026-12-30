import json
import math
import sys
import tempfile
from pathlib import Path

ART = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ART))

import bpy
import common
from bpy_extras.object_utils import world_to_camera_view
from mathutils import Vector
from sprites import atlas, stage
from sprites.night import moonlit
from sprites.nodes import map_range, position, ramp, set_wet, shade, waterline
from sprites.shapes import sphere, tube

sys.path.insert(0, str(ART / "boat"))

import boat_model
from boat_model import ROD, STEEL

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

POND_RIM = 0x08283C
BOBBER_RED = 0xE8484F
BOBBER_BELLY = 0xF3EAD9
BAIT = 0xFF5F7E
LANTERN_WATTS = 380.0
LANTERN_GLOW_AT = (-1.8, -0.12, 0.5)


def boat_camera():
    width, height = (d * DETAIL for d in BOAT_DISPLAY)
    stage.configure(width, height)
    stage.ray_traced()
    cam = stage.ortho_camera(BOAT_PITCH)
    cam.data.ortho_scale = BOAT_DISPLAY[0] / BOAT_UNIT_PX
    bpy.context.view_layer.update()
    return cam


def rod_tip_world(cam):
    right = cam.matrix_world.to_3x3() @ Vector((1, 0, 0))
    up = cam.matrix_world.to_3x3() @ Vector((0, 1, 0))
    dx, dy = ROD_TIP_DISPLAY
    return right * (dx / BOAT_UNIT_PX) - up * (dy / BOAT_UNIT_PX)


def boat(pose, out_dir, export=False):
    common.reset()
    cam = boat_camera()
    tip = rod_tip_world(cam)
    mats = boat_model.boat_materials()
    parts = boat_model.hull(mats) + boat_model.lantern(mats) + boat_model.angler(pose, tip, mats)
    common.join(parts, "Boat")
    if export:
        bpy.data.objects.remove(cam)
        common.export(ART / "boat/boat.glb", animations=False)
        cam = boat_camera()
    moonlit()
    lantern_glow()
    path = Path(out_dir) / f"boat-{pose}.png"
    stage.render_to(path)
    projected = world_to_camera_view(bpy.context.scene, cam, tip)
    width, height = bpy.context.scene.render.resolution_x, bpy.context.scene.render.resolution_y
    rod_tip = {"x": round(projected.x * width, 2), "y": round((1 - projected.y) * height, 2)}
    return (path.stem, path), rod_tip


def lantern_glow():
    data = bpy.data.lights.new("LanternGlow", "POINT")
    data.energy = LANTERN_WATTS
    data.color = common.srgb(boat_model.LANTERN)[:3]
    data.shadow_soft_size = 0.06
    glow = bpy.data.objects.new("LanternGlow", data)
    glow.location = LANTERN_GLOW_AT
    bpy.context.collection.objects.link(glow)


def centred_camera(display, unit_px, pitch=0.0):
    width, height = (d * DETAIL for d in display)
    stage.configure(width, height)
    stage.ray_traced()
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
    preview = common.args()
    out_dir = Path(preview[0]) if preview else atlas.SPRITES
    frames = []
    rod_tips = {}
    with tempfile.TemporaryDirectory() as tmp:
        for pose in boat_model.POSES:
            frame, rod_tip = boat(pose, tmp, export=pose == "idle")
            frames.append(frame)
            rod_tips[frame[0]] = rod_tip
        frames.append(bobber("bobber", 0.0, tmp, export=True))
        frames.append(bobber("bobber-dip", 24.0, tmp))
        frames.append(hook(tmp))
        atlas.pack(frames, "reel", out_dir=out_dir)
    sheet = out_dir / "reel.json"
    document = json.loads(sheet.read_text())
    for name, tip in rod_tips.items():
        document["frames"][name]["rodTip"] = tip
    sheet.write_text(json.dumps(document, indent=1) + "\n")


main()
