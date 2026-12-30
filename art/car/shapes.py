import math

import bmesh
import common
from mathutils import Matrix

QUARTER_TURN = math.pi / 2


def coated(name, color, roughness, metallic=0.0, coat=0.0, emission=None, strength=0.0):
    mat = common.material(name, color, roughness, metallic, emission, strength)
    mat.node_tree.nodes["Principled BSDF"].inputs["Coat Weight"].default_value = coat
    return mat


def set_base_color(mat, hex_rgb):
    mat.node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value = common.srgb(hex_rgb)


def smooth(obj, levels):
    mod = obj.modifiers.new("Subdivision", "SUBSURF")
    mod.levels = levels
    mod.render_levels = levels
    for poly in obj.data.polygons:
        poly.use_smooth = True
    return obj


def bevelled(obj, width, segments):
    common.bevel(obj, width, segments)
    for poly in obj.data.polygons:
        poly.use_smooth = True
    return obj


def box(name, center, size, mat):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    bmesh.ops.scale(bm, vec=size, verts=bm.verts)
    bmesh.ops.translate(bm, vec=center, verts=bm.verts)
    return common.mesh_object(name, bm, [mat])


def cylinder(name, center, radius, depth, mat, axis, segments):
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, segments=segments, radius1=radius, radius2=radius, depth=depth)
    bmesh.ops.rotate(bm, verts=bm.verts, cent=(0, 0, 0), matrix=Matrix.Rotation(QUARTER_TURN, 3, axis))
    bmesh.ops.translate(bm, vec=center, verts=bm.verts)
    return common.mesh_object(name, bm, [mat])


def closed_loft(name, sections, materials):
    bm = bmesh.new()
    common.loft(bm, sections)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return common.mesh_object(name, bm, materials)
