# Repeated compartment runs — 26 October 2026

Continues precision positioning. The optional warm inspector panel now creates repeated shelf, drawer, hanging and other individual compartment rectangles without repeated dragging on a phone.

## Delivered behavior

- Local run direction (left, right, above, below), exact nonnegative spacing and 1–20 additional compartments. These controls do not require a reference and do not change reference placement preferences.
- Measured wall-elevation preview with gold dashed proposed rectangles, existing compartments and an accessible description of count, wall size and compartment size. Inspecting the preview changes neither the draft nor history. This is a compartment envelope drawing, not hardware certification.
- Atomic geometric preflight: every copy must fit the usable wall envelope and avoid same-layer existing or newly proposed compartments. Wall units retain the 3-inch floor allowance; islands retain their existing countertop allowance. Separate front/interior layers follow the established overlap semantics. Locked obstacles remain protected.
- A later failure rejects the entire run with the failed compartment number and a suggested direction/count/spacing/position adjustment. Invalid count, spacing, source geometry, mismatched wall and the 100-elements-per-wall limit reject without edits.
- Copies have globally unique stable IDs, Unicode-safe labels and independently cloned metadata, including contents links and hardware. The source and neighbouring walls remain unchanged. Every accepted run is one undo transaction; redo restores it and each copy remains individually selectable and editable.
- Existing full geometry, hardware, belongings, source-staleness and organizer checks still gate final Apply. Geometric run preflight does not promise sufficient storage or compatible hardware.
- Warm paper/brass surfaces, readable 16-pixel inputs, native controls, measured preview and existing responsive inspector behavior.

## Validation

Eight pure regression cases cover four directions, exact spacing, immutable data, late collision atomicity, locked obstacles, separate layers, usable boundaries, islands, invalid numeric input, wall capacity, identity, Unicode labels and metadata. Two new phone-sized production cases cover preview, grouped undo/redo, individual edit/persistence, overlap explanation and vertical runs. Existing positioning and mobile accessibility tests remain active.

Production build, TypeScript, lint, 765 application tests, six production-runner regressions, route bundle budget (135,695 gzip bytes against 155,721) and roadmap integrity/idempotent generation pass. The full two-shard browser run passed 164 of 165 cases; its sole failure was the new reload fixture unconditionally reseeding localStorage. The fixture now seeds only an empty store, preserving the real reload/persistence assertion. The affected 13-case positioning file then passed in full (54 seconds), including the saved label after a real reload. All 165 distinct production cases therefore have passing coverage across the full run and corrected focused rerun; the earlier full command itself exited nonzero and is not represented as a clean full-command pass.

Both unchanged 100-compartment / 600-solid performance gates passed. Desktop warm CPU upload/draw submission p95 was 3.8 ms (98 samples); phone emulation was 3.3 ms (41 samples). These are regression measurements of the existing renderer, not a speedup attributed to repeated runs, GPU execution, displayed FPS, full input-to-paint latency or physical-device qualification. Evidence: [desktop report](../evaluation/spatial-editor-performance-runs-2026-10-26.json), [phone report](../evaluation/mobile-spatial-performance-runs-2026-10-26.json), [reviewed elevation preview](../evaluation/mobile-run-elevation-2026-10-26.png).

## Roadmap accounting

120 complete, 19 in progress, 861 planned. This extends the in-progress workspace capability; it does not close broader capability gates or the entire program. Physical-device smoothness and full input-to-paint latency are not established by desktop phone emulation.
