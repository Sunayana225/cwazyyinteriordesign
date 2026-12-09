# Keyboard, finished drawing and movement-envelope improvements

## Implemented

- Stage-focused arrow edits retain stage focus instead of transferring it to a resize handle. Existing handle-focused edits still restore the matching handle, and already focused handles are not focused again.
- Finished SVG updates parse trusted generated markup in the current document rather than building a separate XML document and adopting its nodes. Retained model, material definitions and overlay reconciliation remain in place.
- Optional interaction diagnostics report preview, collision, floor-plan, scene, SVG, DOM-update and focus work separately. They retain at most 500 samples; ordinary use records none. The keyboard browser test also supports opt-in CDP CPU profiling.
- Scene bounds stream through corner collections instead of allocating a flattened copy. Angled-wall geometry reuses one sine/cosine pair per wall.
- Idle full-preview priming explicitly flushes submitted GPU work, without blocking for GPU completion. Active frames still redraw normally. Regression assertions cover initial flushes and unchanged-prime reuse.
- Live floor-plan rendering obtains drawer and hardware movement geometry without running full collision/reach/load reports merely to obtain outlines. Review validation still uses the complete reports. Hardware reports now reuse door and storage-footprint collections within a check.
- Hardware travel, drawer service envelopes and room-door swings have different dash patterns, with matching, separately allocated legend rows. The legend is separate from the projection note, graphic scale and title block in all three presentation finishes.
- A repeated large-editor regression covers three edit/undo/cancel/reopen cycles, retained stage focus, SVG namespaces, material references and unforced heap samples. Samples are diagnostic: garbage awaiting collection is not evidence of a memory leak.

## Evidence and limitations

- Before the DOM parsing change, the instrumented keyboard fixture spent 169.3 ms updating finished SVG markup and 14.6 ms restoring focus. Raw: `docs/evaluation/keyboard-work-baseline-2026-11-12.json`.
- The first current-document parsing run spent 77.4 ms on the finished markup update and made no focus restoration call. Overall keyboard latency still varied; this is one observation, not a proven device-wide speedup. Raw: `docs/evaluation/keyboard-local-svg-2026-11-12.json`.
- Initial targeted production checks: 3 passed. A subsequent 46-case run had 45 passes and one real timing failure: mixed-hardware first submission 27.2 ms, despite p95 5.9 ms. The unchanged startup gate remains below 16 ms. Raw failure is retained in `docs/evaluation/mixed-local-svg-regression-failure-2026-11-12.json`; log: `test-results/local-svg-regressions.log`.
- The repeated-session check passed with 8,309 SVG nodes, no foreign namespace nodes and no unresolved material references in each cycle. Raw: `docs/evaluation/repeated-editor-local-svg-2026-11-12.json`.
- All 886 unit tests passed after geometry extraction and idle submission changes. An earlier test edit accidentally applied idle-flush assertions to two active-draw tests; those assertions were corrected to remain only in the idle-preparation test. Both logs are retained.
- Desktop Chromium touch emulation is not physical Android/iPhone validation. Persistent startup, main-thread and finished-model pauses remain open until repeated measurements establish improvement. No performance gate was relaxed.

- The complete production browser pass after idle flush, scene-bounds and floor-plan changes passed all 47 cases. Mixed hardware: first 0.5 ms, p95 5.0 ms, maximum 8.2 ms. Glass-heavy: first 0.6 ms, p95 6.7 ms, maximum 20.8 ms. Keyboard event: 192 ms, handler 35.9 ms. These results retain a real glass-frame outlier and do not close the performance issue.
- The final keyboard refinement change schedules worker-result publication after a preview paint and discards superseded or unmounted publication. Full checked Apply remains unavailable until the current result is published; fallback validation and active-gesture deferral remain intact.
- NEXT-018 (repeated-session audit) and NEXT-046 (movement-envelope line styles) are complete within their acceptance scope: **20 complete / 80 planned**. The original 1,000-item capability ledger is unchanged.

## Release qualification

- Final production build, TypeScript, lint and bundle budget passed. Final full unit suite: **886 passed / 129 files** (`test-results/preview-paint-unit.log`).
- The 47-case browser pass covered group move/resize, cancellation, SVG fallback, worker/context recovery, live floor plans, architectural sheet inspection and movement-line legends. The final preview-paint scheduling change then passed six targeted keyboard/recovery/repeated-session checks and six landscape repetitions. Logs: `keyboard-release-browser.log`, `preview-paint-regressions.log`, `preview-paint-landscape.log` under `test-results/`.
- Final portrait keyboard sample: 152 ms event duration / 23.5 ms handler processing. Three landscape keyboard samples: 264/272/232 ms event duration and 52.3/55.2/44.0 ms processing. This variability remains unresolved; preview-before-refinement is not sufficient to claim consistently smooth keyboard editing.
- Three final landscape mixed-hardware runs: first submission 0.8/0.9/0.7 ms; p95 8.6/6.8/8.0 ms; maximum 10.5/7.1/10.8 ms; checked refinement 1352/1288/1253 ms. All pass unchanged first/p95 gates. Raw files: `docs/evaluation/preview-paint-landscape-{mixed-hardware-resize,keyboard-interaction-profile}-{0,1,2}-2026-11-12.json`.
- The earlier glass maximum of 20.8 ms remains retained evidence of an occasional frame spike. The earlier 27.2 ms mixed startup failure is also retained; passing later runs does not erase it.
- The luxury movement-line sheet was visually inspected: legend, projection note, graphic scale and title block are separate and legible. Browser checks also cover technical and blueprint presentations.
- Port 3102 was restarted on the final isolated production build; `/configure` returned HTTP 200.

## Still open

Physical-phone qualification, keyboard-to-paint variability, occasional glass-frame spikes and further reduction of finished-model DOM/paint pauses. The other 80 queued improvements are not claimed complete.
