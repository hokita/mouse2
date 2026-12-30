import math
import sys
from pathlib import Path

import bmesh
import bpy
from mathutils import Matrix

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

import common

SIDES = 6
DEPTH_LAYER = "Depth"
CORE_VALUE = 0.3
FACET_SHADE = 0.72


def paint_depth(obj):
    mesh = obj.data
    layer = mesh.color_attributes.new(DEPTH_LAYER, "BYTE_COLOR", "CORNER")
    heights = [v.co.y for v in mesh.vertices]
    low, high = min(heights), max(heights)
    for poly in mesh.polygons:
        sector = int((math.atan2(poly.normal.z, poly.normal.x) + math.pi) / (math.tau / SIDES))
        facet = 1.0 if sector % 2 == 0 else FACET_SHADE
        for corner in poly.loop_indices:
            y = mesh.vertices[mesh.loops[corner].vertex_index].co.y
            rise = (y - low) / (high - low)
            value = facet * (CORE_VALUE + (1.0 - CORE_VALUE) * rise)
            layer.data[corner].color = (value, value, value, 1.0)


def crystal_material():
    mat = common.material("Crystal", 0xFFFFFF, 0.32, 0.0, emission=0xFFFFFF, strength=0.12)
    bsdf = mat.node_tree.nodes["Principled BSDF"]
    bsdf.inputs["Coat Weight"].default_value = 1.0
    bsdf.inputs["Coat Roughness"].default_value = 0.04
    depth = mat.node_tree.nodes.new("ShaderNodeVertexColor")
    depth.layer_name = DEPTH_LAYER
    mat.node_tree.links.new(depth.outputs["Color"], bsdf.inputs["Base Color"])
    return mat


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
    shell = crystal_material()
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
    paint_depth(obj)
    common.export(out, animations=False)


main()
