import bust
import common
import kit

HAIR = 0x8A5834


def build(pal):
    hair = common.material("Hair", HAIR, 0.45)
    cloth = common.material("Robe", 0x5B4A9E, 0.6)
    trim = common.material("Trim", 0xF2C14E, 0.3, metallic=0.8)
    base = kit.root()
    head = bust.face(pal, eye_gap=0.17, eye_r=0.095)
    cap = bust.hair_cap("Hair", hair, (0.56, 0.53, 0.58), 0.06, 1.78, nape=0.9)
    locks = [
        kit.sweep(f"Lock{i}", [(0.36 * s, -0.24, 1.74, 0.1), (0.48 * s, -0.22, 1.4, 0.12), (0.48 * s, -0.14, 1.06, 0.12), (0.4 * s, -0.1, 0.86, 0.06)], hair, sides=10, flat=0.7)
        for i, s in ((0, -1), (1, 1))
    ]
    back = kit.ellipsoid("HairBack", (0.52, 0.3, 0.5), (0, 0.24, 1.16), hair, 20, 12)
    part = kit.sweep("Part", [(-0.38, -0.3, 1.74, 0.06), (-0.1, -0.44, 1.84, 0.07), (0.06, -0.4, 1.9, 0.05)], hair, sides=8, flat=0.6, samples=3)
    for piece in [cap, *locks, back, part, *bust.brows(hair, lift=0.02, tilt=0.01)]:
        kit.attach(piece, head)
    kit.assemble(base, [head, *bust.torso(cloth, trim, pal, width=0.58)])


POSES = {"portrait": {}}
