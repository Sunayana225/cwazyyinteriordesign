# Checked arrangement and mobile precision — 25 October 2026

This continues the mobile transaction checkpoint. Work remains scoped to individual 3D editing and bounded, selected-part arrangement; it does not establish global layout optimality or whole-product device conformance.

## Implemented

- Arrange and match provides explicit width-only, height-only or combined dimension matching from another compartment, including parts on other walls. Position, identity, kind, labels, fronts and hardware remain those of the edited part. Reading dimensions from a locked reference is allowed; moving or resizing a locked target is not. Equivalent matches do not add history. Fit problems remain visible and final Apply remains guarded.
- A chosen-wall placement search preserves the selected part's width and height. It excludes an unchanged same-wall position, ignores full destination walls and checks candidates with the complete existing geometry/hardware/capacity review. Only up to three error-free choices are offered. Choosing one updates the draft, faces the destination wall and updates the architectural footprint, selection, live fit and undo/redo. Saving still requires the editor's final Apply and any organizer acknowledgement.
- Candidate search filters the requested wall before its existing bounds: at most 30 coordinate candidates per axis and at most 24 distinct complete engine reviews. Position choices show coordinates and weighted storage shortage. A failed bounded search explicitly does not prove infeasibility; no part is silently resized or removed.
- Placement checking runs in a dedicated worker. Missing workers or immediate worker failures use the same bounded compatibility checks. A stalled worker is stopped after ten seconds with a recoverable message, rather than moving an already slow task onto the main thread. Cancel, close, target change, source change and unmount dispose workers and pending timers. Results from an old revision cannot replace current state.
- Any source edit invalidates offered positions, including after undoing that edit. Old choices stay disabled until a fresh search. Matching and placement remain separate explicit actions; requesting positions never changes geometry automatically.
- The warm arrangement panel mounts its detailed controls only when expanded. Closing it cancels unfinished search work. Mobile fields render at 16 CSS pixels, controls retain thumb-sized targets and fieldsets have a zero intrinsic minimum to avoid narrow-screen overflow. Physical-browser keyboard and zoom behavior still require device testing.
- Keyboard and held nudges share finite-value checks, stable decimal increments, unchanged orthogonal coordinates and schema bounds. At a boundary no empty edit is created. Stage-focused arrows edit the selected part using the active Move/Resize tool. Space selects a part without scrolling, and locked arrows explain the lock without moving geometry or scrolling the view.
- Label entry and copy suffixes respect the existing 80 UTF-16-unit limit without splitting supplementary characters. Isolated surrogate code units are discarded. This covers well-formed entry/copy boundaries, not a general grapheme or internationalization audit.

## Evidence

Pure tests cover measured dimension matching, metadata and neighbour preservation, locks, invalid and unchanged references, decimal movement and size bounds, target-wall filtering, immutable size-preserving checked positions, unchanged-position exclusion and Unicode copy boundaries. Production cases cover mobile reference controls and accessibility, checked cross-wall placement, live plan/history/persistence, stale choices, cancellation and late responses, worker absence/failure/timeout, invalid matched fit, stage keyboard tools and panel-close disposal.

Broader application, physical iOS/Android, Safari, assistive-technology and rendering-device qualification remain open. Closing regression and performance results are recorded below.

## Recorded program scope

C067 closes its implementation, integration and resilience gates for bounded selected-part repairs and chosen-wall placement. Verification remains active for broader adversarial, multi-part/global and device coverage. The original 1,000 delivery gates now record **120 complete, 19 in progress and 861 planned**. Other luxury, accessibility, interaction and protected-edit capabilities gain evidence without declaring broader application/device audits complete. JSON, CSV and Markdown regeneration is idempotent; roadmap prerequisite and evidence tests pass.

## Closing validation

- **131/131 production Chromium cases passed** in one complete run against the final source build (7.9 minutes). All ten new arrangement cases and the existing 31-case editing suite pass, alongside hardware, plans, fit/fix, same-space options, persistence and export workflows.
- **728 unit tests across 106 files pass** in the closing run. TypeScript validation, lint, the production build and diff whitespace checks pass. Roadmap prerequisite/evidence tests pass; JSON/CSV/Markdown regeneration remains idempotent.
- Initial-route JavaScript is **135,695 gzip bytes**, below the unchanged **155,721-byte** budget. Detailed arrangement code and its worker remain deferred.
- The [phone-emulation report](../evaluation/mobile-spatial-performance-arrangement-2026-10-25.json) retains 100 compartments / 600 solids and records **8.1 ms median, 9.4 ms p95, 14.9 ms maximum over 41 submissions**. The [desktop report](../evaluation/spatial-editor-performance-arrangement-2026-10-25.json) records **7.4 ms median, 11.1 ms p95, 22.5 ms maximum over 106 submissions**. Both pass the unchanged 16 ms p95 CPU upload/draw-submission budget. These reports exclude GPU execution, React/layout/paint, end-to-end latency and physical-device behavior.
- The [reviewed mobile arrangement panel](../evaluation/mobile-arrange-match-2026-10-25.png) shows the warm progressive controls and readable fields. Scoped accessibility and reflow checks pass. Physical iOS/Android, Safari, assistive-technology, device rendering and thermal qualification remain open.
- Existing assertions, geometry checks, timeouts and performance budgets were not relaxed. The new stalled-worker acceptance case waits for the explicit ten-second recovery policy.
- No commits were created. Existing unrelated workspace changes were preserved.
