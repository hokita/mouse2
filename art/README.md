# art

Blender scripts that build Dodger's 3D models. Their output is committed to `src/assets/models/` and loaded by the game.

| Command | What it does |
|---|---|
| `BLENDER=/opt/homebrew/bin/blender pnpm models` | Rebuilds `ship.glb`, `shard.glb` and `boss.glb` headless, then renders `ship-icon.png` (the menu card icon) from `ship.glb`. About 7 s. |
| `BLENDER=/opt/homebrew/bin/blender sh art/previews.sh <folder>` | Renders each committed GLB to PNGs: a three-quarter view and the in-game camera view |

Built and checked with Blender 5.3.1. `pnpm test` checks each GLB against its triangle and byte budget, and checks the ship's clips and bones (`src/assets/models/__tests__/models.test.ts`), so CI needs no Blender.

| Model | Script | Budget | Rig and clips |
|---|---|---|---|
| Player ship | `ship/build_ship.py` | 6,000 tris, 160 KB | Bones `Root` › `Body` › `FlameL`, `FlameR`. Clips `Idle` (2 s loop) and `Hit` (0.5 s). |
| Hazard crystal | `shard/build_shard.py` | 800 tris, 32 KB | None. The game sets its colour per hazard. |
| Boss | `boss/build_boss.py` | 6,000 tris, 120 KB | None. The game's phase tints colour its neutral plating. |

## Sources and licences

| Asset | Source | Licence |
|---|---|---|
| All three models | Built from scratch by the scripts in this folder | Same as this repository |
| Third-party models, textures, fonts or HDRIs | None used | n/a |

Blender's output files are not covered by Blender's GPL. three.js, which renders the models in the game, is MIT.
