PADDING = 2
MAX_WIDTH = 1024


def shelf_layout(sizes, max_width=MAX_WIDTH):
    x = y = shelf = 0
    places = []
    for width, height in sizes:
        if width > max_width:
            raise ValueError(f"a {width} px tile does not fit a {max_width} px sheet")
        if x + width > max_width:
            x, y, shelf = 0, y + shelf + PADDING, 0
        places.append((x, y))
        x += width + PADDING
        shelf = max(shelf, height)
    used_width = max(px + w for (px, _), (w, _) in zip(places, sizes))
    return places, used_width, y + shelf


def frame_entry(x, y, width, height):
    return {
        "frame": {"x": x, "y": y, "w": width, "h": height},
        "rotated": False,
        "trimmed": False,
        "spriteSourceSize": {"x": 0, "y": 0, "w": width, "h": height},
        "sourceSize": {"w": width, "h": height},
    }


def atlas_document(rects, image, size):
    frames = {name: frame_entry(*rect) for name, rect in rects.items()}
    meta = {"image": image, "format": "RGBA8888", "size": {"w": size[0], "h": size[1]}, "scale": "1"}
    return {"frames": frames, "meta": meta}
