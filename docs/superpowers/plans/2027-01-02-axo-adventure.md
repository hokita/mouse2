# Axo Pond longer adventure and clear ending

Plan and as-is/to-be images: public/plans/axo-adventure/index.html. Hidetaka requests implementation without approval wait.

1. Reproduce short-menu-tap failure at phone size and add a durable browser regression. Remove AxoScene's one-second menu hold. Keep progress on exit/resume.
2. Expand openPond core to 12 sites/48 targets in a 2800x2300 pond. Preserve existing target IDs; six new nearby-revealed finds, no stage gates or currents. Completion requires all goals and six companions and emits once. Version-3 saves retain clear state; v1/v2 migrate old progress without marking expanded content complete.
3. OpenWorld renders the twelve areas, discoverable covers, a readable picture map and helper reactions. Helpers never block collecting. Length comes from quantity and exploration, with no slowing or artificial waits.
4. Mount a real finale using the actual party; account for both camera axes, stop play on clear and keep clear save across reload/home. Replay replaces save with fresh state and restarts. Reduced motion and speaker work.
5. Validate core invariants, full unit/sprite tests, typecheck/build, durable phone menu test, menu resume, partial and clear reload, last-goal/last-companion ordering, replay reset, reduced motion, source tree and desktop CPU/bundle budgets. Estimate duration against k92's reported 3-minute play; label it an estimate, not a child playtest.
6. Independent local Codex review in parallel, fix valid findings and re-review. Land reviewed identical tree with expected-head fast-forward, verify CI/deploy/production menu and ending, k93 done, Pigeon dev save and t16 report. Mouse2 only.
