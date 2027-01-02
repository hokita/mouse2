# Axo Pond k89: local verification

2 January 2027. Base: 0ddaeb74cc42e9d4c609d521cc8b35b8abe49258.

Added brief happy stretch/roll poses for solved locks and new friends, staggered companion idle sway, rooted plant sway, slightly more ambient bubbles, bounded success bubbles and two soft non-melodic air pops. Existing pond music and global persisted mute remain unchanged. Audio still uses the existing gesture-gated bus; no purchases.

The finale now uses the actual recruited party around the treasure. A review found that followers returning from pads were absent from the line/away snapshot during transit. A real-browser regression first failed (returning Gold scroll factor 1), then passed after selecting the party from quest followers and stage sprites (scroll factor 0, alpha 1). Outstanding stage timers and party tweens are canceled at completion. Reduced motion uses a fixed circle, no bubble bursts and no button zoom.

| Check | Evidence |
|---|---|
| Vitest | 78 files, 1,035 tests passed on final source; `/private/tmp/axo-happy-final-tests.txt` |
| Sprite layout | Four Python unittest checks passed |
| TypeScript / build | `tsc --noEmit` and Vite build passed; existing large-chunk warning remains |
| Lint | No lint script/config is defined; `git diff --check` and changed-code UI/doc review passed |
| Local Codex | Initial P2 accepted and reproduced; second review found no actionable regressions; `/private/tmp/axo-happy-review-2.txt`, thread 01a2d52e-fdd5-7813-a169-ee9d186cfe15 |
| Phone and desktop | 390×844 and 1280×960: real drag; area-9 save/reload; 7-member finale; replay/home and speaker work; mute survives reload; no page errors |
| Effect bounds | One cheer adds 9 bubbles; 40 immediate repeat calls still add only 9; visual pose leaves x/y unchanged |
| Reduced motion | Party positions, scale and angle stay identical across 500 ms; no new decorative motion |
| Audio gesture | Untouched page snapshot: AudioContext suspended, user activation false, manager locked; real click: running and activated |
| Plan | Four inline images loaded at phone/desktop widths; no horizontal overflow; screenshots in `public/plans/axo-pond-happy` |

The autoplay test must avoid Playwright's evaluate helper before the snapshot, because evaluation can synthesize user activation. Its page-internal snapshot was taken before any evaluation or click using Chromium document-user-activation-required policy.

Main JS: 1,412,264 → 1,414,758 bytes; Node gzip 384,424 → 385,242 (+818 bytes). No new meshes or asset downloads in gameplay. Plan screenshots are loaded only when opening the plan.

Frame timing on this shared desktop was variable: first baseline/updated median 16.7/23.7 ms and P95 20.5/69.6 ms; sequential rerun baseline/updated median 20.7/20.0 ms and P95 62.2/52.5 ms. Both builds showed scheduling stalls; these samples do not establish a stable FPS claim or iPhone performance. Production update/render CPU work across 180 frames: median 1.0 → 1.0 ms, P95 1.2 → 1.2 ms; no measured CPU regression.

Unslop exceptions: existing colorful gameplay art and water rays remain; new stretch, sway and bubbles are game feedback and honor reduced motion. No new menu text, HUD panels, icons, gradients or emoji.

Plan sent to t16 before code implementation. Meerkat was initially inaccessible from the sandbox; with authorized local network access, existing k89 is reachable and moved to deploying. Git SSH fetch fails publickey authentication; the connected GitHub route will upload objects, compare the remote tree SHA with the reviewed local tree, and fast-forward main using the expected head. Landed, deployed and visibly verified remain separate facts until independently checked.
