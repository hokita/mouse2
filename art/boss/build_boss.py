import math
import sys
from pathlib import Path

import bmesh
import bpy
from mathutils import Matrix

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

import common

PROFILE = [(0.5, 0.1), (0.36, 0.22), (0.12, 0.3), (-0.2, 0.22), (-0.42, 0.1), (-0.5, 0.0), (-0.38, -0.1), (0.0, -0.14), (0.44, -0.1)]
STATIONS = [(0.0, 1.0, 1.0), (0.16, 0.98, 0.98), (0.34, 0.86, 0.92), (0.52, 0.66, 0.82), (0.7, 0.5, 0.66), (0.86, 0.42, 0.5), (1.0, 0.36, 0.3)]


def palette():
    return {
        "plate": common.material("BossPlate", 0xD4C8D0, 0.28, 0.55),
        "metal": common.material("BossMetal", 0x6E6276, 0.38, 0.75),
        "groove": common.material("BossGroove", 0x2A2230, 0.6, 0.5),
        "core": common.material("BossCore", 0xFFD6E0, 0.3, 0.0, emission=0xFF8FA8, strength=8.0),
        "gun": common.material("BossGun", 0xFFC97A, 0.4, 0.0, emission=0xFFB347, strength=6.0),
    }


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


def hull(mats):
    order = ["plate", "metal", "groove"]
    bm = bmesh.new()
    sections = []
    for x, depth, height in STATIONS:
        ring = []
        for y, z in PROFILE:
            pull = y * depth if y < 0 else y * (0.6 + 0.4 * depth)
            ring.append((x, pull, z * height))
        sections.append(ring)
    _, faces, caps = common.loft(bm, sections, closed=True, cap_start=False)
    for face in faces + caps:
        c = face.calc_center_median()
        face.material_index = 0 if c.z > 0.05 else 1
    obj = common.mesh_object("BossHull", bm, [mats[k] for k in order])
    common.mirror_x(obj)
    common.apply_modifiers(obj)

    bm = bmesh.new()
    bm.from_mesh(obj.data)
    for lo, hi in ((0.06, 0.32), (0.4, 0.64)):
        for sign in (-1, 1):
            plate = [
                f
                for f in bm.faces
                if f.material_index == 0
                and lo < sign * f.calc_center_median().x < hi
                and f.calc_center_median().z > 0.12
            ]
            if plate:
                rim = bmesh.ops.inset_region(bm, faces=plate, thickness=0.018, depth=-0.012)
                for face in rim["faces"]:
                    face.material_index = 2
    bm.to_mesh(obj.data)
    bm.free()
    common.bevel(obj, 0.012, 2, 35.0)
    return common.finish(obj, 32.0)


def parts(mats):
    order = ["metal", "core", "gun", "plate"]
    bm = bmesh.new()
    merge_part(
        bm,
        lambda b: bmesh.ops.create_cone(b, cap_ends=True, segments=24, radius1=0.2, radius2=0.17, depth=0.1),
        Matrix.Translation((0, 0.02, 0.27)),
        0,
    )
    merge_part(
        bm,
        lambda b: bmesh.ops.create_uvsphere(b, u_segments=24, v_segments=12, radius=0.14),
        Matrix.Translation((0, 0.02, 0.32)),
        1,
    )
    for side in (-1, 1):
        merge_part(
            bm,
            lambda b: bmesh.ops.create_cone(b, cap_ends=True, segments=14, radius1=0.055, radius2=0.045, depth=0.34),
            Matrix.Translation((side * 0.3, -0.36, 0.02)) @ Matrix.Rotation(math.radians(90), 4, "X"),
            0,
        )
        merge_part(
            bm,
            lambda b: bmesh.ops.create_cone(b, cap_ends=True, segments=14, radius1=0.032, radius2=0.032, depth=0.02),
            Matrix.Translation((side * 0.3, -0.535, 0.02)) @ Matrix.Rotation(math.radians(90), 4, "X"),
            2,
        )
        merge_part(
            bm,
            lambda b: bmesh.ops.create_cone(b, cap_ends=True, segments=12, radius1=0.07, radius2=0.05, depth=0.5),
            Matrix.Translation((side * 0.84, 0.05, 0.0)) @ Matrix.Rotation(math.radians(90), 4, "X"),
            3,
        )
        merge_part(
            bm,
            lambda b: bmesh.ops.create_uvsphere(b, u_segments=12, v_segments=6, radius=0.045),
            Matrix.Translation((side * 0.84, -0.21, 0.0)),
            2,
        )
        merge_part(
            bm,
            lambda b: bmesh.ops.create_cube(b, size=1.0),
            Matrix.Translation((side * 0.5, 0.3, 0.2))
            @ Matrix.Rotation(math.radians(side * -12), 4, "Y")
            @ Matrix.Diagonal((0.025, 0.2, 0.14, 1)),
            0,
        )
    obj = common.mesh_object("BossParts", bm, [mats[k] for k in order])
    common.bevel(obj, 0.008, 1, 40.0)
    return common.finish(obj)


def main():
    argv = common.args()
    out = Path(argv[0]) if argv else common.MODELS / "boss.glb"
    common.reset()
    mats = palette()
    common.join([hull(mats), parts(mats)], "Boss")
    common.export(out, animations=False)


main()
