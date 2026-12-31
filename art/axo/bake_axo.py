import math
import sys
import tempfile
from pathlib import Path

ART = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ART))
sys.path.insert(0, str(ART / "axo"))

import bpy
import common
from mathutils import Euler
from sprites import atlas, stage
from sprites.centre import fit_centre, mesh_points

import axo_model
import pond_model

AXO_FRAME = (300, 200)
AXO_YAW = -25.0
AXO_PITCH = 14.0
SWIM_POSES = 6
SHEET_WIDTH = 2048
SHEET_QUALITY = 82
ICON_FRAME = "pink-1"
PROP_PITCH = 18.0
BACKDROP = (860, 1864)
BACKDROP_QUALITY = 78

WATER_DEEP = 0x1E7FA6
WATER_HAZE = 0x6FD0E2
WATER_SKY = 0xD3F6FF
SUN = 0xFFF6DF
RIM = 0x9EEBFF
BOUNCE = 0xF2DDA0


def daylight():
    stage.gradient_world(BOUNCE, WATER_HAZE, WATER_SKY, 0.9)
    stage.sun("Sun", (28, 0, -24), SUN, 3.4, angle_deg=10)
    stage.sun("Rim", (-58, 0, 150), RIM, 2.2)
    stage.sun("Bounce", (160, 0, 10), BOUNCE, 0.6, specular=0.2)


def swim_phase(pose):
    return 2 * math.pi * pose / SWIM_POSES


def axo_camera_fit():
    points = []
    for pose in range(SWIM_POSES):
        common.reset()
        mesh = axo_model.axolotl("pink", swim_phase(pose))
        mesh.rotation_euler = (0, 0, math.radians(AXO_YAW))
        bpy.context.view_layer.update()
        points += mesh_points(mesh)
    stage.configure(*AXO_FRAME)
    cam = stage.ortho_camera(AXO_PITCH)
    fit_centre(cam, points)
    return cam.data.ortho_scale, cam.data.shift_x, cam.data.shift_y


def render_axo(look, pose, fit, path):
    common.reset()
    mesh = axo_model.axolotl(look, swim_phase(pose))
    if look == "pink" and pose == 0:
        common.export(ART / "axo/axo.glb", animations=False)
    mesh.rotation_euler = (0, 0, math.radians(AXO_YAW))
    stage.configure(*AXO_FRAME)
    stage.ray_traced()
    daylight()
    cam = stage.ortho_camera(AXO_PITCH)
    cam.data.ortho_scale, cam.data.shift_x, cam.data.shift_y = fit
    stage.render_to(path)


PROPS = {
    "pearl": ((96, 96), pond_model.pearl, False),
    "bubble": ((132, 132), pond_model.bubble, False),
    "shell": ((150, 120), pond_model.shell, True),
    "clam": ((150, 120), pond_model.clam, True),
    "stone": ((360, 230), pond_model.stone, True),
    "weed": ((120, 300), lambda: pond_model.weed(4, 7), True),
    "weedTall": ((150, 440), lambda: pond_model.weed(6, 11), True),
}


def render_prop(name, path):
    size, build, grounded = PROPS[name]
    common.reset()
    obj = build()
    common.export(ART / f"axo/{name}.glb", animations=False)
    stage.configure(*size)
    stage.ray_traced()
    daylight()
    cam = stage.ortho_camera(PROP_PITCH)
    if grounded:
        stage.fit_bottom_centre(cam, obj)
    else:
        fit_centre(cam, mesh_points(obj))
    stage.render_to(path)


def haze_volume():
    bpy.ops.mesh.primitive_cube_add(size=60.0, location=(0, 10, 10))
    box = bpy.context.active_object
    mat = bpy.data.materials.new("Water")
    mat.use_nodes = True
    tree = mat.node_tree
    tree.nodes.remove(tree.nodes["Principled BSDF"])
    volume = tree.nodes.new("ShaderNodeVolumePrincipled")
    volume.inputs["Color"].default_value = common.srgb(WATER_HAZE)
    volume.inputs["Density"].default_value = 0.035
    volume.inputs["Anisotropy"].default_value = 0.55
    tree.links.new(volume.outputs[0], tree.nodes["Material Output"].inputs["Volume"])
    box.data.materials.append(mat)


def backdrop(path):
    common.reset()
    scene = stage.configure(*BACKDROP)
    stage.ray_traced(96)
    scene.render.film_transparent = False
    scene.eevee.volumetric_tile_size = "4"
    scene.eevee.volumetric_end = 40.0
    scene.eevee.use_volumetric_shadows = True
    stage.gradient_world(WATER_DEEP, WATER_HAZE, WATER_SKY, 1.0)
    sun = stage.sun("Sun", (18, 0, -14), SUN, 3.6, angle_deg=3)
    sun.data.volume_factor = 2.0
    pond_model.sand_floor()
    pond_model.pebbles(26, 5, 5.0)
    for x, y, scale in ((-5.0, 14.0, 1.6), (4.5, 18.0, 2.2), (-1.0, 24.0, 2.8)):
        far = pond_model.stone(seed=int(x * 3 + y))
        far.location = (x, y, 0)
        far.scale = (scale, scale, scale)
    for x, width, tilt in ((-2.6, 0.2, 14), (-1.2, 0.3, 12), (0.4, 0.16, 11), (1.6, 0.26, 10), (3.0, 0.18, 9)):
        pond_model.light_shaft(x, width, tilt)
    haze_volume()
    data = bpy.data.cameras.new("Camera")
    data.lens = 30.0
    data.sensor_fit = "VERTICAL"
    cam = bpy.data.objects.new("Camera", data)
    cam.location = (0, -6.0, 1.6)
    cam.rotation_euler = Euler((math.radians(98), 0, 0))
    bpy.context.collection.objects.link(cam)
    scene.camera = cam
    stage.render_to(path)


def frames_into(folder, only):
    rendered = []
    fit = axo_camera_fit() if not only or any(n.split("-")[0] in axo_model.LOOKS for n in only) else None
    for look in axo_model.LOOKS:
        for pose in range(SWIM_POSES):
            name = f"{look}-{pose}"
            if not only or name in only:
                render_axo(look, pose, fit, folder / f"{name}.png")
                rendered.append((name, folder / f"{name}.png"))
    for name in PROPS:
        if not only or name in only:
            render_prop(name, folder / f"{name}.png")
            rendered.append((name, folder / f"{name}.png"))
    if not only or "backdrop" in only:
        backdrop(folder / "backdrop.png")
    return rendered


def main():
    argv = common.args()
    if argv:
        frames_into(Path(argv[0]), set(argv[1:]))
        return
    with tempfile.TemporaryDirectory() as tmp:
        folder = Path(tmp)
        rendered = dict(frames_into(folder, set()))
        axo = [(name, path) for name, path in rendered.items() if name not in PROPS]
        props = [(name, rendered[name]) for name in PROPS]
        atlas.pack(axo, "axo", max_width=SHEET_WIDTH, quality=SHEET_QUALITY)
        atlas.pack(props, "axo-props")
        atlas.write_webp(atlas.load_rgba(rendered[ICON_FRAME]), atlas.SPRITES / "axo-icon.webp")
        atlas.write_webp(atlas.load_rgba(folder / "backdrop.png"), atlas.SPRITES / "axo-pond.webp", BACKDROP_QUALITY)


main()
