# Implementation checkpoint — 25 October 2026

The [1,000-item program](README.md) remains the single delivery plan: 200 capabilities, each with five acceptance gates. At the start of this checkpoint it recorded **79 complete, 14 in progress and 907 planned**. Later delivery is recorded below. Related existing features are evidence of partial delivery, rather than proof that all five gates are complete.

## Work delivered in this batch

- **IMP-0331–0335, incremental local repairs:** prioritize the nearest candidate coordinates before imposing the 30-per-axis search limit. Previously array order could discard nearby coordinates on crowded walls. Retain compact coordinate proposals instead of allocating a complete project for every candidate. Deduplicate proposals before spending at most 24 full-engine validations. Offer at most three error-free placements, preserving explicit application and undo. Multi-element repairs remain open.
- **IMP-0086–0090, selected part highlighting:** record the existing independent selection, front layers and collision outlines as partial delivery, with editor and browser evidence.
- **IMP-0311–0315, solution diversity:** record measured, physically distinct same-space alternatives and manual-canvas protection; broader topology and adversarial coverage remains open.
- **IMP-0336–0340, protected manual edits:** record stable IDs, locks, revision guards and organizer review; unified coverage across every optimizer/import path remains open.
- Add automated plan-integrity checks for exactly 1,000 unique ordered IDs, 200 capabilities, five prerequisite gates, resolvable evidence files, and consistent published progress counts.

The audit supplied with this request is retained. Inspection confirmed the runner-bank `every` guard, region validation, raw area threshold, print arrangement comparison, depth minimum, UTF-8 size checks, deduplicated circulation seeds and review issues in the working tree. These are existing changes, not newly authored fixes in this batch. The full unit suite exercises the integrated working tree.

## Remaining implementation order

1. **Wave 1, P0:** finish typography/contrast/action audits, mobile navigation, measured scene performance and crowded-scene evidence. Avoid treating visual polish as evidence of geometric accuracy.
2. **Wave 1, P1:** clipping and exploded assembly inspection, export bounds and size budgets, interrupted rendering recovery. Each feature must share measured geometry with the editor and export paths.
3. **Wave 2, geometry and decisions:** non-perpendicular joinery and survey uncertainty; stronger diversity guarantees; multi-element repairs; protected edits across optimization. Compare outcomes against independent capacity fixtures and explicit rejection traces.
4. **Wave 2, construction:** hardware opening/drilling/attachment envelopes, tolerance accumulation and sensitivity, fabrication joints, scaled sheets and sections. Separate generic mechanisms from verified manufacturer-specific compatibility.
5. **Wave 3, sourcing and conversation:** regional discovery with catalog provenance, stock/revision/pack-size handling, multi-turn clarification and recoverable provider failures. Supplier credentials and product evidence are prerequisites for live adapters.
6. **Release acceptance:** keyboard and assistive-technology coverage, saved-project migrations and recovery, production browser tests, independent manufacturing cases and human design evaluation. Human studies require actual participants; synthetic fixtures cannot close those gates.

See each individual acceptance criterion and prerequisite in [backlog.json](backlog.json). No roadmap item is closed merely because a similarly named component exists.

## Validation

- Full integrated unit run: **674 tests passed in 92 files**. The two subsequently added roadmap-integrity tests also passed, including after regeneration.
- Affected production Chromium browser suite: **8/8 passed** (`same-space-designs` and `spatial-elements`). This is targeted evidence, not a claim that the entire browser matrix ran in this batch.
- Type-check, lint and production build passed.
- Initial route manifest: **135,672 gzip bytes**, below the **155,721-byte** budget. Deferred editor chunks are outside that initial-route measurement.
- Regenerating the 1,000-item JSON, CSV and README twice produces identical files and preserves reviewed progress.
- Updated production app is served at `http://localhost:3102/configure`.

Search tests cover crowded coordinate ordering, duplicate budget consumption, deterministic ties, invalid budgets, immutable inputs, lock protection and globally checked suggestions. These do not establish globally optimal repair, manufacturer certification or low-powered-device frame performance.

## Continued luxury and 3D delivery

### Scope

- **IMP-0076–0080 / C016:** horizontal cabinet section inspection at a measured height. Convex cabinet solids are clipped and capped at the plane, with cut faces distinguished visually. All seven room families retain stable framing. SVG and presentation exports retain the cut; architectural plans and elevations retain the complete model. Arbitrary angled sections are outside this increment.
- **IMP-0081–0085 / C017:** reversible component separation from 0 to 12 in. Backs, sides, base, top, shelves and fronts separate by their cabinet axes; each solid retains its dimensions and mechanisms retain internal relationships, including on positioned walls. Export notes distinguish concept separation from assembly instructions. Plans, elevations and saved projects retain assembled geometry.
- **IMP-0001–0015 / C001–003:** extend the atelier typography, warm palette and action hierarchy to the individual editor, with readable inspector fields, 44 px buttons, clear selected and disabled states, visible focus and narrow-screen reflow. Full application typography, contrast and zoom audits remain open.
- **IMP-0086–0090 / C018:** independent door and mirror fronts now have selectable faces. Add six measured alignment commands, lock/unlock, focus retention across SVG replacement, keyboard undo/redo and focus restoration on close. Escape and unexpected pointer-capture loss restore the pre-drag draft without adding an undo entry. Existing live fit, cross-wall transfer and organizer review remain active.
- **IMP-0766–0770 / C154:** selected-element resize handles retain a small visible marker with an additional transparent, non-scaling 24 px stroke for pointer targeting. Displaying one selected resize handle reduces clutter and overlapping targets. Keyboard resizing and exact numeric fields remain available. Broader touch-device auditing remains open.

### Evidence and limits

New fixtures are in `src/__tests__/spatial-section.test.ts`, `spatial-assembly.test.ts`, `spatial-elements.test.ts`, `spatial-editing.test.ts` and `tests/browser/atelier-editing.spec.ts`. Production checks cover repeated keyboard edits, undo/redo, locked geometry, independent mirror editing, drag rollback, view-only exports, 320 CSS pixel reflow, pointer hit-testing and scoped axe scans. These are not a full application zoom audit or a hardware-device frame-rate guarantee.

The orbit fixture exceeded its existing five-second timeout under both concurrent and isolated execution. Its per-coordinate checks are preserved, but failures are aggregated per camera view rather than constructing four assertion objects for every coordinate. The timeout and geometric tolerance are unchanged. The isolated full suite then passed.

### Interaction performance

Draft rendering now retains all visible BSP fragments using flat material tones, avoiding studio clipping definitions and per-vertex object allocations. Consecutive fragments of the same source face share a path. Cached traversal orders use exact camera/plane signs, support rotated walls and cut geometry, and are bounded to 32 orders per weakly held scene. Tests compare every fragment's order against the original uncached traversal. Finished studio drawings retain their gradients, source-face clipping and grain.

The unchanged seven-fixture CPU benchmark still **fails** its 16 ms p95 budget on all seven fixtures. This is an open performance gap, rather than a passed release gate:

| Family | Initial draft median / p95 (ms) | Final draft median / p95 (ms) | Final SVG bytes |
| --- | --- | --- | --- |
| Reach-in | 20.91 / 29.51 | 6.76 / 47.69 | 351,081 |
| Wardrobe wall | 25.39 / 34.80 | 13.44 / 56.11 | 351,081 |
| Single walk-in | 23.86 / 31.20 | 13.01 / 60.68 | 359,254 |
| L walk-in | 24.92 / 34.25 | 11.50 / 57.51 | 336,487 |
| U walk-in | 36.41 / 46.34 | 17.37 / 64.50 | 479,734 |
| Island | 42.88 / 57.80 | 21.73 / 70.30 | 545,720 |
| Corridor | 33.14 / 39.64 | 15.45 / 61.57 | 411,699 |

These are separate sequential runs on this machine, not controlled device-study results. Draft SVG byte counts fell about 52 percent across the seven fixtures. Final first preparation remains 72.21–168.21 ms; standalone preparation plus rendering remains 67.82–124.3 ms. Medians improved while tail timings were worse in the final run; no controlled causal claim about scheduling or device load is made. Geometry preparation, browser installation/paint and actual touch-device responsiveness need further work. The benchmark report is generated at ignored `test-results/spatial-performance.json`; its threshold was not relaxed.

### Closing validation and progress

- **690 unit tests passed across 96 files** on the final source, with the existing five-second timeout and geometry tolerances unchanged.
- **20 affected production Chromium tests passed** for the editor, luxury studio, same-space options and floor plans. After the final projected-label correction, **all six inspection/editor checks passed again** on the rebuilt production app.
- Final type-check, lint, production build and diff whitespace check passed. Scoped axe scans cover the studio and open editor; screenshots were inspected for the section, separated components, active draft and narrow-screen editor.
- Final initial-route manifest: **135,673 gzip bytes**, below the **155,721-byte** budget. Deferred 3D/editor code is outside this initial-route measurement.
- Roadmap integrity tests pass after the progress update. Regeneration preserves exactly 1,000 ordered IDs, evidence paths, prerequisites and reviewed progress.
- **The spatial CPU benchmark fails** its unchanged 16 ms p95 gate. No browser-frame-rate or device-performance guarantee is claimed.

Current program status: **90 complete, 15 in progress, 895 planned**. C016 and C017 close their explicitly bounded concept-inspection scopes; C026 and the broader luxury, editing and device audits remain open. The final production app is running at `http://localhost:3102/configure`.

## Large-scene rendering and editing continuation

This checkpoint supersedes the earlier failed CPU benchmark above without changing its threshold or deleting its history.

### Delivered behavior

- Cached face-local SVG paths retain the exact BSP traversal order. Camera frames update affine projection matrices, and the browser retains static draft paths and accessible overlay controls instead of replacing the entire SVG. Finished studio drawings retain their material detail.
- Individual editing uses a depth-buffered WebGL preview containing every visible cabinet solid while dragging and while the exact scene is being prepared. Stable part identities and buffer subrange updates avoid uploading the entire model on each movement. SVG remains the checked fallback when graphics acceleration is unavailable.
- A worker prepares the exact scene and placement, hardware, tolerance and organizer review. One active job and one replaceable pending job bound the queue. Stale results cannot enable Apply; closing disposes workers. Construction/runtime failures and a watchdog recover to checked local rendering after the gesture. Context loss/restoration retains the draft.
- Live capacity, shortfalls, recommendations, collision outlines and architectural footprints update during the gesture. A pending review is labelled as an estimate. Usable cabinet depth now subtracts the back panel and non-island baseboard consistently with the layout engine; structural shelf supports appear in the live preview and capacity calculation.
- The individual workspace adds 60–200 percent zoom, reset, reversible pointer pan, keyboard pan, composition/properties/floor-plan navigation, element search, duplication into a free rectangle without shrinking, and selection-aware undo/redo after removal and wall transfer. Duplication retains metadata and follows the 100-element wall limit. Narrow-screen reflow, focus and target sizes use the existing atelier styling.

### Performance evidence

`npm run benchmark:spatial` passes the unchanged **16 ms p95 CPU SVG-generation budget** on all seven large fixtures in an isolated closing run:

| Family | Parts | Median / p95 (ms) | First preparation (ms) | Standalone median (ms) |
| --- | ---: | ---: | ---: | ---: |
| Reach-in | 474 | 0.48 / 1.47 | 59.07 | 30.72 |
| Wardrobe wall | 474 | 0.48 / 1.24 | 13.66 | 24.94 |
| Single walk-in | 474 | 0.45 / 1.28 | 17.96 | 26.13 |
| L walk-in | 495 | 1.36 / 3.11 | 14.00 | 26.52 |
| U walk-in | 515 | 1.40 / 3.54 | 61.86 | 91.06 |
| Island | 687 | 2.24 / 5.33 | 89.37 | 101.79 |
| Corridor | 494 | 1.28 / 3.90 | 47.88 | 77.60 |

The browser fixture moves one of **100 individual compartments / 600 solids** and requires the p95 mesh-upload/draw-submission CPU time to stay below 16 ms. A bounded local diagnostic ring records every draw call, rather than only the last draw after each automated mouse command. All solids remain visible and repeated gestures use subrange uploads. The development-browser run recorded 126 calls, with the latest 120 samples at 6.6 ms median, 11 ms p95 and 14.3 ms maximum. Production qualification is recorded below after its run.

These are CPU measurements on this machine. They exclude GPU execution, browser painting, display cadence and end-to-end input latency. The SVG benchmark also excludes React commit and DOM installation. First preparation and standalone rendering remain above 16 ms on several fixtures; the worker moves exact preparation off the editing thread. This does not close physical-device performance qualification or establish guaranteed 60 fps.

### Evidence and references

New unit evidence covers independent GPU/SVG projection parity across seven room families, face-local matrices, concave floor triangulation, visibility filters, queue coalescing/disposal, duplication boundaries and immutability, live/reviewed depth and capacity parity, and bounded performance diagnostics. Browser evidence in `tests/browser/large-spatial-editing.spec.ts` covers the 600-solid fixture, stable SVG node identity, context recovery, unsupported graphics/workers, runtime failure, final-edit-only saving, view controls, selection history, narrow-screen navigation and scoped accessibility scans.

The graphics implementation follows the primary [WebGL API documentation](https://developer.mozilla.org/en-US/docs/Web/API/WebGLRenderingContext) and [context loss/restoration extension documentation](https://developer.mozilla.org/en-US/docs/Web/API/WEBGL_lose_context). No graphics dependency was added.

The roadmap generator now supports reviewed per-gate progress without resetting existing completed gates, validates capability overrides and completed prerequisites, and remains deterministic. Current program status is **101 complete, 17 in progress, 882 planned**. C024, C026 and C030 keep their broader device/application verification gates open; typography, navigation and touch audits are not marked fully complete by this increment.

### Production findings and corrections

The first broad production run passed 87 of 90 checks and exposed a bookmark race: saving before a preset animation ended could store the intermediate angle. Bookmarks now serialize the requested destination (or latest queued pointer position), with cancellation and superseding commands covered by a new regression test.

The stronger dense-scene move fixture also exposed a stage-layout defect. Selection text and collision messages changed the feedback panel height during a gesture, shifting the SVG coordinate transform and producing unintended vertical movement. Feedback now occupies a stable 112 px, keyboard-scrollable region. The browser check asserts that the stage position stays within 0.5 CSS px, and the final edit is exactly x=8, y=3, width=24 in. It also retains the 16 ms CPU submission budget and all 600 solids. The corrected fixture begins on an unselected move surface rather than its overlapping 24 px resize target. The snapping fixture enters composition through the visible workspace navigation so its pointer starts above the sticky footer; all guide, collision, floor-plan, fit and checked-fix assertions remain intact.

The corrected 100-compartment development-browser test passes; its latest 120 draw samples record 3.5 ms median, 7.9 ms p95 and 19.2 ms maximum. This is still CPU submission timing, not display cadence. The final unit suite passes **704 tests across 101 files**. Closing production results follow below.

### Rebuilt-source benchmark archive

After the camera and stable-feedback corrections, another isolated run passes all seven unchanged 16 ms CPU gates. The raw report is retained in [spatial-svg-performance-2026-10-25.json](../evaluation/spatial-svg-performance-2026-10-25.json), rather than only in the ignored browser-output directory. This closing run records 0.54–0.96 ms medians, **1.27–2.43 ms p95**, 16.88–62.69 ms first preparation, and 29.88–46.48 ms standalone medians. Timing variation between sequential runs is retained here; neither run measures display frame rate.

The cross-wall fixture now enters the visible composition workspace before both its resize and move gestures. It passes all original size, transfer, undo/redo, persistence and interactive floor-plan assertions on the production build. The second broad run passed 89/90 before that fixture correction, and all four affected individual-editor scenarios then passed. The final broad result is recorded below.

### Isolated production validation

A separate `next build` process in the shared workspace replaced the default `.next` manifest and assets during a subsequent regression run. The deferral check failed with `ENOENT` while that manifest was absent; a later navigation then timed out against the replaced assets. That interrupted run is not counted as clean validation.

Set `$env:ALVEO_ISOLATED_BUILD='1'` in PowerShell before running `npm run build`, `npm run check:bundle`, `npm run test:production`, or `npm run start -- -p 3102` to use the dedicated `.next-spatial-validation` output. `tsconfig.validation.json` keeps generated route types and incremental type information separate from the normal output. The floor-plan deferral test and bundle budget read the selected manifest. Without this environment flag the existing `.next` behavior remains the default. The dedicated output is ignored by Git; all thresholds remain unchanged. This isolates build artifacts, not concurrent source edits.

The isolated build and lint pass. The current shared-source unit suite passes **705 tests across 101 files**. Its measured initial-route bundle is **135,666 gzip bytes**, below the unchanged **155,721-byte** budget. The new graphics/editor code remains deferred and is outside that initial-route measurement.

### Final isolated production result

- **90/90 production Chromium browser checks passed** in one clean isolated run (4.4 minutes), including the corrected resize/wall-transfer fixture, snapping and validated fixes, 100-compartment movement, worker and graphics recovery, floor-plan deferral, saved-camera transitions, hardware, options, drawings and scoped accessibility scans.
- **705 unit tests passed across 101 files** on the current shared source. TypeScript validation, lint, production compilation and the unchanged initial-route bundle budget pass.
- The final [browser submission report](../evaluation/spatial-editor-performance-2026-10-25.json) retains **105 calls / 105 samples**, **3.4 ms median**, **6.5 ms p95** and **7.3 ms maximum** for 100 elements / 600 solids. Every solid is present, the stage remains within 0.5 CSS px during the gesture, and the result is x=8, y=3, width=24 in. GPU execution, paint and end-to-end display latency remain unmeasured.
- The final [CPU SVG report](../evaluation/spatial-svg-performance-2026-10-25.json) passes all seven unchanged 16 ms p95 gates at **1.27–2.43 ms**. First preparation and standalone rendering are separately reported and are not claimed to fit that interaction budget.
- Initial-route bundle: **135,666 gzip bytes**, against **155,721** permitted. Deferred editor/GPU/worker chunks are excluded from that initial-route measure.
- Roadmap: **101 complete, 17 in progress, 882 planned**. The generator preserves exactly 1,000 ordered items and reviewed per-gate status. Broader device, browser-paint, application luxury and touch audits remain open. This batch does not claim completion of the entire roadmap.

The validated production app is served at `http://localhost:3102/configure` using the isolated output. Existing project and audit changes are preserved; no commit was created by this work.

## Further mobile composition delivery

The subsequent [mobile composition checkpoint](execution-mobile-2026-10-25.md) records explicit Move/Resize tools, anchored pinch/pan, interrupted-edit recovery, thumb nudges, compact mobile actions, idle/offscreen GPU scheduling and observer compatibility. Its closing program counts supersede the historical counts above. Raw performance evidence and browser/device limits are retained there.

See the [precision composition checkpoint](execution-precision-2026-10-25.md) for the subsequent mobile and individual-editing batch.
