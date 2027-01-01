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


PAD_STONE = 0x9AA3AD
PAD_TILT = 48.0
PAD_GLOW = 0x7FF2FF
KELP = 0x4E9E5C
KELP_TIE = 0xC9A56B
GLOW_SHELL = 0x5FD8F0
GLOW_SHELL_LIP = 0xFFB8F0
CORAL = 0xF29A8E
FLOW = 0xE8FBFF


def pad(lit):
    bm = bmesh.new()
    bmesh.ops.create_icosphere(bm, subdivisions=3, radius=1.0)
    for v in bm.verts:
        n = noise(v.co * 1.4 + Vector((4.0, 4.0, 4.0)))
        v.co = Vector((v.co.x * 1.35, v.co.y * 1.0, v.co.z * 0.32 + 0.3)) * (1 + 0.05 * n)
    base = common.finish(common.mesh_object("PadStone", bm, [pond_model.stone_material("PadStone", PAD_STONE)]), sharp_degrees=180.0)
    carve = common.material("PadCarve", PAD_GLOW if lit else shade(PAD_STONE, -0.4), 0.4, emission=PAD_GLOW, strength=1.8 if lit else 0.0)
    top = 0.6
    spine = [Vector((0.62 - 1.2 * k / 8, 0.0, top + 0.02 * math.sin(math.pi * k / 8))) + Vector((0, -0.14 * math.sin(2.2 * k / 8 * math.pi), 0)) for k in range(9)]
    parts = [base, tube("CarveBody", spine, [0.15, 0.17, 0.16, 0.14, 0.12, 0.1, 0.08, 0.06, 0.03], carve, segments=8)]
    parts.append(sphere("CarveHead", Vector((0.72, 0.0, top + 0.02)), 0.22, carve, (1.0, 1.15, 0.45), 16, 10))
    for side in (-1, 1):
        for k, angle in enumerate((40, 70, 100)):
            a = math.radians(angle)
            root = Vector((0.66, side * 0.18, top + 0.03))
            tip = root + Vector((-0.28 * math.cos(a) + 0.1, side * 0.3 * math.sin(a), 0.02))
            parts.append(tube("CarveGill", [root, tip], [0.05, 0.025], carve, segments=6))
        for x in (0.35, -0.2):
            parts.append(tube("CarveLeg", [Vector((x, side * 0.12, top)), Vector((x + 0.06, side * 0.32, top))], [0.05, 0.035], carve, segments=6))
    stone_pad = common.join(parts, "Pad")
    stone_pad.rotation_euler = (math.radians(PAD_TILT), 0.0, 0.0)
    common.activate(stone_pad)
    bpy.ops.object.transform_apply(rotation=True)
    return stone_pad


def kelp_gate(seed=31):
    rng = random.Random(seed)
    kelp = common.material("GateKelp", KELP, 0.5)
    kelp.node_tree.nodes["Principled BSDF"].inputs["Subsurface Weight"].default_value = 0.3
    tie = common.material("GateTie", KELP_TIE, 0.7)
    parts = []
    stalks = 5
    for k in range(stalks):
        x = -0.9 + 1.8 * k / (stalks - 1)
        lean = rng.uniform(-0.05, 0.05)
        points = [Vector((x + lean * z * z, 0.0, z)) for z in (0.0, 0.5, 1.0, 1.5, 2.0, 2.3)]
        parts.append(tube("Stalk", points, [0.13, 0.14, 0.13, 0.13, 0.12, 0.09], kelp, segments=10))
        parts.append(sphere("Bulb", Vector((x + lean * 5.3, 0.0, 2.35)), 0.15, kelp, (1, 1, 1.3), 12, 8))
    for z in (0.55, 1.6):
        band = [Vector((-1.05 + 2.1 * k / 10, -0.12, z + 0.04 * math.sin(k * 1.7))) for k in range(11)]
        parts.append(tube("Band", band, [0.07] * len(band), tie, segments=8))
    for k in range(4):
        leaf = pond_model.ribbon(rng.uniform(-0.8, 0.8), rng.uniform(-0.3, 0.3), rng.uniform(0.6, 1.0), 0.12, kelp, seed + k)
        leaf.location = (0, -0.1, rng.uniform(0.2, 1.4))
        common.activate(leaf)
        bpy.ops.object.transform_apply(location=True)
        parts.append(leaf)
    return common.join(parts, "Gate")


def glow_shell():
    shell_mat = common.material("GlowShell", GLOW_SHELL, 0.25, emission=GLOW_SHELL, strength=0.45)
    shell_mat.node_tree.nodes["Principled BSDF"].inputs["Coat Weight"].default_value = 0.6
    lip = common.material("GlowLip", GLOW_SHELL_LIP, 0.3, emission=GLOW_SHELL_LIP, strength=0.5)
    bm = bmesh.new()
    steps, around = 40, 16
    sections = []
    for i in range(steps + 1):
        t = i / steps
        turn = 2.6 * math.pi * t
        radius = 0.08 + 0.42 * t
        centre = Vector((radius * 1.4 * math.cos(turn), 0.0, 0.5 + radius * 1.4 * math.sin(turn)))
        tube_r = 0.06 + 0.3 * t
        ring = []
        for k in range(around):
            a = 2 * math.pi * k / around
            out = Vector((math.cos(turn) * math.cos(a), math.sin(a), math.sin(turn) * math.cos(a)))
            ring.append(centre + out * tube_r)
        sections.append(ring)
    common.loft(bm, sections)
    body = common.finish(common.mesh_object("Spiral", bm, [shell_mat]), sharp_degrees=180.0)
    mouth = sphere("Mouth", Vector((0.5 * 1.4 * math.cos(2.6 * math.pi), -0.05, 0.5 + 0.5 * 1.4 * math.sin(2.6 * math.pi))), 0.24, lip, (1.0, 0.4, 1.0), 16, 10)
    return common.join([body, mouth], "GlowShell")


def gate_block(seed=41):
    rng = random.Random(seed)
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=2.0)
    bmesh.ops.subdivide_edges(bm, edges=bm.edges, cuts=4, use_grid_fill=True)
    for v in bm.verts:
        v.co = Vector((v.co.x * 1.25, v.co.y * 0.5, v.co.z * 0.95 + 0.95))
    block = common.mesh_object("Block", bm, [rock_material("GateStone", 0xC7B59A)])
    common.bevel(block, 0.18, segments=3)
    block = common.finish(block, sharp_degrees=180.0)
    coral = common.material("Coral", CORAL, 0.55)
    coral.node_tree.nodes["Principled BSDF"].inputs["Subsurface Weight"].default_value = 0.3
    parts = [block]
    for k in range(7):
        x = rng.uniform(-1.2, 1.2)
        z = rng.choice((0.1, 1.85))
        parts.append(sphere("Bump", Vector((x, -0.45, z)), rng.uniform(0.14, 0.22), coral, (1, 0.8, 1), 12, 8))
    socket = common.material("Socket", shade(0xC7B59A, -0.35), 0.8)
    parts.append(sphere("Socket", Vector((0, -0.5, 0.95)), 0.55, socket, (1, 0.25, 1), 20, 10))
    return common.join(parts, "GateBlock")


def flow():
    mat = common.material("Flow", FLOW, 0.2, emission=FLOW, strength=0.6, alpha=0.55)
    bm = bmesh.new()
    sections = []
    for i in range(25):
        t = i / 24
        x = -1.6 + 3.2 * t
        z = 0.22 * math.sin(t * math.pi * 1.6)
        half = 0.13 * math.sin(math.pi * t) ** 0.7 + 0.005
        sections.append([Vector((x, -0.02, z - half)), Vector((x, 0.02, z - half)), Vector((x, 0.02, z + half)), Vector((x, -0.02, z + half))])
    common.loft(bm, sections)
    return common.finish(common.mesh_object("Flow", bm, [mat]), sharp_degrees=180.0)
