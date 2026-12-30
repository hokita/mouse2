import math

import bmesh
import common
import shapes
from mathutils import Vector

TRUNK_SECTIONS = 16
TRUNK_RING = 10
FROND_POINTS = 17
PALMS = {
    "palm-0": {"height": 6.6, "lean": 0.35, "fronds": 12, "length": 2.4, "seed": 0.0},
    "palm-1": {"height": 5.8, "lean": 0.25, "fronds": 11, "length": 2.2, "seed": 0.4},
}


def trunk_centre(t, height, lean):
    return Vector((lean * math.sin(t * 1.25), 0.0, t * height))


def trunk_radius(t):
    return 0.17 - 0.07 * t + (0.04 if t < 0.06 else 0.0)


def build_trunk(spec, bark, bark_dark):
    sections = []
    for i in range(TRUNK_SECTIONS + 1):
        t = i / TRUNK_SECTIONS
        c = trunk_centre(t, spec["height"], spec["lean"])
        r = trunk_radius(t)
        sections.append([(c.x + r * math.cos(a), c.y + r * math.sin(a), c.z) for a in ring_angles()])
    trunk = shapes.closed_loft("Trunk", sections, [bark, bark_dark])
    for poly in trunk.data.polygons:
        band = int(poly.center.z / spec["height"] * TRUNK_SECTIONS)
        poly.material_index = band % 2
        poly.use_smooth = True
    return trunk


def ring_angles():
    return [2 * math.pi * k / TRUNK_RING for k in range(TRUNK_RING)]


def frond_spine(top, heading, length, elevation, droop):
    direction = Vector((math.cos(heading), math.sin(heading), 0.0))
    reach, rise = math.cos(elevation), math.sin(elevation)
    points = []
    for i in range(FROND_POINTS):
        t = i / (FROND_POINTS - 1)
        points.append(top + direction * length * reach * t + Vector((0, 0, length * rise * t - droop * t * t)))
    return points, direction


def frond_ribbon(bm, spine, direction, width):
    side = Vector((-direction.y, direction.x, 0.0))
    rows = []
    for i, p in enumerate(spine):
        t = i / (len(spine) - 1)
        feather = 1.0 if i % 2 else 0.7
        w = width * feather * math.sin(math.pi * min(1.0, t * 1.15)) * (1 - 0.35 * t)
        fold = Vector((0, 0, -0.18 * w))
        rows.append([bm.verts.new(p + side * w + fold), bm.verts.new(p), bm.verts.new(p - side * w + fold)])
    for a, b in zip(rows, rows[1:]):
        bm.faces.new((a[0], a[1], b[1], b[0]))
        bm.faces.new((a[1], a[2], b[2], b[1]))


def build_crown(spec, frond, frond_dark):
    top = trunk_centre(1.0, spec["height"], spec["lean"])
    bm_light, bm_dark = bmesh.new(), bmesh.new()
    count = spec["fronds"]
    for k in range(count):
        heading = 2 * math.pi * k / count + spec["seed"]
        facing = math.cos(heading - math.pi / 2)
        length = spec["length"] * (0.85 + 0.15 * ((k * 7) % 3) / 2)
        spine, direction = frond_spine(top, heading, length, elevation=math.radians(38 + 14 * (k % 2)), droop=2.4 + 0.6 * (k % 3) / 2)
        frond_ribbon(bm_light if facing < 0.2 else bm_dark, spine, direction, width=0.42)
    light = common.mesh_object("Fronds", bm_light, [frond])
    dark = common.mesh_object("FrondsBack", bm_dark, [frond_dark])
    for obj in (light, dark):
        obj.modifiers.new("Solidify", "SOLIDIFY").thickness = 0.02
        for poly in obj.data.polygons:
            poly.use_smooth = True
    return [light, dark]


def build_coconuts(spec, husk):
    top = trunk_centre(1.0, spec["height"], spec["lean"])
    nuts = []
    for k, (dx, dy) in enumerate(((0.16, -0.12), (-0.14, -0.1), (0.02, -0.2), (0.0, 0.14))):
        bm = bmesh.new()
        bmesh.ops.create_uvsphere(bm, u_segments=12, v_segments=8, radius=0.13)
        bmesh.ops.translate(bm, vec=top + Vector((dx, dy, -0.16 - 0.04 * (k % 2))), verts=bm.verts)
        nut = common.mesh_object("Coconut", bm, [husk])
        for poly in nut.data.polygons:
            poly.use_smooth = True
        nuts.append(nut)
    return nuts


def materials():
    return {
        "bark": common.material("Bark", 0xa8774a, 0.85),
        "bark_dark": common.material("BarkDark", 0x7b5536, 0.9),
        "frond": common.material("Frond", 0x2a9a5a, 0.55),
        "frond_dark": common.material("FrondDark", 0x1b6a40, 0.6),
        "husk": common.material("Husk", 0x4a3320, 0.7),
    }


def build_palm(name):
    spec = PALMS[name]
    m = materials()
    parts = [build_trunk(spec, m["bark"], m["bark_dark"])]
    parts += build_crown(spec, m["frond"], m["frond_dark"])
    parts += build_coconuts(spec, m["husk"])
    for part in parts:
        common.apply_modifiers(part)
    return common.join(parts, name)
