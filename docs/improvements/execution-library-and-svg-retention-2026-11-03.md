# Library fit caching and nested SVG retention — 3 November 2026

## Changes

- Saved-library fit metrics use a bounded 64-entry in-memory LRU cache keyed by serialized configuration contents. Copies restored from storage share calculations. In-place configuration edits invalidate results; names, pin positions and revision history do not. Returned metrics are independent copies. Organizer retention uses a target-ID set instead of repeated scans.
- SVG editing overlays now preserve nested resize circles, group-outline titles and structurally compatible unkeyed guide elements. Attributes and text update in place. Keyed compartment identity and order remain intact; obsolete children are removed.
- A browser regression checks nested node connectivity, actual handle position, changing outline measurements and undo. Unit regressions cover restored-copy reuse, edits, output mutation and cache eviction.

## Evidence

- 856 unit tests across 124 files passed; lint and production build (including TypeScript) passed.
- General benchmark passed all gates. Duplicate-heavy library filter p95: 0.99 ms against 250 ms; the previous recorded failure was 327.83 ms. This is a repeat-query fixture with duplicate configurations, not a claim about every cold library.
- Production group editing, architectural plan and smoke suite: 32 passed, one glass-heavy timing failure (17.3 ms p95 against <16 ms). Nested-handle/title retention and undo passed.
- Six subsequent hardware repeats: five passed; mixed p95 11.6/12.4/10.1 ms, glass-heavy 16.5/15.4/14.9 ms. See `docs/evaluation/nested-overlays-repeats-2026-11-03.json`. Glass-heavy consistency remains unresolved; these are CPU submission measurements under phone emulation, not physical-device FPS.
- Diagnostic anti-aliasing comparison: one pass, two failures (17.5/15.8/18.5 ms p95). Not adopted; production anti-aliasing settings remain unchanged. Evidence: `docs/evaluation/no-msaa-experiment-2026-11-03.json`.
- Bundle budget passed: 126,599 route/layout gzip bytes against 155,721; baseline unchanged.
- Saved-library and cycle-two production-browser workflows: 15 passed, covering independent duplicates, search/backup contents, narrow layout, failed writes, metadata, favorites, household settings, recovery and architectural view state. CPU profiling is diagnostic and not used as a passing timing result.
- No additional roadmap completion gates claimed. Physical-device performance remains unverified.
