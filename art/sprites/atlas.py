import json

import bpy
import common
import numpy as np

from sprites.layout import MAX_WIDTH, atlas_document, shelf_layout

SPRITES = common.REPO / "src/assets/sprites"
WEBP_QUALITY = 88


def load_rgba(path):
    image = bpy.data.images.load(str(path))
    width, height = image.size
    pixels = np.empty(width * height * 4, dtype=np.float32)
    image.pixels.foreach_get(pixels)
    bpy.data.images.remove(image)
    return pixels.reshape(height, width, 4)


def write_webp(sheet, path, quality=WEBP_QUALITY):
    height, width = sheet.shape[:2]
    image = bpy.data.images.new(path.stem, width=width, height=height, alpha=True)
    image.pixels.foreach_set(sheet.ravel())
    settings = bpy.context.scene.render.image_settings
    settings.file_format = "WEBP"
    settings.color_mode = "RGBA"
    settings.quality = quality
    image.save_render(str(path), scene=bpy.context.scene)
    bpy.data.images.remove(image)


def pack(frames, name, out_dir=SPRITES, max_width=MAX_WIDTH, quality=WEBP_QUALITY):
    tiles = [(frame_name, load_rgba(path)) for frame_name, path in frames]
    places, width, height = shelf_layout([(tile.shape[1], tile.shape[0]) for _, tile in tiles], max_width)
    sheet = np.zeros((height, width, 4), dtype=np.float32)
    rects = {}
    for (frame_name, tile), (x, y) in zip(tiles, places):
        h, w = tile.shape[:2]
        sheet[height - y - h : height - y, x : x + w] = tile
        rects[frame_name] = (x, y, w, h)
    out_dir.mkdir(parents=True, exist_ok=True)
    write_webp(sheet, out_dir / f"{name}.webp", quality)
    document = atlas_document(rects, f"{name}.webp", (width, height))
    (out_dir / f"{name}.json").write_text(json.dumps(document, indent=1) + "\n")
    print(f"SPRITE_ATLAS {name} {width}x{height} frames={len(rects)} bytes={(out_dir / f'{name}.webp').stat().st_size}")
