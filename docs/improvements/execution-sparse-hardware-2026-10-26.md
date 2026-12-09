# Sparse hardware uploads and material keys — 26 October 2026

## Implemented

- Distant instance edits upload separate changed ranges instead of the entire span between them. Nearby changes merge; more than eight ranges or broad changes use one full replacement. Topology changes still replace the buffer. Identical geometry uploads nothing.
- Renderer diagnostics report actual upload calls and bytes. Regression tests reconstruct the GPU buffer and compare it with a fresh complete buffer, including separated edits and the fragmentation fallback.
- Obstacle-move and room-shell comparison plans preserve the selected timber finish. Luxury floor plans include a compact material swatch and timber/lighting key beside elevation references. Technical and blueprint plans remain neutral.
- Enlarged editor sheets handle arrow-key scrolling explicitly, including larger Shift-arrow steps, without relying on browser-native scrolling behavior. Mixed and glass-heavy browser cases verify scrolling in both directions without changing the design.

## Validation

844 unit tests across 120 files passed. Final lint, production build including TypeScript, 41 roadmap tests, idempotent backlog generation and diff whitespace checks passed. Bundle size is 135,711 gzip bytes against a 155,721-byte limit.

The initial 45-case production run passed 44 cases and exposed an enlarged-sheet keyboard-scroll failure. After the explicit scrolling fix, both affected mixed/glass-heavy cases passed against the final production build, including reverse scrolling. The complete 45-case suite was not repeated after that localized fix. Room-shell and obstacle-preview finish tests passed in the initial run.

The final 679-part glass-heavy case retained 594 instances and recorded 31 samples, 4.1 ms median and 11.4 ms p95 CPU submission. The mixed 519-part case measured 8.8 ms p95. Both meet the unchanged 16 ms p95 gate in this final run. An earlier isolated glass-heavy repetition exceeded the gate at 20.7 ms, while its second repetition passed. Timing remains variable; these results do not demonstrate consistently smooth physical-device performance or a controlled before/after speedup. [Final glass report](../evaluation/sparse-glass-resize-2026-10-26.json), [mixed report](../evaluation/sparse-mixed-resize-2026-10-26.json).

The localized carousel fixture uploads 21,672 versus 63,000 initial bytes with zero unchanged glass bytes; that contiguous fixture is unchanged by sparse-range splitting. Unit regressions demonstrate the improvement specifically for distant edits: two separated four-byte updates with exact full-buffer parity. [Local upload report](../evaluation/sparse-local-upload-2026-10-26.json).

Visually inspected the [dark plan](../evaluation/sparse-material-plan-2026-10-26.png) and [narrow material-key sheet](../evaluation/material-key-sheet-2026-10-26.png). Browser bounds checks cover the new key alongside elevation labels and title/legend text.

## Scope

This reduces GPU transfer volume for sparse edits; geometry generation and validation still run. Browser phone emulation does not establish physical-device frame rates. Finishes and lighting are illustrative. The 861 planned roadmap items remain tracked; these are bounded extensions of existing capabilities, not completion of their remaining gates.
