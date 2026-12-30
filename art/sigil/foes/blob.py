import kit

ELEMENT = "leaf"

PROFILE = [(0.0, 0.0), (0.62, 0.02), (0.82, 0.2), (0.86, 0.46), (0.74, 0.8), (0.5, 1.08), (0.24, 1.26), (0.0, 1.32)]


def build(pal):
    base = kit.root()
    body = kit.lathe("Body", PROFILE, pal.gloss, sides=36)
    kit.lumpy(body, 0.03, 2.2, seed=3.0)
    cheeks = [kit.ellipsoid(f"Cheek{i}", (0.11, 0.04, 0.07), (0.42 * s, -0.7, 0.5), pal.pale, 12, 8) for i, s in ((0, -1), (1, 1))]
    eyes = [kit.eye(f"Eye{i}", (0.24 * s, -0.66, 0.74), 0.17, pal, look=(0.2 * s, -1, 0.05)) for i, s in ((0, -1), (1, 1))]
    mouth = kit.ellipsoid("Mouth", (0.12, 0.05, 0.05), (0, -0.82, 0.5), pal.pupil, 12, 8)
    stem = kit.sweep("Stem", [(0, 0, 1.26, 0.05), (0.02, 0.02, 1.46, 0.04), (0.1, 0.06, 1.6, 0.03)], pal.accent, sides=8)
    leaves = [
        kit.membrane(
            f"Leaf{i}",
            [(0.08, 0.06, 1.56), (0.08 + 0.2 * s, 0.0, 1.72), (0.08 + 0.46 * s, 0.04, 1.74), (0.08 + 0.34 * s, 0.08, 1.6)],
            pal.deep,
            0.025,
        )
        for i, s in ((0, -1), (1, 1))
    ]
    for part in [*cheeks, *eyes, mouth, stem]:
        kit.attach(part, body)
    for leaf in leaves:
        kit.attach(leaf, stem)
    kit.assemble(base, [body])


POSES = {
    "idle-0": {},
    "idle-1": {"Root": {"s": (1.06, 1.06, 0.92)}, "Stem": {"r": (0, 10, 0)}},
    "hit": {
        "Root": {"s": (0.9, 0.9, 1.1), "r": (-10, 0, 0), "t": (0, 0.1, 0)},
        "Eye0": {"s": (1.1, 1, 0.14)},
        "Eye1": {"s": (1.1, 1, 0.14)},
        "Mouth": {"s": (0.7, 1, 2.2)},
        "Stem": {"r": (0, -22, 0)},
    },
}
