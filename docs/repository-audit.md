# Repository audit — 24 October 2026

## Scope

Reviewed the current closet configuration schema, generation path, inventory and capacity accounting, wall geometry, renderers, persistence/imports, alternatives, export review, dependencies, documentation, and automated verification. The current product is a browser-local geometric planning studio with a deterministic engine. It is not an externally hosted AI designer or a manufacturing CAD system.

## Implemented corrections

| Finding | Correction | Regression coverage |
| --- | --- | --- |
| Default multi-wall roles can miss better allocations. | Optional adaptive mode compares the zoned baseline with every mixed-use subset of automatic walls, at most eight candidates. Each candidate starts with original demand. It must lower priority-weighted shortage and introduce no new modeled room issues. Explicit wall priorities and manual recipes remain authoritative. | `adaptive-allocation.test.ts`, `adaptive-allocation.spec.ts` |
| A shallow wall with hanging demand can be wasted on rods that cannot fit. | Role selection considers depth, clear height, measured drop, and shoe feasibility before falling back to mixed-use allocation. | `adaptive-wall-demand.test.ts` |
| Narrow accessory-only closets draw shelves without assigning the requested bags/belts. | Accessory-only columns use real remaining bag and belt demand at narrow and wide widths; wide accessory-only spans no longer duplicate demand into an unnecessary separate reserve column. | `adaptive-wall-demand.test.ts`, `shelf-support-capacity.test.ts` |
| Bag fit ignores front-to-back dimensions. | Optional measured bag depth is validated, persisted, editable, printed, used for shelf depth, and required by reporting and inventory spending. Old projects use a disclosed 9-inch depth assumption. | `bag-measurements.test.ts`, `adaptive-allocation.spec.ts` |
| Measured garments exceeding available drop can still receive rod capacity. | Impossible rods are omitted, demand stays outstanding, and impossible hanging types cannot consume width needed by feasible types. Direct/manual builders retain the same guard. | `garment-clearance.test.ts` |
| Support dividers are ignored by item counts and absent from spatial previews. | One-inch support panels split the usable shelf into independent clear bays; whole items cannot straddle them. Losses are applied before spending inventory. Support positions use clear shelf width so a valid bag bay is not divided unnecessarily. 3D now includes supports. | `shelf-support-capacity.test.ts`, existing spatial and browser suites |
| Shoe-column widths are chosen with an undivided-shelf formula even when supports reduce the real capacity. | Shoe generation and width selection share the clear-bay model. Width search evaluates capacity thresholds for each supported bay count, including non-monotonic changes when another divider becomes necessary. | `shoe-measurements.test.ts`, `shelf-support-capacity.test.ts` |
| Level annotations overlap when tall or wide drawings project rod and floor heights close together. | Collision-aware annotation placement retains exact measured leader anchors while separating text. The drawing reserves enough top margin for crowded callouts. | `elevation-callouts.test.ts`, visual text bounds/overlap checks and reviewed wide/tall/island snapshots |
| Initial JavaScript exceeds its budget after framework and planning updates. | Saved room tools load when room settings are first opened; their state stays mounted afterward. The existing budget remains unchanged. | Production build/bundle check and saved-room interaction regressions |
| Invalid direct-engine planning constraints silently disappear. | An explicit input warning identifies rejected planning fields and asks for correction before relying on the result. File import continues to reject invalid configurations. | Existing configuration/import validation plus direct-engine regression |
| Dependency audit identifies vulnerable framework and development dependencies. | Compatible lockfile updates and a patched selector-parser override retain Tailwind 3 compatibility. Audit is clean after installation. | `npm audit`, build, lint, type checks, browser checks |
| Browser verification assumes an installed/working full Chromium runtime. | Browsers installed; functional/production configurations support an explicit headless-shell fallback for Windows runtime startup failures. | Browser runs with `PLAYWRIGHT_USE_HEADLESS_SHELL=1` |
| Some test checks race asynchronous storage or assume production under a dev server. | Optional metadata is polled safely; recovery build-mode expectations follow the configured environment, with an override for externally hosted targets. | Folder metadata and recovery-privacy browser regressions |
| README, environment template, release checklist, and backlog advertise absent APIs/features. | Rewritten around the implemented routes, local storage, browser printing, actual dependencies, current planning capabilities, and real release checks. Removed unused secret/provider setup. | Repository route and dependency inspection |

## Extended implementation

| Gap | Implemented behavior | Regression evidence |
| --- | --- | --- |
| Custom and measured collections | Up to 30 shelf/drawer/hanging collections, actual envelopes, quantity, rotation, explicit stacking, priority category, optional unit weight, import/export, and dedicated capacity. Measured jewelry replaces the legacy yes/no request. | custom-storage unit tests; extended-planning browser workflow |
| Sloped ceilings and windows | Piecewise measured roofs step modules beneath their minimum envelope; fit-around mode allocates below/above window bands without crediting blocked height. | elevation-envelope tests; profile/window persistence browser workflow |
| Irregular room boundaries | Validated simple polygons with concavity and self-crossing checks; outside spans excluded before allocation; islands omitted if outside. Boundaries persist in room shells/surveys and render in plan/3D. | room-outline tests; concave boundary browser workflow |
| Multiple room entries | Primary door plus up to 12 additional measured doors, per-door swing tests, conservative door-pair envelopes, all-door furniture proposals, floor-plan selection, spatial views and schedules. | multiple-doors tests; additional door persistence/browser navigation |
| Reach and drawer access | Personal reach intervals, drawer travel plus service envelopes, room/outline/door/obstacle/storage conflicts and simultaneous opposing drawer access. | access-planning tests; applied-assumptions browser workflow |
| Shelf load planning | Optional per-item weights or entered shelf loads; clear-span and supplier-rating/reference checks. Unknown ratings remain unverified. | access-planning tests |
| Cabinet construction and pricing | Applied board/back/box thicknesses, merged cabinet spans, support-bay shelf cuts, cabinet/drawer parts, bounded guillotine stock nesting with kerf/trim/grain, stock purchasing reserve, entered prices/labor/tax/currency, missing/unplaced status, CSV/JSON and printable schedules. | fabrication tests; cut-list download and oversized-stock browser workflow |
| Feature loading | Detailed room editors, household profiles, collections, fabrication, and access tools defer loading until needed; tool-directory and floor-plan navigation retain destinations. | bundle budget; extended-planning and floor-plan browser workflows |

## Model boundaries that remain

- Fitted walls follow seven supported layout families. Polygon boundaries exclude outside storage but do not create diagonal/interior walls or calculate every local circulation bottleneck.
- Legacy folded counts use reference drawer volume. Measured folded collections provide envelope packing; mixed arbitrary objects, deformable garments, and every conceivable storage mechanism are not a general packing solver.
- Allocation compares bounded deterministic candidates and local widths. It does not establish a global optimum or interpret natural-language briefs.
- Access uses personal height ranges and conservative drawer/service rectangles. Door-pair checks compare conservative square envelopes; supplier pull-outs, sliding/folding mechanisms, strength, and arbitrary swept volumes remain outside this model.
- Shelf ratings come from entered supplier data; structural deflection, substrates, fixing/anchoring, and regulatory certification are not derived.
- Cut parts use stated butt-joint/applied-back assumptions. Joinery alternatives, installation allowances, finishing, logistics, and manufacturer approval remain project-specific. Missing supplier rates and stock failures remain visible; the entered-price worksheet is not a procurement commitment.
- Persistence remains local browser storage plus file transfer/recovery. Accounts, permissioned collaboration, cloud synchronization, and remote backup require an actual service architecture.
- Inputs and generated rows/parts remain bounded for finite execution; their limits are not furniture recommendations.

See [next-ideas.md](next-ideas.md) for specific remaining extensions. New capabilities need schema, persistence, generation, fit, review, views and exports together.

## Verification record — 2026-10-24

- Unit tests: **523 passed across 67 files** on the final code.
- Lint, TypeScript, production build, and both benchmark suites passed.
- Dependency audit: **zero reported vulnerabilities**. A newly reported development-only Zod advisory was resolved with the compatible 4.6.7 patch in the lockfile.
- Initial JavaScript: **154,607 gzip bytes** against the unchanged **155,721-byte** budget. The added room and household editors load when opened; limits were not raised.
- Production browser suite: **35 passed**, including the six extended planning workflows. After final hardware-label, unit-weight schedule, and custom-column minimum fixes, the **12 affected production workflows passed again**.
- Visual checks: **6 passed**. This extension pass required no further baseline updates. The earlier wide/tall/island updates were reviewed for shelf supports and height callouts.
- WebKit against the final production build: **9 passed**, covering core wizard/organizer behavior, both mobile orientations, measured collections, construction downloads, access/load settings, concave room boundaries, ceiling/window mode, deferred tool navigation, and additional doors.
- Desktop construction and mobile access screenshots were inspected for readable controls, tables, notices and wrapping. Captures live in the ignored browser-test artifact directories.
- Full Chromium and Firefox executables on this Windows host have a previously observed side-by-side runtime startup failure. Chromium used the explicitly selected Playwright headless shell; Firefox remains unverified on this host.
- Focused development workflows and floor-plan object navigation passed. The earlier broad development run passed 170 checks before renderer baseline changes, a development refresh interruption, and the Firefox startup failure; it is not presented as an all-browser green run.

The commands and review scenarios are in [release-checklist.md](release-checklist.md). The remaining product/model boundaries above remain applicable despite passing tests.

## Intelligence implementation follow-up — 2026-10-24

See [evaluation/README.md](evaluation/README.md) for the frozen baseline, commands, scope, and remaining roadmap work.

- Added a 202-case frozen quality baseline and independent metric. Standard and refined runs each improved 108 cases, matched 94, regressed in none, preserved collection-order geometry, and produced zero checked conflicts. Median deficit reduction on the 163 nonzero-baseline cases is 11.8%; the proposed 20% target is not yet achieved.
- Replaced row-based scoring with versioned category/unit aggregation; added required collections, deterministic order/share search, protected incumbents, and optional threshold-width refinement.
- Added independent geometry and measured-capacity checks, including tampered reports and overlapping drawers. Typed checks supplement existing guards; they do not complete every validation/engineering requirement.
- Added revision-bound, cancellable Web Worker refinement and measured-evidence cabinet-depth remedies with preview, Apply, and guarded Undo. These are local tools, not a conversational model or a claim of global optimization.
- Unit tests: 534 passed across 70 files. Production browser suite: 39 passed. Visual checks: six passed. Four focused WebKit worker/remedy/cancellation/input-change tests passed. Lint, type checks, production build, benchmark suites, and dependency audit passed; audit reported zero vulnerabilities.
- Configurator manifest JavaScript measured 155,487 gzip bytes against the unchanged 155,721-byte budget on the final production build. The bundle script measures unique manifest-referenced chunks, not a cold network trace.
- Frozen-baseline comparison, input hash checks, permutation stability, deficit regression checks, and independent rule checks are wired into CI. This records the workflow change; a remote CI run was not triggered from this workspace.
- The remedy preview screenshot was inspected for readable controls, measurements, objective changes and apply action. The broader intelligence roadmap remains in progress; the implementation report identifies unfinished stages.
