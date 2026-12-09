# Selection framing and measured composition — 26 October 2026

Continues linked sizing and mobile precision. This batch addresses individual-scene navigation and measured presentation; it does not establish whole-product luxury, accessibility or device qualification.

## Implemented

- Frame selected element no longer silently returns when the selected wall is back-facing or its projection is too thin. It faces the correct wall, restores a useful elevation and measures the newly rendered face in a layout effect. The request validates the selected identity before applying. Framing after gesture cancellation measures restored geometry rather than the unfinished draft.
- A failed frame reports an explicit recoverable message. Framing stays within the existing 60–600 percent range and changes no cabinet dimensions, metadata, fit inputs or history.
- Dedicated zoom-in and zoom-out controls sit directly beneath the composition. Their 1.25× steps preserve the world point beneath the stage centre, including after panning or selection framing. The range slider now uses the same anchored-zoom calculation. Limit buttons disable at 60 and 600 percent.
- Fit room in view returns zoom and pan to the original room framing while retaining orbit, elevation, tool and selection. It shares the existing gesture-cancellation boundary.
- Stage-only F, 0 and +/− shortcuts frame the selected part, fit the room and zoom. Native text fields retain their normal input handling. View commands add no model undo entries.
- A warm, serif-led selection card below the scene shows the selected wall, name, lock status, measured width/height and wall/floor offsets. Tabular numerals and a compact two-column mobile layout keep measurements readable. It uses the live draft, so edits, undo and selection changes update the same geometry shown in 3D and architectural plans.
- Workspace navigation to Properties, Floor plan or Fit cancels unfinished edits before scrolling and focusing. A held nudge rolls back without history; its remaining events cannot modify the new workspace context.
- Edit selected properties scrolls to and focuses the selected label field. Locked parts remain inspectable and focus the selection list rather than an unavailable input. Zoom, room-fit and property controls retain the existing 44 CSS pixel minimum button height.

The [reviewed narrow-screen selection card](../evaluation/mobile-measured-selection-2026-10-26.png) records the measured typography, warm surface and two-column layout.

## Validation scope

Pure tests exercise centre and arbitrary-anchor invariance, bounded magnification, rounding, unchanged values, immutable inputs and invalid numeric inputs. Production cases cover back-facing back/left walls, measured centring without model/history changes, native touch zoom controls, zoom limits, stage shortcuts, selection-card edits and undo, locked inspection, 320-pixel reflow, landscape reflow and scoped accessibility. Native CDP touch cases interrupt an active pinch with the new commands and verify that stale touches cannot change the commanded view. Four additional cases hold a native touch nudge while navigating to Properties, Floor plan, Fit or the selected label; all assert restored geometry, unchanged history, guarded Apply and correct destination focus. A fifth verifies that a later navigation command supersedes deferred label focus.

Command-during-pinch lifecycle cases invoke the command programmatically while native touch remains active. They exercise cancellation robustness, not a claim that one captured contact can tap a distant control.

The original 1,000-gate program remains 120 complete, 19 in progress and 861 planned. This iteration adds evidence to active luxury, navigation and interaction work rather than inventing new completed delivery gates. Physical phones, Safari, assistive technology, thermal performance and display-frame qualification remain open.

The first production pass caught a focus bug in the new locked-part property command: an input inside a disabled fieldset has a false own `disabled` property even though it is effectively disabled. The command now checks the native `:disabled` state and focuses the selection list instead. The original regression assertion is retained.

The held-touch direct-label regression also exposed native release retargeting after scrolling: a late touch release could focus the selection list instead of the requested label. Direct inspection now defers its focus until pointer/touch release has completed. Pending focus checks connected target and selected identity, and is cancelled by another editor command, selection change, interruption or unmount. The regression keeps its final-label-focus assertion.

## Production-suite capacity

The expanded monolithic suite reached the original 600-second global deadline with 150 passing cases and two unrun cases. Both remaining cases passed separately. A repeat without concurrent validation also reached that deadline (149 passed, three unrun), confirming a repeatable local suite-capacity problem rather than an assertion failure.

The default production command now runs two sequential Playwright shards. Each retains the existing 60-second test timeout, 600-second shard deadline, single worker, full assertions and unchanged 16 ms p95 CPU submission budget. The total command can therefore run longer than ten minutes; the CI job retains its existing 20-minute limit. CPU-sensitive scene cases are never run concurrently by this launcher. A child failure or termination stops remaining shards and propagates a nonzero result. Trace and HTML output are separate per shard. Focused file/grep and explicit shard commands pass through once; the CI reporter option is forwarded to both default shards. Six Node regression tests cover planning, failures, signals, environment and retained reports.

## Closing validation

- The complete production command with CI reporters exits successfully: **80/80 cases in shard 1 (5.4 minutes), 72/72 in shard 2 (5.0 minutes), 152/152 total**. Both HTML reports and passing shard records are retained in their separate output folders. The original monolithic deadline failures remain recorded above; the suite now has explicit sequential capacity rather than weakened individual assertions.
- **736 application unit tests across 106 files pass**, plus **six production-runner regressions**. TypeScript, lint, the production build and bundle check pass. Roadmap integrity tests pass; generated JSON/CSV/Markdown remains idempotent.
- Initial-route JavaScript is **135,695 gzip bytes**, below the unchanged **155,721-byte** budget. Detailed editing code remains deferred.
- [Phone-emulation measurement](../evaluation/mobile-spatial-performance-framing-2026-10-26.json): 100 compartments / 600 solids; 41 submissions; **9.1 ms median, 11.8 ms p95, 22.5 ms maximum**. [Desktop measurement](../evaluation/spatial-editor-performance-framing-2026-10-26.json): 111 submissions; **8.1 ms median, 13.3 ms p95, 42.5 ms maximum**. Both pass the existing 16 ms p95 CPU submission budget. These measurements exclude GPU execution, React/layout/paint, input latency, physical devices and display FPS. They do not establish an improvement in frame rate over earlier runs.
- The 1,000-gate roadmap remains **120 complete, 19 in progress, 861 planned**. This batch strengthens active capabilities; physical iOS/Android, Safari, assistive-technology, whole-product luxury audits and display-frame qualification remain open.
- Existing unrelated changes are preserved; no commits were created.

