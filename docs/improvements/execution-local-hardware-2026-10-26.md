# Local hardware edits and architectural elevation keys — 26 October 2026

## Implemented

- Localized box-instance edits submit one bounded changed range rather than the whole instance buffer. Broad edits still replace buffer storage; topology changes allocate the correct new size. Identical rebuilt scenes skip instance uploads. A separate Float32 snapshot prevents aliasing with mutable packing storage.
- Transparent triangles now compare their actual packed coordinates across rebuilt scenes. Unchanged glass skips uploads even when an opaque hardware edit creates a new scene object. Constant glass tint data is initialized only when retained storage grows. Camera-dependent ordering, alpha and changed vertices remain intact.
- Instance-only upload diagnostics distinguish partial and full uploads and report the number of affected solids. Tests reconstruct uploaded GPU storage and compare it with a complete fresh pack, including reverse edits, shrink/growth and unchanged clones.
- Architectural plans move wall names into a separate elevation-reference key, matched to the lettered markers. The key wraps long names without truncation, preserves Unicode and escapes document text. It reserves its own sheet height so hardware legends, graphic scales and title blocks retain their space; hardware silhouettes are no longer covered by wall names.
- A native-touch regression resizes one carousel next to 80 glass-fronted compartments and checks upload volume, unchanged glass and undo. Existing dense-group budgets are retained. Drawing bounds checks now include the elevation key in all three presentation styles.

## Validation

- 835 unit tests across 119 files passed. Final lint and production build including TypeScript passed; after tightening key wrapping, all 49 focused drawing and roadmap checks passed.
- All 38 production interaction scenarios passed in a clean 3.1-minute run. Two final drawing checks passed after the wrapping adjustment, including the additional long-name case (39 distinct browser scenarios covered across runs).
- Localized carousel resizing submitted 21,672 bytes compared with the 63,000-byte initial full upload, and zero unchanged glass bytes. This is about 65.6% fewer submitted bytes for that edit, not a latency or FPS claim. [Upload report](../evaluation/local-hardware-upload-2026-10-26.json).
- The 679-part glass-heavy group resize retained 594 instanced parts, with 31 samples, 0.9 ms median, 3.5 ms p95 and 4.7 ms maximum CPU submission in phone emulation. The existing <16 ms p95 limit was unchanged. [Timing report](../evaluation/local-hardware-glass-resize-2026-10-26.json). Runs are subject to host-load variation; no controlled speedup claim is made.
- Bundle check passed at 135,702 gzip bytes against a 155,721-byte limit. Backlog generation is idempotent and diff whitespace checks passed.
- Visually inspected the [luxury elevation key](../evaluation/elevation-key-luxury-2026-10-26.png) and [long-name sheet](../evaluation/long-elevation-key-2026-10-26.png). Browser geometry checks ensure labels remain within their columns and sheet bounds.

## Limits

This increment reduces submitted bytes; it is not a physical-device FPS guarantee. The instance partition still validates scene geometry, transparent faces still use depth ordering, and widely separated modified instances may require a full upload. Timing measurements cover CPU submission in phone emulation. The 861 planned roadmap items remain tracked; no additional completion gates are claimed without their full evidence.
