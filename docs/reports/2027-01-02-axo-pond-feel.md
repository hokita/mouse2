# Axo Pond k87: local verification

2027-01-02. Base f80dd6e. Feature branch `feat/axo-pond-feel` in `mouse2/.worktrees/axo-pond-feel`.

Implemented: steering destination and 24 pooled wake rings; five four-stage habitats using existing sprites; figure-eight and vertical-weave pearl paths later in the trip; actual companion movement for boulder pushes and Moon lamp help; release on pointer leaving the canvas or game blur.

Preserved: twenty stages, no losing, no countdown, no reading dependency, drag/tap swimming, automatic saves with the same version-1 schema and lock IDs/counts. No purchases, new music, or remote asset generation.

| Check | Result |
|---|---|
| Locked untouched baseline | 74 files / 1,020 tests passed; production build passed |
| Updated Vitest | 77 files / 1,028 tests passed, including all four fork routes and 20 child-bot runs |
| TypeScript | `tsc --noEmit` passed |
| Python sprite layout | Four tests passed |
| Production build | Passed; existing large-chunk warning remains |
| Lint | Repository has no configured lint command; changed-code unslop scan and `git diff --check` passed |
| Independent Codex review | No actionable regressions; `/private/tmp/axo-review.txt`, review thread 01a2d43d-dcd1-7d83-8904-29731d95af94 |
| Real browser input | Destination visible during drag, wake visible, movement observed, target hidden on outside release and blur |
| Save/reload | Area-9 version-1 checkpoint reopened in area 9 |
| Companion public API | Helping moved actual sprite; latest task redirected it; seating canceled help; seated sprite stayed on pad; callback resumed trail |
| Reduced motion | Zero wake-ring objects, steering ring remains static |
| Browser errors | None observed |

## Desktop comparison

Same 390×844 headless Chromium viewport, production builds, fresh game, 60 warmup frames and 180 sampled frames. One browser at a time. These are desktop measurements, not iPhone results.

| Metric | f80dd6e | Updated |
|---|---:|---:|
| Median frame interval | 16.7 ms | 16.6 ms |
| P95 frame interval | 18.3 ms | 18.3 ms |
| Maximum sampled interval | 27.6 ms | 28.6 ms |
| Scene display-list objects | 421 | 546 |
| Main JS bytes | 1,409,002 | 1,412,264 |
| Main JS gzip (Node gzip default) | 383,343 | 384,424 |

Main JS grows by 3,262 bytes / 1,081 gzip bytes. No extra triangles, downloaded assets, or new audio. The 100 habitat sprites are static; 24 wake rings are pooled. The HTML plan archive adds screenshot download bytes only when that page is opened.

Screenshots: `public/plans/axo-pond-feel/`: before/after at 390×844 and 1280×960 for areas 0, 1, 4, 10, 13, 18; actual team-push and Moon-lamp views; original proposed mockups. Plan link sent to t16 before product implementation.

Unslop exceptions: the existing baked pond rays and colorful gameplay art remain as game scenery. New wake/connector animation is gameplay feedback and respects reduced motion. No new UI copy, panels, gradients, emoji or icons. The retained plan is explicitly requested by Hidetaka.

Landing: local Git SSH and gh credentials failed. Connected GitHub integration verified hokita write permission; upload the exact locally reviewed tree, assert tree SHA equality, and fast-forward main only from the verified base. CI/deploy and live verification must be recorded separately after landing; they are not yet claimed here.
