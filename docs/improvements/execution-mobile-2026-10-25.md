# Mobile composition and idle rendering — 25 October 2026

This continues the 1,000-item program after the large-scene checkpoint. Delivery remains scoped to the individual 3D editor; it does not establish that every application panel or physical phone has been audited.

## Implemented

- Explicit Auto, Move and Resize tools let a selected face be moved or resized even when a large touch target overlaps a small compartment. Default Auto retains the existing mouse/keyboard behavior, independent fronts, locks and wall transfer.
- Native two-finger pan and pinch zoom keep the initial midpoint's world position anchored under the moving midpoint. Zoom stays within 60–200 percent. Frame-coalesced updates affect the viewport, not storage geometry or undo history.
- Starting a two-finger gesture rolls back an unfinished one-finger element edit. Cancellation restores the starting view; changing orientation cancels viewport gestures, while backgrounding or losing focus rolls back active view and element gestures. Extra fingers cannot replace the tracked pair. Listeners and pending frames are removed when the editor closes.
- The stage retains `touch-action: none`. A passive window touch-move listener preserves native scrolling outside the stage. No proprietary gesture API is used. See [MDN touch-action](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/touch-action) and [Chrome's passive listener guidance](https://developer.chrome.com/blog/scrolling-intervention).
- Exact thumb-friendly nudges offer ¼, 1 and 3 inch steps. Locks disable all nudge controls, and normal fit, collision, hardware and organizer checks still gate Apply. Decimal input hints support phone keyboards.
- A compact mobile action bar keeps Apply and Cancel reachable; safe-area spacing, warm surfaces, clear tool states, 44 px controls and a shorter stage support narrow screens. Existing composition/properties/floor-plan navigation and live fit remain available.
- The individual GPU preview submits only when active, in the viewport and in a visible document. Resize and visibility observers resume the latest scene when appropriate. Finished SVG, worker checks and compatibility fallback retain their existing roles. This is a draw-submission policy, not a measured battery-life or display-FPS claim.

## Verification

Pure tests independently verify anchored coordinates, finger identity, clamped zoom, immutable inputs and malformed/degenerate data. Browser tests use Chromium's touch input at 390 × 844 CSS pixels and cover exact move/resize results, undo, pinch/pan, rollback, cancellation, extra fingers, orientation, interruption, locks, SVG fallback, portrait/landscape reflow, scoped accessibility and native scrolling outside the stage. They also verify that viewport-only and offscreen edits do not cause hidden GPU draws.

A separate touch fixture contains 100 compartments / 600 solids. It checks exact final placement with unchanged size, checked Apply, retained solids and incremental uploads. Its unchanged 16 ms p95 CPU submission budget measures a warm gesture on this host with a phone-sized emulated viewport. It excludes GPU execution, React commit, browser paint, end-to-end latency, device thermals and physical phone performance. Final reports and broader regression results are recorded below after the final source is tested.

## Closing results

- **100/100 production Chromium checks passed** in one isolated production run (6.8 minutes). All ten mobile cases passed, along with existing hardware, same-space options, architectural plans, persistence, wall transfer, collision/fix and export workflows.
- A subsequent **10/10 mobile rerun passed** after strengthening the integration case to move an element after anchored pinch-zoom. It verifies exact x/y and unchanged dimensions through the transformed SVG coordinate system.
- **708 unit tests across 102 files pass.** TypeScript validation, lint, production build and diff whitespace checks pass. Initial-route JavaScript is **135,691 gzip bytes**, below the unchanged **155,721-byte** budget. Editor gesture and GPU changes remain deferred.
- The phone-sized 100-compartment / 600-solid fixture passes the unchanged **16 ms p95 warm CPU submission budget**. The full run recorded 8.5 ms median / 13.5 ms p95 / 17.6 ms maximum over 41 submissions. The [archived closing mobile rerun](../evaluation/mobile-spatial-performance-2026-10-25.json) records **8.0 ms median / 10.2 ms p95 / 11.4 ms maximum over 42 submissions**. These are separate sequential runs on this host, not a controlled device study.
- The [desktop fixture from this cycle](../evaluation/spatial-editor-performance-mobile-cycle-2026-10-25.json) records 7.8 ms median / 12.2 ms p95 / 15.9 ms maximum over 94 submissions with all 600 solids retained. The tests do not relax geometry checks, source ordering, timeouts or performance thresholds.
- The idle-rendering capability closes five bounded delivery gates, **IMP-0136–0140 / C028**. Mobile navigation, selected-element editing and touch-target evidence expand without marking their broader application/device audits complete. Program status is **106 complete, 17 in progress, 877 planned**.

Browser emulation does not establish performance on physical iOS/Android devices, Safari behavior, thermals, GPU execution, React/layout cost or display cadence. Those qualifications remain open. The observer fallback uses initial/window-resize updates when native element observation is absent; it does not claim native ResizeObserver fidelity for every container-only resize.

The next [precision composition checkpoint](execution-precision-2026-10-25.md) extends these controls with constrained editing, selection framing, dimension typing and keyboard selection. Its current 60–600 percent range supersedes this checkpoint's historical 60–200 percent range.
