# Axo Pond: swimming, habitats and helping friends

**Goal:** Make the existing twenty-stage trip more responsive, more varied to look at, and clearer about how friends help a five-year-old.

**Architecture:** Keep the current Phaser scene and pure quest state. Add bounded presentation effects, deterministic habitat art and transient follower assistance. Keep the version-1 save format and all lock IDs/counts intact.

**Tech stack:** TypeScript, Phaser 3, Vite, Vitest. Existing baked sprite atlases; no purchases, new music or asset downloads.

**Execution:** Hidetaka explicitly requested a plan first and implementation without approval on 2027-01-02. This plan documents the recommended approach, not a pending approval.

## Audit (2027-01-02, f80dd6e)

- `AxoScene.ts`: direct tap/drag with finger lift; heading and tail speed already react to movement. No visible steering destination or wake. Pointer release only handles `pointerup`.
- `pondWorld.ts`: the same backdrop repeats across twenty areas, alternately flipped; only caves change tint.
- `reactions.ts`: pads and roofs move actual followers; successful boulder pushes only roll the rock, and lamp lighting only changes the lamp. Their required friends are not shown acting at those objects.
- `trek.ts`: all wandering pearls share one ellipse. Later stages reuse the same motion despite more complex existing objectives.
- Existing all-fork and 20-seed child bots test complete playthroughs. Saves retain area checkpoints and restore friends. Preserve both.
- GitHub SSH authentication failed and `gh auth status` reports an invalid token. Public HTTPS confirmed production/main at f80dd6e. Finish local work and review before reporting any remaining landing blocker.

## Options

| Approach | Benefit | Cost | Decision |
|---|---|---|---|
| Effects only | Fast improvement to swimming | Repeated scenery and invisible helping persist | Insufficient |
| Presentation plus existing cooperative actions | Visible improvement throughout the trip; compatible saved progress | No new lock type | Recommended |
| New puzzles and a new map | More mechanical variety | Save migration, new tutorial needs, greater risk for a five-year-old | Defer |

## Constraints

Twenty stages; no losing, countdown or reading dependency; drag controls; automatic progress saves. No mandatory new gesture, precision window, extra HUD text or reward grind. Reduced motion disables new optional animation. No purchases. No Pigeon writes; Muse can save the design from its link.

## Tasks

### 1. Swimming feedback and reliable release

Files: `src/core/axo/wake.ts`, `src/core/axo/__tests__/wake.test.ts`, `src/scenes/axo/swimFeedback.ts`, `src/scenes/AxoScene.ts`.

- [x] Write/run failing tests: `wakeStep(previous: Point, at: Point, reduced: boolean): Point | null` emits only after 24 px of travel, emits behind the moving body, never emits at rest or in reduced motion.
- [x] Implement pure spacing and a fixed pool of 24 rings, reused without new per-frame objects. Fade rings within 450 ms; cap spawns to one per frame.
- [x] Show a small destination ring immediately on pointer down and while dragging; hide on release. Reduced motion uses a static ring and no expanding pulse/wake.
- [x] Clear the active pointer on `pointerupoutside`, `gameout` and game blur. Keep existing tap-to-swim, speed, collisions and camera behavior.
- [x] Run focused tests and manually drag/release inside/outside canvas. Commit.

### 2. Five habitats and later pearl motion

Files: `src/core/axo/habitat.ts`, `src/core/axo/__tests__/habitat.test.ts`, `src/core/axo/trek.ts`, `src/core/axo/__tests__/trek.test.ts`, `src/scenes/axo/pondWorld.ts`.

- [x] Write/run failing tests for twenty valid deterministic area styles grouped into five chapters, including safe clamping at world ends.
- [x] Give areas 0–3 shallows, 4–7 garden, 8–11 shell reef, 12–15 blue depths, 16–19 home lagoon. Tint only backdrop/scenery; keep objectives and friend colors unchanged. Caves retain their existing darkness and light-bearing friend.
- [x] Place a handful of low-contrast reeds/shell beds behind the play layer, different by area. Use existing atlases; no new runtime textures, fullscreen filters or infinite new tweens.
- [x] Write/run failing tests for later figure-eight/vertical wandering pearl routes, staying within the existing 50×35 movement envelope. Keep initial ellipse and still/hidden finds unchanged; preserve finds counts, IDs and save layout.
- [x] Run the existing full fork and child-bot playthrough tests. Capture phone and desktop; commit.

### 3. Actual friends visibly help

Files: `src/core/axo/help.ts`, `src/core/axo/__tests__/help.test.ts`, `src/scenes/axo/followers.ts`, `src/scenes/axo/reactions.ts`.

- [x] Write/run failing tests for `pushSpots(gap: Gap, count: number): Point[]`: correct crew count, positions left of the gate and inside the opening for every push lock.
- [x] Add `Followers.help(look: AxoLook, at: Point, durationMs: number): void`. The actual follower stays logically available; update temporarily swims it toward the task through current walls, with effort tail animation, then follows the existing trail again. `sendTo` cancels help before seating/roof duty; joining/callback also clears transient work.
- [x] On successful push, send the named crew to positions behind the rock and roll it after a brief anticipation. On lamp success, send Moon to the lamp and draw a short connector from its actual location to the lamp. Never delay quest progress or require waiting for an animation.
- [x] In reduced motion show final task cues without effort wobble, particle travel or anticipation delay.
- [x] Verify repeated fast lamp touches, pad/roof reassignment during help, reopening a save and scene restart. Commit.

### 4. Review, verify, land

- [x] Local Codex review against origin/main alongside independent checks; fix valid findings with regression tests and re-review.
- [x] Run TypeScript no-emit check, full Vitest, Python sprite layout tests and production Vite build. Repo currently defines no lint script/config; run whitespace and changed-code unslop checks and report that limitation accurately.
- [x] Headless browser: fresh start, tap and drag, pointer release, representative habitats, all-fork completion, co-op action visuals, reduced motion, save/reload. Capture before/after at 390×844 and 1280×960.
- [x] Desktop frame/child-count check and compare bundle bytes with the base build. No phone performance gate per orch rule; do not claim on-device testing.
- [ ] Fetch/rebase, recheck if main moved, land the verified tree on main, watch CI plus deploy, and verify production with a cache-busted URL. No force pushes or PRs. CLI authentication is unavailable; the connected GitHub integration can upload objects and fast-forward main with an expected parent.
- [ ] Report final SHA/run/live evidence to t16 via hc send. The plan link was sent immediately. Move Meerkat k87 at each actual stage. Remove worktree only after a clean pushed/verified landing.

## Review focus

Old version-1 saves must still load; no busy friend can be stolen from a pad/roof; moving targets must remain reachable with currents; pointer release outside the canvas must stop steering; new effects must stay bounded and honor reduced motion. Existing save, quest, movement and full-playthrough suites plus the added pure tests/browser checks cover these.

## Visual evidence

See `public/plans/axo-pond-feel/index.html`. Current screenshots are from f80dd6e; implemented images are real local browser captures. Original proposed prototypes remain linked. One gameplay layout changes; representative habitats and cooperation are shown side by side. Menu/finale are outside this change.
