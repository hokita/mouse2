import kit

ELEMENT = "fire"


def flame(name, base, height, pal):
    x, y, z = base
    profile = [(0.0, 0.0), (0.12, 0.04), (0.14, 0.14), (0.09, 0.3), (0.0, height)]
    obj = kit.lathe(name, profile, pal.glow, base=base, sides=14)
    return kit.warp(obj, lambda p: (p[0] + 0.25 * (p[2] - z) ** 2, p[1], p[2]))


def build(pal):
    base = kit.root()
    body = kit.ellipsoid("Body", (0.36, 0.32, 0.4), (0, 0.04, 0.62), pal.body, 28, 16)
    belly = kit.ellipsoid("Belly", (0.24, 0.16, 0.28), (0, -0.18, 0.58), pal.pale, 20, 12)
    head = kit.ellipsoid("Head", (0.5, 0.44, 0.44), (0, -0.04, 1.28), pal.gloss, 32, 18)
    eyes = [kit.eye(f"Eye{i}", (0.2 * s, -0.4, 1.34), 0.15, pal, look=(0.2 * s, -1, 0)) for i, s in ((0, -1), (1, 1))]
    brows = [
        kit.sweep(f"Brow{i}", [(0.08 * s, -0.47, 1.5, 0.035), (0.32 * s, -0.42, 1.56, 0.03)], pal.accent, sides=8, samples=1)
        for i, s in ((0, -1), (1, 1))
    ]
    grin = kit.sweep("Grin", [(-0.16, -0.42, 1.12, 0.025), (0, -0.47, 1.06, 0.03), (0.16, -0.42, 1.12, 0.025)], pal.accent, sides=8)
    fangs = [kit.sweep(f"Fang{i}", [(0.07 * s, -0.47, 1.07, 0.03), (0.07 * s, -0.47, 1.0, 0.0)], pal.horn, sides=6, samples=1) for i, s in ((0, -1), (1, 1))]
    horns = [
        kit.sweep(f"Horn{i}", [(0.24 * s, 0.0, 1.6, 0.1), (0.36 * s, -0.02, 1.84, 0.06), (0.32 * s, -0.08, 2.0, 0.0)], pal.accent, sides=10)
        for i, s in ((0, -1), (1, 1))
    ]
    ears = [
        kit.sweep(f"Ear{i}", [(0.42 * s, 0.0, 1.3, 0.1), (0.62 * s, 0.04, 1.4, 0.06), (0.8 * s, 0.06, 1.52, 0.0)], pal.body, sides=8, flat=0.35)
        for i, s in ((0, -1), (1, 1))
    ]
    tuft = flame("Tuft", (0, 0.06, 1.66), 0.5, pal)
    for part in [*eyes, *brows, grin, *fangs, *horns, *ears, tuft]:
        kit.attach(part, head)
    arms = [
        kit.sweep(f"Arm{i}", [(0.3 * s, 0.0, 0.8, 0.09), (0.52 * s, -0.12, 0.84, 0.075), (0.66 * s, -0.2, 1.0, 0.07)], pal.body, sides=10)
        for i, s in ((0, -1), (1, 1))
    ]
    hands = [kit.ellipsoid(f"Hand{i}", (0.1, 0.1, 0.1), (0.68 * s, -0.22, 1.04), pal.deep, 14, 10) for i, s in ((0, -1), (1, 1))]
    for arm, hand in zip(arms, hands):
        kit.attach(hand, arm)
    legs = [
        kit.sweep(f"Leg{i}", [(0.16 * s, 0.04, 0.4, 0.1), (0.2 * s, 0.0, 0.16, 0.08), (0.22 * s, -0.12, 0.05, 0.07)], pal.deep, sides=10)
        for i, s in ((0, -1), (1, 1))
    ]
    wings = [
        kit.membrane(
            f"Wing{i}",
            [(0.18 * s, 0.3, 0.9), (0.6 * s, 0.4, 1.3), (0.86 * s, 0.44, 1.12), (0.74 * s, 0.42, 0.96), (0.7 * s, 0.4, 0.78), (0.5 * s, 0.38, 0.82)],
            pal.deep,
            0.03,
        )
        for i, s in ((0, -1), (1, 1))
    ]
    tail = kit.sweep("Tail", [(0, 0.3, 0.4, 0.06), (0.36, 0.5, 0.22, 0.045), (0.6, 0.44, 0.5, 0.035), (0.62, 0.38, 0.72, 0.02)], pal.accent, sides=8)
    tip = kit.sweep("TailTip", [(0.62, 0.38, 0.7, 0.1), (0.62, 0.37, 0.8, 0.07), (0.62, 0.36, 0.94, 0.0)], pal.accent, sides=4, samples=1)
    kit.attach(tip, tail)
    kit.assemble(base, [body, belly, head, *arms, *legs, *wings, tail])


POSES = {
    "idle-0": {},
    "idle-1": {
        "Root": {"t": (0, 0, 0.05)},
        "Head": {"r": (0, 4, 0)},
        "Wing0": {"r": (0, 14, 0)},
        "Wing1": {"r": (0, -14, 0)},
        "Arm0": {"r": (0, -14, 0)},
        "Arm1": {"r": (0, 14, 0)},
    },
    "hit": {
        "Root": {"r": (-16, 0, 0), "t": (0, 0.14, 0)},
        "Head": {"r": (-10, 0, 6)},
        "Eye0": {"s": (1.1, 1, 0.14)},
        "Eye1": {"s": (1.1, 1, 0.14)},
        "Arm0": {"r": (0, 40, 0)},
        "Arm1": {"r": (0, -40, 0)},
    },
}
