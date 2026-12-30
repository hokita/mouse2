import math
import sys
from pathlib import Path

import bpy
from mathutils import Vector

sys.path.insert(0, str(Path(__file__).resolve().parent))

import common

HAZARDS = {"violet": 0x9D7BFF, "amber": 0xFFB347, "mint": 0x5EF2A8, "rose": 0xFF5F7E}


def setup(glb):
    common.reset()
    bpy.ops.import_scene.gltf(filepath=str(glb))
    scene = bpy.context.scene
    scene.render.engine = "BLENDER_EEVEE"
    scene.render.film_transparent = True
    scene.render.image_settings.file_format = "PNG"
    scene.render.image_settings.color_mode = "RGBA"
    scene.view_settings.view_transform = "Standard"
    world = bpy.data.worlds.new("World")
    world.use_nodes = True
    background = world.node_tree.nodes["Background"]
    background.inputs["Color"].default_value = common.srgb(0x2A3060)
    background.inputs["Strength"].default_value = 0.6
    scene.world = world
    for name, energy, color, rotation in (
        ("Key", 3.2, 0xFFFFFF, (40, -25, 20)),
        ("Rim", 2.4, 0x9D7BFF, (-65, 30, 0)),
        ("Fill", 0.8, 0x45E0FF, (70, 60, 180)),
    ):
        light = bpy.data.objects.new(name, bpy.data.lights.new(name, "SUN"))
        light.data.energy = energy
        light.data.color = common.srgb(color)[:3]
        light.rotation_euler = tuple(math.radians(r) for r in rotation)
        scene.collection.objects.link(light)
    return scene


def camera(scene, location, target, ortho=None, lens=60):
    cam = bpy.data.objects.new("Cam", bpy.data.cameras.new("Cam"))
    scene.collection.objects.link(cam)
    cam.location = location
    cam.rotation_euler = (Vector(target) - Vector(location)).to_track_quat("-Z", "Y").to_euler()
    if ortho:
        cam.data.type = "ORTHO"
        cam.data.ortho_scale = ortho
    else:
        cam.data.lens = lens
    scene.camera = cam
    return cam


def render(scene, path, size):
    scene.render.resolution_x, scene.render.resolution_y = size
    scene.render.filepath = str(path)
    bpy.ops.render.render(write_still=True)


def tint(color):
    for mat in bpy.data.materials:
        if mat.name == "Crystal":
            bsdf = mat.node_tree.nodes["Principled BSDF"]
            bsdf.inputs["Base Color"].default_value = common.srgb(color)
            bsdf.inputs["Emission Color"].default_value = common.srgb(color)


def main():
    glb, out = (Path(a) for a in common.args()[:2])
    out.mkdir(parents=True, exist_ok=True)
    kind = glb.stem
    scene = setup(glb)
    roots = [o for o in bpy.data.objects if o.parent is None and o.type in {"ARMATURE", "MESH", "EMPTY"}]
    span = {"ship": 2.6, "shard": 2.6, "boss": 2.4}[kind]

    cam = camera(scene, (2.6, -2.8, 2.2), (0, -0.05, 0), lens=58 if kind != "boss" else 48)
    if kind == "shard":
        tint(HAZARDS["violet"])
    render(scene, out / f"{kind}-hero.png", (900, 700))
    bpy.data.objects.remove(cam)

    camera(scene, (0, -1.3, 2.6), (0, 0, 0), ortho=span)
    if kind == "ship":
        for name, deg in (("roll-left", -30), ("level", 0), ("roll-right", 30)):
            for root in roots:
                root.rotation_mode = "XYZ"
                root.rotation_euler = (0, math.radians(deg), 0)
            render(scene, out / f"ship-game-{name}.png", (240, 240))
    elif kind == "shard":
        for name, color in HAZARDS.items():
            tint(color)
            render(scene, out / f"shard-game-{name}.png", (144, 240))
    else:
        render(scene, out / "boss-game.png", (460, 240))


if __name__ == "__main__":
    main()
