# Batch compartment arrangement — 26 October 2026

## Scope

The individual 3D editor now arranges several existing compartments together on the current wall. This reduces repeated numeric edits and dragging on phones while retaining the same model, live 3D, selected floor-plan projection, recommendations, checked Apply and saved-draft paths. This is an inspector batch operation, not pointer multi-selection or group dragging in the 3D stage.

## Implemented

- Optional nested Arrange multiple compartments panel. Controls mount only when expanded, with native checkboxes, selected count, select-unlocked and clear-selection commands. Locked targets are unavailable. Membership changes create no model history.
- Exact horizontal and vertical group movement, including negative offsets. Positions change together without changing identities, order, dimensions, labels, contents links or hardware.
- Left, centre, right, bottom, middle and top alignment to a selected reference. The reference stays fixed; other selected rectangles retain dimensions and their orthogonal coordinate.
- Horizontal and vertical equal clear spacing. At least three parts are required. The two outer rectangles stay fixed, unequal widths/heights are accounted for and negative spacing is rejected.
- Match width, height or both dimensions to a selected reference. Positions and hardware direction remain unchanged; complete compatibility review still follows.
- A measured wall elevation marks changed compartments in gold with dashed outlines and accessible descriptions. The same preview component retains its existing repeated-run mode. Inspection changes neither the model nor history.
- Atomic bounds and overlap checks for every changed rectangle. The 3-inch wall floor allowance, island floor/countertop envelope, front/interior layers, locked obstacles, finite schema limits and stale memberships are respected. Any conflict rejects the entire proposed operation with a named explanation. Equivalent changes retain the original design reference and create no undo entry.
- One accepted operation uses one existing undo transaction. Each compartment remains independently editable, and undo/redo, saved drafts, 3D faces, floor plans and fit review share the existing commit path. During gestures or unfinished edits candidate calculation is disabled. Group edits remain on one wall; individual wall transfer is unchanged.
- Warm paper and bronze surfaces, 44-pixel action/selection targets, 16-pixel fields, bounded scrollable membership list and narrow-screen action wrapping.

## Validation

Thirteen pure regressions cover exact movement, six anchor alignments, fixed-outer unequal-size distribution, all matching modes, metadata/order/immutability, collisions, missing/locked/duplicate selection, invalid numeric inputs, island envelopes, layer semantics and no-op behavior. Six new phone-sized browser cases cover preview, actual scene/plan changes, grouped history, reload persistence, align/distribute/match, rejected edits, accessible contrast and portrait/landscape reflow.

Build, TypeScript, lint, 778 application tests across 111 files, six production-runner regressions, three roadmap integrity tests and idempotent roadmap regeneration pass. The route budget passes at 135,697 gzip bytes against 155,721. All 66 selected production browser cases passed in 4.7 minutes, covering group arrangement, existing precision positioning, large-scene editing and the full mobile interaction file. This was the affected-workflow suite, not a new full-repository browser run. The previous full baseline and its corrected positioning rerun remain documented in the earlier checkpoint.

The unchanged desktop and phone-emulation performance gates both passed at a 3.3 ms p95 for warm CPU upload/draw submission (102 desktop samples; 41 phone samples). All 100 compartments / 600 solids are retained. These are regression checks of the existing renderer, not a claimed group-feature speedup or physical-device frame rate. Evidence: [desktop](../evaluation/spatial-editor-performance-groups-2026-10-26.json), [phone emulation](../evaluation/mobile-spatial-performance-groups-2026-10-26.json), [visually reviewed phone elevation](../evaluation/mobile-group-elevation-2026-10-26.png).

## Roadmap accounting and limits

120 gates complete, 19 in progress, 861 planned. This extends the current workspace and selection capabilities; broader verification remains open. Geometric preflight does not certify hardware or sufficient storage, and phone emulation does not establish physical-device frame rates or full input-to-paint latency.

Reproduce the browser checks with `ALVEO_ISOLATED_BUILD=1` and `PLAYWRIGHT_USE_HEADLESS_SHELL=1`, then `npm run test:production -- tests/browser/group-arrangement.spec.ts tests/browser/position-tools.spec.ts tests/browser/large-spatial-editing.spec.ts tests/browser/mobile-spatial-editing.spec.ts --reporter=line,html` after an isolated production build.
