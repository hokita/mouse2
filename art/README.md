# art

Blender scripts that build mouse2's 3D models. Dodger loads its models live from `src/assets/models/`; the 2D games load sprite sheets baked from their models into `src/assets/sprites/`.

| Command | What it does |
|---|---|
| `BLENDER=/opt/homebrew/bin/blender pnpm models` | Rebuilds `ship.glb`, `shard.glb` and `boss.glb` headless, then renders `ship-icon.png` (the menu card icon) from `ship.glb`, then bakes Car Racer's, Sigil's and Axo Pond's sprite sheets. About 4 minutes. |
| `/opt/homebrew/bin/blender -b --factory-startup --python art/sigil/bake_sigil.py -- <folder> [names]` | Renders Sigil frames to PNGs in `<folder>` without packing or touching the sheets, for looking at one model while changing it |
| `/opt/homebrew/bin/blender -b --factory-startup --python art/axo/bake_axo.py [-- <folder> [names]]` | Bakes Axo Pond's sheets and backdrop into `src/assets/sprites`; with a folder, renders only the named frames (`pink-0`, `pearl`, `backdrop`, …) to PNGs there |
| `/opt/homebrew/bin/blender -b --factory-startup --python art/car/bake_car.py -- <folder>` | Bakes Car Racer's sheet into `<folder>` instead of `src/assets/sprites` (it still rewrites `art/car/*.glb`) |
| `BLENDER=/opt/homebrew/bin/blender sh art/previews.sh <folder>` | Renders each committed GLB to PNGs: a three-quarter view and the in-game camera view |

Built and checked with Blender 5.3.1. `pnpm test` checks each GLB against its triangle and byte budget, and checks the ship's clips and bones (`src/assets/models/__tests__/models.test.ts`), so CI needs no Blender.

| Model | Script | Budget | Rig and clips |
|---|---|---|---|
| Player ship | `ship/build_ship.py` | 6,000 tris, 160 KB | Bones `Root` › `Body` › `FlameL`, `FlameR`. Clips `Idle` (2 s loop) and `Hit` (0.5 s). |
| Hazard crystal | `shard/build_shard.py` | 800 tris, 32 KB | None. Grey vertex colours shade it from a dark core (0.3) to bright tips, with every other facet at 0.72, under a clear coat (roughness 0.04). The game multiplies those by each hazard's colour and scales the authored glow (white at 0.12) by it too (`src/scenes/dodger/crystalTint.ts`). |
| Boss | `boss/build_boss.py` | 6,000 tris, 120 KB | None. The game's phase tints colour its neutral plating, which is semi-metallic (metal 0.55, roughness 0.28, base 0xD4C8D0) so it reflects the room environment in bands instead of clipping to flat white. |

## Sprite sheets

A game's bake script puts `art/` on `sys.path` (`from sprites import atlas, stage`), builds its models with `common.py`, poses and lights them with `sprites/stage.py`, renders each frame to PNG, and packs the frames with `sprites/atlas.py` into `src/assets/sprites/<name>.webp` plus a Phaser JSON-hash atlas `<name>.json`.

| Module | What it does |
|---|---|
| `sprites/stage.py` | Render settings (Eevee, transparent film, Standard view); `ray_traced`, which turns on screen-space ray tracing and fast GI (contact shadows and ambient occlusion) at 128 samples, which every sprite bake calls; a flat or `gradient_world` (ground, horizon, zenith, so glossy paint and glass reflect a horizon); sun lights with a per-light `specular` factor; an orthographic camera at a pitch; and `fit_bottom_centre`, which frames a model so every vertex at every given rotation fits and its foot sits at the bottom centre: the origin Phaser sprites use with `setOrigin(0.5, 1)` |
| `sprites/atlas.py` | Packs PNG frames into one WebP (quality 88 unless `quality` is given) and writes the atlas JSON; `max_width` widens the sheet past 1024 px |
| `sprites/layout.py` | Shelf packing, 2 px apart, at most 1024 px wide; pure Python |

`sprites/centre.py` frames a model centred in its cell (for sprites with `setOrigin(0.5)`), `sprites/nodes.py` holds shader-node helpers and the `Wet` waterline tint, and `sprites/night.py` is the moonlit light rig the pond games share; `sprites/shapes.py` lofts tubes and spheres.

Each sprite sheet gets a test that reads its JSON with `parseAtlas` (`src/core/atlas.ts`), checks `atlasProblems` is empty, checks the frames the game asks for exist, and holds the WebP to a byte budget. `python3 -m unittest discover -s art/sprites -t art` tests the packing; CI runs it.

| Sheet | Script | Frames | Budget |
|---|---|---|---|
| `fish` | `fish/bake_fish.py` (rig `Body` › `Tail` › `Fin`, clip `Flick`) | 6 looks (cyan, mint, violet, rose, amber, gold; gold has longer fins, glints and a warm glow) × wet/dry × 6 tail-flick poses spaced on a cosine so the tail eases at each end, 228×156 (3× the 76×52 tap size), packed 2048 px wide at WebP quality 82 (frames show at a third of their size). The game plays them back and forth at `FLICK_FPS` so a full flick still takes 667 ms. Also writes the menu badge `fish-icon.webp` from `mint-dry-2` | Sheet 300 KB, 2048 px a side; `fish.glb` 5,000 tris, 200 KB |
| `pond` | `pond/bake_pond.py` | `can` 132×168 (3× its 44×56 tap size, wet at the base, with a faded teal label, a cream band and a coral stripe); `lily-0` to `lily-3` (notch turned 90° each) and `lily-bloom`, 160×160; `reeds` 192×300, nine blades with two cattails | Sheet 120 KB, 1024×512; `can.glb` and `reeds.glb` 1,500 tris, `lily.glb` 3,000 |
| `reel` | `boat/bake_boat.py` (boat and angler built in `boat/boat_model.py`; models `boat.glb`, `bobber.glb`, `hook.glb`) | Smooth rowboat with painted strakes and a lighter sheer strake, a faceless moonlit angler in a rose scarf, a stern lantern whose point light (`LANTERN_WATTS`) warms the angler's back, and a rod in 3 poses, `boat-idle`, `boat-cast`, `boat-reel`, 420×252; each pose rebuilds the arms and rod toward one fixed rod tip, whose pixel the bake writes into each boat frame as `rodTip` and a test holds to `ROD_TIP_X`, `ROD_TIP_Y`; `bobber` and `bobber-dip`, 78×108; `hook` with its worm, 54×78 | Sheet 120 KB, 1024×512; `boat.glb` 8,000 tris, 256 KB; bobber and hook 2,000 tris each |
| `car` | `car/bake_car.py` (models `car/car_model.py`, `car/palm_model.py`) | Player amber with white stripes at 13 steer poses from −10° to +10° yaw, each rolled 0.3° per degree away from the turn (`car-player-0` to `car-player-12`); traffic rose, violet and cyan straight only (`car-rose`, `car-violet`, `car-cyan`), since traffic never steers; 180×150. Lit by `car/lighting.py`: sunset gradient world, a soft key from ahead with low specular, a camera-side fill, and two warm rims from ahead-left and ahead-right; palms `palm-0` and `palm-1`, 312×516 | Sheet 220 KB, 2048 px a side; `car.glb` 12,000 tris, 256 KB; each palm 4,000 tris, 96 KB |
| `sigil-foes` | `sigil/bake_sigil.py` (models `sigil/foes/<shape>.py`) | Each of the nine foes in `idle-0`, `idle-1` and `hit`, 312×312 (3× the 104 px it is shown at), named `<shape>-<pose>`, packed 2048 px wide. Also writes the menu badge `sigil-icon.webp` from `drake-idle-0` | Sheet 450 KB, 2048 px a side; each foe 8,000 tris, 160 KB, the crown boss 12,000 and 240 KB |
| `axo` | `axo/bake_axo.py` (model `axo/axo_model.py`) | 4 looks (pink player; gold, sky and mint friends) × 6 swim poses (tail wave, gill sway, paddling legs), `<look>-<pose>`, 300×200 (2× the 150×100 shown), packed 2048 px wide at WebP quality 82. Also writes the menu badge `axo-icon.webp` from `pink-1` | Sheet 350 KB, 2048 px a side; `axo.glb` 8,000 tris, 160 KB |
| `axo-props` | `axo/bake_axo.py` (models `axo/pond_model.py`) | `pearl`, `bubble`, `shell`, `stone`, `weed`, `weedTall`, at 2× their shown size. The same script renders the full-screen backdrop `axo-pond.webp` (860×1864: sand floor, pebbles, far stones, light shafts, water haze) | Sheet 120 KB, 1024 px a side; backdrop 160 KB; props 1,500 to 2,500 tris each |
| `sigil-heroes` | `sigil/bake_sigil.py` (models `sigil/heroes/<id>.py`) | One bust per hero, 160×160, named by hero id | Sheet 120 KB; each bust 8,000 tris, 160 KB |

Frames are 3× the size the game shows them at (`ART_DETAIL` in `src/scenes/car/carSprites.ts`). The GLBs next to each bake script are the baked models, kept so they can be inspected or loaded live later; the game loads only the sheet.

`sigil/kit.py` is Sigil's body kit (swept tubes, lathes, eyes, element palettes and poses). Foes are painted in their element's colours, so the game does not tint them; their GLBs sit in `sigil/models/`.

## Sources and licences

| Asset | Source | Licence |
|---|---|---|
| All models and sprite sheets | Built from scratch by the scripts in this folder | Same as this repository |
| Third-party models, textures, fonts or HDRIs | None used | n/a |

Blender's output files are not covered by Blender's GPL. three.js, which renders the models in the game, is MIT.
