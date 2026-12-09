# Glass-heavy mobile editing and architectural sheets — 26 October 2026

## Implemented

- Transparent geometry uses retained, geometrically growing typed storage instead of expanding a fresh JavaScript number array on every draw. Face ordering records are reused, and camera depth is computed once per visible face before sorting. Every transparent triangle and its alpha is retained.
- Unchanged transparent geometry skips GPU uploads on viewport-only redraws. Camera, geometry and rigid-group changes invalidate the retained result. The camera normalization agrees with the opaque renderer; invalid movement offsets are ignored consistently.
- Glass upload calls and bytes are exposed alongside the existing rendering diagnostics. Independent triangle-reference tests cover camera rotation, moving subsets, reverse motion, storage reuse, geometry replacement and invalid values. A GPU integration test verifies viewport-only retention and refresh after movement.
- Hardware plan projections collapse identical outlines of the same solid kind within a compartment, avoiding repeated dark overpainting from stacked carousel tiers and reducing SVG nodes. Each outline retains its physical solid count and an accessible title. Different positions remain separate; dimensions, hardware geometry and full travel envelopes are unchanged.
- Small cupboard drawings reserve enough paper width for the architectural title, graphic scale and hardware key. All three presentation styles retain the key. Plan descriptions explicitly identify projection through all heights rather than a horizontal section cut.
- Enlarged mobile drawings are tested for actual keyboard horizontal panning, accessibility and unchanged undo history. A glass-heavy touch fixture adds glass fronts to 80 shelf compartments alongside carousel and lift hardware; a separate sheet test checks narrow drawing labels and stacked hardware in all three finishes.

## Validation

- 830 unit tests across 118 files passed; production build including TypeScript and lint passed.
- All 37 production browser cases passed in the final clean run (4.9 minutes), covering cabinet fittings, direct group editing, large spatial editing and floor-plan objects. The glass-heavy test confirms an unchanged redraw uploads zero glass bytes, then checks gesture release, undo, keyboard plan panning and WCAG axe checks.
- The glass-heavy fixture retained 679 parts (594 instanced), with 31 samples, 2.5 ms median, 11.8 ms p95 and 12.6 ms maximum CPU upload/draw submission in phone emulation. The existing <16 ms p95 gate was unchanged. [Report](../evaluation/glass-heavy-resize-2026-10-26.json). This is a bounded threshold check, not a before/after speedup claim.
- Final build including TypeScript, lint, bundle budget (135,702 gzip bytes / 155,721 limit), 44 roadmap integrity tests, idempotent backlog generation and diff whitespace checks passed. The final camera/plan-margin corrections also passed all 23 focused renderer and drawing regressions.
- Visually inspected [glass-heavy 3D editing](../evaluation/glass-heavy-resize-2026-10-26.png), the [enlarged plan](../evaluation/glass-heavy-plan-enlarged-2026-10-26.png), and the [compact luxury sheet](../evaluation/narrow-hardware-plan-luxury-2026-10-26.png). Browser bounds checks cover titles and legends in luxury, technical and blueprint styles.

## Scope

These changes reduce allocations and redundant uploads; they do not establish physical-phone FPS or full input-to-display latency. Glass continues to use face-depth ordering, which is not order-independent transparency for intersecting translucent surfaces. Irregular solids retain their exact general mesh path. The 861 planned work items remain tracked; no additional completion gate is claimed from this bounded increment.
