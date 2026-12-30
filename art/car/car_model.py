import math

import common
import shapes

PAINT_NAME = "Paint"
BODY_RING = 20
BODY_SECTIONS = [
    (-2.16, 0.80, 0.34, 0.66),
    (-2.08, 0.90, 0.28, 0.80),
    (-1.80, 0.96, 0.26, 0.84),
    (-1.30, 0.97, 0.25, 0.84),
    (-0.80, 0.93, 0.25, 0.82),
    (-0.20, 0.89, 0.25, 0.80),
    (0.45, 0.90, 0.25, 0.78),
    (1.05, 0.93, 0.25, 0.74),
    (1.60, 0.92, 0.26, 0.68),
    (1.98, 0.84, 0.28, 0.60),
    (2.16, 0.70, 0.32, 0.53),
]
CABIN_SECTIONS = [
    (-1.30, 0.74, 0.60, 0.80, 0.82),
    (-1.05, 0.75, 0.52, 0.80, 1.00),
    (-0.78, 0.75, 0.50, 0.80, 1.14),
    (-0.10, 0.74, 0.50, 0.79, 1.16),
    (0.40, 0.74, 0.50, 0.78, 1.04),
    (0.92, 0.72, 0.52, 0.76, 0.80),
]
ROOF_SPAN = (-0.80, 0.10)
WHEELS = [(-0.84, -1.25), (0.84, -1.25), (-0.84, 1.30), (0.84, 1.30)]
WHEEL_RADIUS = 0.33
STRIPE_HALF_GAP = 0.05
STRIPE_HALF_SPAN = 0.17


def superellipse(t, exponent):
    c, s = math.cos(t), math.sin(t)
    return (math.copysign(abs(c) ** (2 / exponent), c), math.copysign(abs(s) ** (2 / exponent), s))


def body_ring(y, half_width, bottom, top):
    mid = (bottom + top) / 2
    half_height = (top - bottom) / 2
    points = []
    for i in range(BODY_RING):
        ux, uz = superellipse(2 * math.pi * i / BODY_RING, 3.2)
        taper = 0.9 if uz < 0 else 1 - 0.1 * uz
        points.append((half_width * ux * taper, y, mid + half_height * uz))
    return points


def cabin_ring(y, base_half, roof_half, bottom, top):
    return [
        (-base_half, y, bottom),
        (base_half, y, bottom),
        (base_half * 0.96, y, bottom + (top - bottom) * 0.45),
        (roof_half, y, top),
        (-roof_half, y, top),
        (-base_half * 0.96, y, bottom + (top - bottom) * 0.45),
    ]


def build_body(paint, stripe):
    body = shapes.smooth(shapes.closed_loft("Body", [body_ring(*s) for s in BODY_SECTIONS], [paint, stripe]), 2)
    common.apply_modifiers(body)
    paint_stripes(body, min_normal_z=0.6)
    return body


def build_cabin(paint, glass, stripe):
    cabin = shapes.smooth(shapes.closed_loft("Cabin", [cabin_ring(*s) for s in CABIN_SECTIONS], [glass, paint, stripe]), 2)
    common.apply_modifiers(cabin)
    for poly in cabin.data.polygons:
        if poly.normal.z > 0.75 and ROOF_SPAN[0] < poly.center.y < ROOF_SPAN[1]:
            poly.material_index = 1
            if STRIPE_HALF_GAP < abs(poly.center.x) < STRIPE_HALF_SPAN:
                poly.material_index = 2
    return cabin


def paint_stripes(obj, min_normal_z, stripe_index=1):
    for poly in obj.data.polygons:
        x = abs(poly.center.x)
        if poly.normal.z > min_normal_z and STRIPE_HALF_GAP < x < STRIPE_HALF_SPAN:
            poly.material_index = stripe_index


def build_wheels(tyre, rim):
    parts = []
    for x, y in WHEELS:
        side = math.copysign(1, x)
        tread = shapes.bevelled(shapes.cylinder("Tyre", (x, y, WHEEL_RADIUS), WHEEL_RADIUS, 0.30, tyre, "Y", 24), 0.06, 2)
        hub = shapes.cylinder("Rim", (x + side * 0.14, y, WHEEL_RADIUS), WHEEL_RADIUS * 0.62, 0.04, rim, "Y", 10)
        parts += [tread, hub]
    return parts


def build_rear(tail, trim, chrome, plate):
    parts = [
        shapes.bevelled(shapes.box("TailBar", (0, -2.13, 0.64), (1.50, 0.05, 0.06), tail), 0.02, 2),
        shapes.bevelled(shapes.box("TailL", (-0.60, -2.12, 0.64), (0.44, 0.07, 0.15), tail), 0.03, 2),
        shapes.bevelled(shapes.box("TailR", (0.60, -2.12, 0.64), (0.44, 0.07, 0.15), tail), 0.03, 2),
        shapes.bevelled(shapes.box("Diffuser", (0, -2.08, 0.30), (1.40, 0.16, 0.10), trim), 0.03, 2),
        shapes.bevelled(shapes.box("Plate", (0, -2.15, 0.50), (0.42, 0.03, 0.13), plate), 0.01, 1),
        shapes.cylinder("ExhaustL", (-0.36, -2.13, 0.30), 0.06, 0.16, chrome, "X", 16),
        shapes.cylinder("ExhaustR", (0.36, -2.13, 0.30), 0.06, 0.16, chrome, "X", 16),
    ]
    return parts


def build_wing(paint, trim):
    return [
        shapes.bevelled(shapes.box("Wing", (0, -1.92, 1.02), (1.74, 0.30, 0.04), paint), 0.015, 2),
        shapes.bevelled(shapes.box("EndL", (-0.87, -1.92, 0.98), (0.03, 0.30, 0.14), trim), 0.01, 1),
        shapes.bevelled(shapes.box("EndR", (0.87, -1.92, 0.98), (0.03, 0.30, 0.14), trim), 0.01, 1),
        shapes.box("StrutL", (-0.50, -1.90, 0.92), (0.05, 0.10, 0.18), trim),
        shapes.box("StrutR", (0.50, -1.90, 0.92), (0.05, 0.10, 0.18), trim),
    ]


def build_mirrors(paint):
    return [
        shapes.bevelled(shapes.box("MirrorL", (-0.80, 0.62, 0.83), (0.14, 0.08, 0.08), paint), 0.03, 2),
        shapes.bevelled(shapes.box("MirrorR", (0.80, 0.62, 0.83), (0.14, 0.08, 0.08), paint), 0.03, 2),
    ]


def materials(paint_color):
    return {
        "paint": shapes.coated(PAINT_NAME, paint_color, 0.38, metallic=0.15, coat=0.35),
        "stripe": shapes.coated("Stripe", 0xf4f1ea, 0.4, coat=0.35),
        "glass": shapes.coated("Glass", 0x3A4A86, 0.18, metallic=0.7, coat=1.0),
        "tyre": shapes.coated("Tyre", 0x15121d, 0.85),
        "rim": shapes.coated("Rim", 0xc9ccd6, 0.25, metallic=1.0),
        "tail": shapes.coated("Tail", 0x8a0f1e, 0.3, emission=0xff2238, strength=4.0),
        "trim": shapes.coated("Trim", 0x1a1724, 0.55),
        "chrome": shapes.coated("Chrome", 0xe0e2ea, 0.15, metallic=1.0),
        "plate": shapes.coated("Plate", 0xf4f1ea, 0.5),
    }


def build_car(paint_color):
    m = materials(paint_color)
    parts = [build_body(m["paint"], m["stripe"]), build_cabin(m["paint"], m["glass"], m["stripe"])]
    parts += build_wheels(m["tyre"], m["rim"])
    parts += build_rear(m["tail"], m["trim"], m["chrome"], m["plate"])
    parts += build_wing(m["paint"], m["trim"])
    parts += build_mirrors(m["paint"])
    for part in parts:
        common.apply_modifiers(part)
    return common.join(parts, "Car"), m["paint"], m["stripe"]
