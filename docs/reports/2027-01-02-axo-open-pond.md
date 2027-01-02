# Axo Pond k92 local verification

Base f7deb66. Fresh worktree /private/tmp/mouse2-axo-open, branch feat/axo-open-pond.

Replaced sequential corridor gameplay with one 1800×1700 pond: six landmarks, independent touch discoveries, independently recruited companions, picture map navigation, and an optional central celebration that leaves play available. Active gameplay imports no current forces, current streaks, roof/current puzzles, gates or stage progress strip. Existing legacy modules remain for historical rule tests; they are not mounted in the new scene.

Version-2 saves retain exact position, discoveries, companions and celebration. Version-1 migration keeps known companions and credits completed chapters as discovery stamps, starting at the safe central shell. setItem replaces the old save only on success; unavailable storage never stops play. Audio bus, persisted mute, gesture activation and k89 joy/idle animation are reused.

Local evidence:
- Full suite: 79 files / 1,040 tests passed; final source test log /private/tmp/axo-k92-final-tests.txt.
- Four Python sprite layout tests passed; TypeScript and production build passed. No lint command exists; git diff --check passed.
- Phone 390×844 and desktop 1280×960: map travel, all six optional goals in reverse order, all six companions, celebration without leaving play, save/reload, no drift, persisted mute, no page errors. Reduced motion and area-10 legacy migration passed. Results /private/tmp/axo-k92-browser-results.json.
- Real drag input and physical map-tap swimming reached all six landmarks in reverse order: /private/tmp/axo-k92-travel-results.json. Map tap tolerance accounts for screen-pixel rounding.
- Local Codex found two valid P2 regressions: unrelated pointer release canceled active multitouch steering; stopped companions flipped right. Both were first reproduced in browser tests, then fixed and verified with /private/tmp/axo-k92-touch.mjs and /private/tmp/axo-k92-facing.mjs. No findings were rejected. Final re-review /private/tmp/axo-k92-review-3.txt found no actionable regressions.
- Desktop production-build CPU update/render cost: 180 frames per build, median 0.9 → 0.6ms, P95 1.0 → 0.8ms; scene objects 548 → 184. No physical iPhone measurement.

Unslop exceptions: colorful existing gameplay sprites, circular landmark terrain and bubbles are game scenery/feedback. New optional motion respects reduced motion. The picture map adds no reading dependency. No new emoji, gradients, stage numbers or textual instructions in gameplay.

HTML plan with actual before/after screens and original proposed diagram: public/plans/axo-open-pond/index.html. Sent to t16 before implementation. Landing requires exact uploaded/reviewed tree equality and expected-head fast-forward; deployed and visible facts must be independently verified after CI.

Same-environment bundle comparison: main JS 1,414,758 → 1,373,572 bytes; Node gzip 383,796 → 370,164 bytes (13,632 bytes smaller).
