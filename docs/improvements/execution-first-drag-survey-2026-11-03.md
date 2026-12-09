# First-drag preparation and measured room boundaries — 3 November 2026

## Implementation

- Dense scenes prepare instanced shaders and buffers during cancellable idle time. A private 1-pixel render target keeps that preparation separate from the displayed drawing. Selecting Resize also prepares the hidden canvas at the gesture's raster density using the same hybrid solid/glass path. Switching back to Move restores its density before use. Completed SVG presentation remains full detail.
- Idle work coalesces requests, yields when the browser is busy, cancels on interaction or teardown, and skips hidden/offscreen editors. Context restoration gets fresh preparation; preparation failures retain the SVG fallback. Preparation is excluded from gesture timing and reported separately.
- Frame diagnostics retain the first valid submission separately from the rolling sample window. Heavy browser fixtures now gate both first submission and p95 at the existing 16 ms threshold, without an added preparation wait.
- Irregular floor plans include stable boundary edge references and a complete measured schedule, including diagonal lengths and endpoint coordinates in inches. Sparse references stay outside the outline; short edges remain in the schedule. Luxury, technical, blueprint, enlarged drawings and architectural exports share the same geometry.

## Experiments and limitations

The first private-target-only experiment failed: mixed hardware p95 reached 40.4 ms and glass first submission reached 17 ms. Preparing the hidden canvas improved portrait submissions to 7.8 / 6.3 ms, but one landscape glass run still reached 17.6 ms. Inspection found that the hidden canvas used the general rendering path while the gesture used the hybrid path; the final implementation prepares the hybrid path too. These failed attempts are not counted as passes.

CPU submission under Chromium phone emulation excludes GPU completion, browser painting and end-to-end input latency. Direct corner resizing in automatic tool mode does not receive the anticipatory canvas resizing of the explicit Resize tool. Physical-device qualification and the wider roadmap remain open.

Framebuffer API reference: [Khronos WebGL 1.0 specification](https://registry.khronos.org/webgl/specs/latest/1.0/).

## Final verification

- 869 unit tests across 126 files passed after hardening replacement-context preparation state; lint, production build (including TypeScript), and bundle gate passed. Configurator route/layout gzip size: 126,594 bytes against the unchanged 155,721-byte budget.
- Four final-source landscape repeats retained every part and measured first submissions at 5.5 / 9 / 8 / 6.6 ms. Three passed the complete checks; one mixed-hardware repeat failed the unchanged p95 gate at 43.6 ms. Other p95 values were 8.8 / 15.3 / 6.6 ms. Sustained consistency is therefore still open. Evidence: `docs/evaluation/hybrid-first-drag-landscape-2026-11-03.json`. The preceding intermediate experiment also had a 35.3 ms mixed-hardware p95 failure, retained in `docs/evaluation/primed-intermediate-landscape-2026-11-03.json`.
- Final-source portrait submissions were 5.7 / 6.1 ms. Mixed hardware p95 passed at 5.7 ms; glass-heavy p95 failed at 19.4 ms. Evidence: `docs/evaluation/hybrid-first-drag-portrait-2026-11-03.json`. Thus the measured first submission improved across all six final-source fixtures, while two ongoing-drag p95 gates failed. No claim of universally smooth mobile rendering is made.
- The broad browser run completed with 93/95 passes. The glass-heavy p95 gate failed; the other failure was an obsolete full-upload expectation. Correcting its baseline to include both instanced and separately rendered carousel geometry passed: 63,000 full bytes, zero startup bytes, 21,672 localized-edit bytes, and zero unchanged-glass bytes. Timing gates were not relaxed.
- Closing checks passed irregular-plan bounds and full-sheet visual review, graphics context restoration, and mixed-hardware resizing. The closing glass run still failed: first submission 17.8 ms and p95 18.7 ms. This supersedes any interpretation that the earlier six passing first submissions prove consistent first-drag performance. Evidence: `docs/evaluation/closing-first-drag-portrait-2026-11-03.json`.
- A separate diagnostic run with CPU and phase profiling measured first submission 8.5 ms, p95 24.5 ms, and two later spikes in instance submission / glass processing. Viewport processing stayed at or below 0.6 ms. The profile includes garbage collection and browser automation work; it does not establish the underlying cause of those spikes. Phase evidence: `docs/evaluation/first-drag-closing-phases-2026-11-03.json`. Further allocation/driver investigation and physical-device testing remain necessary.
- No additional roadmap capabilities are declared complete from this increment. The 120 complete / 19 in-progress / 861 planned count remains unchanged.
