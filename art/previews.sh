#!/bin/sh
set -e
export PYTHONDONTWRITEBYTECODE=1
BLENDER="${BLENDER:-blender}"
OUT="${1:?usage: art/previews.sh <output-folder>}"
for model in ship shard boss; do
  "$BLENDER" -b --factory-startup --python art/render_previews.py -- "src/assets/models/$model.glb" "$OUT"
done
