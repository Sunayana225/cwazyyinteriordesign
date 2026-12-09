# Large-group instancing and architectural presentation — 26 October 2026

## Implemented

- Large group resizes can use WebGL instancing for scenes of at least 128 eligible rectangular solids. Each part carries an origin, three basis vectors and six face tints. The canonical box triangles remain complete; no cabinet solid is discarded. The 600-solid fixture uploads 43,272 bytes instead of approximately 605 KB of expanded triangle data.
- Eligibility checks every corner and face. Glass, curved/clipped/non-box geometry, missing or reordered face vertices, non-finite coordinates, non-parallelogram floors and unsupported view modes retain the general renderer. Missing instancing support also retains the general renderer. Ordinary single-part edits and rigid group movement retain their existing paths.
- The instanced renderer restores attribute divisors and enabled attributes when yielding the shared graphics context. Its buffers, shaders and program are disposed with the renderer. Camera depth includes every solid. Geometry tests compare reconstructed triangles against the independent mesh generator after scaling and rotation, and compare camera matrices.
- SVG updates retain identical definition nodes, skip parsing their unchanged contents, avoid unchanged attribute writes and retain unchanged child content. Material changes still replace the definitions. Group marquee membership lookup uses sets rather than repeatedly scanning the selected IDs.
- GPU geometry equality compares numeric corner and topology data without JSON string allocation, checking changed corners first.
- Daylight, warm and gallery lighting are available in the individual editor. Accelerated and detailed views share the cabinet colour palette; lighting choices cancel active gestures and do not create geometry history. Lighting is illustrative, not a physical simulation.
- Architectural floor plans include a graphic scale calibrated to model inches, with a dedicated sheet band. The scale remains meaningful when the complete SVG is resized; the sheet is not assigned a fixed physical print scale. Short scale bars place their value beside the bar to avoid overlapping tick labels.

## Validation

- 817 unit tests across 115 files pass with one worker. An earlier concurrent build/test run hit six timeouts; rerunning with one worker passed without raising timeouts or changing geometry assertions.
- The first repeated general-renderer experiment failed two of three runs (43.8 and 34 ms p95); the third passed at 9.8 ms. This variability prompted the instanced path rather than relaxing the performance gate.
- The instanced path passed all three independent repeated runs at 5.1, 9.4 and 5.5 ms p95 CPU upload/draw submission. Each retained 600 solids and 30–31 samples; median submission was 0.9–1.4 ms. The first run had a 23.2 ms maximum, so this is not an assertion that every submission is below 16 ms. [Repeated measurements](../evaluation/instanced-resize-repeats-2026-10-26.json).
- Visually inspected the [instanced mobile scene](../evaluation/mobile-instanced-resize-2026-10-26.png) during an active resize.
- The broader production run also passed the resize benchmark at 14.3 ms p95, with a 1.2 ms median and 21.4 ms maximum. [Integrated-run measurement](../evaluation/instanced-resize-integrated-2026-10-26.json).
- Visually inspected the [gallery view](../evaluation/mobile-gallery-lighting-2026-10-26.png) and [architectural plan scale band](../evaluation/mobile-graphic-plan-2026-10-26.png).
- All 66 production browser cases passed: group editing, mobile editing and floor-plan object interaction. The new presentation case verifies retained definition nodes during resizing, replacement after lighting changes, no geometry history from lighting changes, and the graphic scale.
- Final production rebuild (including TypeScript), lint, bundle budget, roadmap integrity and whitespace checks pass. Roadmap generation is idempotent.
- The final renderer-handoff check passed three times: resize all 100 compartments, undo, return to the general renderer, drag one compartment and cancel it. Its initial one-inch test gesture was below the editor's existing three-pixel drag threshold; the test now uses an eight-inch gesture, preserving that threshold.
- Final [repeated measurements](../evaluation/instanced-resize-final-2026-10-26.json): 8.7 ms, 4.9 ms, 4.6 ms p95, all below the unchanged 16 ms gate. These final timings also include upload diagnostic attribute updates, matching the general renderer's timing scope.

## Scope and remaining work

The unchanged benchmark measures CPU upload/draw submission in Chromium phone emulation. It excludes GPU execution, React/layout/paint, input-to-display latency and physical-phone measurements. Instancing does not cover arbitrary hardware meshes or multiwall group selection. The graphic scale does not complete fixed-scale architectural sheet export. The roadmap remains 120 complete gates, 19 in progress and 861 planned.
