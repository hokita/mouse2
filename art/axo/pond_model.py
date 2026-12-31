import math
import random

import bmesh
import bpy
import common
from mathutils import Vector
from mathutils.noise import noise
from sprites.nodes import map_range, mix_rgb, position, ramp, shade
from sprites.shapes import sphere

SAND = 0xDDC287
SHAFT_ALPHA = 0.22
STONE = 0x8D939C
WEED = 0x4FB46A
PEARL = 0xFFF3F6
PEARL_SHEEN = 0xFFB8D0
SHELL = 0xFFC9A8
SHELL_RIB = 0xF59B7A


def pearl():
    mat = bpy.data.materials.new("Pearl")
    mat.use_nodes = True
    tree = mat.node_tree
    bsdf = tree.nodes["Principled BSDF"]
    bsdf.inputs["Roughness"].default_value = 0.16
    bsdf.inputs["Coat Weight"].default_value = 1.0
    bsdf.inputs["Sheen Weight"].default_value = 0.6
    bsdf.inputs["Sheen Tint"].default_value = common.srgb(PEARL_SHEEN)
    bsdf.inputs["Emission Color"].default_value = common.srgb(PEARL)
    bsdf.inputs["Emission Strength"].default_value = 0.15
    facing = tree.nodes.new("ShaderNodeLayerWeight")
    facing.inputs["Blend"].default_value = 0.4
    tone = ramp(tree, facing.outputs["Facing"], ((0.0, common.srgb(PEARL)), (1.0, common.srgb(PEARL_SHEEN))))
    tree.links.new(tone, bsdf.inputs["Base Color"])
    return sphere("Pearl", Vector((0, 0, 0)), 0.5, mat, (1, 1, 1), 32, 20)


def bubble():
    mat = bpy.data.materials.new("Bubble")
    mat.use_nodes = True
    tree = mat.node_tree
    bsdf = tree.nodes["Principled BSDF"]
    bsdf.inputs["Base Color"].default_value = (0.9, 0.98, 1.0, 1.0)
    bsdf.inputs["Roughness"].default_value = 0.02
    bsdf.inputs["IOR"].default_value = 1.1
    facing = tree.nodes.new("ShaderNodeLayerWeight")
    facing.inputs["Blend"].default_value = 0.12
    alpha = map_range(tree, facing.outputs["Fresnel"], 0.0, 1.0)
    edge = tree.nodes.new("ShaderNodeMath")
    edge.operation = "ADD"
    edge.inputs[1].default_value = 0.03
    tree.links.new(alpha, edge.inputs[0])
    tree.links.new(edge.outputs[0], bsdf.inputs["Alpha"])
    mat.surface_render_method = "BLENDED"
    return sphere("Bubble", Vector((0, 0, 0)), 0.5, mat, (1, 1, 1), 32, 20)


def shell_material():
    mat = bpy.data.materials.new("Shell")
    mat.use_nodes = True
    tree = mat.node_tree
    bsdf = tree.nodes["Principled BSDF"]
    bsdf.inputs["Roughness"].default_value = 0.35
    bsdf.inputs["Coat Weight"].default_value = 0.4
    xyz = position(tree)
    radial = tree.nodes.new("ShaderNodeMath")
    radial.operation = "ARCTAN2"
    tree.links.new(xyz["X"], radial.inputs[0])
    tree.links.new(xyz["Y"], radial.inputs[1])
    ribs = tree.nodes.new("ShaderNodeMath")
    ribs.operation = "SINE"
    times = tree.nodes.new("ShaderNodeMath")
    times.operation = "MULTIPLY"
    times.inputs[1].default_value = 14.0
    tree.links.new(radial.outputs[0], times.inputs[0])
    tree.links.new(times.outputs[0], ribs.inputs[0])
    tone = ramp(tree, map_range(tree, ribs.outputs[0], -1.0, 1.0), ((0.0, common.srgb(SHELL_RIB)), (1.0, common.srgb(SHELL))))
    tree.links.new(tone, bsdf.inputs["Base Color"])
    return mat


def scallop_half(mat, tilt, name):
    bm = bmesh.new()
    rings, steps = 8, 28
    centre = bm.verts.new((0, 0, 0))
    grid = []
    for r in range(1, rings + 1):
        t = r / rings
        row = []
        for k in range(steps + 1):
            a = math.radians(-70 + 140 * k / steps)
            ridge = 0.04 * t * abs(math.sin(7 * a * 2))
            row.append(bm.verts.new((t * math.sin(a), t * math.cos(a), 0.32 * math.sin(math.pi * t) * (1 - 0.3 * abs(a)) + ridge)))
        grid.append(row)
    for k in range(steps):
        bm.faces.new((centre, grid[0][k], grid[0][k + 1]))
    for inner, outer in zip(grid, grid[1:]):
        for k in range(steps):
            bm.faces.new((inner[k], outer[k], outer[k + 1], inner[k + 1]))
    obj = common.mesh_object(name, bm, [mat])
    obj.modifiers.new("Solidify", "SOLIDIFY").thickness = 0.04
    common.finish(obj, sharp_degrees=180.0)
    obj.rotation_euler = (math.radians(tilt), 0, 0)
    return obj


SHELL_OPEN_DEG = -60
CLAM_SHUT_DEG = -12


def shell(lid_deg=SHELL_OPEN_DEG):
    mat = shell_material()
    base = scallop_half(mat, 180, "ShellBase")
    base.location = (0, 0, 0.3)
    lid = scallop_half(mat, lid_deg, "ShellLid")
    lid.location = (0, 0, 0.3)
    common.activate(base)
    bpy.ops.object.transform_apply(location=True, rotation=True)
    common.activate(lid)
    bpy.ops.object.transform_apply(location=True, rotation=True)
    return common.join([base, lid], "Shell")


def clam():
    obj = shell(CLAM_SHUT_DEG)
    obj.rotation_euler = (0, 0, math.pi)
    common.activate(obj)
    bpy.ops.object.transform_apply(rotation=True)
    return obj


def stone_material(name, color):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    tree = mat.node_tree
    bsdf = tree.nodes["Principled BSDF"]
    bsdf.inputs["Roughness"].default_value = 0.7
    grain = tree.nodes.new("ShaderNodeTexNoise")
    grain.inputs["Scale"].default_value = 2.5
    grain.inputs["Detail"].default_value = 3.0
    tone = ramp(tree, grain.outputs["Fac"], ((0.3, common.srgb(shade(color, -0.14))), (0.7, common.srgb(shade(color, 0.1)))))
    tree.links.new(tone, bsdf.inputs["Base Color"])
    moss = map_range(tree, position(tree)["Z"], 0.55, 0.9)
    tree.links.new(mix_rgb(tree, moss, tone, common.srgb(shade(WEED, -0.2))), bsdf.inputs["Base Color"])
    return mat


def stone(seed=3):
    bm = bmesh.new()
    bmesh.ops.create_icosphere(bm, subdivisions=4, radius=1.0)
    for v in bm.verts:
        n = noise(v.co * 1.6 + Vector((seed, seed, seed)))
        v.co = Vector((v.co.x * 1.5, v.co.y * 0.9, max(v.co.z, -0.2) * 0.85)) * (1 + 0.16 * n)
    obj = common.mesh_object("Stone", bm, [stone_material("Stone", STONE)])
    return common.finish(obj, sharp_degrees=180.0)


def weed_material():
    mat = bpy.data.materials.new("Weed")
    mat.use_nodes = True
    tree = mat.node_tree
    bsdf = tree.nodes["Principled BSDF"]
    bsdf.inputs["Roughness"].default_value = 0.5
    bsdf.inputs["Subsurface Weight"].default_value = 0.3
    tone = ramp(tree, map_range(tree, position(tree)["Z"], 0.0, 3.0), (
        (0.0, common.srgb(shade(WEED, -0.5))), (0.5, common.srgb(WEED)), (1.0, common.srgb(shade(WEED, 0.35))),
    ))
    tree.links.new(tone, bsdf.inputs["Base Color"])
    return mat


def ribbon(base_x, lean, height, width, mat, seed):
    bm = bmesh.new()
    steps = 14
    sections = []
    for i in range(steps + 1):
        t = i / steps
        x = base_x + lean * t * t + 0.08 * math.sin(t * 6 + seed)
        half = width * (1 - 0.75 * t) * (0.7 + 0.3 * math.sin(t * 9 + seed))
        sections.append(((x - half, 0.0, height * t), (x + half, 0.0, height * t)))
    for a, b in zip(sections, sections[1:]):
        bm.faces.new([bm.verts.new(p) for p in (a[0], a[1], b[1], b[0])])
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-6)
    obj = common.mesh_object("Ribbon", bm, [mat])
    obj.modifiers.new("Solidify", "SOLIDIFY").thickness = 0.02
    return common.finish(obj, sharp_degrees=180.0)


def weed(blades, seed):
    rng = random.Random(seed)
    mat = weed_material()
    parts = []
    for k in range(blades):
        parts.append(ribbon(rng.uniform(-0.35, 0.35), rng.uniform(-0.5, 0.5), rng.uniform(2.0, 3.0), rng.uniform(0.17, 0.26), mat, rng.uniform(0, 6)))
    return common.join(parts, "Weed")


def sand_material():
    mat = bpy.data.materials.new("Sand")
    mat.use_nodes = True
    tree = mat.node_tree
    bsdf = tree.nodes["Principled BSDF"]
    bsdf.inputs["Roughness"].default_value = 0.9
    grain = tree.nodes.new("ShaderNodeTexNoise")
    grain.inputs["Scale"].default_value = 60.0
    tone = ramp(tree, grain.outputs["Fac"], ((0.4, common.srgb(shade(SAND, -0.08))), (0.6, common.srgb(shade(SAND, 0.08)))))
    tree.links.new(tone, bsdf.inputs["Base Color"])
    waves = tree.nodes.new("ShaderNodeTexWave")
    waves.inputs["Scale"].default_value = 1.4
    waves.inputs["Distortion"].default_value = 4.0
    bump = tree.nodes.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value = 0.35
    tree.links.new(waves.outputs["Fac"], bump.inputs["Height"])
    tree.links.new(bump.outputs["Normal"], bsdf.inputs["Normal"])
    return mat


def sand_floor():
    bm = bmesh.new()
    bmesh.ops.create_grid(bm, x_segments=60, y_segments=60, size=30.0)
    for v in bm.verts:
        v.co.z = 0.35 * noise(Vector((v.co.x * 0.15, v.co.y * 0.15, 0.0)))
    obj = common.mesh_object("Sand", bm, [sand_material()])
    return common.finish(obj, sharp_degrees=180.0)


def pebbles(count, seed, spread):
    rng = random.Random(seed)
    mat = stone_material("Pebble", shade(STONE, 0.15))
    parts = []
    for _ in range(count):
        size = rng.uniform(0.06, 0.14)
        centre = Vector((rng.uniform(-spread, spread), rng.uniform(-2.0, 8.0), size * 0.4))
        parts.append(sphere("Pebble", centre, size, mat, (1.3, 1.0, 0.7), 10, 6))
    return common.join(parts, "Pebbles")


def light_shaft(x, width, tilt_deg):
    mat = bpy.data.materials.new("Shaft")
    mat.use_nodes = True
    tree = mat.node_tree
    bsdf = tree.nodes["Principled BSDF"]
    bsdf.inputs["Base Color"].default_value = (1.0, 1.0, 1.0, 1.0)
    bsdf.inputs["Emission Color"].default_value = (1.0, 1.0, 0.95, 1.0)
    bsdf.inputs["Emission Strength"].default_value = 0.8
    fade = map_range(tree, position(tree)["Z"], 0.0, 1.0)
    across = tree.nodes.new("ShaderNodeSeparateXYZ")
    tree.links.new(tree.nodes.new("ShaderNodeTexCoord").outputs["Generated"], across.inputs[0])
    edge = ramp(tree, across.outputs["X"], ((0.0, (0.0, 0.0, 0.0, 1.0)), (0.5, (1.0, 1.0, 1.0, 1.0)), (1.0, (0.0, 0.0, 0.0, 1.0))))
    soft = tree.nodes.new("ShaderNodeMath")
    soft.operation = "MULTIPLY"
    tree.links.new(fade, soft.inputs[0])
    tree.links.new(edge, soft.inputs[1])
    strength = tree.nodes.new("ShaderNodeMath")
    strength.operation = "MULTIPLY"
    strength.inputs[1].default_value = SHAFT_ALPHA
    tree.links.new(soft.outputs[0], strength.inputs[0])
    tree.links.new(strength.outputs[0], bsdf.inputs["Alpha"])
    mat.surface_render_method = "BLENDED"
    bm = bmesh.new()
    corners = [bm.verts.new(p) for p in ((-width, 0, 0), (width, 0, 0), (width * 1.6, 0, 1), (-width * 1.6, 0, 1))]
    bm.faces.new(corners)
    obj = common.mesh_object("Shaft", bm, [mat])
    obj.scale = (1, 1, 16)
    obj.location = (x, 7.0, -1.0)
    obj.rotation_euler = (0, math.radians(tilt_deg), 0)
    return obj
