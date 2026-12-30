import kit
from mathutils import Vector

HEAD = Vector((0, 0, 1.5))
HEAD_SIZE = (0.5, 0.46, 0.54)


def hair_cap(name, mat, size, lift, hairline, nape=1.18):
    cap = kit.ellipsoid(name, size, HEAD + Vector((0, 0.04, lift)), mat, 28, 16)

    def tuck(p):
        rel = Vector(p) - HEAD
        front = rel.y < -0.12 and p[2] < hairline
        below = p[2] < nape
        return HEAD + rel * 0.8 if front or below else p

    return kit.warp(cap, tuck)


def face(pal, square=0.0, eye_gap=0.18, eye_r=0.095):
    head = kit.ellipsoid("Head", HEAD_SIZE, HEAD, pal.skin, 28, 16)
    if square:
        kit.warp(head, lambda p: (p[0] * (1 + square * max(HEAD.z - p[2], 0) * 2.4), p[1], p[2]))
    ears = [kit.ellipsoid(f"Ear{i}", (0.07, 0.05, 0.11), (0.49 * s, 0.04, 1.46), pal.skin, 12, 8) for i, s in ((0, -1), (1, 1))]
    eyes = [kit.eye(f"Eye{i}", (eye_gap * s, -0.38, 1.5), eye_r, pal, look=(0.15 * s, -1, 0), pupil=0.78) for i, s in ((0, -1), (1, 1))]
    nose = kit.ellipsoid("Nose", (0.045, 0.04, 0.05), (0, -0.46, 1.38), pal.shade, 10, 8)
    mouth = kit.sweep("Mouth", [(-0.08, -0.43, 1.25, 0.016), (0, -0.45, 1.23, 0.018), (0.08, -0.43, 1.25, 0.016)], pal.feature, sides=6, samples=3)
    cheeks = [kit.ellipsoid(f"Blush{i}", (0.07, 0.02, 0.04), (0.26 * s, -0.4, 1.32), pal.blush, 10, 6) for i, s in ((0, -1), (1, 1))]
    for part in [*ears, *eyes, nose, mouth, *cheeks]:
        kit.attach(part, head)
    return head


def brows(mat, lift=0.0, tilt=0.0):
    return [
        kit.sweep(
            f"Brow{i}",
            [(0.1 * s, -0.42, 1.65 + lift, 0.02), (0.18 * s, -0.43, 1.67 + lift + tilt, 0.024), (0.27 * s, -0.4, 1.65 + lift + tilt * 2, 0.018)],
            mat,
            sides=6,
            samples=2,
        )
        for i, s in ((0, -1), (1, 1))
    ]


def torso(cloth, trim, pal, width=0.62):
    neck = kit.sweep("Neck", [(0, 0.04, 0.9, 0.15), (0, 0.04, 1.1, 0.14)], pal.skin, sides=12, samples=1)
    chest = kit.ellipsoid("Chest", (width, 0.34, 0.22), (0, 0.06, 0.8), cloth, 28, 14)
    collar = kit.sweep("Collar", [(-0.2, -0.16, 0.92, 0.05), (0, -0.24, 0.84, 0.055), (0.2, -0.16, 0.92, 0.05)], trim, sides=8, samples=3)
    kit.attach(collar, chest)
    return [neck, chest]
