# Mobile transactions and measured selection — 25 October 2026

This batch continues the precision-composition checkpoint. It improves the individual 3D editor; application-wide and physical-device qualification remain separate work.

## Implemented behavior

- Same-wall edits update the selected compartment in place. They preserve keyboard traversal order, neighbour object identity and stable scene identities instead of moving the edited item to the end of the wall. Empty/equivalent edits return the original design and do not create redundant revisions. Transfers to a different wall retain their existing behavior.
- Mobile workspace navigation includes reachable Undo, Redo and Review fit actions. History actions are unavailable during unfinished geometry transactions or dimension typing. Fit review scrolls and focuses the actual result region. Desktop controls keep the existing layout.
- Thumb nudges repeat after a 350 ms hold, then every 90 ms. Each step uses the current ¼, 1 or 3 inch increment. A complete hold creates one undo transaction, not one entry per repeat. Native taps and keyboard activation retain single-step behavior.
- Apply remains unavailable during a held edit. Exact geometry, live footprint/collision feedback and the existing rendering/worker pipeline update from the draft; full checks finish after release. Locks prevent nudging and schema bounds remain enforced.
- Pointer cancellation, Escape, background/focus interruption and orientation changes restore the starting geometry without adding history. Capture, timers and listeners are released. Geometry/view commands cancel an unfinished nudge before applying their own changes. Repeating against a boundary creates no empty history entries.
- Label typing now coalesces over 120 ms and groups a focus session into one undo entry. Enter/blur flush the preview; Escape discards unfinished typing. Composition input remains pending until composition ends, so intermediate IME text is not committed by the typing timer or a composing Enter key.
- Starting a canvas gesture flushes an active text or dimension field before capturing the new drag snapshot. A focused regression confirmed that a pending label timer could otherwise cancel a subsequent drag; the case is retained unchanged for final validation. Focus stays inside the editing stage after the flush so Escape continues to cancel an active pan rather than closing the dialog.
- Selected SVG movement and resize controls reference an escaped measured description. It identifies the part, wall, dimensions, position, distances to the wall envelope and lock state. Negative distances are described as extensions beyond the wall, never as available space. An expandable Measured geometry card exposes the same information visually.
- These distances describe the geometric wall envelope; hardware, ceiling, installation and tolerance checks still gate Apply. No generic clearance approval is inferred from a positive displayed distance.
- Drag feedback stays visually live while automatic announcements pause during active transactions. Feedback resumes after release. A shorter landscape stage and warm, consistent mobile history/geometry controls improve the compact composition workspace.

## Acceptance evidence

Pure tests cover stable edit order and neighbour identity, no-op edits, measured descriptions, malformed dimensions, out-of-envelope geometry, locks and escaped selected-control references. Production Chromium touch cases cover native tap/hold, grouped undo/redo, cancellation, Escape, focus/orientation interruption, boundary no-ops, keyboard steps, accessible SVG descriptions, fit-focus navigation, 44 px actions and scoped contrast/accessibility. Existing 100-compartment / 600-solid performance and recovery tests retain their original budgets.

Closing regression and rendering results are recorded below. Chromium emulation does not establish physical iOS/Android performance, Safari behavior, assistive-technology qualification, thermals or display cadence.

## Program scope

The selected-geometry description capability (C152) now records behavior, implementation, integration and resilience evidence. Broader room summaries, application coverage and assistive-technology verification remain open. Mobile navigation, selected-element editing, touch targets and keyboard navigation gain evidence without declaring their broader audits complete. The generated 1,000-item plan records **117 complete, 19 in progress and 864 planned** delivery gates. JSON, CSV and Markdown regeneration is idempotent, and the three roadmap integrity/evidence tests pass.

## Closing validation

- **121/121 production Chromium cases passed** in one complete run against the corrected build (7.3 minutes). The 31-case editing suite includes narrow touch layouts, held nudging, interruption/rollback, native tap and keyboard steps, composition input, accessible selected descriptions and desktop typing-to-drag hand-offs. Existing hardware, architectural drawings, live fit/fixes, cross-wall edits, persistence and export workflows pass.
- **719 unit tests across 104 files pass.** TypeScript validation, lint, the production build and diff whitespace checks pass. Roadmap prerequisite/evidence tests pass and JSON/CSV/Markdown regeneration is idempotent.
- Initial-route JavaScript is **135,687 gzip bytes**, below the unchanged **155,721-byte** budget. Editing additions stay within the deferred editor.
- The [phone-emulation report](../evaluation/mobile-spatial-performance-transactions-2026-10-25.json) retains all 100 compartments / 600 solids: **8.0 ms median, 9.7 ms p95, 12.6 ms maximum over 42 submissions**. The [desktop report](../evaluation/spatial-editor-performance-transactions-2026-10-25.json) records **7.8 ms median, 12.2 ms p95, 16.3 ms maximum over 99 submissions**. Both pass the unchanged 16 ms p95 CPU upload/draw-submission budget. Neither measures physical-device FPS, GPU execution, React/layout/paint or end-to-end latency.
- The [reviewed mobile history/fit view](../evaluation/mobile-editing-history-transactions-2026-10-25.png) illustrates the warm compact controls. Scoped accessibility checks and narrow-screen reflow pass; broader application, assistive-technology, physical iOS/Android and Safari qualification remain open.
- The typing-to-drag acceptance case was observed failing before the field-flush fix, and the existing pan/Escape case caught the resulting focus issue. Both pass on the corrected build. Assertions, geometry checks, performance budgets and timeouts were not relaxed.
- No commits were created. Existing unrelated workspace changes were preserved.

The next [checked arrangement checkpoint](execution-arrangement-2026-10-25.md) adds measured size matching, worker-backed chosen-wall positions and further mobile precision controls.
