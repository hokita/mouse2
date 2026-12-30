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
STEER_DEG = [-10, -20 / 3, -10 / 3, 0, 10 / 3, 20 / 3, 10]
STRIPE_WHITE = 0xF4F1EA
LIVERIES = {
    "player": (0xFFB347, True),
    "rose": (0xFF5F7E, False),
    "violet": (0x9D7BFF, False),
    "cyan": (0x45E0FF, False),
}


def bake_cars(frames_dir):
    common.reset()
    stage.configure(*CAR_FRAME)
    lighting.sunset()
    car, paint, stripe = car_model.build_car(LIVERIES["player"][0])
    cam = stage.ortho_camera(CAR_PITCH_DEG)
    stage.fit_bottom_centre(cam, car, [math.radians(STEER_DEG[0]), math.radians(STEER_DEG[-1])])
    frames = []
    for livery, (color, striped) in LIVERIES.items():
        shapes.set_base_color(paint, color)
        shapes.set_base_color(stripe, STRIPE_WHITE if striped else color)
        for index, degrees in enumerate(STEER_DEG):
            car.rotation_euler = (0, 0, math.radians(-degrees))
            path = frames_dir / f"car-{livery}-{index}.png"
            stage.render_to(path)
            frames.append((path.stem, path))
    car.rotation_euler = (0, 0, 0)
    shapes.set_base_color(paint, LIVERIES["player"][0])
    shapes.set_base_color(stripe, STRIPE_WHITE)
    common.export(HERE / "car.glb", animations=False)
    return frames


def bake_palm(frames_dir, name):
    common.reset()
    stage.configure(*PALM_FRAME)
    lighting.sunset()
    palm = palm_model.build_palm(name)
    stage.fit_bottom_centre(stage.ortho_camera(PALM_PITCH_DEG), palm)
    path = frames_dir / f"{name}.png"
    stage.render_to(path)
    common.export(HERE / f"{name}.glb", animations=False)
    return (name, path)


def main():
    with tempfile.TemporaryDirectory() as tmp:
        frames_dir = Path(tmp)
        frames = bake_cars(frames_dir) + [bake_palm(frames_dir, name) for name in palm_model.PALMS]
        atlas.pack(frames, "car")


main()
