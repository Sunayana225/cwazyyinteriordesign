# Mixed hardware resizing and detailed plan sheets — 26 October 2026

## Implemented

- The renderer partitions large resize scenes instead of abandoning instancing when one part is irregular. Rectangular cabinet and hardware solids remain instanced; glass, curved carousel tiers and other irregular solids retain their original faces in the general renderer. Transparent faces draw after the opaque passes. The depth buffer is cleared once, and both passes use the same complete-scene camera depth.
- Concave room floors remain in the triangulated general pass. Hidden-wall and island-only filtering are respected, including changes without a new scene object. Eligible single-compartment resizing now uses the same accelerated path as group resizing. Missing instancing support retains the general path.
- Actual hardware positions appear in architectural floor plans. Each hardware solid is projected from all its corners; carousel tiers keep circular silhouettes and rotated/folded parts keep their projected extent. Hardware and cabinet front details are drawn above cabinet footprints. Dashed movement/service envelopes remain distinct from current-position linework, with a legend on sufficiently wide sheets.
- An enlarged, scrollable plan sheet makes hardware and dimensions inspectable on phones. It has a labelled keyboard focus stop and returns to the compact panel without changing the design or undo history. View changes cancel active editing gestures.

## Evidence

- 824 unit tests across 117 files passed. Coverage includes every supported fitting at both motion extremes with solid/mirror/glass fronts, independent instanced-vertex parity, all seven closet families, concave floors, visibility filters, shared camera/depth state, and returning to general rendering.
- Three repeated mixed-scene browser runs retained 519 parts: 514 instanced, five in the general path. The scene contains a carousel, glass-fronted lift and 80 shelf compartments. CPU upload/draw submission p95 was 4.7, 6.0 and 6.0 ms; medians were 1.6–1.7 ms and maxima 7.9–9.3 ms. The existing <16 ms p95 limit was unchanged. [Repeated reports](../evaluation/mixed-hardware-resize-repeats-2026-10-26.json).
- Visually inspected the [mixed hardware resize](../evaluation/mixed-hardware-resize-2026-10-26.png) and [hardware plan](../evaluation/hardware-plan-2026-10-26.png).
- All 35 production browser cases passed across direct group editing, cabinet fittings, large spatial editing and floor plan objects. The integrated mixed-scene run retained all 519 parts with 514 instanced, 31 samples, 1.4 ms median, 6.3 ms p95 and 10 ms maximum CPU submission time. [Integrated report](../evaluation/mixed-hardware-resize-integrated-2026-10-26.json). The enlarged drawing passed WCAG axe checks and its view changes left undo history unchanged.
- Visually inspected the [enlarged architectural sheet](../evaluation/hardware-plan-enlarged-2026-10-26.png), including carousel silhouette, lift hardware, timber finish and distinct travel envelope.
- Production build (including TypeScript), final lint, all 44 roadmap integrity tests and diff whitespace checks passed. Production bundle: 135,701 gzip bytes against a 155,721-byte limit.

## Limits and accounting

These timings measure CPU submission in browser phone emulation, not physical-device FPS, complete frame cost or input-to-display latency. Irregular solids remain general meshes; a scene dominated entirely by irregular geometry has no demonstrated instancing speedup. The tests do not establish a performance guarantee for every possible closet or supplier mesh. All 861 planned roadmap items remain tracked; this increment extends existing capabilities rather than claiming their complete delivery.
