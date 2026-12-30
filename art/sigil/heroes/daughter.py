import bust
import common
import kit

HAIR = 0x24252F


def build(pal):
    hair = common.material("Hair", HAIR, 0.42)
    cloth = common.material("Tunic", 0xE07A9C, 0.6)
    trim = common.material("Trim", 0xFFF1E6, 0.5)
    ribbon = common.material("Ribbon", 0xFF5F7E, 0.4)
    base = kit.root()
    head = bust.face(pal, eye_r=0.105)
    cap = bust.hair_cap("Hair", hair, (0.55, 0.52, 0.56), 0.06, 1.7)
    fringe = kit.sweep("Fringe", [(-0.4, -0.3, 1.74, 0.07), (-0.2, -0.42, 1.74, 0.09), (0.0, -0.45, 1.74, 0.09), (0.2, -0.42, 1.74, 0.09), (0.4, -0.3, 1.74, 0.07)], hair, sides=10, flat=0.55)
    bunches = [kit.ellipsoid(f"Bunch{i}", (0.2, 0.2, 0.24), (0.62 * s, 0.1, 1.7), hair, 18, 12, rot=(0, 20 * s, 0)) for i, s in ((0, -1), (1, 1))]
    ties = [kit.ellipsoid(f"Tie{i}", (0.07, 0.09, 0.09), (0.47 * s, 0.06, 1.74), ribbon, 12, 8) for i, s in ((0, -1), (1, 1))]
    for part in [cap, fringe, *bunches, *ties, *bust.brows(hair)]:
        kit.attach(part, head)
    kit.assemble(base, [head, *bust.torso(cloth, trim, pal, width=0.56)])


POSES = {"portrait": {}}
