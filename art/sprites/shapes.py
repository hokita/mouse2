import math

import bmesh
import common
from mathutils import Vector


def tube(name, points, radii, mat, segments=6):
    bm = bmesh.new()
    sections = []
    for i, (p, radius) in enumerate(zip(points, radii)):
        ahead = points[min(i + 1, len(points) - 1)] - points[max(i - 1, 0)]
        ahead.normalize()
        side = ahead.cross(Vector((0, 1, 0)))
        if side.length < 1e-4:
            side = ahead.cross(Vector((1, 0, 0)))
        side.normalize()
        up = ahead.cross(side)
        sections.append([p + (side * math.cos(a) + up * math.sin(a)) * radius for a in (2 * math.pi * k / segments for k in range(segments))])
    common.loft(bm, sections)
    return common.finish(common.mesh_object(name, bm, [mat]), sharp_degrees=180.0)


def sphere(name, centre, radius, mat, scale=(1, 1, 1), segments=12, rings=8):
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=segments, v_segments=rings, radius=radius)
    bmesh.ops.scale(bm, vec=scale, verts=bm.verts)
    bmesh.ops.translate(bm, vec=centre, verts=bm.verts)
    return common.finish(common.mesh_object(name, bm, [mat]), sharp_degrees=180.0)
