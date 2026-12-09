# Reused hardware buffers and coordinated plan materials — 26 October 2026

## Implemented

- The instanced renderer retains per-part face buckets between scene rebuilds. Its map and populated arrays are cleared and reused; removed faces lose their references. Partition results keep independent face arrays, so later frames cannot mutate earlier results. Geometry eligibility is still validated on every rebuilt scene.
- Camera-only redraws reset stale updated-part, full-upload and depth-check diagnostics. Mixed rendering combines instance and general-path upload diagnostics; depth checks record classification work even when unchanged packed instance values avoid an upload.
- Luxury floor plans use the same four timber palettes and three illustrative lighting treatments as 3D. Selected finishes flow into the main plan, individual editor and architectural drawing export. The editor plan responds to view-only lighting changes; technical and blueprint timber fills remain neutral.
- Elevation keys wrap at word boundaries when possible and split oversized labels only between Unicode code points. Empty labels and invalid wrap widths have bounded behavior. Existing title/legend space and graphic-scale geometry are preserved.

## Validation

841 unit tests across 120 files passed. Focused regressions cover retained bucket identity, shrink/growth and reordering parity, prior-result immutability, cleared diagnostics, all material/light combinations, drawing-export propagation and label wrapping. All 40 production browser cases passed in the final clean run (5.0 minutes). Production build including TypeScript, final lint, 44 roadmap integrity tests, idempotent backlog generation and diff whitespace checks passed. Bundle size was 135,711 gzip bytes against a 155,721-byte limit.

The 679-part glass-heavy scene retained 594 instanced parts and recorded 31 samples: 2.6 ms median, 8.3 ms p95 and 13.4 ms maximum CPU submission in phone emulation, below the unchanged 16 ms p95 gate. [Timing report](../evaluation/reused-hardware-resize-2026-10-26.json). Host-load variation prevents interpreting these numbers as a controlled before/after speedup. Local carousel editing still submits 21,672 versus 63,000 initial full-upload bytes and zero unchanged glass bytes.

Visually inspected the [coordinated dark plan](../evaluation/coordinated-dark-plan-2026-10-26.png) and [word-aware elevation key](../evaluation/word-aware-elevation-key-2026-10-26.png). Browser coverage checks lighting updates without design-history changes, propagation to the main plan, neutral technical fills, and long-label column bounds.

## Scope

Reusing buckets reduces per-frame allocations; scene partitioning still validates all visible geometry. This is not proof of a physical-phone frame rate. Display finishes and lighting remain illustrative, not calibrated material samples. The 861 planned roadmap items remain tracked; this bounded increment does not claim additional completion gates.
