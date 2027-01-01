import sys
import tempfile
from pathlib import Path

ART = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ART))
sys.path.insert(0, str(ART / "axo"))

import common
from sprites import atlas, stage
from sprites.centre import fit_centre, mesh_points

import trek_model
from bake_light import daylight

PROP_PITCH = 18.0
SHEET_WIDTH = 2048

PROPS = {
    "wall": ((300, 700), trek_model.wall, True),
    "door": ((260, 150), trek_model.door, True),
    "boulder": ((300, 300), trek_model.boulder, True),
    "fishSleep": ((320, 250), lambda: trek_model.fish(False), False),
    "fishAwake": ((320, 250), lambda: trek_model.fish(True), False),
    "conch": ((170, 150), trek_model.conch, True),
    "lampDim": ((130, 150), lambda: trek_model.lamp(False), True),
    "lampLit": ((130, 150), lambda: trek_model.lamp(True), True),
    "treasure": ((380, 300), trek_model.treasure, True),
    "pad": ((220, 110), lambda: trek_model.pad(False), True),
    "padLit": ((220, 110), lambda: trek_model.pad(True), True),
    "gate": ((200, 260), trek_model.kelp_gate, True),
    "glowShell": ((110, 110), trek_model.glow_shell, False),
    "gateBlock": ((240, 190), trek_model.gate_block, True),
    "flow": ((200, 70), trek_model.flow, False),
}
MODELS = {"wall", "door", "boulder", "fishAwake", "conch", "lampLit", "treasure", "pad", "gate", "glowShell", "gateBlock"}


def render_prop(name, path):
    size, build, grounded = PROPS[name]
    common.reset()
    obj = build()
    if name in MODELS:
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


def main():
    argv = common.args()
    if argv:
        folder = Path(argv[0])
        for name in argv[1:] or PROPS:
            render_prop(name, folder / f"{name}.png")
        return
    with tempfile.TemporaryDirectory() as tmp:
        folder = Path(tmp)
        frames = []
        for name in PROPS:
            render_prop(name, folder / f"{name}.png")
            frames.append((name, folder / f"{name}.png"))
        atlas.pack(frames, "axo-trek", max_width=SHEET_WIDTH)


main()
