# Luxury studio implementation progress

24 October 2026

## Program and evidence

[1000 work item plan](improvements/README.md), [CSV](improvements/backlog.csv), [JSON](improvements/backlog.json), and [capability scopes](improvements/progress.json).

This increment completes 13 bounded capabilities. Across the delivery gates, 76 work items are complete, 11 are in progress and 913 remain planned. Eleven broader capabilities have a specified behavior and an implementation under review; their remaining gates stay open. These counts do not mean the entire 1000 item program is finished.

## Luxury interface

The home page, navigation, studio surfaces, primary actions, settings accents and 3D panel share warmer paper, wood and brass treatments. The scene appears before the controls, including on mobile. Finish swatches use distinct materials and apply to the actual design preference, with draft persistence. Camera, lighting and visibility settings are separated; saved camera preferences are collapsed until needed. The fitted canvas displays the complete model at its default zoom rather than cropping its lower cabinets.

An intentionally empty view has an illustration, explanation and Show all storage recovery. Native buttons, visible focus, readable mobile swatches and reduced motion remain available. Preview perspective controls stay disabled until hydration, draft restoration and model availability, preventing an early click from disappearing during startup.

## Spatial renderer

- Prepared geometry, outward normals and a model-space BSP tree are cached separately from camera projection. The tree splits intersecting surfaces and produces correct far-to-near ordering, including long side panels that previously painted behind shelves.
- Original material surfaces are reused through clipped fragments. Partition edges are not stroked, and grain and gradients continue across a split instead of restarting at its boundary.
- Back-facing surfaces are omitted from painting. Fixed scene bounds keep orbit, elevation and wall filtering from changing model scale.
- Illustrative directional lighting uses outward face normals, including reflected legacy walls and rotated measured runs. Opaque finish gradients, hardware sheen, panel grain and grounded contact shadows replace the original flat treatment. Daylight, warm and gallery lighting are selectable.
- Material IDs are isolated in each gallery SVG, fixing the shared-ID bug that made different finishes inherit the first design's colors.
- Draft interaction quality omits decorative grain while preserving geometry, then restores it on release or completed transition.

The projection remains orthographic. These are illustrative material studies, not photorealistic images or physical lighting simulations. Grain is not a manufacturing grain-axis instruction.

## Camera and presentation

A shared camera controller coalesces pointer input into one pending frame. Horizontal drag orbits; vertical drag tilts with a 10 to 90 degree clamp. Presets use a 280 ms eased shortest orbit and an exact final state. Reduced motion commits immediately. Reset, superseding commands, capture loss, cancellation and disposal cancel or flush pending work as appropriate.

Users can explicitly save one device camera, zoom, labels and lighting preference, restore it and remove it. Input is bounded and malformed preferences are ignored; storage failures leave the design intact. Wall visibility and measurements are excluded. These preferences are not embedded in project backups.

Download presentation sheet creates a self-contained printable HTML concept sheet with the current camera, material, visible storage units, drawers and shelves. It names omitted walls and isolated islands and distinguishes nominal input dimensions from the drawing. It contains no remote assets or scripts. Browser printing provides PDF output; it is explicitly not a scaled fabrication drawing. The existing 3D SVG download retains all material definitions.

## Validation

- Unit tests include independent ray-depth occlusion checks, fragment material continuity, outward normals, stable projection bounds across all seven room families, cached/export parity, queued frame behavior, exact transitions, reduced motion, preference validation and presentation escaping.
- Browser coverage includes saved finish persistence, unique gallery SVG IDs, 2D and 3D selection, island geometry and omission, camera presets, two-axis drag, reset, saved views, empty-view recovery, export and delayed hydration.
- Accessibility scans cover the 3D controls and existing studio and drawer settings. Desktop and mobile screens are inspected, together with the printable concept sheet.
- 603 unit tests pass across 82 files. The broad regression run passes 62 Chromium production checks and all 36 configured WebKit checks. A separate studio/settings run passes 18 checks, including whole-studio and drawer accessibility scans. Six unchanged elevation/print visual fixtures pass.
- Production build, lint and TypeScript pass. The initial manifest bundle is 154150 gzip bytes against the unchanged 155721 byte budget. New renderer, camera and presentation code stays in the deferred 3D path. Final camera cancellation and print-style adjustments also pass a 20-check targeted Chromium and WebKit rerun after the broad regression run. The one-page Letter presentation was rasterized and visually inspected.

## Performance evidence

`npm run benchmark:spatial` measures seven synthetic large room fixtures containing 474 to 687 cabinet parts. The latest run reports cached draft-render medians of 5.98 to 10.40 ms and p95 of 8.27 to 13.51 ms, below the 16 ms CPU budget. Standalone preparation plus rendering has medians of 21.16 to 35.01 ms. First preparation ranges from 15.77 to 60.52 ms and occurs when the model or cabinet style changes. Results are saved to ignored `test-results/spatial-performance.json`.

These timings exclude React commit, SVG DOM installation, browser painting, display cadence and input latency. They establish a CPU rendering budget on these fixtures, not a guaranteed display frame rate. Low powered touch hardware, browser paint profiling, further occluded-part culling and worker preparation remain open.

## Remaining work and maintenance

The broader typography, palette, action hierarchy, advanced-panel simplification, mobile navigation and error-copy audits remain in progress. Fabrication grain fidelity, general part selection, articulated hardware, exploded assembly, photorealistic rendering and expert visual evaluation remain in the program. Existing geometry and manufacturing limits in the intelligence roadmap still apply.

Regenerate with `python scripts/create-improvement-backlog.py`. Existing statuses are preserved by task identity; `docs/improvements/progress.json` records reviewed capability scopes and evidence. Regeneration must preserve 1000 unique IDs, valid prerequisite references and completed prerequisites for completed or active work items. No evaluation baseline or drawing snapshot is relaxed to pass this release.


## 25 October continuation: composition and inspection

The individual 3D editor now uses atelier typography, inspector surfaces and action hierarchy; it adds measured alignments, lock/unlock, keyboard focus retention and undo/redo, drag rollback and independent door/mirror-front selection. Buttons and inputs have 44 px targets; the selected resize marker has a transparent 24 px non-scaling stroke hit area. Production checks cover a 320 CSS pixel viewport and scoped accessibility scans. This does not close the full application zoom or touch-device audit.

Horizontal cutaway inspection clips and caps cabinet solids at a measured height. Component separation preserves the dimensions of every solid and keeps mechanisms coherent. Both are view-only and coordinate with SVG and presentation exports. The drawing set explicitly retains assembled plans and elevations. Component separation is a concept study, not a manufacturer assembly sequence.

Draft interaction now uses flat material fragments and bounded exact BSP-order caches, retaining every visible fragment in its original order. Consecutive fragments of the same source face share a path. Finished drawings retain their material detail. The current benchmark misses its unchanged 16 ms p95 CPU budget on all seven fixtures in the final run: 6.76–21.73 ms medians and 47.69–70.3 ms p95. Earlier runs had lower tail times; the budget remains unmet. Draft SVG sizes fell about 52 percent from the first run in this checkpoint. These measurements do not include browser paint or establish a display frame rate. This supersedes the older performance numbers above for the current machine and source.

The [implementation checkpoint](improvements/execution-2026-10-25.md) records scope, tests, measured performance and remaining work. Broader typography, palette, navigation, fabrication assembly sequences and real-device performance remain open.

## 25 October continuation: large-scene editing

Cached face-local SVG paths and retained draft DOM remove repeated vertex serialization and whole-model replacement during camera movement. Individual editing now uses a depth-buffered preview of every solid, incremental GPU uploads and a coalesced worker for the exact scene and checked review. Unsupported graphics/workers and context loss recover without discarding the draft. Apply remains disabled until the current edit has passed its checks.

The workspace adds zoom/reset, pointer and keyboard pan, element search, free-space duplication, selection-aware history and direct navigation between composition, properties and floor plan. Live fit now uses the same back-panel/baseboard depth allowance and structural shelf supports as the reviewed engine.

The unchanged seven-fixture CPU SVG benchmark now passes with p95 1.24–5.33 ms in the isolated closing run. First preparation is 13.66–89.37 ms, and standalone preparation/render medians are 24.94–101.79 ms. The 100-compartment/600-solid development-browser fixture records 11 ms p95 for mesh upload and draw submission across a bounded ring of all draw calls. These measurements exclude display-frame rate and broader device qualification; they supersede the earlier failed cached-render numbers above. See the [implementation checkpoint](improvements/execution-2026-10-25.md) for production evidence and exclusions.

Production regression testing additionally caught saving an intermediate camera angle during animation and a feedback-height change that shifted the editing stage during a drag. Bookmarks now retain the requested camera destination, and a stable scrollable feedback region keeps the projection in place while selection and warnings change. The dense-scene fixture checks exact movement with unchanged size as well as the CPU rendering budget.

The final isolated production run passes **90/90 Chromium checks**; the current shared-source suite passes **705 unit tests across 101 files**. Lint, TypeScript, production build and the unchanged bundle budget pass (135,666 / 155,721 gzip bytes). Final archived measurements are **1.27–2.43 ms p95 CPU SVG generation** across seven fixtures and **6.5 ms p95 CPU GPU-upload/draw submission** over 105 calls for 100 compartments / 600 solids. Neither measures display frame rate. Raw reports, prior failures, fixes and build-isolation instructions are linked from the implementation checkpoint. Program status: **101 complete, 17 in progress, 882 planned**; broader luxury and device qualification remain open.

## 25 October continuation: mobile composition

The individual editor now supports explicit Move/Resize tools, anchored two-finger zoom/pan, exact thumb nudges and a compact mobile Apply/Cancel bar. Cancellation, orientation changes during viewport gestures, extra fingers and background interruption are checked; view gestures preserve geometry and history. Native scrolling outside the stage remains available. GPU submissions pause when inactive, offscreen or backgrounded, with conservative observer fallbacks; drawing canvases also remain usable without ResizeObserver.

The [mobile checkpoint](improvements/execution-mobile-2026-10-25.md) records **100/100 production Chromium checks**, **708 unit tests**, and a strengthened **10/10 mobile rerun** covering edits after pinch-zoom. Phone-sized emulation retains all 600 solids and passes the unchanged 16 ms warm CPU submission gate (10.2 ms p95 in the archived closing rerun; 13.5 ms in the full run). These are host CPU timings, not physical-phone or display-FPS guarantees. The program now records **106 complete, 17 in progress, 877 planned**; broader luxury, accessibility and device qualifications remain open.

### Precision composition follow-up

The [precision composition checkpoint](improvements/execution-precision-2026-10-25.md) records constrained and proportional dragging, 60–600 percent selection framing, keyboard selection across walls, validated/coalesced dimension typing and interrupted gesture recovery. Wider application and physical-device qualification remain open.

### Mobile transactions and measured selection

The [mobile transaction checkpoint](improvements/execution-transactions-2026-10-25.md) records stable compartment editing order, press-and-hold nudges with grouped undo and rollback, a mobile history/fit toolbar, measured geometry descriptions and compact landscape layout. Broader application and physical-device qualification remain open.

### Checked arrangement and precision follow-up

The [checked arrangement checkpoint](improvements/execution-arrangement-2026-10-25.md) records measured dimension matching, size-preserving target-wall positions, cancellable worker checking, stale-proposal rejection, progressive controls and shared precision stepping. Wider product and physical-device qualification remain open.


### Linked sizing and mobile precision — 26 October 2026

The [linked sizing checkpoint](improvements/execution-linked-sizing-2026-10-26.md) records proportional exact dimension entry, ratio-aware numeric bounds, Move/Resize thumb controls, linked keyboard resizing on real compartment faces, held-resize history and common gesture cancellation for camera and precision commands. The existing architectural plan and fit review update through the same draft pipeline. The 861 planned delivery gates remain recorded; physical-device and broader luxury audits remain open.


### Measured composition and framing — 26 October 2026

The [selection framing checkpoint](improvements/execution-framing-2026-10-26.md) records framing for back-facing walls, centred zoom controls, room framing that preserves camera direction, stage camera shortcuts and a live measured selection card with direct property navigation. Broader luxury, physical-device and accessibility qualification remain open.


### Precision positioning and on-scene editing — 26 October 2026

The [positioning checkpoint](improvements/execution-positioning-2026-10-26.md) records exact reference alignment/spacing, usable-wall insets, reversible position transforms, starting-geometry restoration, thumb controls below the scene and the selected compartment's local architectural envelope projection. Complete fit and hardware review still gate saving; broader device and luxury audits remain open.

Repeated compartment runs continue in [the run implementation checkpoint](improvements/execution-runs-2026-10-26.md), including an architectural elevation preview, atomic geometric placement, independent copies and grouped history.

Batch arrangement continues in [the group-arrangement checkpoint](improvements/execution-group-arrangement-2026-10-26.md): measured previews, atomic multi-compartment movement/alignment/distribution/matching and one-transaction history with mobile controls.

Direct multi-selection and native group movement continue in [the direct-group checkpoint](improvements/execution-direct-groups-2026-10-26.md), including rigid snapping, wall transfer, cancellation/history, multi-part architectural highlights and a 100-member phone-emulation benchmark.

- [Group resize and rectangle selection checkpoint](improvements/execution-group-resize-box-2026-10-26.md): native box selection, shared-anchor scaling, touch corner handle, linked thumb/keyboard controls, cancellation and checked persistence.

- [Mobile marquee and measured drawing refinement](improvements/execution-mobile-marquee-2026-10-26.md): cached touch selection, live add/remove previews, fine resizing and architectural group brackets.

- [Instanced group resizing, studio lighting and graphic plan scale](improvements/execution-instanced-resize-2026-10-26.md).

- [Mixed hardware resizing and detailed architectural plan sheets](improvements/execution-mixed-hardware-2026-10-26.md).

## Glass-heavy hardware and plan sheets — 26 October 2026

[Implementation and validation](improvements/execution-glass-hardware-2026-10-26.md) covers retained transparent geometry, skipped unchanged uploads, coincident hardware plan silhouettes and readable narrow sheets.

## Local hardware edits and elevation keys — 26 October 2026

[Implementation and validation](improvements/execution-local-hardware-2026-10-26.md) covers partial instance uploads, unchanged reconstructed glass and architectural elevation keys.

## Reused hardware buffers and coordinated plan materials — 26 October 2026

[Implementation and validation](improvements/execution-coordinated-materials-2026-10-26.md) covers bucket reuse, current-frame diagnostics, coordinated plan finishes and word-aware elevation keys.

## Sparse hardware uploads and material keys — 26 October 2026

[Implementation and validation](improvements/execution-sparse-hardware-2026-10-26.md) covers bounded sparse GPU transfers, finish-consistent comparison plans and luxury material keys.

## Connected editing overlays and architectural navigation — 30 October 2026

[Implementation and validation](improvements/execution-connected-overlays-2026-10-30.md) covers retained SVG nodes, frame-coalesced GPU drawing, reduced packing allocations and extended sheet navigation.

## Nested editing overlays and library fit caching — 3 November 2026

[Implementation and validation](improvements/execution-library-and-svg-retention-2026-11-03.md) records nested SVG retention, bounded fit caching and performance limits.

## Dense mobile resize startup — 3 November 2026

[Implementation and validation](improvements/execution-dense-mobile-startup-2026-11-03.md) covers interaction density chosen before dense gestures, compact landscape history, boundary-safe held nudges and measured rendering limits.
