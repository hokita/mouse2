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

LOOKS = {
    "cyan": 0x45E0FF,
    "mint": 0x5EF2A8,
    "violet": 0x9D7BFF,
    "rose": 0xFF5F7E,
    "amber": 0xFFB347,
    "gold": 0xFFD166,
}
GOLD = "gold"
WATERS = ("wet", "dry")
FLICK_DEGREES = (-24.0, -8.0, 8.0, 24.0)
FRAME_SIZE = (228, 156)
ICON_FRAME = "mint-dry-1"
POND_RIM = 0x08283C
INK = 0x11142B
YAW_DEGREES = -16.0
PITCH_DEGREES = 8.0
BODY_SEGMENTS = 18
WET_WASH = 0.8
GOLD_GLOW = 0.22
WATERLINE = (-0.2, -0.68)

BODY = (
    (1.05, 0.05, 0.04, -0.03),
    (1.01, 0.19, 0.15, -0.01),
    (0.93, 0.33, 0.25, 0.01),
    (0.80, 0.46, 0.33, 0.03),
    (0.62, 0.56, 0.39, 0.03),
    (0.40, 0.61, 0.41, 0.02),
    (0.15, 0.59, 0.39, 0.00),
    (-0.10, 0.49, 0.32, 0.00),
    (-0.32, 0.33, 0.21, 0.00),
    (-0.50, 0.18, 0.11, 0.00),
    (-0.64, 0.12, 0.07, 0.00),
)


def body_at(x):
    for (x0, *a), (x1, *b) in zip(BODY, BODY[1:]):
        if x1 <= x <= x0:
            t = (x0 - x) / (x0 - x1)
            return [p + (q - p) * t for p, q in zip(a, b)]
    raise ValueError(f"x {x} is off the body")


def surface(x, angle_deg, side=-1.0, lift=1.0):
    rz, ry, zc = body_at(x)
    a = math.radians(angle_deg)
    return Vector((x, side * ry * math.sin(a) * lift, zc + rz * math.cos(a) * lift))


def shaded(name, colour_graph, roughness, metallic=0.0, coat=0.0, glow=None):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    tree = mat.node_tree
    bsdf = tree.nodes["Principled BSDF"]
    if glow is not None:
        bsdf.inputs["Emission Color"].default_value = common.srgb(glow)
        bsdf.inputs["Emission Strength"].default_value = GOLD_GLOW
    bsdf.inputs["Roughness"].default_value = roughness
    bsdf.inputs["Metallic"].default_value = metallic
    bsdf.inputs["Coat Weight"].default_value = coat
    tree.links.new(waterline(tree, colour_graph(tree), WATERLINE, POND_RIM), bsdf.inputs["Base Color"])
    return mat


def body_material(color, gold):
    def graph(tree):
        xyz = position(tree)
        height = map_range(tree, xyz["Z"], -0.62, 0.62)
        tone = ramp(tree, height, (
            (0.0, common.srgb(shade(color, 0.38))),
            (0.3, common.srgb(shade(color, 0.12))),
            (0.6, common.srgb(color)),
            (1.0, common.srgb(shade(color, -0.38))),
        ))
        along = map_range(tree, xyz["X"], -0.6, 1.0)
        band = (0.58, 0.58, 0.58, 1.0)
        clear = (1.0, 1.0, 1.0, 1.0)
        bands = ramp(tree, along, (
            (0.22, clear), (0.27, band), (0.31, clear),
            (0.43, clear), (0.48, band), (0.52, clear),
        ))
        return mix_rgb(tree, 0.0 if gold else 0.5, tone, bands, "MULTIPLY")

    return shaded(f"Body-{color:06x}", graph, 0.3 if gold else 0.42, 0.3 if gold else 0.0, 0.35, color if gold else None)


def fin_material(color, gold):
    def graph(tree):
        rays = tree.nodes.new("ShaderNodeTexWave")
        rays.wave_type = "RINGS"
        rays.inputs["Scale"].default_value = 2.6
        rays.inputs["Distortion"].default_value = 0.0
        tree.links.new(tree.nodes.new("ShaderNodeNewGeometry").outputs["Position"], rays.inputs["Vector"])
        return ramp(tree, rays.outputs["Fac"], (
            (0.0, common.srgb(shade(color, -0.2))),
            (1.0, common.srgb(shade(color, 0.12 if gold else 0.02))),
        ))

    return shaded(f"Fin-{color:06x}", graph, 0.4, 0.25 if gold else 0.0, glow=color if gold else None)


def flat_material(name, color, roughness, emission=0.0):
    return common.material(name, color, roughness, emission=color if emission else None, strength=emission)


def smooth_outline(points, samples=5):
    out = []
    count = len(points)
    for i in range(count):
        p0, p1, p2, p3 = (Vector(points[(i + k) % count]) for k in (-1, 0, 1, 2))
        for s in range(samples):
            t = s / samples
            out.append(0.5 * ((2 * p1) + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (-p0 + 3 * p1 - 3 * p2 + p3) * t ** 3))
    return out


def fin(name, outline, mat, thickness, matrix=Matrix.Identity(4)):
    bm = bmesh.new()
    verts = [bm.verts.new(matrix @ Vector((p.x, 0.0, p.y))) for p in smooth_outline(outline)]
    bm.faces.new(verts)
    obj = common.mesh_object(name, bm, [mat])
    solid = obj.modifiers.new("Solidify", "SOLIDIFY")
    solid.thickness = thickness
    solid.offset = 0.0
    common.bevel(obj, thickness * 0.45, segments=2, angle=30.0)
    return common.finish(obj, sharp_degrees=80.0)


def body(mat):
    bm = bmesh.new()
    sections = []
    for x, rz, ry, zc in BODY:
        sections.append([(x, -ry * math.sin(2 * math.pi * i / BODY_SEGMENTS), zc + rz * math.cos(2 * math.pi * i / BODY_SEGMENTS)) for i in range(BODY_SEGMENTS)])
    common.loft(bm, sections)
    obj = common.mesh_object("Body", bm, [mat])
    obj.modifiers.new("Subdivision", "SUBSURF").levels = 1
    return common.finish(obj, sharp_degrees=180.0)


def tube(name, points, radius, mat, segments=6):
    bm = bmesh.new()
    sections = []
    for i, p in enumerate(points):
        ahead = points[min(i + 1, len(points) - 1)] - points[max(i - 1, 0)]
        ahead.normalize()
        side = ahead.cross(Vector((0, 1, 0)))
        if side.length < 1e-4:
            side = ahead.cross(Vector((1, 0, 0)))
        side.normalize()
        up = ahead.cross(side)
        taper = math.sin(math.pi * (0.15 + 0.7 * i / (len(points) - 1)))
        sections.append([p + (side * math.cos(a) + up * math.sin(a)) * radius * taper for a in (2 * math.pi * k / segments for k in range(segments))])
    common.loft(bm, sections)
    return common.finish(common.mesh_object(name, bm, [mat]), sharp_degrees=180.0)


def sphere(name, centre, radius, mat, scale=(1, 1, 1), segments=12, rings=8):
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=segments, v_segments=rings, radius=radius)
    bmesh.ops.scale(bm, vec=scale, verts=bm.verts)
    bmesh.ops.translate(bm, vec=centre, verts=bm.verts)
    return common.finish(common.mesh_object(name, bm, [mat]), sharp_degrees=180.0)


def star(name, centre, size, mat):
    bm = bmesh.new()
    points = []
    for k in range(8):
        a = math.pi * k / 4
        r = size if k % 2 == 0 else size * 0.22
        points.append(bm.verts.new(centre + Vector((math.cos(a) * r, 0.0, math.sin(a) * r))))
    bm.faces.new(points)
    return common.mesh_object(name, bm, [mat])


def eyes(side, mats):
    white = surface(0.74, 62, side, lift=0.86)
    pupil = surface(0.77, 62, side, lift=1.1)
    glint = surface(0.8, 54, side, lift=1.2)
    return [
        sphere("EyeWhite", white, 0.165, mats["eye"], (1, 0.55, 1)),
        sphere("Pupil", pupil, 0.095, mats["pupil"], (1, 0.5, 1)),
        sphere("Glint", glint, 0.032, mats["glint"], (1, 0.6, 1), 8, 6),
    ]


def details(side, mats):
    gill = [surface(0.54 - 0.11 * math.sin(math.radians(a)), a, side, lift=1.01) for a in range(62, 140, 8)]
    mouth = [surface(0.985 - 0.035 * math.sin(math.radians(a)), a, side, lift=1.04) for a in range(120, 172, 6)]
    return [tube("Gill", gill, 0.016, mats["ink"]), tube("Mouth", mouth, 0.022, mats["ink"])]


def pectoral(side, mat):
    outline = [(0.0, 0.0), (-0.12, 0.08), (-0.34, 0.05), (-0.36, -0.08), (-0.14, -0.1)]
    base = surface(0.5, 118, side, lift=0.96)
    matrix = Matrix.Translation(base) @ Matrix.Rotation(math.radians(-22 * side), 4, "Z") @ Matrix.Rotation(math.radians(-18), 4, "Y")
    return fin("Pectoral", outline, mat, 0.03, matrix)


def fish(look):
    color = LOOKS[look]
    gold = look == GOLD
    reach = 1.3 if gold else 1.0
    mats = {
        "body": body_material(color, gold),
        "fin": fin_material(color, gold),
        "eye": flat_material("EyeWhite", 0xF4F7FF, 0.2),
        "pupil": flat_material("Pupil", INK, 0.15),
        "glint": flat_material("Glint", 0xFFFFFF, 0.3, emission=3.0),
        "ink": flat_material("Ink", shade(color, -0.6), 0.5),
    }
    tail = [(-0.56, 0.12), (-0.86, 0.36 * reach), (-0.86 - 0.3 * reach, 0.62 * reach), (-1.1, 0.24), (-0.98, 0.0), (-1.1, -0.24), (-0.86 - 0.3 * reach, -0.58 * reach), (-0.86, -0.34 * reach), (-0.56, -0.12)]
    dorsal = [(0.52, 0.5), (0.34, 0.5 + 0.3 * reach), (0.04, 0.5 + 0.42 * reach), (-0.2, 0.3 + 0.38 * reach), (-0.32, 0.26), (0.1, 0.42)]
    pelvic = [(0.32, -0.44), (0.16, -0.44 - 0.32 * reach), (-0.06, -0.44 - 0.36 * reach), (0.0, -0.4)]
    parts = [body(mats["body"])]
    parts += [fin("Tail", tail, mats["fin"], 0.035), fin("Dorsal", dorsal, mats["fin"], 0.03), fin("Pelvic", pelvic, mats["fin"], 0.03)]
    for side in (-1.0, 1.0):
        parts += eyes(side, mats) + details(side, mats) + [pectoral(side, mats["fin"])]
    if gold:
        for x, angle, size in ((0.22, 40, 0.09), (0.0, 120, 0.07), (0.5, 20, 0.06)):
            parts.append(star("Sparkle", surface(x, angle, -1.0, lift=1.06), size, mats["glint"]))
    return common.join(parts, f"Fish-{look}")


def rig(mesh):
    arm = bpy.data.armatures.new("FishRig")
    rig_obj = bpy.data.objects.new("FishRig", arm)
    bpy.context.collection.objects.link(rig_obj)
    common.activate(rig_obj)
    bpy.ops.object.mode_set(mode="EDIT")
    for name, head, tail, parent in (
        ("Body", (0.9, 0, 0), (-0.1, 0, 0), None),
        ("Tail", (-0.1, 0, 0), (-0.58, 0, 0), "Body"),
        ("Fin", (-0.58, 0, 0), (-1.1, 0, 0), "Tail"),
    ):
        bone = arm.edit_bones.new(name)
        bone.head, bone.tail = head, tail
        bone.roll = 0.0
        if parent:
            bone.parent = arm.edit_bones[parent]
            bone.use_connect = True
    bpy.ops.object.mode_set(mode="OBJECT")
    groups = {name: mesh.vertex_groups.new(name=name) for name in ("Body", "Tail", "Fin")}
    for v in mesh.data.vertices:
        x = v.co.x
        fin_w = min(max((-0.5 - x) / 0.16, 0.0), 1.0)
        tail_w = min(max((0.0 - x) / 0.4, 0.0), 1.0) * (1 - fin_w)
        for name, weight in (("Fin", fin_w), ("Tail", tail_w), ("Body", 1 - fin_w - tail_w)):
            if weight > 0:
                groups[name].add([v.index], weight, "REPLACE")
    mesh.parent = rig_obj
    mesh.modifiers.new("Armature", "ARMATURE").object = rig_obj
    return rig_obj


def flick_clip(rig_obj):
    rig_obj.animation_data_create()
    action = bpy.data.actions.new("Flick")
    rig_obj.animation_data.action = action
    for frame, degrees in enumerate(FLICK_DEGREES, start=1):
        pose(rig_obj, degrees)
        for name in ("Tail", "Fin"):
            rig_obj.pose.bones[name].keyframe_insert("rotation_euler", frame=frame)
    action.use_fake_user = True
    track = rig_obj.animation_data.nla_tracks.new()
    track.name = action.name
    track.strips.new(action.name, 1, action)
    rig_obj.animation_data.action = None


def pose(rig_obj, degrees):
    for name, share in (("Tail", 0.55), ("Fin", 0.45)):
        bone = rig_obj.pose.bones[name]
        bone.rotation_mode = "XYZ"
        bone.rotation_euler = (0.0, 0.0, math.radians(degrees * share))


def flick(index):
    bpy.context.scene.frame_set(index + 1)


def build(look):
    common.reset()
    mesh = fish(look)
    rig_obj = rig(mesh)
    flick_clip(rig_obj)
    return mesh, rig_obj


def framing():
    mesh, rig_obj = build(GOLD)
    stage.configure(*FRAME_SIZE)
    rig_obj.rotation_euler = (0, 0, math.radians(YAW_DEGREES))
    cam = stage.ortho_camera(PITCH_DEGREES)
    points = []
    for index in range(len(FLICK_DEGREES)):
        flick(index)
        points += mesh_points(mesh)
    fit_centre(cam, points)
    return cam.data.ortho_scale, cam.data.shift_x, cam.data.shift_y


def stage_look(look, camera_fit):
    mesh, rig_obj = build(look)
    if look == GOLD:
        common.export(ART / "fish/fish.glb")
    stage.configure(*FRAME_SIZE, samples=48)
    moonlit()
    rig_obj.rotation_euler = (0, 0, math.radians(YAW_DEGREES))
    cam = stage.ortho_camera(PITCH_DEGREES)
    cam.data.ortho_scale, cam.data.shift_x, cam.data.shift_y = camera_fit
    return rig_obj


def main():
    camera_fit = framing()
    frames = []
    with tempfile.TemporaryDirectory() as tmp:
        for look in LOOKS:
            rig_obj = stage_look(look, camera_fit)
            for water in WATERS:
                set_wet(WET_WASH if water == "wet" else 0.0)
                for index in range(len(FLICK_DEGREES)):
                    flick(index)
                    path = Path(tmp) / f"{look}-{water}-{index}.png"
                    stage.render_to(path)
                    frames.append((path.stem, path))
        atlas.pack(frames, "fish")
        atlas.write_webp(atlas.load_rgba(dict(frames)[ICON_FRAME]), atlas.SPRITES / "fish-icon.webp")


main()
