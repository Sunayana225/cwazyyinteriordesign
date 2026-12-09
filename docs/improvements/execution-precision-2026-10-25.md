# Precision composition and mobile refinement — 25 October 2026

This continues the mobile and large-scene checkpoints. The work targets the individual 3D editor. Broader application, assistive-technology, Safari and physical-device qualification remain open.

## Implemented

- Previous/Next selection controls and Page Up/Down, Home/End navigation reach individual compartments across walls, including locked elements. Focus moves to the actual SVG control; selecting a back-facing wall turns the camera toward it so keyboard focus is never sent to a culled target. Selection wraps without changing geometry or creating undo entries.
- Frame selected element centers the measured projected face and fits it with a margin. Zoom now supports 60–600 percent, making small compartments in large rooms easier to target. Reset restores the original camera; viewport actions preserve model dimensions and history.
- Drag precision provides horizontal-only and vertical-only movement or resizing. Optional proportional resizing preserves the original aspect ratio, including minimum/maximum bounds. Snapping cannot undo these constraints, and alignment guides are retained only when the resulting geometry actually matches them. Exact numeric edits remain independent.
- Dimension fields accept unfinished typing without converting an empty field to zero. Invalid entries have associated text and prevent Apply. Valid typing coalesces over 120 ms; Enter or blur flushes it. A focus session becomes one logical undo step. Escape discards unfinished typing and preserves the last committed preview; undo restores the session's starting dimensions.
- Orientation changes roll back unfinished one-finger geometry edits. Reset, camera commands, tool changes and selection navigation cancel relevant active gestures so stale touch events cannot overwrite the next command. Escape cancels an active pinch before closing the dialog. Switching from Pan to a geometry tool rolls back the unfinished pan and ignores its remaining touch events.
- Warm selection controls, a collapsed precision section, associated error text and existing mobile action/navigation bars keep detailed controls reachable without permanently expanding the stage toolbar. Keyboard instructions describe the new scene navigation.

## Verification scope

Pure tests cover constrained geometry, aspect ratios, finite/boundary inputs, framing math, prototype-backed DOM bounds and anchored pinch limits. Production touch cases add numeric validation/history, Reset/Escape and camera interruption during pinch, orientation rollback, constrained resizing, small-element framing and cross-wall focus/locked inspection. The existing scene, capacity, hardware, collision/fix, plan and persistence suites are also required before closing this checkpoint.

The 100-compartment / 600-solid test retains the unchanged 16 ms p95 CPU submission budget. It measures warm upload/draw submission in Chromium phone emulation on this host, excluding GPU execution, React/layout/paint, end-to-end input latency and physical-device behavior.

The first full regression run passed 107 of 108 cases and exposed a cross-wall focus defect: a selected wall could be facing away, so its compartment overlay was culled. Navigation now faces that wall before focusing it. The acceptance test remains unchanged; a final rebuild and rerun are required below.


## Recorded program scope

C018 closes its implementation, integration and resilience gates for the individual editor; wider touch-device verification stays active. C151 records behavior, implementation, integration and resilience for keyboard navigation within this editor, while broader application and assistive-technology qualification stays active. No full-product keyboard conformance or physical-phone claim is made. The generated plan contains **113 complete, 18 in progress and 869 planned** delivery work items across the original 1,000 items. JSON, CSV and Markdown regeneration is idempotent.

## Closing performance evidence

The final production run's [phone-emulation fixture](../evaluation/mobile-spatial-performance-precision-2026-10-25.json) retains all 100 compartments / 600 solids and records 8.4 ms median, 12.0 ms p95 and 16.3 ms maximum over 41 warm submissions. The [desktop fixture](../evaluation/spatial-editor-performance-precision-2026-10-25.json) records 8.0 ms median, 11.1 ms p95 and 14.2 ms maximum over 97 submissions. Both pass the unchanged 16 ms p95 budget. These are CPU upload/draw-submission measurements on this host, not physical-device FPS or end-to-end latency measurements.

## Final validation

- **109/109 production Chromium tests passed** in one complete run against the corrected build (6.5 minutes), including all **19 mobile tests**. Cross-wall focus, stale-touch rejection after camera/tool changes, framed exact placement, numeric focus-session undo, fit/collision remedies, hardware operation, floor plans, persistence and exports pass.
- **714 unit tests across 103 files passed.** The three roadmap integrity/evidence tests also passed after final regeneration. Production compiler TypeScript validation, lint and diff whitespace checks pass.
- Initial-route JavaScript is **135,689 gzip bytes**, under the unchanged **155,721-byte** budget. Detailed editing remains deferred.
- Physical iOS/Android devices, Safari, assistive-technology qualification, GPU execution, display cadence and thermal/battery behavior remain outside this browser-emulation evidence.
- No commits were created. Existing unrelated workspace changes were preserved.

The subsequent [mobile transaction checkpoint](execution-transactions-2026-10-25.md) adds stable edit order, held nudging, mobile history controls and measured selection descriptions.
