# Ordered instance packing and architectural projection notes

## Implementation

- Optional phase diagnostics now separate instance partitioning, buffer uploads and draw submission. A retained baseline spike spent 24.4 ms in partitioning, compared with about 0.4 ms uploading and drawing.
- Prepared scenes use validated contiguous face runs to avoid rebuilding per-part face maps and buckets each frame. Irregular hardware and glass are collected directly into the remainder. Reordered, missing and malformed face inputs retain the general path. Fallback scratch references are cleared when returning to ordered geometry.
- Pending keyboard/release previews in Auto or Resize mode now use the instanced path while the checked worker job finishes; SVG fallback and movement tools retain their existing paths.
- Shoe widths, shoe lengths and bag dimensions are normalized once per cupboard-zone conversion instead of once for every shelf. Bag measurements are also reused within each capacity-report call. Values are scoped to the current invocation, so later measurement edits cannot reuse stale values.
- All floor-plan presentations now print a wrapped note explaining that the plan projects storage/hardware at every height and that floor/headroom clearance requires elevation and access checks. The note has its own vertical allocation above the graphic scale and title block.
- The whole-interaction profiler distinguishes touch-resize and keyboard-resize samples. Keyboard qualification collects through checked refinement and two animation frames rather than ending before event records can be delivered.

## Validation recorded so far

- 40 focused geometry/GPU tests passed, including exact packed-output parity, reversed faces, irregular hardware and fallback scratch cleanup.
- 886 unit tests passed for ordered packing and the projection note. A later run alongside a production build had two 5-second timeouts (884 passed); the load-isolated final rerun passed, as recorded below. Timeouts were not increased.
- Nine portrait touch-emulation heavy tests passed on the packing build: Auto corner resize, mixed hardware and glass-heavy hardware, each repeated three times. Mixed p95 values: 7.6, 4.7, 5.9 ms; maxima: 7.8, 6.3, 10.1 ms. Glass p95 values: 9.2, 5.4, 8.1 ms; maxima: 12.8, 8.8, 11.0 ms. These are CPU submission measurements, not physical-device FPS or total input latency. First/p95 thresholds remain below 16 ms.
- The standalone benchmark exercises 519 parts / 3,162 faces, alternates ordered and general packing for 100 measured calls each, and asserts exact packed-data equality. Median packing CPU: ordered 0.142 ms, general 0.263 ms. Its initial invalid fixture is not used as evidence; the script now asserts a dense, populated instance batch. Raw valid data: `docs/evaluation/ordered-instance-packing-2026-11-12.json`.
- Raw browser repeats are retained in `docs/evaluation/ordered-packing-{mixed-hardware,glass-heavy}-{0,1,2}-2026-11-12.json`; baseline phase runs remain under `mixed-before-ordered-packing-*`.

## Final checks and remaining limits

- Final production build, TypeScript and lint passed. The load-isolated full unit rerun passed all 886 tests across 129 files, including both earlier timeout cases without increasing limits.
- The broad browser run passed 45 cases, including drawing layouts in luxury/technical/blueprint, ruler alignment, group transfers, collision handling, retained geometry and GPU fallback. The projection note was visually reviewed and stays above the graphic scale without overlap.
- Keyboard measurement successfully captured Event Timing records. The initial portrait sample reported 280 ms keydown-to-paint. Pending Auto/Resize previews now use the instanced renderer while checked worker results finish; the final portrait sample reported 200 ms (77 ms event processing). These isolated samples are not a controlled causal latency benchmark. Overall input latency remains an open improvement even when draw submission is fast.
- After the pending-preview change, all six landscape cases passed (three mixed-hardware drags and three keyboard resizes). Mixed p95: 4.4, 4.7, 13.2 ms; maxima: 6.8, 5.0, 25.2 ms; finished refinements: 1,018, 1,512, 1,756 ms. The 25.2 ms outlier remains recorded; consistent sub-frame latency is not established. Raw reports: `docs/evaluation/ordered-landscape-mixed-{0,1,2}-2026-11-12.json`.
- Nine final targeted regressions passed after that change, covering fresh keyboard draw submission, context loss/restoration, editor cleanup/reopen, worker failure, SVG fallback, retained model selection and camera changes.
- NEXT-017 is complete as a bounded measurement capability, not a claim that every latency target passes. NEXT-042 is complete for the visible projection distinction. The next-100 queue now has 18 complete and 82 planned. Physical Android/iPhone qualification, long-session memory tests and remaining roadmap items remain open. The original capability ledger completion counts are unchanged.
