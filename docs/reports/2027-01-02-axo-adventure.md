# Axo Pond k93 local verification

Fresh feat/axo-long-ending worktree /private/tmp/mouse2-axo-adventure from main 065d58f. Scope: mouse2 only.

Twelve freely reachable landmarks, 48 easy discoveries (six revealed automatically on approach), six companions and helper reactions in a 2800x2300 pond. No currents, stage gates, failure, countdown, reading dependency, slower movement or forced waiting. Every discovery and companion is required for an automatic clear ending anywhere in the pond. The actual seven-member party celebrates; play freezes and large replay/home icons appear. Replay resets discoveries and companions. Clear saves resume the clear screen; menu/home preserve progress. Version-3 persistence migrates v1/v2 known progress without marking the expanded adventure complete.

Menu bug: durable 390x844 touch regression failed on production k92: a short MENU tap did not return to MenuScene. Root cause was AxoScene's holdMs:1000, whose widget discards short releases. Removing that option restored ordinary tap behavior. scripts/check-axo-navigation.mjs passes locally and will run on production after deployment.

Local checks:
- 79 Vitest files / 1,045 tests passed, including order independence, bounds, 48 unique targets, six hidden finds, last-goal/last-companion ending, idempotence, clear-state validation and migrations.
- Four Python sprite layout checks, TypeScript and Vite build passed; existing large-chunk warning remains. No lint script exists; whitespace/unslop checks passed.
- Durable browser scripts: check-axo-navigation.mjs (phone short MENU tap/save/resume); check-axo-ending.mjs (real last-touch ending, frozen play, all seven party members, clear reload, home, replay reset, replay-progress retention and hidden-prop restore, normal/reduced motion).
- Phone 390x844 and desktop 1280x960: hidden reveal from 220px away to 160px away, all 48 finds and six companions leading to clear, version-3 ended save and no page errors. Screenshots under public/plans/axo-adventure; /private/tmp/axo-k93-browser-results.json.
- Local Codex first review: accepted P1 sticky Phaser replay data and P2 invisible restored hidden props. Both reproduced before fixing, each fixed in a separate commit. Replay uses a consumed private request flag; completed persistent props restore visibility. Both have durable browser coverage. Final review /private/tmp/axo-k93-review-2.txt found no actionable regressions. No findings rejected.

Length: scripts/measure-axo-route.mjs estimates about 10.3 minutes by calibrating discovery attention to Hidetaka's reported k92 three-minute session and modeling a nearest-neighbor route at unchanged 500px/s. This is a planning estimate, not a timed five-year-old test. Forty-eight discoveries replace fourteen; twelve landmarks replace six. A fast adult can finish sooner. No artificial wait enforces session length.

Desktop production-build CPU work, 180 frames: median 0.6→0.9ms; P95 0.7→1.2ms; 184→339 scene objects. Expanded content increases bounded work. Main JS 1,373,572→1,378,656 bytes, same-environment Node gzip 370,164→371,718 (+1,554). No new 3D meshes or art downloads. No physical iPhone measurement.

Unslop exceptions: colorful gameplay art, bubbles and a happy dance are game feedback; reduced motion removes movement and leaves a static party. Existing short Japanese cheer is supplemental; replay/home icons and the celebration carry the interaction without reading. No new gradients, emoji, stage labels or textual instructions in gameplay.

HTML plan, actual before/after screens and retained original sketches: public/plans/axo-adventure/index.html. Plan sent to t16 before implementation. Landing and production verification remain separate steps: uploaded Git tree must equal reviewed local tree before expected-head fast-forward; verify CI/Firebase and run both browser regressions on production before k93 done and Pigeon dev save.

Production testing note: the MENU short tap itself passed, but one concurrent navigation run tapped the returning menu before its staggered entrance finished and timed out on re-entry. An isolated rerun passed. Browser regressions now wait for the final menu card to finish its entrance instead of using a fixed sleep; the phone MENU short-tap assertion is unchanged.
