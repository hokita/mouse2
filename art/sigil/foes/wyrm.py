import kit

ELEMENT = "fire"

SPINE = [
    (0.0, 0.0, 0.18, 0.2),
    (0.56, 0.1, 0.18, 0.24),
    (0.5, 0.5, 0.2, 0.26),
    (-0.2, 0.46, 0.24, 0.27),
    (-0.44, 0.0, 0.42, 0.26),
    (-0.1, -0.24, 0.78, 0.24),
    (0.22, -0.1, 1.12, 0.22),
    (0.1, -0.12, 1.46, 0.2),
]


def build(pal):
    base = kit.root()
    tail = kit.sweep(
        "Coil",
        [(-0.6, -0.38, 0.12, 0.0), (-0.3, -0.36, 0.12, 0.1), (*SPINE[0][:3], 0.16), *SPINE[1:]],
        pal.body,
        sides=16,
        flat=0.85,
    )
    belly = kit.sweep("Belly", [(x, y - r * 0.55, z, r * 0.62) for x, y, z, r in SPINE[3:]], pal.pale, sides=12, flat=0.5)
    head = kit.ellipsoid("Head", (0.36, 0.42, 0.28), (0.08, -0.26, 1.66), pal.gloss, 28, 16)
    snout = kit.ellipsoid("Snout", (0.22, 0.24, 0.15), (0.08, -0.6, 1.58), pal.body, 20, 12)
    jaw = kit.ellipsoid("Jaw", (0.2, 0.22, 0.07), (0.08, -0.54, 1.46), pal.pale, 18, 10)
    eyes = [kit.eye(f"Eye{i}", (0.08 + 0.19 * s, -0.5, 1.76), 0.11, pal, look=(0.3 * s, -1, 0)) for i, s in ((0, -1), (1, 1))]
    fins = [
        kit.membrane(f"Fin{i}", [(0.08 + 0.3 * s, -0.16, 1.7), (0.08 + 0.62 * s, -0.04, 1.92), (0.08 + 0.5 * s, 0.0, 1.66), (0.08 + 0.6 * s, 0.06, 1.5), (0.08 + 0.3 * s, -0.06, 1.56)], pal.deep, 0.03)
        for i, s in ((0, -1), (1, 1))
    ]
    horns = [kit.sweep(f"Horn{i}", [(0.08 + 0.14 * s, -0.1, 1.9, 0.06), (0.08 + 0.2 * s, 0.04, 2.08, 0.035), (0.08 + 0.18 * s, 0.2, 2.16, 0.0)], pal.horn, sides=8) for i, s in ((0, -1), (1, 1))]
    whiskers = [
        kit.sweep(f"Whisker{i}", [(0.08 + 0.14 * s, -0.78, 1.56, 0.022), (0.08 + 0.4 * s, -0.8, 1.5, 0.016), (0.08 + 0.56 * s, -0.74, 1.62, 0.0)], pal.glow, sides=6)
        for i, s in ((0, -1), (1, 1))
    ]
    for part in [snout, jaw, *eyes, *fins, *horns, *whiskers]:
        kit.attach(part, head)
    spines = []
    for k in range(9):
        t = (k + 0.5) / 9
        idx = t * (len(SPINE) - 1)
        a, b = SPINE[int(idx)], SPINE[min(int(idx) + 1, len(SPINE) - 1)]
        f = idx - int(idx)
        x, y, z, r = (a[j] + (b[j] - a[j]) * f for j in range(4))
        spines.append(kit.sweep(f"Spine{k}", [(x, y + r * 0.6, z + r * 0.5, 0.06), (x, y + r * 0.9, z + r * 0.9, 0.0)], pal.deep, sides=6, samples=1))
    for part in [belly, *spines]:
        kit.attach(part, tail)
    kit.assemble(base, [tail, head])


POSES = {
    "idle-0": {},
    "idle-1": {"Head": {"t": (0.04, 0, 0.06), "r": (4, 0, -6)}, "Coil": {"s": (1.0, 1.0, 1.03)}, "Fin0": {"r": (0, 8, 0)}, "Fin1": {"r": (0, -8, 0)}},
    "hit": {
        "Root": {"r": (-10, 0, 0), "t": (0, 0.12, 0)},
        "Head": {"r": (-18, 0, 12), "t": (0, 0.1, 0.0)},
        "Eye0": {"s": (1.1, 1, 0.14)},
        "Eye1": {"s": (1.1, 1, 0.14)},
        "Coil": {"s": (1.04, 1.04, 0.95)},
    },
}
