import math

import kit

ELEMENT = "leaf"

ROBE = [(0.0, 0.0), (0.62, 0.02), (0.64, 0.16), (0.56, 0.5), (0.48, 0.86), (0.44, 1.14), (0.36, 1.4), (0.2, 1.62), (0.0, 1.7)]


def hem(p):
    x, y, z = p
    if z > 0.3:
        return p
    a = math.atan2(y, x)
    drop = 0.12 * (0.5 + 0.5 * math.sin(a * 7)) * (0.3 - z) / 0.3
    return (x, y, z - drop)


def build(pal):
    base = kit.root()
    robe = kit.lathe("Robe", ROBE, pal.body, base=(0, 0, 0.22), sides=40)
    kit.warp(robe, hem)
    kit.warp(robe, lambda p: (p[0], p[1] + 0.25 * max(p[2] - 1.5, 0) ** 2, p[2]))
    tip = kit.sweep("HoodTip", [(0, 0.04, 1.84, 0.1), (0, 0.24, 2.0, 0.06), (0.1, 0.44, 1.98, 0.03), (0.16, 0.5, 1.86, 0.0)], pal.body, sides=10)
    face = kit.ellipsoid("Face", (0.3, 0.12, 0.3), (0, -0.4, 1.36), pal.pupil, 24, 14)
    eyes = [kit.ellipsoid(f"Eye{i}", (0.07, 0.04, 0.09), (0.11 * s, -0.5, 1.38), pal.glow, 12, 8) for i, s in ((0, -1), (1, 1))]
    trim = kit.sweep(
        "Trim",
        [(0.3 * math.cos(a), -0.36 + 0.1 * math.sin(a) ** 2, 1.36 + 0.32 * math.sin(a), 0.05) for a in [k * 2 * math.pi / 20 for k in range(21)]],
        pal.pale,
        sides=8,
        samples=1,
    )
    leaves = [
        kit.membrane(
            f"Leaf{k}",
            [(x, y, z), (x + 0.16 * d, y - 0.04, z + 0.1), (x + 0.32 * d, y - 0.02, z + 0.04), (x + 0.18 * d, y, z - 0.06)],
            pal.deep,
            0.025,
        )
        for k, (x, y, z, d) in enumerate(((0.42, -0.2, 1.0, 1), (-0.44, -0.18, 0.82, -1), (0.2, -0.5, 0.5, 1)))
    ]
    hands = [
        kit.ellipsoid(f"Hand{i}", (0.12, 0.1, 0.14), (0.74 * s, -0.34, 0.86), pal.deep, 16, 10)
        for i, s in ((0, -1), (1, 1))
    ]
    claws = [
        kit.sweep(f"Talon{i}{k}", [(0.74 * s + dx, -0.4, 0.76, 0.03), (0.76 * s + dx, -0.46, 0.6, 0.0)], pal.accent, sides=6, samples=1)
        for i, s in ((0, -1), (1, 1))
        for k, dx in enumerate((-0.06, 0.0, 0.06))
    ]
    for i in (0, 1):
        for k in range(3):
            kit.attach(claws[i * 3 + k], hands[i])
    for part in [tip, face, *eyes, trim, *leaves]:
        kit.attach(part, robe)
    kit.assemble(base, [robe, *hands])


POSES = {
    "idle-0": {},
    "idle-1": {
        "Root": {"t": (0, 0, 0.08)},
        "Robe": {"r": (0, 3, 0)},
        "Hand0": {"t": (-0.04, 0, 0.08)},
        "Hand1": {"t": (0.04, 0, -0.04)},
    },
    "hit": {
        "Root": {"r": (-14, 0, 0), "t": (0, 0.14, 0)},
        "Robe": {"s": (1.06, 1.06, 0.94)},
        "Eye0": {"s": (1.2, 1, 0.3)},
        "Eye1": {"s": (1.2, 1, 0.3)},
        "Hand0": {"t": (-0.12, 0.06, 0.2)},
        "Hand1": {"t": (0.12, 0.06, 0.2)},
    },
}
