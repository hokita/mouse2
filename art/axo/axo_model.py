import math

import bmesh
import bpy
import common
from mathutils import Matrix, Vector
from sprites.nodes import map_range, mix_rgb, position, ramp, shade
from sprites.shapes import sphere, tube

LOOKS = {
    "pink": (0xFFC2CF, 0xFF5C8A),
    "gold": (0xFFD66E, 0xFF8A3D),
    "sky": (0xA6CCFF, 0x4F7DFF),
    "mint": (0xB2F0C8, 0x2FB37A),
    "moon": (0xC4B2FF, 0x8A5CFF),
    "coral": (0xFF7A3D, 0xC41E3A),
    "teal": (0x2F7F86, 0xBFF3EE),
}
GLOW = {"moon": (0xFFD23F, 1.4, 0.9)}
INK = 0x22161E
BODY_SEGMENTS = 20
SPINE = (
    (1.02, 0.06, 0.08, -0.02),
    (0.98, 0.22, 0.3, -0.01),
    (0.9, 0.33, 0.44, 0.0),
    (0.78, 0.4, 0.52, 0.02),
    (0.62, 0.42, 0.53, 0.03),
    (0.47, 0.38, 0.45, 0.02),
    (0.34, 0.32, 0.36, 0.0),
    (0.18, 0.31, 0.34, -0.01),
    (0.0, 0.32, 0.33, -0.01),
    (-0.2, 0.3, 0.3, 0.0),
    (-0.4, 0.25, 0.23, 0.01),
    (-0.62, 0.2, 0.16, 0.02),
    (-0.86, 0.15, 0.1, 0.03),
    (-1.12, 0.11, 0.065, 0.04),
    (-1.38, 0.07, 0.04, 0.05),
    (-1.6, 0.025, 0.02, 0.06),
)
WAVE_START = 0.25
WAVE_AMPLITUDE = 0.16
WAVE_LENGTH = 1.5
GILL_ROOTS = ((0.5, 38.0, 0.46), (0.47, 58.0, 0.22), (0.44, 78.0, -0.02))
GILL_SWAY = 9.0
LEG_SWING = 22.0


def body_at(x):
    for (x0, *a), (x1, *b) in zip(SPINE, SPINE[1:]):
        if x1 <= x <= x0:
            t = (x0 - x) / (x0 - x1)
            return [p + (q - p) * t for p, q in zip(a, b)]
    raise ValueError(f"x {x} is off the body")


def surface(x, angle_deg, side, lift=1.0):
    rz, ry, zc = body_at(x)
    a = math.radians(angle_deg)
    return Vector((x, side * ry * math.sin(a) * lift, zc + rz * math.cos(a) * lift))


def wave(x, phase):
    if x >= WAVE_START:
        return 0.0
    reach = (WAVE_START - x) / (WAVE_START - SPINE[-1][0])
    return WAVE_AMPLITUDE * reach * reach * math.sin(phase - 2 * math.pi * (WAVE_START - x) / WAVE_LENGTH)


def skin_material(name, color, glow=None):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    tree = mat.node_tree
    bsdf = tree.nodes["Principled BSDF"]
    bsdf.inputs["Roughness"].default_value = 0.38
    bsdf.inputs["Coat Weight"].default_value = 0.45
    bsdf.inputs["Coat Roughness"].default_value = 0.2
    bsdf.inputs["Subsurface Weight"].default_value = 0.25
    bsdf.inputs["Subsurface Radius"].default_value = (0.4, 0.15, 0.12)
    height = map_range(tree, position(tree)["Z"], -0.4, 0.42)
    tone = ramp(tree, height, (
        (0.0, common.srgb(shade(color, 0.45))),
        (0.4, common.srgb(shade(color, 0.15))),
        (0.75, common.srgb(color)),
        (1.0, common.srgb(shade(color, -0.12))),
    ))
    freckles = tree.nodes.new("ShaderNodeTexVoronoi")
    freckles.inputs["Scale"].default_value = 9.0
    tree.links.new(tree.nodes.new("ShaderNodeNewGeometry").outputs["Position"], freckles.inputs["Vector"])
    spots = ramp(tree, freckles.outputs["Distance"], ((0.0, (0.0, 0.0, 0.0, 1.0)), (0.12, (1.0, 1.0, 1.0, 1.0))), "LINEAR")
    speckled = mix_rgb(tree, 0.08, common.srgb(shade(color, -0.35)), tone)
    tree.links.new(mix_rgb(tree, spots, speckled, tone), bsdf.inputs["Base Color"])
    if glow:
        glow_color, spot_strength, _ = glow
        bsdf.inputs["Emission Color"].default_value = common.srgb(glow_color)
        stars = tree.nodes.new("ShaderNodeTexVoronoi")
        stars.inputs["Scale"].default_value = 5.0
        tree.links.new(tree.nodes.new("ShaderNodeNewGeometry").outputs["Position"], stars.inputs["Vector"])
        glow_spots = ramp(tree, stars.outputs["Distance"], ((0.0, (spot_strength,) * 3 + (1.0,)), (0.22, (0.0, 0.0, 0.0, 1.0))), "LINEAR")
        tree.links.new(glow_spots, bsdf.inputs["Emission Strength"])
    return mat


def gill_material(name, color, strength=0.12):
    mat = common.material(name, color, 0.45, emission=color, strength=strength)
    mat.node_tree.nodes["Principled BSDF"].inputs["Subsurface Weight"].default_value = 0.4
    return mat


def fin_material(name, color):
    mat = common.material(name, shade(color, -0.04), 0.3, alpha=0.9)
    mat.node_tree.nodes["Principled BSDF"].inputs["Coat Weight"].default_value = 0.5
    return mat


def bend(obj, phase):
    for v in obj.data.vertices:
        v.co.y += wave(v.co.x, phase)


def body(mat):
    bm = bmesh.new()
    sections = []
    for x, rz, ry, zc in SPINE:
        ring = []
        for i in range(BODY_SEGMENTS):
            a = 2 * math.pi * i / BODY_SEGMENTS
            ring.append((x, -ry * math.sin(a), zc + rz * math.cos(a)))
        sections.append(ring)
    common.loft(bm, sections)
    obj = common.mesh_object("Body", bm, [mat])
    obj.modifiers.new("Subdivision", "SUBSURF").levels = 1
    return common.finish(obj, sharp_degrees=180.0)


def fin_outline():
    top = [(x, body_at(x)[2] + body_at(x)[0] * 0.8 + 0.2 * math.sin(math.pi * (0.3 - x) / 1.9)) for x in (0.3, 0.0, -0.4, -0.8, -1.2, -1.5)]
    tip = [(-1.68, 0.06)]
    bottom = [(x, body_at(x)[2] - body_at(x)[0] * 0.8 - 0.14 * math.sin(math.pi * (-0.3 - x) / 1.3)) for x in (-1.5, -1.2, -0.8, -0.45, -0.3)]
    return top + tip + bottom


def tail_fin(mat):
    bm = bmesh.new()
    outline = fin_outline()
    verts = [bm.verts.new((x, 0.0, z)) for x, z in outline]
    bm.faces.new(verts)
    bmesh.ops.triangulate(bm, faces=bm.faces)
    bmesh.ops.subdivide_edges(bm, edges=bm.edges, cuts=2, use_grid_fill=True)
    obj = common.mesh_object("Fin", bm, [mat])
    solid = obj.modifiers.new("Solidify", "SOLIDIFY")
    solid.thickness = 0.025
    solid.offset = 0.0
    return common.finish(obj, sharp_degrees=180.0)


def gill(side, root_x, angle, rise, sway, mat):
    root = surface(root_x, angle, side, lift=0.92)
    out = Matrix.Rotation(math.radians(sway), 3, "X") @ Vector((-0.3, side * 0.36, rise))
    points = [root + out * (i / 6) + Vector((-0.06 * (i / 6) ** 2, 0, 0.05 * math.sin(math.pi * i / 6))) for i in range(7)]
    stalk = tube("GillStalk", points, [0.05 - 0.035 * i / 6 for i in range(7)], mat, segments=6)
    parts = [stalk]
    for i in range(2, 7):
        p = points[i]
        for flip in (-1.0, 1.0):
            tip = p + Vector((-0.05, 0.0, 0.07 * flip)) * (1.2 - i / 10)
            parts.append(tube("Plume", [p, (p + tip) / 2, tip], [0.022, 0.018, 0.008], mat, segments=5))
    return parts


def leg(side, x, swing, skin, mat_toes):
    hip = surface(x, 120, side, lift=0.85)
    knee = hip + Matrix.Rotation(math.radians(swing), 3, "Z") @ Vector((0.08, side * 0.16, -0.16))
    foot = knee + Vector((0.07, side * 0.04, -0.08))
    parts = [tube("Leg", [hip, knee, foot], [0.075, 0.06, 0.05], skin, segments=7)]
    for k in range(4):
        spread = math.radians(-35 + 23 * k)
        toe = foot + Vector((0.09 * math.cos(spread), side * 0.09 * math.sin(spread) + side * 0.02, -0.015))
        parts.append(tube("Toe", [foot, toe], [0.025, 0.018], mat_toes, segments=5))
    return parts


def face(side, mats):
    eye = surface(0.8, 58, side, lift=0.98)
    glint = eye + Vector((0.04, side * 0.05, 0.04))
    cheek = surface(0.82, 98, side, lift=1.0)
    return [
        sphere("Eye", eye, 0.092, mats["ink"], (1, 1, 1), 12, 8),
        sphere("Glint", glint, 0.028, mats["glint"], (1, 1, 1), 8, 6),
        sphere("Cheek", cheek, 0.07, mats["blush"], (0.7, 0.2, 0.5), 10, 6),
    ]


def smile(mats):
    points = []
    for i in range(13):
        t = -1 + 2 * i / 12
        side = -1.0 if t < 0 else 1.0
        points.append(surface(0.995 - 0.2 * t * t, 180 - 75 * abs(t), side, lift=1.02))
    return tube("Smile", points, [0.016] * len(points), mats["ink"], segments=5)


def materials(look):
    skin, frill = LOOKS[look]
    glow = GLOW.get(look)
    return {
        "skin": skin_material(f"Skin-{look}", skin, glow),
        "gill": gill_material(f"Gill-{look}", frill, glow[2] if glow else 0.12),
        "fin": fin_material(f"Fin-{look}", skin),
        "toe": common.material(f"Toe-{look}", shade(skin, 0.2), 0.4),
        "blush": common.material(f"Blush-{look}", shade(frill, 0.3), 0.6),
        "ink": common.material("Ink", INK, 0.15),
        "glint": common.material("Glint", 0xFFFFFF, 0.2, emission=0xFFFFFF, strength=2.0),
    }


def axolotl(look, phase=0.0):
    mats = materials(look)
    parts = [body(mats["skin"]), tail_fin(mats["fin"]), smile(mats)]
    sway = GILL_SWAY * math.sin(phase + 1.2)
    swing = LEG_SWING * math.sin(phase)
    for side in (-1.0, 1.0):
        for root_x, angle, rise in GILL_ROOTS:
            parts += gill(side, root_x, angle, rise, sway * side, mats["gill"])
        parts += face(side, mats)
        parts += leg(side, 0.3, swing * side, mats["skin"], mats["toe"])
        parts += leg(side, -0.45, -swing * side, mats["skin"], mats["toe"])
    obj = common.join(parts, f"Axo-{look}")
    bend(obj, phase)
    return obj
