import kit

ELEMENT = "fire"


def rock(name, size, loc, mat, seed, rot=(0, 0, 0)):
    obj = kit.ellipsoid(name, size, loc, mat, 20, 12, rot=rot)
    kit.warp(obj, lambda p: squared(p, loc, size))
    return kit.lumpy(obj, 0.05 * max(size), 3.0, seed=seed)


def squared(p, loc, size):
    out = []
    for c, o, r in zip(p, loc, size):
        d = (c - o) / r
        out.append(o + r * max(-1.0, min(1.0, d * 1.25)))
    return out


def build(pal):
    base = kit.root()
    torso = rock("Torso", (0.62, 0.46, 0.5), (0, 0.04, 1.0), pal.body, 1.0)
    core = kit.ellipsoid("Core", (0.16, 0.08, 0.16), (0, -0.44, 1.06), pal.gem, 18, 12)
    cracks = [
        kit.sweep(f"Crack{k}", pts, pal.glow, sides=6, samples=2)
        for k, pts in enumerate(
            (
                [(-0.14, -0.46, 1.14, 0.025), (-0.32, -0.4, 1.3, 0.02), (-0.46, -0.32, 1.26, 0.0)],
                [(0.14, -0.46, 0.96, 0.025), (0.3, -0.42, 0.8, 0.02), (0.44, -0.34, 0.76, 0.0)],
            )
        )
    ]
    head = rock("Head", (0.28, 0.26, 0.22), (0, -0.06, 1.62), pal.deep, 2.0)
    eyes = [kit.ellipsoid(f"Eye{i}", (0.07, 0.03, 0.035), (0.11 * s, -0.31, 1.66), pal.gem, 12, 8) for i, s in ((0, -1), (1, 1))]
    for part in eyes:
        kit.attach(part, head)
    shoulders = [rock(f"Shoulder{i}", (0.26, 0.26, 0.24), (0.68 * s, 0.02, 1.26), pal.deep, 3.0 + i) for i, s in ((0, -1), (1, 1))]
    arms = [rock(f"Arm{i}", (0.2, 0.2, 0.32), (0.8 * s, -0.04, 0.86), pal.body, 5.0 + i) for i, s in ((0, -1), (1, 1))]
    fists = [rock(f"Fist{i}", (0.24, 0.24, 0.22), (0.84 * s, -0.1, 0.46), pal.deep, 7.0 + i) for i, s in ((0, -1), (1, 1))]
    for i in (0, 1):
        kit.attach(fists[i], arms[i])
        kit.attach(arms[i], shoulders[i])
    legs = [rock(f"Leg{i}", (0.22, 0.24, 0.26), (0.3 * s, 0.04, 0.26), pal.deep, 9.0 + i) for i, s in ((0, -1), (1, 1))]
    moss = [kit.ellipsoid(f"Ember{k}", (0.06, 0.06, 0.06), pos, pal.glow, 10, 8) for k, pos in enumerate(((0.5, 0.1, 1.48), (-0.62, 0.0, 1.5), (0.0, 0.1, 1.84)))]
    for part in [core, *cracks, head]:
        kit.attach(part, torso)
    kit.assemble(base, [torso, *shoulders, *legs, *moss])


POSES = {
    "idle-0": {},
    "idle-1": {
        "Torso": {"t": (0, 0, -0.04)},
        "Shoulder0": {"t": (0, 0, -0.05)},
        "Shoulder1": {"t": (0, 0, -0.05)},
        "Head": {"t": (0, 0, -0.02)},
        "Core": {"s": 1.25},
    },
    "hit": {
        "Root": {"r": (-10, 0, 0), "t": (0, 0.14, 0)},
        "Head": {"r": (-14, 0, 8)},
        "Eye0": {"s": (1.1, 1, 0.3)},
        "Eye1": {"s": (1.1, 1, 0.3)},
        "Shoulder0": {"r": (0, 24, 0)},
        "Shoulder1": {"r": (0, -24, 0)},
        "Core": {"s": 0.7},
    },
}
