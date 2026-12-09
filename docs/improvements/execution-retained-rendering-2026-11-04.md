# Retained rendering and architectural paper views

## Implementation

- Dense resizing can retain its eight vertex attribute bindings in one optional WebGL vertex-array object. The position attribute is explicitly bound to location zero. The previous complete manual path remains available when vertex arrays are unavailable or cannot be allocated. Draw exceptions unbind the private array; disposal releases it. Attribute state and instancing divisors are stored together as specified by [Khronos ANGLE_instanced_arrays](https://registry.khronos.org/webgl/extensions/ANGLE_instanced_arrays/).
- Finished geometry strings are cached separately from interactive overlays. Each immutable scene retains only its most recent geometry variant; camera, palette, lighting, visibility, drawing style, prefix and separation participate in invalidation. Draft and overlay-only render paths bypass the cache. Full-output comparisons cover changed selections and rendering options against uncached scenes.
- Unchanged completed-model DOM and material definitions remain connected when selection overlays change. During the GPU preview, one completed model and its geometry definitions stay hidden instead of being detached on touch-down. No-op/cancelled gestures can reveal them intact; changed geometry replaces them after checked refinement. SVG fallback still uses its complete draft path.
- Enlarged architectural sheets mount their second SVG only while the dialog is open. Normal and expanded SVG namespacing is memoized. Closing releases the enlarged SVG and clears unfinished gesture/scroll work; reopening restores its scroll position when zoom is unchanged.
- Fitted paper is horizontally centered on a neutral drawing background. Zoom anchoring accounts for the paper offset when crossing 100%; rulers include that same offset. Existing measured geometry and export content are unchanged.

## Evidence and limits

- The 679-part selection benchmark compares complete markup across eight alternating cold/cached renders. Median CPU string generation was 35.59 ms cold and 1.00 ms cached, with identical output. Cloning is outside measured time. This is not browser paint or physical-device FPS. Reproduce: `npx tsx scripts/benchmark-studio-selection.ts`; raw data: `docs/evaluation/retained-studio-selection-2026-11-04.json`.
- Before hidden-model suspension, all three profiled portrait heavy tests passed: glass first 1.0 ms / p95 12.9 ms / max 13.4 ms / refinement 2,091 ms; mixed first 0.8 ms / p95 9.3 ms / max 13.4 ms / refinement 1,671 ms; Auto first 7.9 ms / p95 9.9 ms / max 11.7 ms. Raw reports: `docs/evaluation/retained-bindings-before-suspension-{glass,mixed,auto}-2026-11-04.json`.
- Unit tests verify retained bindings, manual/allocation-failure fallback, draw-error cleanup, centered zoom anchoring, finite input handling, and full SVG equality through cache invalidation. The equality test normalizes only the existing per-scene draft identity token; geometry and material markup remain compared in full.

Final follow-up and unresolved timing evidence are recorded in [11 November qualification](execution-interaction-qualification-2026-11-11.md). Existing long-session spike evidence remains in prior checkpoints; timing gates have not been relaxed and physical-phone qualification remains open. No roadmap completion count is advanced solely for these optimizations.
