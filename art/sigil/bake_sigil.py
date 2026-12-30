import importlib
import math
import sys
import tempfile
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent))
sys.path.insert(0, str(HERE))
sys.path.insert(0, str(HERE / "heroes"))

import bpy
import common
import kit
from bpy_extras.object_utils import world_to_camera_view
from sprites import atlas, stage

FOES = ("blob", "imp", "wisp", "crab", "shade", "golem", "wyrm", "drake", "crown")
HEROES = ("daughter", "dad", "mom")
FOE_PX = 312
HERO_PX = 160
SHEET_WIDTH = 2048
FIT_MARGIN = 0.04
YAW_DEG = -16
ICON_FRAME = "drake-idle-0"
MODELS = HERE / "models"


def light_rig():
    stage.world(0x1B2246, 0.55)
    stage.sun("Key", (48, 0, -38), 0xFFF3E0, 3.6, angle_deg=4)
    stage.sun("Fill", (62, 0, 128), 0x8FA4FF, 0.9, angle_deg=30)
    stage.sun("Rim", (-62, 0, 18), 0xDCE8FF, 4.5, angle_deg=6)


def screen_bounds(cam, meshes):
    scene = bpy.context.scene
    depsgraph = bpy.context.evaluated_depsgraph_get()
    us, vs = [], []
    for obj in meshes:
        evaluated = obj.evaluated_get(depsgraph)
        for v in evaluated.data.vertices:
            p = world_to_camera_view(scene, cam, evaluated.matrix_world @ v.co)
            us.append(p.x)
            vs.append(p.y)
    return min(us), max(us), min(vs), max(vs)


def fit_centre(cam, objects, poses):
    meshes = [o for o in objects if o.type == "MESH"]
    probe = 10.0
    cam.data.ortho_scale = probe
    cam.data.shift_x = cam.data.shift_y = 0.0
    boxes = []
    for pose in poses.values():
        kit.apply_pose(objects, pose)
        boxes.append(screen_bounds(cam, meshes))
    u0 = min(b[0] for b in boxes)
    u1 = max(b[1] for b in boxes)
    v0 = min(b[2] for b in boxes)
    v1 = max(b[3] for b in boxes)
    fitted = max(u1 - u0, v1 - v0) * probe * (1 + 2 * FIT_MARGIN)
    cam.data.ortho_scale = fitted
    cam.data.shift_x = ((u0 + u1) / 2 - 0.5) * probe / fitted
    cam.data.shift_y = ((v0 + v1) / 2 - 0.5) * probe / fitted


def bake(kind, name, size, out):
    common.reset()
    stage.configure(size, size)
    stage.ray_traced()
    light_rig()
    cam = stage.ortho_camera(8)
    module = importlib.import_module(f"{kind}.{name}")
    module.build(kit.Palette(module.ELEMENT) if kind == "foes" else kit.FacePalette())
    common.export(MODELS / f"{name}.glb", animations=False)
    objects = list(bpy.data.objects)
    bpy.data.objects["Root"].rotation_euler = (0, 0, math.radians(YAW_DEG))
    fit_centre(cam, objects, module.POSES)
    rendered = []
    for pose_name, pose in module.POSES.items():
        kit.apply_pose(objects, pose)
        frame = f"{name}-{pose_name}" if len(module.POSES) > 1 else name
        path = out / f"{frame}.png"
        stage.render_to(path)
        rendered.append((frame, path))
    return rendered


def preview(wanted, out):
    for name in wanted:
        kind = "foes" if name in FOES else "heroes"
        bake(kind, name, FOE_PX if kind == "foes" else HERO_PX, out)


def main():
    options = common.args()
    if options:
        out = Path(options[0])
        out.mkdir(parents=True, exist_ok=True)
        preview(options[1:] or [*FOES, *HEROES], out)
        return
    with tempfile.TemporaryDirectory(prefix="sigil-") as scratch:
        out = Path(scratch)
        foe_frames = [frame for f in FOES for frame in bake("foes", f, FOE_PX, out)]
        hero_frames = [frame for h in HEROES for frame in bake("heroes", h, HERO_PX, out)]
        atlas.pack(foe_frames, "sigil-foes", max_width=SHEET_WIDTH)
        atlas.write_webp(atlas.load_rgba(dict(foe_frames)[ICON_FRAME]), atlas.SPRITES / "sigil-icon.webp")
        atlas.pack(hero_frames, "sigil-heroes")


main()
