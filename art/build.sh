#!/bin/sh
set -e
export PYTHONDONTWRITEBYTECODE=1
BLENDER="${BLENDER:-blender}"
for model in ship shard boss; do
  "$BLENDER" -b --factory-startup --python "art/$model/build_$model.py"
done
"$BLENDER" -b --factory-startup --python art/render_icon.py
"$BLENDER" -b --factory-startup --python art/car/bake_car.py
"$BLENDER" -b --factory-startup --python art/sigil/bake_sigil.py
"$BLENDER" -b --factory-startup --python art/axo/bake_axo.py
"$BLENDER" -b --factory-startup --python art/axo/bake_trek.py
