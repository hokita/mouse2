import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))

import common
import render_previews


def main():
    scene = render_previews.setup(common.MODELS / "ship.glb")
    render_previews.camera(scene, (0, -1.3, 2.6), (0, 0, 0), ortho=2.3)
    render_previews.render(scene, common.MODELS / "ship-icon.png", (144, 144))


main()
