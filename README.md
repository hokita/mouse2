# mouse2

Six small portrait games for a phone, played with one thumb: Dodger, Car Racer, Fish Catch, Big Bite, Sigil and Axo Pond. Axo Pond is made for a five-year-old: tap or drag around one open pond, meet companions and discover twelve landmarks and 48 easy finds in any order. Collect every discovery and meet all six companions to reach a happy ending; the replay icon starts a fresh adventure. There are no currents, stage gates, timers or losing. Progress and position save automatically; old stage and small-pond saves migrate.

Play it at <https://mouse2-0357d0.web.app>.

## Run it

| Command | What it does |
|---|---|
| `pnpm install` | Install dependencies (pnpm version pinned in `package.json`) |
| `pnpm dev` | Start the Vite dev server |
| `pnpm test` | Run the Vitest suite |
| `pnpm build` | Typecheck with `tsc --noEmit`, then build to `dist/` |

## How it is built

Phaser 3 and TypeScript, bundled by Vite. The canvas is a fixed 430×932 portrait frame scaled to fit the screen. Dodger's ship, hazard crystals and boss are 3D models built by Blender scripts in `art/` and rendered with three.js. Car Racer's cars and palms are Blender models baked into a sprite sheet (`src/assets/sprites/car.webp`), and so are Fish Catch's fish, tin can, lily pads and reeds and Big Bite's fish, boat, bobber and hook. Sigil's foes and hero portraits are Blender models baked into sprite sheets too, and so are Axo Pond's four axolotls, pearl, bubble, shell, stone and weeds, and its pond backdrop. Every other sprite is drawn at runtime, and every sound is synthesised.

| Folder | Holds |
|---|---|
| `src/core` | Game rules as pure functions, with their tests |
| `src/scenes` | One Phaser scene per screen |
| `src/ui` | Shared widgets, theme and drawn textures |
| `src/audio` | Synthesised music and sound effects |
| `src/assets/models` | Dodger's GLB models and menu icon, built by `art/` (see `art/README.md`) |
| `src/assets/sprites` | Sprite sheets (WebP plus Phaser atlas JSON) baked by `art/` |
| `art` | Headless Blender scripts that build the models |

## Deploy

A push to `main` runs `.github/workflows/ci.yml` (test, build). When it passes and the push touches `src/`, `public/` or build config, it calls `.github/workflows/deploy.yml`: install, test, build, then deploy to Firebase Hosting site `mouse2-0357d0` (project `mouse2-game`), authenticated through Workload Identity Federation.

## Docs

Designs are in `docs/superpowers/specs`, implementation plans in `docs/superpowers/plans`. The portrait design of 2026-08-10 replaced the first dodger design of 2026-08-03 and the landscape design of 2026-08-08; those two, and their plans, are kept as history only.

### Axo Pond browser regressions

With Playwright installed, run `pnpm test:axo-browser <url>` for the phone MENU tap, autosave and resume regression, and `pnpm test:axo-ending <url>` for clear, reload, home and replay in normal/reduced motion. `PLAYWRIGHT_MODULE` can point to an existing Playwright `index.mjs` instead of installing another copy. The default URL is `http://127.0.0.1:5393`; the same scripts run against production.

`node scripts/measure-axo-route.mjs` reports a planning estimate calibrated to the reported three-minute k92 session. It does not add a timer or waiting to gameplay and is not a measured child playtest.
