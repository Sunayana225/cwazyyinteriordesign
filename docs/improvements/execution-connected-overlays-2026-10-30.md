# Connected editing overlays and architectural navigation — 30 October 2026

## Changes

- A Chromium CPU profile of the 679-part glass-heavy touch-resize fixture identified SVG parsing, attribute synchronization and child replacement as significant main-thread work, alongside scene generation. The profile is diagnostic, not a controlled device benchmark.
- SVG reconciliation now keeps retained selection/resize nodes and the overlay connected. It removes obsolete children first and inserts or reorders only necessary nodes, instead of detaching every child on every frame. Attribute synchronization avoids temporary attribute arrays; focus restoration runs only when focus actually changed.
- Transparent triangle packing avoids per-triangle index arrays. Exact-box face validation avoids a callback allocation per face. Geometry, winding, camera sorting and material behavior remain checked by existing independent parity tests.
- Enlarged architectural plans support Home/End horizontal navigation, Page Up/Down vertical navigation and larger Shift-arrow steps, with visible keyboard instructions.
- The glass-heavy browser test now observes actual removal of retained overlay nodes during touch resize. Optional CPU profiling can be repeated with `SPATIAL_CPU_PROFILE=1`; timing runs keep that option off.

- GPU scene changes, viewport observations and visibility events share a requestAnimationFrame scheduler. Bursts render the latest scene once per presentation frame; cancellation and unmount disposal suppress stale work. Four unit regressions cover zero-valued frame handles, bursts, disposal and reentrant requests.

- Narrow active resize views adapt raster density in quarter steps after a CPU submission exceeds 12 ms, bounded at half density. Geometry and fitting calculations are unchanged. Finished views and fresh gestures restore full density. Unit and renderer tests cover bounds, reset, inactive views and wide viewports.
- Failed browser storage-lock acquisition now stages pending changes in memory instead of writing without a lock. A two-tab regression verifies failed retries, deduplication, recovery and reload.
- Bundle accounting now reads the configure route and its layout dependencies rather than charging unrelated home-route modules registered in the same manifest. The budget and baseline were not raised; both route and full-manifest totals are reported. This is a measurement correction, not a claimed payload reduction.
- Browser regressions now open lazy room settings explicitly, wait for completed saves and stable gesture targets, and release mocked AI replies deterministically. The architectural floor-plan golden was visually reviewed and updated for its dimensioned sheet, title block, material key and graphic scale.

## Verification

- Final unit suite: 853 tests across 123 files passed; lint and production build passed. Production-runner tests: six passed.
- Full default browser run: 379 passed / 15 failed. Targeted rechecks resolved application/test failures except the three Firefox cases that cannot launch on this Windows installation. Reinstalling the official Playwright Firefox binary did not resolve its SideBySide/mozglue dependency error. These cases remain unverified.
- Final production rendering and smoke suite: 41 passed / one mixed-hardware timing failure (21.8 ms p95 against the unchanged <16 ms limit).
- Final repeated hardware suite: mixed-hardware passed all three; glass-heavy failed all three (25.8, 54.5 and 27.3 ms p95). See `docs/evaluation/adaptive-hardware-2026-10-30.json`. The earlier pre-adaptive repeats also had a failure; both sets are retained. Adaptive density is tested functionally but has not demonstrated consistent performance. Do not claim this issue resolved or interpret CPU submission timing as full-frame/physical-phone FPS.
- Bundle gate passed: configure route/layout dependencies 126,599 gzip bytes against 155,721 budget; full manifest registrations 164,546 bytes. Baseline and budget unchanged.
- Organizer, spatial and fitting benchmarks passed. Design evaluation: 202 cases, 108 improved over frozen baseline, 94 unchanged, zero regressions or checked conflicts. Manufacturing evaluation passed.
- General benchmark failed its saved-library shortfall/history filter p95: 327.83 ms against 250 ms. Layout, SVG, search and backup subchecks passed. This remains an open performance gap.
- No planned roadmap gates have been marked complete by this increment. Remaining planned count stays 861; physical-device qualification, consistent heavy-glass latency and library tail latency remain open.
