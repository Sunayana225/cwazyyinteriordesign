# Background placement search and drawing responsiveness

## Implemented

- Placement-fix search previously ran in the editor render, after checked geometry arrived. It can review up to 24 complete candidate layouts before producing three suggestions. It now runs in a separate worker so the finished drawing can paint independently.
- Searches are cancelled on geometry, selection, interaction or eligibility changes. Returned suggestions are matched to configuration, base layout, exact draft identity, wall and element. Completed unchanged searches are reused across no-op gestures.
- Worker construction/runtime/timeout failures use a cancellable incremental search on the main thread, yielding between candidate reviews. Candidate ordering, fit checks and the synchronous API used by other tools remain unchanged. A single review or initial candidate enumeration can still consume noticeable time in this compatible fallback.
- Scene validation no longer resubmits identical drafts after an unchanged gesture. Results received while a gesture is active are held until release, and only matching held results are installed.
- Finished SVG projection no longer allocates a coordinate array for each projected point; timber outline color is calculated once per render instead of once per face.
- Architectural sheets include X/Y model orientation in all three finishes, with no invented north direction. Interaction-only attributes are omitted from static output.
- Heavy resize tests optionally record per-phase CPU submission samples via SPATIAL_PROFILE=1. Existing first-submission and p95 thresholds remain unchanged. These samples do not measure whole-frame latency or GPU completion.

- The initial full review is no longer duplicated on the main thread when opening the editor. Lightweight live capacity remains available; Apply still requires a matching completed background review.
- The hybrid renderer reuses the exact whole-scene depth envelope already calculated by instance partitioning. Distant glass and switching back to the general renderer retain the same camera matrix, while each visible part is measured once instead of measuring the remainder again.
- Unsplit finished surfaces paint directly instead of creating a separate SVG use shadow tree. Split surfaces retain shared materials and clipped fragments, preserving grain continuity and avoiding false seams. Nine style/angle combinations match the old ordered paint, clip geometry and attributes exactly. At the default angle in the 679-part fixture, use references fell from 3,137 to 1,537, and material SVG bytes from 1,499,909 to 1,410,063. CPU string-generation timings vary and are not a whole-view latency claim. Reproduce: `npx tsx scripts/benchmark-direct-surfaces.ts`; raw evidence: `docs/evaluation/direct-surfaces-2026-11-03.json`.

## Validation

Final production-browser results are recorded below. An initial build caught a browser-test Worker overload mismatch, corrected in the fixture. An initial unit run caught the new orientation marker carrying pointer-events into static output; the renderer now follows the existing interactive/export distinction. No timing gate was relaxed.

No roadmap completion count is changed on the basis of these optimizations. Physical-phone profiling and long-session variability remain separate from browser emulation.

- Pre-final browser pass: eight functional cases passed, including placement fixes without workers and architectural sheet bounds. The new cancellation fixture initially supplied overlapping saved geometry, which the engine correctly rejected; it now starts valid and creates the conflict through the editor. Its initial no-op click selected an overlapping neighbour; it now uses an unambiguous model coordinate. The corrected cancellation/no-op test passed.
- The pre-depth-optimization profiled run passed Auto and mixed-hardware resizing but failed the unchanged glass-heavy p95 gate at 19 ms (first 0.9 ms, maximum 26.7 ms, refinement 2,271 ms). Mixed hardware was first 0.9 ms / p95 10.4 ms / max 10.8 ms, refinement 1,841 ms. All raw results are retained in `docs/evaluation/background-search-before-depth-*-2026-11-03.json`. This failure is not erased by subsequent repeats. Mixed-scene phase samples put its slowest submission primarily in the instance stage; that alone does not identify a physical-device bottleneck.

## Final-source results

- 878 unit tests across 127 files passed, along with lint and the production build including TypeScript.
- All three portrait heavy-scene browser checks passed with profiling enabled and unchanged <16 ms first-submission/p95 gates. Glass-heavy (679 parts): first 0.9 ms, p95 9.3 ms, maximum 12.5 ms, refinement 1,819 ms. Mixed hardware (519 parts): first 0.7 ms, p95 11.9 ms, maximum 12.1 ms, refinement 1,826 ms. Auto-mode glass resizing (647 parts): first/p95 9.9 ms, maximum 10.8 ms. All parts were retained; prepared group starts required zero bounds work and zero opaque upload.
- Raw phase samples and timings: `docs/evaluation/background-placement-final-glass-2026-11-03.json`, `docs/evaluation/background-placement-final-mixed-2026-11-03.json`, `docs/evaluation/background-placement-final-auto-2026-11-03.json`. These are CPU submission measurements in browser phone emulation. The earlier p95 failure remains relevant to long-session qualification, and these successful samples do not prove physical-phone FPS or eliminate every future spike.
- Visual inspection of `test-results/luxury-model.png` and `test-results/irregular-architectural-plan.png` confirms the finished model retains material detail and the measured sheet retains its annotations and correctly bounded model-axis marker.

- All 66 final regression cases passed, covering mobile gestures/fields/history, unsupported graphics/workers, runtime recovery, luxury controls/export, floor-plan interaction/bounds, and delayed/stale suggestion results. Log: `test-results/background-placement-final-regression.log`.
- All three landscape heavy cases also passed. Glass: first 1.1 ms / p95 13.1 ms / max 15.3 ms / refinement 1,861 ms. Mixed hardware: first 0.6 ms / p95 10.2 ms / max 12.5 ms / refinement 1,555 ms. Auto: first 8.5 ms / p95 9.6 ms / max 10.8 ms. Raw files: `docs/evaluation/background-placement-landscape-{glass,mixed,auto}-2026-11-03.json`. Combined final-build browser verification: **72 passed** (66 regression + 3 portrait + 3 landscape).
- The regenerated roadmap consistency checks passed; capability completion counts remain unchanged. The bundle gate passed at 126,599 route/layout gzip bytes against 155,721. The project listener on port 3102 was verified and restarted with the final production build; `/configure` returned HTTP 200.
