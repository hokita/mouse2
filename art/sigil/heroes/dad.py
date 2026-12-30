import bust
import common
import kit

HAIR = 0x1E1F28


def build(pal):
    hair = common.material("Hair", HAIR, 0.5)
    cloth = common.material("Jerkin", 0x7A5236, 0.7)
    trim = common.material("Steel", 0xC9CED8, 0.3, metallic=0.85)
    base = kit.root()
    head = bust.face(pal, square=0.35, eye_gap=0.19, eye_r=0.085)
    cap = bust.hair_cap("Hair", hair, (0.53, 0.5, 0.5), 0.12, 1.84, nape=1.3)
    quiff = kit.sweep("Quiff", [(-0.3, -0.3, 1.86, 0.06), (0.0, -0.4, 1.9, 0.08), (0.28, -0.32, 1.88, 0.06)], hair, sides=8, flat=0.6, samples=3)
    burns = [kit.ellipsoid(f"Sideburn{i}", (0.05, 0.08, 0.12), (0.47 * s, -0.08, 1.5), hair, 10, 8) for i, s in ((0, -1), (1, 1))]
    for part in [cap, quiff, *burns, *bust.brows(hair, lift=0.01, tilt=-0.01)]:
        kit.attach(part, head)
    neck, chest = bust.torso(cloth, trim, pal, width=0.7)
    pads = [kit.ellipsoid(f"Pauldron{i}", (0.24, 0.26, 0.16), (0.54 * s, 0.06, 0.9), trim, 18, 10, rot=(0, -24 * s, 0)) for i, s in ((0, -1), (1, 1))]
    for pad in pads:
        kit.attach(pad, chest)
    kit.assemble(base, [head, neck, chest])


POSES = {"portrait": {}}
