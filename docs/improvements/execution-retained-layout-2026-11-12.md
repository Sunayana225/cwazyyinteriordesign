# Retained layout, exact geometry reuse and glass uploads

## Implementation

- Isolate the editor and its fixed-size 3D stage from surrounding layout. Live floor-plan DOM remains current while offscreen rendering is deferred; enlarged plans retain their scroll and keyboard controls.
- Suspend the completed model with opacity and accessibility hiding while the GPU preview is active. Model geometry has a fixed non-interactive pointer layer, so entering a gesture does not change inherited pointer styling across thousands of descendants. Cancellation restores the original model. Initial experiments that changed pointer styling only on suspension caused a regression and were superseded.
- Combine each surface's three independent wood-grain strokes into one path. Material detail and stroke positions remain present with fewer SVG nodes.
- Prepare fast scenes using exact previous-part comparisons. Only geometrically and semantically identical parts reuse their prepared faces; changed geometry, topology, hardware motion and section cuts rebuild. Face keys remain correct when earlier parts change their face counts.
- Repair incomplete-scene SVG fallback: a missing BSP tree no longer produces an empty face list. Draft faces use camera-depth order until the finished occlusion scene is available. Camera changes invalidate this fallback order; finished BSP traversal is unchanged.
- Glass packing now reports bounded changed float ranges. Localized edits use partial uploads; growth, shrink, widespread changes and fragmented updates use complete uploads. Both packing replay and actual GPU mock-buffer comparison verify equality with a fresh complete pack.
- Optional CDP timeline capture separates style, layout, paint and parsing work from JavaScript and GPU submission. It is enabled only for explicit performance qualification.
- Added a browser audit for reduced-motion presets: final framing and finished detail must be preserved without intermediate draft orbit frames.

## Investigation evidence

- The initial keyboard trace recorded a 220.1 ms maximum style update and a 63.4 ms HTML parse. A key press dirtied 9,771 layout objects; the finished-model update dirtied over 12,000. These traced observations include profiling overhead.
- Stage containment and grain batching alone did not solve keyboard lag. A later experimental opacity change with dynamic inherited pointer styling reached a 416 ms keyboard event and was not accepted as the final implementation. The retained failure sample is `docs/evaluation/retained-layout-keyboard-interaction-profile-2026-11-12.json`.
- An injected static pointer layer removed the large initial style update, but keyboard paint remained variable. An experimental flat backdrop did not show a useful improvement and was not shipped.
- An intermediate glass-heavy run passed first/p95 gates: first 0.6 ms, p95 12.2 ms, maximum 15.4 ms. Raw: `docs/evaluation/retained-layout-glass-heavy-resize-0-2026-11-12.json`. This single run does not establish sustained physical-phone performance.
- Unit failures during development caught a comparison against unique draft-model IDs, an invalid hardware test fixture, and an old test that treated a scene with faces but no BSP tree as empty. The fixtures/assertions were corrected while preserving scene and buffer parity checks.

## Release qualification

Final production build, type-check, lint and bundle budget passed. The final unit suite passed **892 tests across 130 files**. Production browser scenarios were verified through the 54-case run and two focused rechecks described below, followed by six landscape repetitions. Timing gates were not relaxed; these are desktop-emulated results, not physical-phone qualification.


The release-build mixed-hardware portrait check recorded first submission 0.7 ms, p95 7.8 ms, maximum 8.8 ms, and 1233 ms checked refinement. Raw: `docs/evaluation/retained-release-mixed-portrait-2026-11-12.json`.


- Exact scene preparation benchmark (480 parts / 2880 faces, 120 alternating measured calls after warmup): fresh median 1.651 ms / p95 3.986 ms; reuse median 0.712 ms / p95 1.958 ms. Raw: `docs/evaluation/scene-reuse-2026-11-12.json`. This measures Node preparation, not end-to-end interaction.
- The 54-case release browser run had 52 passes. The persisted-group reload encountered Chromium `ERR_NETWORK_IO_SUSPENDED`; the new reduced-motion recorder put its data in an SVG attribute that reconciliation correctly removed. The recorder now uses separate memory. Both cases passed their focused recheck. Logs: `test-results/retained-release-browser.log`, `test-results/retained-browser-rechecks.log`. The original failures remain retained.
- The portrait glass run recorded first 0.9 ms, p95 9.7 ms, maximum 13.4 ms and 1439 ms checked refinement. The portrait keyboard event was 208 ms / 38.3 ms processing. Raw files: `docs/evaluation/retained-release-{glass,keyboard}-portrait-2026-11-12.json`. Keyboard latency is not closed.
- Repeated editing/cancel/reopen tests retained all geometry, SVG namespaces and material references. Completed SVG node count fell from 8309 to 6909 (1400 fewer nodes, about 17%) with the three material strokes per face retained. Raw: `docs/evaluation/retained-release-repeated-editor-2026-11-12.json`.
- NEXT-039, the reduced-motion presentation audit, is complete: 21/100 bounded queue items complete, 79 planned. The original 1,000-item capability ledger is unchanged. Implementation work on earlier performance items is not counted again as new completed roadmap tasks.


## Final repeated measurements and remaining work

- Six final landscape tests passed: three glass-heavy resize runs and three heavy keyboard runs. Glass first submissions: 0.8/0.9/1.1 ms; p95: 9.7/9.7/9.9 ms; maxima: 11.9/15.6/11.0 ms. Checked refinements: 1407/1381/1388 ms. Raw: `docs/evaluation/retained-landscape-glass-heavy-resize-{0,1,2}-2026-11-12.json`.
- Keyboard event durations: 200/192/192 ms; handler processing: 43.6/38.4/36.7 ms. Raw: `docs/evaluation/retained-landscape-keyboard-interaction-profile-{0,1,2}-2026-11-12.json`. This is an improvement over the previous landscape samples (264/272/232 ms), but different runs include scheduling variance; it does not prove consistently smooth keyboard response.
- Final logs: `test-results/retained-final-unit.log`, `retained-final-types.log`, `retained-final-lint.log`, `retained-final-bundle.log`, `retained-release-build.log`, `retained-landscape-repeat.log`.
- Port 3102 was restarted on the validated isolated production build. `/configure` returned HTTP 200.
- Still open: keyboard-to-paint delay, finished-model parsing/style/paint pauses, longer-duration glass performance and actual Android/iPhone testing. The other 79 queue items remain planned; no whole-system completion is claimed.
