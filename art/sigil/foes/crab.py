import kit

ELEMENT = "water"


def claw(i, s, pal):
    arm = kit.sweep(f"Arm{i}", [(0.62 * s, -0.1, 0.5, 0.11), (0.86 * s, -0.3, 0.6, 0.09), (0.94 * s, -0.46, 0.78, 0.09)], pal.body, sides=10)
    palm = kit.ellipsoid(f"Palm{i}", (0.24, 0.2, 0.28), (0.96 * s, -0.5, 0.98), pal.gloss, 24, 14, rot=(0, -18 * s, 0))
    upper = kit.sweep(f"Pincer{i}", [(0.96 * s, -0.52, 1.16, 0.14), (0.98 * s, -0.56, 1.36, 0.09), (0.9 * s, -0.58, 1.5, 0.0)], pal.gloss, sides=10, flat=0.7)
    lower = kit.sweep(f"Thumb{i}", [(1.1 * s, -0.5, 1.08, 0.08), (1.2 * s, -0.54, 1.26, 0.05), (1.14 * s, -0.56, 1.36, 0.0)], pal.deep, sides=8)
    for part in (upper, lower):
        kit.attach(part, palm)
    kit.attach(palm, arm)
    return arm


def build(pal):
    base = kit.root()
    shell = kit.ellipsoid("Shell", (0.7, 0.5, 0.36), (0, 0.06, 0.56), pal.gloss, 32, 16)
    kit.lumpy(shell, 0.035, 2.6, seed=7.0)
    rim = kit.ellipsoid("Rim", (0.72, 0.52, 0.12), (0, 0.06, 0.42), pal.deep, 36, 10)
    belly = kit.ellipsoid("Belly", (0.5, 0.3, 0.16), (0, -0.24, 0.36), pal.pale, 24, 12)
    spots = [kit.ellipsoid(f"Spot{k}", (0.09, 0.05, 0.06), pos, pal.pale, 10, 8) for k, pos in enumerate(((-0.3, -0.32, 0.72), (0.34, -0.3, 0.74), (0.0, -0.2, 0.86)))]
    stalks = [
        kit.sweep(f"Stalk{i}", [(0.16 * s, -0.28, 0.8, 0.05), (0.2 * s, -0.32, 1.0, 0.04), (0.22 * s, -0.34, 1.12, 0.04)], pal.body, sides=8)
        for i, s in ((0, -1), (1, 1))
    ]
    eyes = [kit.eye(f"Eye{i}", (0.22 * s, -0.36, 1.2), 0.13, pal, look=(0.1 * s, -1, 0)) for i, s in ((0, -1), (1, 1))]
    for stalk, eye in zip(stalks, eyes):
        kit.attach(eye, stalk)
    mouth = kit.ellipsoid("Mouth", (0.1, 0.04, 0.04), (0, -0.52, 0.5), pal.accent, 12, 8)
    legs = [
        kit.sweep(
            f"Leg{i}{k}",
            [(0.5 * s, y, 0.38, 0.06), (0.86 * s, y - 0.02, 0.36, 0.05), (1.0 * s, y - 0.04, 0.02, 0.0)],
            pal.deep,
            sides=8,
            samples=3,
        )
        for i, s in ((0, -1), (1, 1))
        for k, y in enumerate((-0.04, 0.16, 0.36))
    ]
    arms = [claw(i, s, pal) for i, s in ((0, -1), (1, 1))]
    for part in [rim, belly, *spots, *stalks, mouth]:
        kit.attach(part, shell)
    kit.assemble(base, [shell, *legs, *arms])


POSES = {
    "idle-0": {},
    "idle-1": {
        "Shell": {"t": (0, 0, -0.03)},
        "Arm0": {"r": (0, -10, 0)},
        "Arm1": {"r": (0, 10, 0)},
        "Pincer0": {"r": (0, 0, -14)},
        "Pincer1": {"r": (0, 0, 14)},
        "Stalk0": {"r": (0, 8, 0)},
        "Stalk1": {"r": (0, -8, 0)},
    },
    "hit": {
        "Root": {"r": (-12, 0, 0), "t": (0, 0.12, 0)},
        "Shell": {"t": (0, 0, 0.06)},
        "Eye0": {"s": (1.1, 1, 0.14)},
        "Eye1": {"s": (1.1, 1, 0.14)},
        "Arm0": {"r": (0, 28, 0)},
        "Arm1": {"r": (0, -28, 0)},
        "Stalk0": {"r": (0, 20, 0)},
        "Stalk1": {"r": (0, -20, 0)},
    },
}
