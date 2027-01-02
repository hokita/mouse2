# Axo Pond open exploration implementation plan

Goal: replace the sequential corridor with a freely explorable 1800×1700 pond, with no current forces or current-related interactions/visuals.

Plan and as-is/to-be images: public/plans/axo-open-pond/index.html. Hidetaka requests immediate implementation without approval wait.

1. Create core/axo/openPond.ts for finite 2D movement, six landmarks, independent touch discoveries and version-2 persistence/migration. Test reverse-order goals, all-direction access, no drift, validation and save roundtrips before scene work.
2. Replace AxoScene.ts with a single continuous scene. New scenes/axo/openWorld.ts owns existing art, optional targets, companions and pictorial minimap. Preserve k89 PondJoy, SwimFeedback, friend idle/greet and audio bus. No locks, stage row, currents, roof or forced finale imports in active scene.
3. Keep goals and companions independent. Home celebration is optional and leaves movement available. Save exact position periodically and at shutdown/blur. Migration retains old companions and completed-chapter credit, with no legacy save deletion on failure.
4. Full unit suite, Python sprite checks, typecheck/build, browser phone/desktop free/reverse exploration, map/input release, save/migration, mute/reduced motion, desktop CPU and bundle measurements. Local Codex review alongside independent checks; fix valid findings and review again.
5. Commit, verify remote main, upload exact local tree if SSH fails and assert SHA equality before expected-head fast-forward. Verify CI/deploy and actual production before marking k92 done, saving Pigeon dev record and reporting landed/deployed/visible to t16.

Constraints: no loss, timer, reading dependency or new purchases. Drag control, auto-save/resume, gentle gesture-gated audio and persisted mute. No stage gates disguised as open exploration. Every landmark reachable immediately; all goals optional and order-independent.
