import math

import kit

ELEMENT = "water"

ROBE = [(0.0, 0.0), (0.78, 0.02), (0.8, 0.14), (0.66, 0.6), (0.52, 1.0), (0.46, 1.24), (0.3, 1.36), (0.0, 1.4)]
CROWN_Z = 1.9


def circle(radius, z, tube, count=32, squash=1.0):
    return [(radius * math.cos(a), radius * math.sin(a) * squash, z, tube) for a in [k * 2 * math.pi / count for k in range(count + 1)]]


def crown(pal):
    band = kit.lathe("Crown", [(0.0, 0.0), (0.33, 0.0), (0.35, 0.05), (0.38, 0.24), (0.0, 0.24)], pal.metal, base=(0, 0, CROWN_Z), sides=32, samples=1)
    points = []
    for k in range(8):
        a = -math.pi / 2 + k * math.pi / 4
        x, y = 0.36 * math.cos(a), 0.36 * math.sin(a)
        tall = 0.5 if k == 0 else 0.36 if k in (1, 7) else 0.28
        points.append(kit.sweep(f"Point{k}", [(x, y, CROWN_Z + 0.2, 0.11), (x * 1.08, y * 1.08, CROWN_Z + 0.2 + tall * 0.55, 0.06), (x * 1.14, y * 1.14, CROWN_Z + 0.2 + tall, 0.0)], pal.metal, sides=8, samples=3, flat=0.45))
        points.append(kit.ellipsoid(f"Pearl{k}", (0.05,) * 3, (x * 1.14, y * 1.14, CROWN_Z + 0.22 + tall), pal.pale, 10, 8))
    gems = [kit.ellipsoid(f"Jewel{k}", (0.07, 0.035, 0.08), (0.38 * math.cos(a), 0.38 * math.sin(a), CROWN_Z + 0.12), pal.gem, 12, 8) for k, a in enumerate((-math.pi / 2, -math.pi / 2 - 0.8, -math.pi / 2 + 0.8))]
    for part in points + gems:
        kit.attach(part, band)
    return band


def build(pal):
    base = kit.root()
    robe = kit.lathe("Robe", ROBE, pal.body, sides=40, samples=3)
    kit.warp(robe, lambda p: (p[0], p[1] - 0.04 * math.sin(math.atan2(p[1], p[0]) * 9) * max(0.4 - p[2], 0), p[2]))
    hem = kit.sweep("Hem", circle(0.79, 0.1, 0.06, 32), pal.metal, sides=8, samples=1)
    sash = kit.sweep("Sash", [(0.48, -0.32, 1.06, 0.05), (0.0, -0.5, 0.92, 0.06), (-0.48, -0.32, 0.8, 0.05)], pal.metal, sides=8)
    front = kit.membrane("Panel", [(-0.16, -0.62, 0.86), (0.16, -0.62, 0.86), (0.26, -0.8, 0.06), (-0.26, -0.8, 0.06)], pal.pale, 0.03)
    cape = kit.membrane(
        "Cape",
        [(-0.5, 0.22, 1.36), (0.5, 0.22, 1.36), (0.98, 0.5, 0.04), (0.4, 0.62, 0.0), (-0.4, 0.62, 0.0), (-0.98, 0.5, 0.04)],
        pal.deep,
        0.04,
        pivot=(0, 0.22, 1.36),
    )
    collar = kit.sweep("Collar", circle(0.42, 1.36, 0.1, 32, 0.9), pal.pale, sides=10, samples=1)
    head = kit.ellipsoid("Head", (0.36, 0.34, 0.34), (0, -0.04, 1.72), pal.deep, 28, 16)
    eyes = [kit.ellipsoid(f"Eye{i}", (0.1, 0.05, 0.05), (0.13 * s, -0.33, 1.74), pal.gem, 14, 8, rot=(0, 18 * s, 0)) for i, s in ((0, -1), (1, 1))]
    band = crown(pal)
    for part in [*eyes, band]:
        kit.attach(part, head)
    sleeves = [
        kit.sweep(f"Sleeve{i}", [(0.4 * s, -0.06, 1.24, 0.15), (0.66 * s, -0.22, 1.02, 0.15), (0.78 * s, -0.36, 0.86, 0.17)], pal.body, sides=14)
        for i, s in ((0, -1), (1, 1))
    ]
    cuffs = [kit.sweep(f"Cuff{i}", [(0.75 * s, -0.33, 0.9, 0.18), (0.8 * s, -0.39, 0.82, 0.18)], pal.metal, sides=14, samples=1) for i, s in ((0, -1), (1, 1))]
    hands = [kit.ellipsoid(f"Hand{i}", (0.1, 0.1, 0.11), (0.82 * s, -0.44, 0.76), pal.accent, 14, 10) for i, s in ((0, -1), (1, 1))]
    for i in (0, 1):
        kit.attach(cuffs[i], sleeves[i])
        kit.attach(hands[i], sleeves[i])
    staff = kit.sweep("Staff", [(0.82, -0.46, 0.02, 0.04), (0.82, -0.46, 1.4, 0.04), (0.82, -0.46, 1.66, 0.05)], pal.metal, sides=10, samples=1)
    orb = kit.ellipsoid("Orb", (0.17, 0.17, 0.17), (0.82, -0.46, 1.82), pal.gem, 22, 14)
    cradle = [kit.sweep(f"Cradle{k}", [(0.82, -0.46, 1.62, 0.03), (0.82 + 0.16 * math.cos(a), -0.46 + 0.16 * math.sin(a), 1.76, 0.022), (0.82 + 0.1 * math.cos(a), -0.46 + 0.1 * math.sin(a), 1.94, 0.0)], pal.metal, sides=6) for k, a in enumerate((0.0, 2.1, 4.2))]
    for part in [orb, *cradle]:
        kit.attach(part, staff)
    kit.attach(staff, sleeves[1])
    for part in [hem, sash, front, collar]:
        kit.attach(part, robe)
    kit.assemble(base, [robe, cape, head, *sleeves])


POSES = {
    "idle-0": {},
    "idle-1": {
        "Robe": {"s": (1.01, 1.01, 0.985)},
        "Head": {"t": (0, 0, -0.03), "r": (3, 0, 0)},
        "Sleeve1": {"r": (0, 0, -4), "t": (0, 0, 0.04)},
        "Orb": {"s": 1.15},
        "Cape": {"r": (4, 0, 0)},
    },
    "hit": {
        "Root": {"r": (-9, 0, 0), "t": (0, 0.12, 0)},
        "Head": {"r": (-14, 0, -8)},
        "Eye0": {"s": (1.2, 1, 0.3)},
        "Eye1": {"s": (1.2, 1, 0.3)},
        "Sleeve0": {"r": (0, 26, 0)},
        "Sleeve1": {"r": (0, -14, 0)},
        "Orb": {"s": 0.8},
    },
}
