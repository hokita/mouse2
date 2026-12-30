import math
import sys
import tempfile
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path[:0] = [str(HERE.parent), str(HERE)]

import car_model
import common
import lighting
import palm_model
import shapes
from sprites import atlas, stage

CAR_FRAME = (180, 150)
PALM_FRAME = (312, 516)
CAR_PITCH_DEG = 20
PALM_PITCH_DEG = 6
STEER_FRAMES = 13
MAX_STEER_DEG = 10
ROLL_PER_STEER = 0.3
STRIPE_WHITE = 0xF4F1EA
PLAYER = (0xFFB347, True)
TRAFFIC = {
    "rose": 0xFF5F7E,
    "violet": 0x9D7BFF,
    "cyan": 0x45E0FF,
}


def steer_degrees():
    centre = (STEER_FRAMES - 1) / 2
    return [MAX_STEER_DEG * (index - centre) / centre for index in range(STEER_FRAMES)]


def steer_pose(degrees):
    return (0.0, math.radians(-ROLL_PER_STEER * degrees), math.radians(-degrees))


def paint(paint_mat, stripe_mat, color, striped):
    shapes.set_base_color(paint_mat, color)
    shapes.set_base_color(stripe_mat, STRIPE_WHITE if striped else color)


def render_pose(car, frames_dir, name, degrees):
    car.rotation_euler = steer_pose(degrees)
    path = frames_dir / f"{name}.png"
    stage.render_to(path)
    return (path.stem, path)


def bake_cars(frames_dir):
    common.reset()
    stage.configure(*CAR_FRAME)
    stage.ray_traced()
    lighting.sunset()
    car, paint_mat, stripe_mat = car_model.build_car(PLAYER[0])
    cam = stage.ortho_camera(CAR_PITCH_DEG)
    stage.fit_bottom_centre(cam, car, [steer_pose(d) for d in steer_degrees()])
    paint(paint_mat, stripe_mat, *PLAYER)
    frames = [render_pose(car, frames_dir, f"car-player-{i}", d) for i, d in enumerate(steer_degrees())]
    for livery, color in TRAFFIC.items():
        paint(paint_mat, stripe_mat, color, False)
        frames.append(render_pose(car, frames_dir, f"car-{livery}", 0))
    car.rotation_euler = (0, 0, 0)
    paint(paint_mat, stripe_mat, *PLAYER)
    common.export(HERE / "car.glb", animations=False)
    return frames


def bake_palm(frames_dir, name):
    common.reset()
    stage.configure(*PALM_FRAME)
    stage.ray_traced()
    lighting.sunset()
    palm = palm_model.build_palm(name)
    stage.fit_bottom_centre(stage.ortho_camera(PALM_PITCH_DEG), palm)
    path = frames_dir / f"{name}.png"
    stage.render_to(path)
    common.export(HERE / f"{name}.glb", animations=False)
    return (name, path)


def main():
    preview = common.args()
    with tempfile.TemporaryDirectory() as tmp:
        frames_dir = Path(tmp)
        frames = bake_cars(frames_dir) + [bake_palm(frames_dir, name) for name in palm_model.PALMS]
        if preview:
            atlas.pack(frames, "car", out_dir=Path(preview[0]))
        else:
            atlas.pack(frames, "car")


main()
