import math

import bmesh
import bpy
import common
from mathutils import Euler, Matrix, Vector, noise

SMOOTH_SAMPLES = 4

ELEMENTS = {
    "fire": {"body": 0xFF9A3C, "deep": 0xC8461E, "pale": 0xFFD889, "accent": 0x5C2618, "glow": 0xFFC24A},
    "water": {"body": 0x3FC6F2, "deep": 0x1F5FB0, "pale": 0xC4F5FF, "accent": 0x22306E, "glow": 0x9CF2FF},
    "leaf": {"body": 0x8FD247, "deep": 0x3C7F2A, "pale": 0xE4F6A8, "accent": 0x6A4628, "glow": 0xE9FF8A},
}


class Palette:
    def __init__(self, element):
        tones = ELEMENTS[element]
        self.body = common.material("Body", tones["body"], 0.45)
        self.deep = common.material("Deep", tones["deep"], 0.55)
        self.pale = common.material("Pale", tones["pale"], 0.5)
        self.accent = common.material("Accent", tones["accent"], 0.6)
        self.glow = common.material("Glow", tones["glow"], 0.3, emission=tones["glow"], strength=3.0)
        self.gloss = gloss("Gloss", tones["body"])
        self.sclera = common.material("Sclera", 0xF6F4EC, 0.25)
        self.pupil = common.material("Pupil", 0x141224, 0.2)
        self.glint = common.material("Glint", 0xFFFFFF, 0.2, emission=0xFFFFFF, strength=4.0)
        self.horn = common.material("Horn", 0xF2E6CF, 0.5)
        self.metal = common.material("Gold", 0xF2C14E, 0.28, metallic=0.9)
        self.gem = common.material("Gem", tones["glow"], 0.1, emission=tones["glow"], strength=3.0)


class FacePalette:
    def __init__(self):
        self.skin = common.material("Skin", 0xF4CFA8, 0.55)
        self.blush = common.material("Blush", 0xF2A89A, 0.6)
        self.shade = common.material("SkinShade", 0xDCAE86, 0.6)
        self.feature = common.material("Feature", 0x2A2438, 0.4)
        self.sclera = common.material("Sclera", 0xF6F4EC, 0.25)
        self.pupil = common.material("Iris", 0x3A2A24, 0.2)
        self.glint = common.material("Glint", 0xFFFFFF, 0.2, emission=0xFFFFFF, strength=4.0)


def gloss(name, color):
    mat = common.material(name, color, 0.2)
    bsdf = mat.node_tree.nodes["Principled BSDF"]
    bsdf.inputs["Coat Weight"].default_value = 0.6
    bsdf.inputs["Subsurface Weight"].default_value = 0.25
    bsdf.inputs["Subsurface Radius"].default_value = (0.3, 0.3, 0.3)
    return mat


def obj_from(name, bm, materials, pivot):
    bmesh.ops.translate(bm, vec=-Vector(pivot), verts=bm.verts)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    for face in bm.faces:
        face.smooth = True
    obj = common.mesh_object(name, bm, materials)
    obj.location = pivot
    return obj


def ellipsoid(name, size, loc, mat, segments=24, rings=14, rot=(0, 0, 0)):
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=segments, v_segments=rings, radius=1.0)
    bmesh.ops.scale(bm, vec=Vector(size), verts=bm.verts)
    bmesh.ops.rotate(bm, matrix=Euler([math.radians(a) for a in rot]).to_matrix(), verts=bm.verts)
    bmesh.ops.translate(bm, vec=Vector(loc), verts=bm.verts)
    return obj_from(name, bm, [mat], loc)


def spline(controls, samples):
    pts = [Vector(c) for c in controls]
    last = len(pts) - 1
    out = []
    for i in range(last):
        p0, p1, p2, p3 = pts[max(i - 1, 0)], pts[i], pts[i + 1], pts[min(i + 2, last)]
        for s in range(samples):
            t = s / samples
            out.append(
                0.5
                * (
                    2 * p1
                    + (p2 - p0) * t
                    + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t
                    + (3 * p1 - p0 - 3 * p2 + p3) * t * t * t
                )
            )
    out.append(pts[-1])
    return out


def frames(centres):
    tangents = []
    for i in range(len(centres)):
        a = centres[max(i - 1, 0)]
        b = centres[min(i + 1, len(centres) - 1)]
        step = b - a
        tangents.append(step.normalized() if step.length > 1e-6 else Vector((0, 0, 1)))
    seed = Vector((0, 0, 1)) if abs(tangents[0].z) < 0.9 else Vector((1, 0, 0))
    normal = (seed - tangents[0] * seed.dot(tangents[0])).normalized()
    normals = [normal]
    for prev, cur in zip(tangents, tangents[1:]):
        normal = prev.rotation_difference(cur) @ normal
        normals.append(normal)
    return tangents, normals


def sweep(name, controls, mat, sides=12, samples=SMOOTH_SAMPLES, flat=1.0):
    knots = spline([(*c[:3], c[3]) for c in controls], samples) if samples > 1 else [Vector(c) for c in controls]
    centres = [k.xyz for k in knots]
    radii = [max(k[3], 0.0) for k in knots]
    tangents, normals = frames(centres)
    bm = bmesh.new()
    rings = []
    for c, r, t, n in zip(centres, radii, tangents, normals):
        if r < 1e-4:
            rings.append([bm.verts.new(c)])
            continue
        b = t.cross(n)
        ring = []
        for k in range(sides):
            a = 2 * math.pi * k / sides
            ring.append(bm.verts.new(c + r * (math.cos(a) * n + flat * math.sin(a) * b)))
        rings.append(ring)
    for a, b in zip(rings, rings[1:]):
        if len(a) == 1 and len(b) == 1:
            continue
        if len(b) == 1:
            for k in range(sides):
                bm.faces.new((a[k], a[(k + 1) % sides], b[0]))
        elif len(a) == 1:
            for k in range(sides):
                bm.faces.new((a[0], b[(k + 1) % sides], b[k]))
        else:
            for k in range(sides):
                j = (k + 1) % sides
                bm.faces.new((a[k], a[j], b[j], b[k]))
    for ring in (rings[0], rings[-1]):
        if len(ring) > 1:
            bm.faces.new(ring)
    return obj_from(name, bm, [mat], controls[0][:3])


def lathe(name, profile, mat, base=(0, 0, 0), sides=28, samples=SMOOTH_SAMPLES, flat=1.0):
    bx, by, bz = base
    controls = [(bx, by, bz + z, r) for r, z in profile]
    obj = sweep(name, controls, mat, sides=sides, samples=samples, flat=flat)
    move_pivot(obj, base)
    return obj


def move_pivot(obj, pivot):
    offset = Vector(pivot) - obj.location
    obj.data.transform(Matrix.Translation(-offset))
    obj.location = pivot


def membrane(name, outline, mat, thickness=0.03, pivot=None):
    bm = bmesh.new()
    verts = [bm.verts.new(p) for p in outline]
    edges = [bm.edges.new((verts[i], verts[(i + 1) % len(verts)])) for i in range(len(verts))]
    bmesh.ops.triangle_fill(bm, use_beauty=True, use_dissolve=False, edges=edges)
    bmesh.ops.subdivide_edges(bm, edges=bm.edges[:], cuts=1, use_grid_fill=True)
    obj = obj_from(name, bm, [mat], pivot or outline[0])
    mod = obj.modifiers.new("Thickness", "SOLIDIFY")
    mod.thickness = thickness
    mod.offset = 0.0
    common.apply_modifiers(obj)
    return obj


def warp(obj, fn):
    for v in obj.data.vertices:
        world = obj.location + v.co
        v.co = Vector(fn(world)) - obj.location
    obj.data.update()
    return obj


def lumpy(obj, strength, scale, seed=0.0):
    offset = Vector((seed, seed * 1.7, seed * 2.3))
    for v in obj.data.vertices:
        n = noise.noise((v.co + obj.location) * scale + offset)
        v.co += v.normal * n * strength
    obj.data.update()
    return obj


def eye(name, loc, radius, pal, look=(0.0, -1.0, 0.0), pupil=0.62):
    sclera = ellipsoid(f"{name}", (radius, radius * 0.7, radius * 1.05), loc, pal.sclera, segments=16, rings=10)
    forward = Vector(look).normalized()
    pupil_loc = Vector(loc) + forward * radius * 0.62
    dot = ellipsoid(f"{name}Pupil", (radius * pupil, radius * 0.3, radius * pupil * 1.1), pupil_loc, pal.pupil, segments=12, rings=8)
    glint_loc = pupil_loc + Vector((-radius * 0.22, -radius * 0.18, radius * 0.28))
    glint = ellipsoid(f"{name}Glint", (radius * 0.17,) * 3, glint_loc, pal.glint, segments=6, rings=4)
    for part in (dot, glint):
        attach(part, sclera)
    return sclera


def attach(child, parent):
    bpy.context.view_layer.update()
    world = child.matrix_world.copy()
    child.parent = parent
    child.matrix_world = world


def root(name="Root"):
    empty = bpy.data.objects.new(name, None)
    bpy.context.collection.objects.link(empty)
    return empty


def assemble(base, parts):
    for part in parts:
        if part.parent is None and part is not base:
            attach(part, base)


def apply_pose(objects, pose):
    by_name = {o.name: o for o in objects}
    for obj in objects:
        obj.delta_location = (0, 0, 0)
        obj.delta_rotation_euler = (0, 0, 0)
        obj.delta_scale = (1, 1, 1)
    for name, move in pose.items():
        obj = by_name[name]
        obj.delta_location = move.get("t", (0, 0, 0))
        obj.delta_rotation_euler = [math.radians(a) for a in move.get("r", (0, 0, 0))]
        scale = move.get("s", 1.0)
        obj.delta_scale = scale if isinstance(scale, tuple) else (scale, scale, scale)
    bpy.context.view_layer.update()
