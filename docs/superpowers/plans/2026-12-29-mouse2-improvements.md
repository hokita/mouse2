# mouse2 improvements: first slice implementation plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Fix the one visible layout bug, give four games a remembered personal best, make the docs say what the repo is, and put CI and the dev toolchain on current, advisory-free versions.

**Architecture:** One PR per task, each off `main`. Personal best follows the existing `src/audio/preference.ts` pattern: a pure module with injected storage, unit-tested, wired into the shared game-over overlay (`src/ui/widgets.ts`) and the menu cards (`src/scenes/MenuScene.ts`). No new runtime dependency.

**Tech Stack:** Phaser 3.90.0, TypeScript 5.9.3, Vite 5.4.21 → 8.4.6, Vitest 2.1.9 → 5.1.2, pnpm 11.18.0, Firebase Hosting (site `mouse2-0357d0`, project `mouse2-game`), GitHub Actions.

**Spec:** this document plus the review page (state checked 2026-12-29 on `origin/main` 8218320).

## Global Constraints

- Portrait 430×932 canvas stays (see `src/gameConfig.ts`). No landscape work.
- No code comments in added or changed lines (user's CLAUDE.md). No `as unknown`, `as any`, `@ts-*`, lint disables.
- Red/green TDD for logic. Trivial glue (a CSS rule, a one-line call) is verified by screenshot or measurement instead of an extracted test (user feedback, 2026-08-10).
- Every UI change ships with before/after screenshots at 390×844 and 1440×900.
- Storage keys use the existing prefix: `mouse2:` (as `MUTE_KEY = 'mouse2:muted'`).
- Node in CI stays 24 (already ≥ 22.12, which Vitest 5 needs, and ≥ 20.19, which Vite 8 needs).

## Review Focus

- `localStorage` throws or is missing (Safari private mode, storage disabled): every game still ends normally; no best is shown; nothing logs.
- A stored best that is not a non-negative integer (`"abc"`, `"-5"`, `"1e999"`, `""`): treated as no best, and overwritten by the next run.
- A tie with the stored best: shows `BEST <n>`, not `NEW BEST`.
- The first run ever: records the score and shows `BEST <score>` (nothing was beaten, so no `NEW BEST`).
- Dodger win and Dodger loss both record the score.

---

## File map

| File | Task | Change |
|---|---|---|
| `docs/superpowers/plans/2026-12-29-mouse2-improvements.md` | 1 | Create (this plan) |
| `README.md` | 1 | Replace the one-line stub |
| `public/site.webmanifest` | 1 | `description` → "Five small games. One thumb." |
| `docs/superpowers/spec.md` | 1 | Delete (notes about another project, "Corgi") |
| `docs/superpowers/specs/2026-08-09-gcp-firebase-deploy-design.md` | 1 | Drop the link to the deleted notes |
| `.github/workflows/ci.yml` | 2 | Create: test + build on pull requests |
| `package.json`, `pnpm-lock.yaml` | 3 | Vite 8, Vitest 5 |
| `index.html` | 4 | Remove the flex centring on `#app` |
| `src/core/best.ts` | 5 | Create |
| `src/core/__tests__/best.test.ts` | 5 | Create |
| `src/ui/widgets.ts` | 5 | Overlay shows a best line |
| `src/scenes/{GameScene,CarScene,FishScene,BiteScene}.ts` | 5 | Record and pass the best |
| `src/scenes/MenuScene.ts` | 5 | Card shows the stored best |
| `src/audio/bus.ts` | 5 | Export the existing `storage()` helper for reuse |

### Task 1: Docs say what the repo is

**Files:** Create `docs/superpowers/plans/2026-12-29-mouse2-improvements.md`; Modify `README.md`, `public/site.webmanifest`; Delete `docs/superpowers/spec.md`.

- [ ] **Step 1:** Copy this plan into `docs/superpowers/plans/2026-12-29-mouse2-improvements.md`.
- [ ] **Step 2:** Write `README.md`: one line on what mouse2 is (five portrait mini-games for a phone: Dodger, Car Racer, Fish Catch, Big Bite, Sigil), the live URL `https://mouse2-0357d0.web.app`, `pnpm install`, `pnpm dev`, `pnpm test`, `pnpm build`, and that a push to `main` touching `src/`, `public/` or build config deploys through `.github/workflows/deploy.yml`. Add a short "Docs" line: the landscape spec and plan of 2026-08-08 (and the first dodger spec of 2026-08-03) are superseded by the portrait design of 2026-08-10 (decision D5).
- [ ] **Step 3:** In `public/site.webmanifest` set `"description": "Five small games. One thumb."` (the menu already says this; the manifest says "Two small games").
- [ ] **Step 4:** `git rm docs/superpowers/spec.md` (decision D5), and drop its link from `docs/superpowers/specs/2026-08-09-gcp-firebase-deploy-design.md:7`.
- [ ] **Step 5:** Run `pnpm test && pnpm build`. Expected: 611 passed, build succeeds.
- [ ] **Step 6:** Commit `docs: a README that says what mouse2 is, and the improvement plan`.

### Task 2: CI on pull requests

**Files:** Create `.github/workflows/ci.yml`.

- [ ] **Step 1:** Create `ci.yml`: `on: pull_request`, one job on `ubuntu-latest`, `permissions: contents: read`, steps `actions/checkout@v4`, `pnpm/action-setup@v4`, `actions/setup-node@v4` (`node-version: '24'`, `cache: pnpm`), `pnpm install --frozen-lockfile`, `pnpm test`, `pnpm run build`. Same action versions as `deploy.yml` so the two move together (bumping both is a later item).
- [ ] **Step 2:** Open the PR. Expected: the `CI` check runs and passes on the PR itself. A PR that breaks a test must show a red check (verify once by pushing a throwaway failing commit to the PR branch, then dropping it).
- [ ] **Step 3:** Commit `ci: run tests and build on pull requests`.

### Task 3: Vite 8 and Vitest 5

**Files:** Modify `package.json`, `pnpm-lock.yaml`; `vite.config.ts` only if the build demands it.

- [ ] **Step 1:** Record the baseline: `pnpm audit` → 18 vulnerabilities (1 low, 10 moderate, 3 high, 4 critical), all under `vite` or `vitest`.
- [ ] **Step 2:** `pnpm add -D vite@^8.4.6 vitest@^5.1.2`.
- [ ] **Step 3:** `pnpm test`. Expected: 40 files, 611 passed. If a test fails, read the Vitest 5 migration guide entry for it (config lookup, `clearMocks` default, `toThrow('')`), fix the test, never skip it.
- [ ] **Step 4:** `pnpm build`. Expected: success; bundle still one chunk around 1.6 MB.
- [ ] **Step 5:** `pnpm audit`. Expected: `No known vulnerabilities found`.
- [ ] **Step 6:** Run the dev server and the preview build; screenshot menu and one game at 390×844. Expected: identical to the before screenshots.
- [ ] **Step 7:** Commit `build: Vite 8 and Vitest 5, clearing 18 dev-only advisories`.

### Task 4: Centre the canvas on wide screens

**Files:** Modify `index.html` (the `#app` rule).

- [ ] **Step 1 (red, by measurement):** With `pnpm dev`, at 1440×900 run in the console `getComputedStyle(document.querySelector('canvas')).marginLeft` and `document.querySelector('canvas').getBoundingClientRect().left`. Expected before: `512px` and `768`. Cause: Phaser `Scale.CENTER_BOTH` sets the margin and `#app`'s `display:flex; justify-content:center` centres again.
- [ ] **Step 2:** Delete `display`, `align-items` and `justify-content` from `#app`; keep `width: 100vw; height: 100vh`.
- [ ] **Step 3 (green):** Same measurement. Expected: left `512` at 1440×900, `334` at 1024×768, `0` at 390×844.
- [ ] **Step 4:** Screenshots of the menu at 1440×900 and 390×844, before and after.
- [ ] **Step 5:** Commit `fix: centre the game on wide screens`.

### Task 5: Personal best for Dodger, Car Racer, Fish Catch and Big Bite

**Files:** Create `src/core/best.ts`, `src/core/__tests__/best.test.ts`; Modify `src/ui/widgets.ts`, `src/scenes/GameScene.ts`, `CarScene.ts`, `FishScene.ts`, `BiteScene.ts`, `MenuScene.ts`, `src/audio/bus.ts`.

**Interfaces:**
- Produces, in `src/core/best.ts`:
  - `type BestGame = 'dodger' | 'car' | 'fish' | 'bite'`
  - `interface BestStorage { getItem(key: string): string | null; setItem(key: string, value: string): void }`
  - `function bestKey(game: BestGame): string` → `` `mouse2:best:${game}` ``
  - `function readBest(storage: BestStorage | null, game: BestGame): number | null`
  - `interface BestResult { best: number; isNew: boolean }`
  - `function recordBest(storage: BestStorage | null, game: BestGame, value: number): BestResult`
- Produces, in `src/ui/widgets.ts`: `GameOverOverlay.show(title: string, statLabel: string, statValue: string, best: BestLine): void` with `interface BestLine { text: string; isNew: boolean }`.
- Produces, in `src/games.ts`: `GameEntry.best?: { game: BestGame; unit: string }` (`unit` is `''` or `' m'`); Sigil has none.

- [ ] **Step 1: Write the failing tests** in `src/core/__tests__/best.test.ts` with an in-memory `BestStorage` fake (a `Map`):
  - `readBest returns null when nothing is stored`
  - `readBest returns null when storage is null`
  - `readBest returns null for "abc", "-5", "1.5", "" and "1e999"`
  - `readBest returns 1240 for "1240"`
  - `recordBest stores the first run and reports isNew false` → `{ best: 300, isNew: false }`, stored `"300"`
  - `recordBest replaces a lower best and reports isNew true` (stored 300, value 450 → `{ best: 450, isNew: true }`)
  - `recordBest keeps a higher best` (stored 450, value 300 → `{ best: 450, isNew: false }`, stored still `"450"`)
  - `recordBest treats a tie as not new` (450, 450 → `{ best: 450, isNew: false }`)
  - `recordBest overwrites a corrupt value` (stored `"abc"`, value 10 → `{ best: 10, isNew: false }`, stored `"10"`)
  - `recordBest survives a storage that throws on read and write` → `{ best: value, isNew: false }`, no throw
  - `recordBest with null storage returns the value as best`
- [ ] **Step 2:** `pnpm vitest run src/core/__tests__/best.test.ts`. Expected: FAIL, module not found.
- [ ] **Step 3:** Implement `src/core/best.ts`. A stored value counts only if it matches `/^\d+$/` and is a safe integer. Catch storage exceptions and degrade to "no best"; no logging.
- [ ] **Step 4:** Run the test file. Expected: PASS.
- [ ] **Step 5:** Export `storage()` from `src/audio/bus.ts` as `browserStorage(): Storage | null` (same body), and use it in `bus.ts`; it satisfies both `MuteStorage` and `BestStorage`.
- [ ] **Step 6:** In `createGameOverOverlay`, add under the stat value one line that reads `BEST 1,240` in `labelStyle(13)` when `isNew` is false, or a filled `NEW BEST` tag in the game's accent when true. Move title to y −118, label −62, value −26, best line +16, buttons +74 and +138 (prototype layout, checked at 390×844 and 1440×900).
- [ ] **Step 7:** In each of the four scenes, where `this.overlay.show(...)` is called today (`GameScene.ts:837` win, `:870` loss, `CarScene.ts:690`, `FishScene.ts:675`, `BiteScene.ts:1227`), call `recordBest(browserStorage(), <game>, <value>)` and pass `{ text, isNew }`. Values: score for Dodger, Fish, Bite; metres for Car. Format with `toLocaleString('en-US')`, append `' m'` for Car.
- [ ] **Step 8:** Add `best` to the four entries in `src/games.ts`. In `MenuScene.createCard`, when `readBest` returns a number, show `BEST <n><unit>` right-aligned on the title line (x = card right − 44) in `labelStyle(11, game.accent)`. Nothing is shown for a game never finished, or for Sigil.
- [ ] **Step 9:** `pnpm test && pnpm build`. Expected: 622 passed (611 + 11), build succeeds.
- [ ] **Step 10:** Screenshots at 390×844 and 1440×900: menu with and without stored bests; each game-over card with `BEST` and with `NEW BEST`.
- [ ] **Step 11:** Commit `feat: remember a personal best for the four score games`.

## Out of this slice (later slices)

Phaser 4, TypeScript 7, comment sweep and lint, file splits, unused exports, Sigil progress record, keyboard controls, reduced motion, Dodger HUD overlap, action and firebase-tools bumps. Listed with effort and value on the review page.
