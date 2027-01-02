# Axo Pond Happier Implementation Plan

Goal: make the existing child-friendly pond more joyful through responsive character motion, living scenery and quiet positive sound.

Plan page: public/plans/axo-pond-happy/index.html (as-is screenshot and proposed motion storyboard).

Constraints: no failure, timer or reading dependency; preserve drag control, auto-save, saved mute and gesture-gated audio. Existing procedural audio workflow. No purchases.

1. Add tested visual pose math with bounded idle and one-shot happy motion; collision positions stay canonical. Scene helper owns bounded bubble bursts and positive bubble sound; coalesce overlapping reactions.
2. Hook solved-lock and friend events; apply poses after movement, never use decorative offsets for collision, following or save. Sway plants from roots. Reduced motion disables decorative movement.
3. Enrich finale entrance, swimming dance and bubble burst while retaining replay/home/speaker. Fix reduced-motion finale behavior.
4. Run Vitest, Python sprite tests, TypeScript/build, independent local Codex review and browser checks concurrently where independent. No lint configured.
5. Commit, fetch/rebase, verify exact uploaded tree and fast-forward main. Verify CI, deployment and visible live behavior independently and report to t16.

Review focus: repeated events cannot stack effects indefinitely; reduced motion; follower help/seat transitions; replay/shutdown cleanup; persistent mute and no autoplay.
