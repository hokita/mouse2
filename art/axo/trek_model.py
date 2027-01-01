import math
import random

import bmesh
import bpy
import common
from mathutils import Vector
from mathutils.noise import noise
from sprites.nodes import map_range, mix_rgb, position, ramp, shade
from sprites.shapes import sphere, tube

import pond_model

FISH = 0xFF9E6B
FISH_BELLY = 0xFFE3C4
FISH_FIN = 0xFF7A59
INK = 0x22161E
BLUSH = 0xFF7F9E
CONCH = 0xF7D9B5
CONCH_LIP = 0xFF9EB5
LAMP_DIM = 0x5E93BC
LAMP_BRIGHT = 0xFFD45C
BOULDER = 0x8A8F96
STALK = 0x5BB08A


def rock_material(name, color):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    tree = mat.node_tree
    bsdf = tree.nodes["Principled BSDF"]
    bsdf.inputs["Roughness"].default_value = 0.75
    grain = tree.nodes.new("ShaderNodeTexNoise")
    grain.inputs["Scale"].default_value = 3.0
    grain.inputs["Detail"].default_value = 4.0
    tone = ramp(tree, grain.outputs["Fac"], ((0.3, common.srgb(shade(color, -0.18))), (0.7, common.srgb(shade(color, 0.12)))))
    up = tree.nodes.new("ShaderNodeSeparateXYZ")
    tree.links.new(tree.nodes.new("ShaderNodeNewGeometry").outputs["Normal"], up.inputs[0])
    moss = map_range(tree, up.outputs["Z"], 0.6, 0.95)
    tree.links.new(mix_rgb(tree, moss, tone, common.srgb(shade(pond_model.WEED, -0.25))), bsdf.inputs["Base Color"])
    return mat


def rock(seed, mat):
    bm = bmesh.new()
    bmesh.ops.create_icosphere(bm, subdivisions=3, radius=1.0)
    for v in bm.verts:
        n = noise(v.co * 1.6 + Vector((seed, seed, seed)))
        v.co = Vector((v.co.x * 1.2, v.co.y * 0.9, v.co.z * 0.85)) * (1 + 0.16 * n)
    return common.finish(common.mesh_object("Rock", bm, [mat]), sharp_degrees=180.0)


def wall(seed=11):
    rng = random.Random(seed)
    mat = rock_material("WallRock", BOULDER)
    parts = []
    z = 0.0
    for k in range(7):
        size = rng.uniform(0.55, 0.75)
        rock_obj = rock(seed + k * 7, mat)
        rock_obj.scale = (size * 1.9, size * 1.2, size)
        rock_obj.location = (rng.uniform(-0.12, 0.12), 0.0, z + size * 0.6)
        rock_obj.rotation_euler = (0.0, rng.uniform(-0.2, 0.2), rng.uniform(0, math.pi))
        common.activate(rock_obj)
        bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
        parts.append(rock_obj)
        z += size * 1.25
    for k in range(3):
        blade = pond_model.weed(2, seed + k)
        blade.scale = (0.5, 0.5, 0.55)
        blade.location = (rng.uniform(-0.5, 0.5), -0.45, rng.uniform(0.2, z * 0.7))
        common.activate(blade)
        bpy.ops.object.transform_apply(location=True, scale=True)
        parts.append(blade)
    return common.join(parts, "Wall")


def door():
    mat = pond_model.shell_material()
    fan = pond_model.scallop_half(mat, 0, "Door")
    fan.rotation_euler = (math.radians(90), 0, 0)
    fan.scale = (1.0, 1.0, 0.7)
    common.activate(fan)
    bpy.ops.object.transform_apply(rotation=True, scale=True)
    hinge = sphere("Hinge", Vector((0, 0.05, 0.02)), 0.14, mat, (1.6, 0.8, 0.8), 16, 10)
    return common.join([fan, hinge], "Door")


def boulder(seed=21):
    bm = bmesh.new()
    bmesh.ops.create_icosphere(bm, subdivisions=4, radius=1.0)
    for v in bm.verts:
        n = noise(v.co * 1.3 + Vector((seed, seed, seed)))
        v.co = v.co * (1 + 0.1 * n)
        v.co.z = v.co.z + 1.0
    obj = common.mesh_object("Boulder", bm, [rock_material("Boulder", BOULDER)])
    return common.finish(obj, sharp_degrees=180.0)


def fish_body_material():
    mat = bpy.data.materials.new("FishSkin")
    mat.use_nodes = True
    tree = mat.node_tree
    bsdf = tree.nodes["Principled BSDF"]
    bsdf.inputs["Roughness"].default_value = 0.35
    bsdf.inputs["Coat Weight"].default_value = 0.5
    bsdf.inputs["Subsurface Weight"].default_value = 0.2
    tone = ramp(tree, map_range(tree, position(tree)["Z"], -0.7, 0.8), (
        (0.0, common.srgb(FISH_BELLY)),
        (0.45, common.srgb(shade(FISH, 0.2))),
        (1.0, common.srgb(shade(FISH, -0.15))),
    ))
    tree.links.new(tone, bsdf.inputs["Base Color"])
    return mat


def fin_plate(name, outline, mat, thickness=0.04):
    bm = bmesh.new()
    verts = [bm.verts.new(p) for p in outline]
    bm.faces.new(verts)
    bmesh.ops.triangulate(bm, faces=bm.faces)
    obj = common.mesh_object(name, bm, [mat])
    solid = obj.modifiers.new("Solidify", "SOLIDIFY")
    solid.thickness = thickness
    solid.offset = 0.0
    return common.finish(obj, sharp_degrees=180.0)


def closed_eye(centre, mat):
    points = [centre + Vector((0.13 * math.cos(a), 0.0, -0.05 * math.sin(a))) for a in (math.pi * k / 8 for k in range(9))]
    return tube("Lid", points, [0.022] * len(points), mat, segments=5)


def fish(awake):
    skin = fish_body_material()
    fin = common.material("FishFin", FISH_FIN, 0.3, alpha=0.92)
    ink = common.material("Ink", INK, 0.15)
    glint = common.material("Glint", 0xFFFFFF, 0.2, emission=0xFFFFFF, strength=2.0)
    white = common.material("EyeWhite", 0xFFFFFF, 0.2)
    blush = common.material("Blush", BLUSH, 0.6)
    body = sphere("FishBody", Vector((0, 0, 0)), 1.0, skin, (1.25, 0.75, 0.95), 32, 20)
    parts = [body]
    parts.append(fin_plate("Tail", [(1.05, 0, 0.0), (1.9, 0, 0.75), (1.7, 0, 0.0), (1.9, 0, -0.75)], fin))
    parts.append(fin_plate("Dorsal", [(-0.5, 0, 0.85), (0.1, 0, 1.35), (0.7, 0, 0.75)], fin))
    parts.append(fin_plate("Belly", [(-0.2, 0, -0.85), (0.3, 0, -1.2), (0.6, 0, -0.75)], fin))
    side = Vector((0, -0.62, 0))
    eye = Vector((-0.72, 0, 0.25)) + side
    if awake:
        parts.append(sphere("EyeWhite", eye, 0.2, white, (1, 0.5, 1), 16, 10))
        parts.append(sphere("Pupil", eye + Vector((-0.04, -0.08, 0)), 0.11, ink, (1, 0.6, 1), 12, 8))
        parts.append(sphere("Glint", eye + Vector((-0.08, -0.15, 0.06)), 0.035, glint, (1, 1, 1), 8, 6))
        mouth = [Vector((-1.18, -0.3, -0.18)) + Vector((0.12 * math.sin(a), -0.05 * math.sin(a), -0.1 * math.sin(a))) for a in (math.pi * k / 8 for k in range(9))]
    else:
        parts.append(closed_eye(eye + Vector((0, -0.08, 0)), ink))
        mouth = [Vector((-1.2, -0.32, -0.2)) + Vector((0.08 * k / 8, 0, 0.02 * math.sin(math.pi * k / 8))) for k in range(9)]
    parts.append(tube("Mouth", mouth, [0.025] * len(mouth), ink, segments=5))
    parts.append(sphere("Cheek", Vector((-0.55, -0.66, -0.12)), 0.13, blush, (1, 0.3, 0.7), 12, 8))
    parts.append(fin_plate("Pectoral", [(-0.25, -0.78, -0.2), (0.25, -0.95, -0.05), (0.2, -0.9, -0.45)], fin))
    return common.join(parts, "Fish")


def conch():
    shell_mat = bpy.data.materials.new("Conch")
    shell_mat.use_nodes = True
    tree = shell_mat.node_tree
    bsdf = tree.nodes["Principled BSDF"]
    bsdf.inputs["Roughness"].default_value = 0.3
    bsdf.inputs["Coat Weight"].default_value = 0.6
    bands = ramp(tree, map_range(tree, position(tree)["X"], -1.2, 1.2), (
        (0.0, common.srgb(shade(CONCH_LIP, 0.3))), (0.5, common.srgb(CONCH)), (1.0, common.srgb(shade(CONCH, -0.15))),
    ))
    tree.links.new(bands, bsdf.inputs["Base Color"])
    lip = common.material("ConchLip", CONCH_LIP, 0.25)
    bm = bmesh.new()
    steps, around = 24, 20
    sections = []
    for i in range(steps + 1):
        t = i / steps
        x = -1.1 + 2.3 * t
        radius = 0.62 * (1 - t) ** 0.8 + 0.02
        ring = []
        for k in range(around):
            a = 2 * math.pi * k / around
            ridge = 1 + 0.22 * max(0.0, math.sin(a * 3 + t * 18)) * (1 - t)
            ring.append((x, radius * ridge * math.sin(a) * 0.8, 0.55 + radius * ridge * math.cos(a)))
        sections.append(ring)
    common.loft(bm, sections)
    body = common.finish(common.mesh_object("Whorl", bm, [shell_mat]), sharp_degrees=180.0)
    flare = sphere("Lip", Vector((-1.1, -0.15, 0.55)), 0.62, lip, (0.25, 0.75, 1.0), 20, 12)
    return common.join([body, flare], "Conch")


def lamp(lit):
    glow = LAMP_BRIGHT if lit else LAMP_DIM
    pearl_mat = common.material("LampPearl", glow, 0.15, emission=glow, strength=2.5 if lit else 0.35)
    stalk = common.material("Stalk", STALK, 0.45, emission=STALK, strength=0.3 if lit else 0.05)
    parts = [sphere("LampPearl", Vector((0, 0, 1.0)), 0.36, pearl_mat, (1, 1, 1), 24, 16)]
    for k in range(5):
        a = 2 * math.pi * k / 5
        tip = Vector((0.55 * math.cos(a), 0.3 * math.sin(a), 0.95))
        parts.append(tube("Frond", [Vector((0, 0, 0)), Vector((0.2 * math.cos(a), 0.1 * math.sin(a), 0.5)), tip], [0.12, 0.09, 0.04], stalk, segments=8))
    return common.join(parts, "Lamp")


def treasure():
    opened = pond_model.shell(-75)
    opened.scale = (1.6, 1.6, 1.6)
    common.activate(opened)
    bpy.ops.object.transform_apply(scale=True)
    rng = random.Random(5)
    pearl_mat = common.material("Treasure", 0xFFF3F6, 0.15, emission=0xFFE6EF, strength=0.35)
    gold = common.material("Gold", 0xFFC94D, 0.25, metallic=1.0)
    parts = [opened]
    for k in range(14):
        a = rng.uniform(-1.1, 1.1)
        r = rng.uniform(0.1, 0.95)
        mat = gold if k % 5 == 0 else pearl_mat
        parts.append(sphere("Heap", Vector((r * math.sin(a) * 1.3, -r * math.cos(a) * 1.2, 0.55 + 0.2 * (1 - r))), 0.2, mat, (1, 1, 1), 16, 10))
    return common.join(parts, "Treasure")
