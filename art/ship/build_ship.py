import math
import sys
from pathlib import Path

import bmesh
import bpy
from mathutils import Euler, Matrix

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

import common

FUSELAGE_KEYS = [
    (1.05, 0.004, 0.004, 0.004),
    (0.92, 0.055, 0.045, 0.03),
    (0.72, 0.11, 0.09, 0.05),
    (0.48, 0.155, 0.135, 0.07),
    (0.22, 0.185, 0.165, 0.085),
    (-0.05, 0.2, 0.17, 0.09),
    (-0.35, 0.195, 0.15, 0.09),
    (-0.62, 0.175, 0.12, 0.08),
    (-0.84, 0.15, 0.095, 0.07),
]
FUSELAGE_STATIONS = 22
PROFILE_STEPS = 14

WING_STATIONS = [
    (0.12, 0.36, -0.74, 0.06),
    (0.34, 0.1, -0.74, 0.05),
    (0.58, -0.2, -0.72, 0.036),
    (0.82, -0.46, -0.74, 0.024),
    (1.0, -0.62, -0.79, 0.016),
]
WING_UPPER = [0.0, 0.06, 0.25, 0.5, 0.72, 1.0]
WING_LOWER = [0.72, 0.4, 0.12]

NACELLE_X = 0.27
NACELLE_Z = -0.01
NACELLE = [(-0.16, 0.05), (-0.22, 0.078), (-0.45, 0.09), (-0.75, 0.086), (-0.92, 0.074)]
NOZZLE_Y = NACELLE[-1][0]


def palette():
    return {
        "paint": common.material("HullPaint", 0x2BC4E8, 0.32, 0.35),
        "white": common.material("HullWhite", 0xE6F1FF, 0.38, 0.1),
        "panel": common.material("Panel", 0x177C96, 0.5, 0.4),
        "metal": common.material("Gunmetal", 0x263252, 0.42, 0.7),
        "glass": common.material("Canopy", 0x6A4FE0, 0.06, 0.0, emission=0x9D7BFF, strength=0.5),
        "glow": common.material("EngineGlow", 0x8FF3FF, 0.4, 0.0, emission=0x8FF3FF, strength=10.0),
        "accent": common.material("Accent", 0x45E0FF, 0.4, 0.0, emission=0x45E0FF, strength=3.0),
        "nav": common.material("NavLight", 0xFFFFFF, 0.3, 0.0, emission=0xFFFFFF, strength=6.0),
        "flame": common.material("Flame", 0x45E0FF, 0.5, 0.0, emission=0x45E0FF, strength=4.0, alpha=0.65),
        "core": common.material("FlameCore", 0xCFFBFF, 0.5, 0.0, emission=0xCFFBFF, strength=8.0),
    }


def eased(keys, y):
    for (y0, *a), (y1, *b) in zip(keys, keys[1:]):
        if y1 <= y <= y0:
            t = (y0 - y) / (y0 - y1)
            s = 0.5 - 0.5 * math.cos(math.pi * t)
            return [p + (q - p) * s for p, q in zip(a, b)]
    return list(keys[-1][1:])


def fuselage(mats):
    order = ["paint", "white", "metal", "panel", "glow"]
    bm = bmesh.new()
    top_y, bottom_y = FUSELAGE_KEYS[0][0], FUSELAGE_KEYS[-1][0]
    sections = []
    for i in range(FUSELAGE_STATIONS):
        t = i / (FUSELAGE_STATIONS - 1)
        y = top_y + (bottom_y - top_y) * (1 - math.cos(math.pi * t * 0.5)) ** 0.85
        w, h_top, h_bottom = eased(FUSELAGE_KEYS, y)
        ring = []
        for k in range(PROFILE_STEPS + 1):
            theta = math.pi / 2 - math.pi * k / PROFILE_STEPS
            c, s = math.cos(theta), math.sin(theta)
            x = w * abs(c) ** 0.75
            z = (h_top if s > 0 else h_bottom) * (abs(s) ** 0.9) * (1 if s >= 0 else -1)
            ring.append((x, y, z))
        sections.append(ring)
    _, faces, caps = common.loft(bm, sections, closed=False)
    for face in faces:
        z = face.calc_center_median().z
        face.material_index = 0 if z > 0.035 else 1 if z > -0.005 else 2
    for face in caps:
        face.material_index = 2
    obj = common.mesh_object("Fuselage", bm, [mats[k] for k in order])
    common.mirror_x(obj)
    common.apply_modifiers(obj)

    bm = bmesh.new()
    bm.from_mesh(obj.data)
    spine = [
        f
        for f in bm.faces
        if f.material_index == 0 and -0.55 < f.calc_center_median().y < 0.2 and abs(f.calc_center_median().x) < 0.11
    ]
    groove = bmesh.ops.inset_region(bm, faces=spine, thickness=0.012, depth=-0.006)
    for face in groove["faces"]:
        face.material_index = 3
    tail = [f for f in bm.faces if abs(f.normal.y) > 0.9 and f.calc_center_median().y < -0.8]
    bmesh.ops.inset_region(bm, faces=tail, thickness=0.025, depth=0.04)
    for face in tail:
        face.material_index = 4
    bm.to_mesh(obj.data)
    bm.free()
    return common.finish(obj, 30.0)


def wing_section(x, le, te, t):
    chord = le - te
    upper = []
    for u in WING_UPPER:
        z = t * (1 - (2 * u - 1) ** 2) ** 0.6 if 0 < u < 1 else 0.0
        upper.append((x, le - chord * u, z + 0.01))
    lower = [(x, le - chord * u, -0.45 * t * (1 - (2 * u - 1) ** 2) ** 0.6 + 0.01) for u in WING_LOWER]
    return upper + lower


def wing(mats):
    order = ["paint", "white", "panel", "metal"]
    bm = bmesh.new()
    sections = [wing_section(*s) for s in WING_STATIONS]
    _, faces, caps = common.loft(bm, sections, closed=True)
    per_ring = len(sections[0])
    flaps = []
    for n, face in enumerate(faces):
        strip = n % per_ring
        station = n // per_ring
        if strip == 0:
            face.material_index = 1
        elif strip == 4 and 0 < station < 3:
            face.material_index = 2
            flaps.append(face)
        elif strip < len(WING_UPPER) - 1:
            face.material_index = 0
        else:
            face.material_index = 3
    for cap in caps:
        cap.material_index = 3
    rim = bmesh.ops.inset_region(bm, faces=flaps, thickness=0.01, depth=-0.004)
    for face in rim["faces"]:
        face.material_index = 3
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    obj = common.mesh_object("Wing", bm, [mats[k] for k in order])
    common.bevel(obj, 0.008, 2, 50.0)
    common.mirror_x(obj)
    return common.finish(obj)


def circle(y, r, segments=16, cx=NACELLE_X, cz=NACELLE_Z):
    return [(cx + r * math.cos(a), y, cz + r * math.sin(a)) for a in (math.tau * i / segments for i in range(segments))]


def nacelles(mats):
    order = ["metal", "glow", "paint"]
    bm = bmesh.new()
    _, faces, caps = common.loft(bm, [circle(y, r) for y, r in NACELLE], closed=True)
    for face in faces:
        face.material_index = 2 if face.calc_center_median().z > NACELLE_Z + 0.05 else 0
    intake, nozzle = caps
    intake.material_index = 0
    bmesh.ops.inset_region(bm, faces=[intake], thickness=0.018, depth=0.02)
    inner = bmesh.ops.inset_region(bm, faces=[nozzle], thickness=0.016, depth=0.03)
    nozzle.material_index = 1
    for face in inner["faces"]:
        face.material_index = 0
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    obj = common.mesh_object("Nacelle", bm, [mats[k] for k in order])
    common.bevel(obj, 0.006, 2, 40.0)
    common.mirror_x(obj)
    return common.finish(obj)


def fins(mats):
    bm = bmesh.new()
    profile = [(-0.5, 0.06), (-0.88, 0.06), (-0.95, 0.27), (-0.8, 0.27)]
    sections = [[(NACELLE_X + dx, y, z) for y, z in profile] for dx in (-0.011, 0.011)]
    _, faces, caps = common.loft(bm, sections, closed=True)
    for face in faces + caps:
        face.material_index = 0
    for face in faces:
        if face.calc_center_median().z > 0.26:
            face.material_index = 1
    bmesh.ops.rotate(
        bm,
        verts=bm.verts,
        cent=(NACELLE_X, 0, 0.06),
        matrix=Matrix.Rotation(math.radians(-16), 3, "Y"),
    )
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    obj = common.mesh_object("Fin", bm, [mats["paint"], mats["accent"]])
    common.bevel(obj, 0.005, 2, 40.0)
    common.mirror_x(obj)
    return common.finish(obj)


def merge_part(bm, build, matrix, index):
    tmp = bmesh.new()
    build(tmp)
    bmesh.ops.transform(tmp, matrix=matrix, verts=tmp.verts)
    for f in tmp.faces:
        f.material_index = index
    mesh = bpy.data.meshes.new("part")
    tmp.to_mesh(mesh)
    tmp.free()
    bm.from_mesh(mesh)
    bpy.data.meshes.remove(mesh)


def canopy(mats):
    bm = bmesh.new()
    glass = Matrix.Translation((0, 0.43, 0.115)) @ Matrix.Diagonal((0.085, 0.24, 0.08, 1))
    merge_part(bm, lambda b: bmesh.ops.create_uvsphere(b, u_segments=24, v_segments=12, radius=1.0), glass, 0)

    def frame(b):
        bmesh.ops.create_uvsphere(b, u_segments=24, v_segments=12, radius=1.0)
        bmesh.ops.delete(b, geom=[v for v in b.verts if v.co.z > 0.25], context="VERTS")

    rim = Matrix.Translation((0, 0.43, 0.115)) @ Matrix.Diagonal((0.1, 0.26, 0.085, 1))
    merge_part(bm, frame, rim, 1)
    obj = common.mesh_object("Canopy", bm, [mats["glass"], mats["white"]])
    for poly in obj.data.polygons:
        poly.use_smooth = True
    return obj


def details(mats):
    bm = bmesh.new()
    merge_part(
        bm,
        lambda b: bmesh.ops.create_cube(b, size=1.0),
        Matrix.Translation((0, -0.08, 0.168)) @ Matrix.Diagonal((0.018, 0.36, 0.012, 1)),
        0,
    )
    for side in (-1, 1):
        merge_part(
            bm,
            lambda b: bmesh.ops.create_icosphere(b, subdivisions=2, radius=0.024),
            Matrix.Translation((side * 0.985, -0.71, 0.012)),
            1,
        )
        merge_part(
            bm,
            lambda b: bmesh.ops.create_cone(b, cap_ends=True, segments=10, radius1=0.016, radius2=0.012, depth=0.2),
            Matrix.Translation((side * 0.17, 0.44, -0.02)) @ Matrix.Rotation(math.radians(-90), 4, "X"),
            2,
        )
    obj = common.mesh_object("Details", bm, [mats["accent"], mats["nav"], mats["metal"]])
    return common.finish(obj)


def flame(mats, side):
    bm = bmesh.new()
    for radius, depth, index in ((0.07, 0.46, 0), (0.038, 0.28, 1)):
        merge_part(
            bm,
            lambda b, r=radius, d=depth: bmesh.ops.create_cone(
                b, cap_ends=False, segments=16, radius1=r, radius2=0.0, depth=d
            ),
            Matrix.Translation((side * NACELLE_X, NOZZLE_Y - depth / 2 + 0.01, NACELLE_Z))
            @ Matrix.Rotation(math.radians(90), 4, "X"),
            index,
        )
    obj = common.mesh_object("FlameMeshL" if side < 0 else "FlameMeshR", bm, [mats["flame"], mats["core"]])
    for poly in obj.data.polygons:
        poly.use_smooth = True
    return obj


def rig():
    arm = bpy.data.armatures.new("ShipRig")
    obj = bpy.data.objects.new("ShipRig", arm)
    bpy.context.collection.objects.link(obj)
    common.activate(obj)
    bpy.ops.object.mode_set(mode="EDIT")
    root = arm.edit_bones.new("Root")
    root.head, root.tail = (0, 0, 0), (0, 0.3, 0)
    body = arm.edit_bones.new("Body")
    body.head, body.tail = (0, -0.2, 0), (0, 0.4, 0)
    body.parent = root
    for side, name in ((-1, "FlameL"), (1, "FlameR")):
        bone = arm.edit_bones.new(name)
        bone.head = (side * NACELLE_X, NOZZLE_Y, NACELLE_Z)
        bone.tail = (side * NACELLE_X, NOZZLE_Y - 0.4, NACELLE_Z)
        bone.parent = body
    bpy.ops.object.mode_set(mode="OBJECT")
    return obj


def key_pose(armature, frame, lift=0.0, pitch=0.0, roll=0.0, flame_scale=1.0):
    body = armature.pose.bones["Body"]
    body.rotation_mode = "XYZ"
    body.location = (0.0, 0.0, lift)
    body.rotation_euler = Euler((pitch, roll, 0.0))
    body.keyframe_insert("location", frame=frame)
    body.keyframe_insert("rotation_euler", frame=frame)
    for name in ("FlameL", "FlameR"):
        bone = armature.pose.bones[name]
        bone.scale = (1.0, flame_scale, 1.0)
        bone.keyframe_insert("scale", frame=frame)


def clips(armature):
    armature.animation_data_create()
    idle = bpy.data.actions.new("Idle")
    armature.animation_data.action = idle
    flicker = [1.0, 0.8, 1.08, 0.86, 1.02, 0.76, 1.1, 0.9]
    for n, frame in enumerate(range(0, 49, 6)):
        phase = frame / 48 * math.tau
        key_pose(
            armature,
            frame + 1,
            lift=0.03 * math.sin(phase),
            pitch=math.radians(2.0) * math.sin(phase + 0.8),
            flame_scale=flicker[n % len(flicker)] if frame < 48 else flicker[0],
        )
    hit = bpy.data.actions.new("Hit")
    armature.animation_data.action = hit
    for n, degrees in enumerate([0.0, 16, -12, 9, -6, 3, 0.0]):
        key_pose(armature, n * 2 + 1, roll=math.radians(degrees), flame_scale=0.4 + 0.1 * n)
    for action in (idle, hit):
        action.use_fake_user = True
        track = armature.animation_data.nla_tracks.new()
        track.name = action.name
        track.strips.new(action.name, 1, action)
    armature.animation_data.action = None


def main():
    argv = common.args()
    out = Path(argv[0]) if argv else common.MODELS / "ship.glb"
    common.reset()
    mats = palette()
    hull = common.join([fuselage(mats), wing(mats), nacelles(mats), fins(mats), canopy(mats), details(mats)], "Hull")
    armature = rig()
    common.parent_to_bone(hull, armature, "Body")
    for side in (-1, 1):
        common.parent_to_bone(flame(mats, side), armature, "FlameL" if side < 0 else "FlameR")
    clips(armature)
    common.export(out)


main()
