# Linked sizing and mobile precision — 26 October 2026

Continues the checked arrangement checkpoint. This iteration improves individual editing consistency; it does not close physical-device qualification or the remaining luxury roadmap.

## Implemented

- An inspector control links width and height. Exact width or height entry preserves the current ratio; the existing proportional pointer setting shares this state. Position, identity, hardware and other metadata remain unchanged.
- Numeric bounds account for both dimensions. A linked edit that would put either dimension below 1 inch or above 1,200 inches is rejected explicitly. Invalid unfinished entry blocks Apply; Escape restores the last committed value. Existing geometry and hardware review still gate saving.
- Debounced linked numeric changes update both dimensions in one draft transaction and retain focus-session undo grouping. Live plan and fit updates use the normal review pipeline.
- Thumb controls follow the Move or Resize tool and announce their operation in their accessible names. Resize steps change dimensions while preserving position; linked resize steps preserve the ratio. Auto retains Move for the thumb controls.
- Held resizing reuses the existing single-transaction history, interruption rollback and Escape cancellation. Keyboard resize uses the chosen horizontal or vertical dimension as the proportional driver.
- Keyboard arrows on a compartment face or resize handle respect the explicit Move or Resize tool. Auto continues using the focused face/handle's operation.
- Frame selected element, Reset edit view, precision direction, proportion and step changes cancel unfinished held edits through the common gesture boundary. A cancelled hold cannot commit a late repeat or create a history entry.

## Validation scope

Pure regression cases cover non-square ratios, independent dimensions, immutable input, invalid and locked sources, exact bounds and impossible linked sizes. Phone-sized production Chromium cases cover linked numeric history and live plans, invalid input and Apply guarding, thumb tool changes, keyboard focus on a real SVG face, native held touch resizing, Escape and camera-command interruption.

The camera-interruption cases dispatch a real native touch hold and invoke the camera command programmatically while capture remains active, to exercise the defensive lifecycle path. They do not claim a physical phone can click a distant command during that single captured contact.

The 1,000-gate program retains 120 complete, 19 in progress and 861 planned. This batch adds evidence to already active editing and mobile capabilities; it does not count small code changes as new completed roadmap gates.

## Closing validation

- 732 unit tests across 106 files pass; all 138 production Chromium cases pass in one complete run (8.5 minutes), including seven new browser regressions. TypeScript, lint, production build and diff whitespace checks pass.
- Initial-route JavaScript is 135,694 gzip bytes, below the unchanged 155,721-byte budget. No route-budget or performance assertion was relaxed.
- [Phone-emulation performance](../evaluation/mobile-spatial-performance-linked-sizing-2026-10-26.json): 100 compartments / 600 solids, 43 submissions, 7.8 ms median, 10.7 ms p95, 15.2 ms maximum. [Desktop performance](../evaluation/spatial-editor-performance-linked-sizing-2026-10-26.json): 102 submissions, 7.8 ms median, 10.4 ms p95, 24.2 ms maximum. Both pass the existing 16 ms p95 CPU submission budget. These measurements do not establish a speed improvement over the preceding run and exclude GPU execution, React/layout/paint, input latency and display FPS.
- Roadmap integrity tests pass and JSON/CSV/Markdown regeneration is idempotent. Counts remain 120 complete, 19 in progress, 861 planned.
- Existing unrelated working changes are preserved. No commits were created.

Physical iOS/Android, Safari, GPU execution time, display FPS, thermal behavior and whole-product accessibility remain open.
