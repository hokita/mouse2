import math

import kit

ELEMENT = "water"


def ring(name, radius, z, tilt, mat):
    points = []
    for k in range(25):
        a = 2 * math.pi * k / 24
        x, y = radius * math.cos(a), radius * math.sin(a) * 0.45
        points.append((x, y, z + math.sin(a) * tilt, 0.035))
    obj = kit.sweep(name, points, mat, sides=8, samples=1)
    kit.move_pivot(obj, (0, 0, z))
    return obj


def build(pal):
    base = kit.root()
    profile = [(0.0, 0.0), (0.4, 0.08), (0.56, 0.34), (0.5, 0.66), (0.3, 1.0), (0.14, 1.3), (0.0, 1.6)]
    body = kit.lathe("Body", profile, pal.gloss, base=(0, 0, 0.2), sides=32)
    kit.warp(body, lambda p: (p[0] + 0.12 * max(p[2] - 0.9, 0) ** 2 * 3, p[1], p[2]))
    core = kit.ellipsoid("Core", (0.26, 0.2, 0.3), (0, -0.04, 0.5), pal.glow, 18, 12)
    eyes = [kit.eye(f"Eye{i}", (0.18 * s, -0.42, 0.78), 0.13, pal, look=(0.2 * s, -1, 0)) for i, s in ((0, -1), (1, 1))]
    mouth = kit.ellipsoid("Mouth", (0.06, 0.04, 0.05), (0, -0.5, 0.58), pal.pupil, 10, 8)
    halo = ring("Halo", 0.82, 0.46, 0.16, pal.pale)
    drops = [kit.ellipsoid(f"Drop{i}", (0.09, 0.09, 0.12), pos, pal.glow, 12, 8) for i, pos in enumerate(((-0.78, -0.22, 0.6), (0.72, 0.2, 0.36)))]
    for drop in drops:
        kit.attach(drop, halo)
    for part in [core, *eyes, mouth]:
        kit.attach(part, body)
    kit.assemble(base, [body, halo])


POSES = {
    "idle-0": {},
    "idle-1": {"Root": {"t": (0, 0, 0.08)}, "Body": {"s": (0.97, 0.97, 1.04)}, "Halo": {"r": (0, 0, 40)}},
    "hit": {
        "Root": {"r": (-14, 0, 0), "t": (0, 0.12, 0)},
        "Body": {"s": (1.1, 1.1, 0.88), "r": (0, 10, 0)},
        "Eye0": {"s": (1.1, 1, 0.14)},
        "Eye1": {"s": (1.1, 1, 0.14)},
        "Halo": {"r": (16, 0, 80)},
    },
}
