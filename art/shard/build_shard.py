import math
import sys
from pathlib import Path

import bmesh
import bpy
from mathutils import Matrix

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

import common

SIDES = 6


def crystal(bm, height, radius, shoulder, index, matrix):
    tmp = bmesh.new()
    ring_top = [tmp.verts.new((radius * math.cos(a), height * shoulder, radius * math.sin(a))) for a in angles()]
    ring_bottom = [
        tmp.verts.new((radius * 0.82 * math.cos(a), -height * shoulder, radius * 0.82 * math.sin(a))) for a in angles()
    ]
    tip_top = tmp.verts.new((0, height, 0))
    tip_bottom = tmp.verts.new((0, -height, 0))
    for i in range(SIDES):
        j = (i + 1) % SIDES
        tmp.faces.new((ring_top[i], ring_top[j], ring_bottom[j], ring_bottom[i]))
        tmp.faces.new((ring_top[j], ring_top[i], tip_top))
        tmp.faces.new((ring_bottom[i], ring_bottom[j], tip_bottom))
    bmesh.ops.recalc_face_normals(tmp, faces=tmp.faces)
    bmesh.ops.transform(tmp, matrix=matrix, verts=tmp.verts)
    for f in tmp.faces:
        f.material_index = index
    mesh = bpy.data.meshes.new("c")
    tmp.to_mesh(mesh)
    tmp.free()
    bm.from_mesh(mesh)
    bpy.data.meshes.remove(mesh)


def angles():
    return [math.tau * i / SIDES + math.pi / SIDES for i in range(SIDES)]


def main():
    argv = common.args()
    out = Path(argv[0]) if argv else common.MODELS / "shard.glb"
    common.reset()
    shell = common.material("Crystal", 0xFFFFFF, 0.12, 0.25, emission=0xFFFFFF, strength=0.12)
    bm = bmesh.new()
    crystal(bm, 1.0, 0.5, 0.42, 0, Matrix.Identity(4))
    crystal(
        bm,
        0.5,
        0.24,
        0.4,
        0,
        Matrix.Translation((0.42, -0.38, 0.05)) @ Matrix.Rotation(math.radians(-28), 4, "Z"),
    )
    crystal(
        bm,
        0.38,
        0.18,
        0.4,
        0,
        Matrix.Translation((-0.4, -0.5, -0.02)) @ Matrix.Rotation(math.radians(32), 4, "Z"),
    )
    obj = common.mesh_object("Shard", bm, [shell])
    common.bevel(obj, 0.025, 1, 20.0)
    common.finish(obj, 20.0)
    common.export(out, animations=False)


main()
