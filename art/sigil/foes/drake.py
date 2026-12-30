import kit

ELEMENT = "water"


def wing(name, side, pal):
    s = side
    bone = kit.sweep(
        f"{name}Bone",
        [(0.32 * s, 0.28, 1.2, 0.07), (0.8 * s, 0.4, 1.75, 0.055), (1.32 * s, 0.46, 2.0, 0.04), (1.5 * s, 0.5, 1.95, 0.0)],
        pal.deep,
        sides=8,
    )
    skin = kit.membrane(
        f"{name}",
        [
            (0.32 * s, 0.3, 1.2),
            (0.8 * s, 0.42, 1.74),
            (1.32 * s, 0.48, 1.98),
            (1.42 * s, 0.5, 1.6),
            (1.3 * s, 0.48, 1.32),
            (1.05 * s, 0.44, 1.38),
            (0.9 * s, 0.42, 1.08),
            (0.62 * s, 0.38, 1.12),
            (0.42 * s, 0.33, 0.9),
        ],
        pal.pale,
        thickness=0.03,
        pivot=(0.32 * s, 0.3, 1.2),
    )
    kit.attach(bone, skin)
    return skin


def build(pal):
    base = kit.root()
    body = kit.ellipsoid("Body", (0.56, 0.5, 0.62), (0, 0.02, 0.78), pal.gloss, 26, 14)
    belly = kit.ellipsoid("Belly", (0.42, 0.3, 0.5), (0, -0.22, 0.72), pal.pale, 20, 12)
    head = kit.ellipsoid("Head", (0.5, 0.44, 0.42), (0, -0.12, 1.56), pal.gloss, 26, 14)
    snout = kit.ellipsoid("Snout", (0.32, 0.28, 0.2), (0, -0.46, 1.44), pal.body, 20, 12)
    jaw = kit.ellipsoid("Jaw", (0.27, 0.22, 0.08), (0, -0.44, 1.3), pal.pale, 16, 8)
    nostrils = [kit.ellipsoid(f"Nostril{i}", (0.035, 0.03, 0.025), (0.1 * s, -0.72, 1.5), pal.accent, 8, 6) for i, s in ((0, -1), (1, 1))]
    eyes = [kit.eye(f"Eye{i}", (0.21 * s, -0.42, 1.66), 0.14, pal, look=(0.25 * s, -1, 0)) for i, s in ((0, -1), (1, 1))]
    horns = [
        kit.sweep(f"Horn{i}", [(0.22 * s, 0.02, 1.86, 0.095), (0.3 * s, 0.14, 2.12, 0.07), (0.42 * s, 0.34, 2.28, 0.0)], pal.horn, sides=8, samples=3)
        for i, s in ((0, -1), (1, 1))
    ]
    frills = [
        kit.sweep(f"Frill{i}", [(0.42 * s, 0.0, 1.6, 0.06), (0.62 * s, 0.12, 1.66, 0.04), (0.76 * s, 0.22, 1.74, 0.0)], pal.deep, sides=8, flat=0.4, samples=3)
        for i, s in ((0, -1), (1, 1))
    ]
    for part in [snout, jaw, *nostrils, *eyes, *horns, *frills]:
        kit.attach(part, head)
    arms = [
        kit.sweep(f"Arm{i}", [(0.42 * s, -0.12, 1.0, 0.12), (0.56 * s, -0.3, 0.78, 0.1), (0.5 * s, -0.46, 0.62, 0.09)], pal.body, sides=10, samples=3)
        for i, s in ((0, -1), (1, 1))
    ]
    legs = [kit.ellipsoid(f"Thigh{i}", (0.26, 0.3, 0.3), (0.38 * s, 0.0, 0.36), pal.body, 18, 10) for i, s in ((0, -1), (1, 1))]
    feet = [kit.ellipsoid(f"Foot{i}", (0.19, 0.28, 0.1), (0.42 * s, -0.18, 0.08), pal.deep, 16, 8) for i, s in ((0, -1), (1, 1))]
    claws = [
        kit.sweep(f"Claw{i}{k}", [(x, -0.42, 0.08, 0.04), (x, -0.5, 0.05, 0.0)], pal.horn, sides=6, samples=1)
        for i, s in ((0, -1), (1, 1))
        for k, x in enumerate((0.32 * s, 0.42 * s, 0.52 * s))
    ]
    tail = kit.sweep(
        "Tail",
        [(0, 0.38, 0.5, 0.22), (0.3, 0.78, 0.3, 0.16), (0.72, 0.9, 0.42, 0.1), (0.96, 0.74, 0.78, 0.05), (0.98, 0.6, 0.98, 0.0)],
        pal.body,
        sides=10,
        samples=4,
    )
    fin = kit.membrane("TailFin", [(0.96, 0.72, 0.8), (1.22, 0.66, 1.12), (1.0, 0.6, 1.1), (0.86, 0.66, 0.92)], pal.deep, 0.03)
    kit.attach(fin, tail)
    spikes = [
        kit.sweep(f"Spike{k}", [(0, y + 0.02, z, 0.07), (0, y + 0.14, z + 0.12, 0.0)], pal.deep, sides=8, samples=1)
        for k, (y, z) in enumerate(((0.36, 1.18), (0.5, 0.92), (0.52, 0.62)))
    ]
    wings = [wing("WingL", 1, pal), wing("WingR", -1, pal)]
    kit.assemble(base, [body, belly, head, *arms, *legs, *feet, *claws, tail, *spikes, *wings])


POSES = {
    "idle-0": {},
    "idle-1": {
        "Root": {"s": (1.02, 1.02, 0.975)},
        "Head": {"t": (0, 0, -0.04), "r": (4, 0, 0)},
        "WingL": {"r": (0, -12, 0)},
        "WingR": {"r": (0, 12, 0)},
        "Tail": {"r": (0, 0, 6)},
    },
    "hit": {
        "Root": {"r": (-14, 0, 0), "t": (0, 0.12, 0)},
        "Head": {"r": (-12, 0, 0)},
        "Eye0": {"s": (1.1, 1, 0.14)},
        "Eye1": {"s": (1.1, 1, 0.14)},
        "WingL": {"r": (0, 18, 0)},
        "WingR": {"r": (0, -18, 0)},
    },
}
