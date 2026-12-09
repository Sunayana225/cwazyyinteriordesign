# Alvéo — Closet Design Studio

Alvéo turns room measurements and wardrobe inventory into closet elevations, floor plans, spatial previews, capacity reports, drawer organizers, and printable review packages.

Same-space options now optimize compartment widths for your belongings and explain **Best measured fit**, ties, remaining shortages and unassessed items. Enable rearrangement in each 3D option to stage a drag-and-drop change, or in the main 3D view to edit the chosen design with undo. See [optimization and 3D rearrangement](docs/same-space-options.md) for ranking, validation and supported moves.

**Edit every element in 3D** opens the individual editor: move and resize drawers, physical shelves and hanging sections, transfer them between walls, label them, and inspect live fit before applying. Comparison cards expose the same editor and recalculate recommendations. Floor plans now offer luxury material, architectural ink and blueprint presentations with overall dimensions, elevation references and a full drawing title block.

The individual editor now includes edge/centre snapping, projected alignment guides, live red collision warnings, checked placement fixes and a floor-plan pane that follows the drag. Hold Alt to bypass snapping. Fit recommendations update in the background, and Apply waits for the latest review; suggested fixes remain explicit, undoable draft changes.

Choose **Compare designs for my space** to preview up to three different storage arrangements in 3D with identical room measurements and belongings: hanging in the centre, to the left, or to the right, with drawers, shelves and shoes repositioned around it. Rotate each preview, compare measured elevations, then choose an option or choose and edit it directly in the compartment canvas. Compare elevations and capacity before applying. Conflicting and duplicate layouts are filtered; manual freeform canvas designs stay protected, and organizer impacts require review. Drawer-size preferences stay fixed. Reserved spans and islands remain in place; constrained rooms may yield fewer than three distinct valid arrangements.

Use **Open free design canvas** below a wall elevation to arrange individual drawers, hanging areas and compartments, label them, or convert a rough divider sketch. Review capacity and fit before applying. The 3D room view offers architectural and blueprint ink styles plus **Download architectural drawing set**, with a room plan, complete axonometric view and numbered wall elevations. See the [reference review and remaining mechanism work](docs/architectural-reference-review.md) for coverage of the supplied closet examples.

The canvas also supports hinged, paired, bi-fold and sliding fronts, mirrors/glass, rotating carousels, turning mirrors, pull-down rails, trouser racks, trays, baskets and ironing-board extensions. Operate them through **Doors and moving hardware** in the 3D view. [Fitting documentation](docs/cabinet-fittings.md) explains full-motion checks, saved state, load inputs and the limits of the generic models.

The [1,000-work-item improvement program](docs/improvements/README.md) tracks scoped capability delivery and acceptance evidence. The [luxury studio implementation report](docs/luxury-studio-progress.md) covers material studies, lighting, cached 3D geometry, correct cabinet occlusion, smooth camera presets, saved device views and printable presentation sheets. Run `npm run benchmark:spatial` for the synthetic CPU renderer budget; it does not measure display frame rate.

## Run locally

Requires Node.js 22.12 or newer.

```powershell
npm ci
npm run dev
```

Open http://localhost:3000. Core planning requires no account, API key, or database. Designs and drafts are stored in this browser on this device. Download JSON backups to transfer or protect your work. This repository does not implement authentication, cloud synchronization, collaboration APIs, or analytics endpoints.

Optional conversational AI uses a server-side provider key, model and assistant access token; core design generation needs none of them. See [dynamic space implementation and setup](docs/dynamic-space-implementation.md) for measured angled walls, complete-space design comparison, imported supplier catalogs, AI privacy/setup and current limits.

## Design workflow

1. Choose a reach-in, wardrobe wall, single-wall walk-in, L, U, corridor, or island layout.
2. Enter cabinet dimensions and, for walk-ins, room dimensions. Cabinet height can be lower than the room ceiling. Input units can be switched; the model stores inches.
3. Add inventory, household/season profiles, and reserve percentages. Active inventory drives allocation; profiles are demand comparisons until applied.
4. Record wall depths, ceiling notes, raised floors, baseboards, windows, obstacles, and a door. Choose whole-column window reservations or fitted storage above/below measured openings. Record sloped ceiling profiles, multiple doors, and a polygon room boundary.
5. Replace estimated hanger spacing, garment drop, shoe dimensions, bag width/height/depth, and optional folded-tie measurements with your own.
6. Add measured custom collections (including jewelry, folded stacks, luggage, and hanging items). Review capacities, shortages, room conflicts, personal reach, drawer opening space, and entered shelf load ratings. Edit wall columns, compare drawer preferences, or explore nearby column widths.
7. Customize drawer organizers using measured interiors, compartments, item envelopes, dividers, materials, and liners.
8. Save named designs and revisions locally, compare options, or print a review package. PDF export opens a printable document; use the browser's Save as PDF destination. SVG, JSON, inventory CSV, measured-collection JSON, organizer material estimates, cabinet cut-list CSV, and construction/nesting/quote JSON downloads are also available.

## Design decision evidence

Open **Capacity assumptions, allocation, and alternatives** for candidate counts, protected collection deficits, the versioned shortage objective, background refinement, and tested cabinet-depth remedies. Mark measured collections **Must fit** to protect them before optimizing other storage. Remedies show source measurements and before/after outcomes; Apply and guarded Undo preserve the recorded room survey.

**Generate complete design options** compares room families from your entered space and belongings without requiring supplier selection. Region is optional context in Style & preferences. Measured angled runs are under Room settings → Measured fitted walls; catalog imports are under Construction → Supplier catalog integration. Conversational proposals must pass local checks and explicit preview/apply.

Run `npm run evaluate:designs` and `npm run evaluate:designs -- --refined` to compare against the frozen 202-case baseline. CI gates regressions and checked conflicts. See [the evaluation report](docs/evaluation/README.md) for results and scope.

## Adaptive wall allocation

In **Room openings, wall preferences, and sizing assumptions → Fit assumptions → Wall allocation**, choose **Adaptive**.

The engine compares the zoned baseline with mixed-use combinations of automatic walls: at most eight role combinations for the current three-wall room model, combined with deterministic measured-collection orders and storage shares within a 64-candidate standard budget. It uses original active inventory for every candidate and spends capacity across walls only once. Explicit must-fit collections are protected first. Relative shortages aggregate within category/unit groups, with twice the weight for selected priorities; splitting a collection does not create extra voting weight. It accepts a candidate only when its weighted shortage is lower and its modeled room issues introduce no new entries. Manual column recipes and explicit wall priorities remain authoritative. Existing designs retain zoned allocation unless adaptive mode is selected.

This is deterministic bounded planning, not a global packing solver. Inspect individual category tradeoffs even when the overall score improves.

## Extended planning tools

Open **Explore all design tools** for measured collections, construction/pricing, and reach/load planning. Room settings contain ceiling profiles, additional doors, and a measured polygon boundary. Custom collection requests are additional to standard wardrobe counts; remove duplicate standard counts when replacing an estimate with measured items.

Construction options apply material and drawer-side thickness to fit, generate butt-jointed cabinet parts with applied backs/bottoms, and nest them on entered stock with kerf, trim, grain direction, and purchasing reserve. Enter supplier rates, currency, labor, and tax. Missing rates and unnested parts keep worksheets explicitly incomplete. Each imported material SKU uses its own stock dimensions. Runner assemblies can change actual drawer geometry and reserve shared hardware stock. Bounded tolerance inputs affect allocation, packing, compatibility and nesting. Optional budget checks and named review records support coordination; detailed joinery, fixings, finishing, logistics and installation approval remain external scope. See [manufacturing intelligence](docs/manufacturing-intelligence.md) for coverage and limits.

Personal reach and drawer opening/service rectangles are opt-in. Shelf loads use entered supplier ratings, their reference, and optional measured item weights; no deflection, anchoring, or building-code certification is inferred. Measured wall segments support angled and interior fitted runs. Polygon boundaries exclude outside cabinetry; segment-mode circulation reports conservative entry-to-storage routing, with unresolved entry/clearance cases explicit.

## Fit model

- Rods require cabinet depth and clear height; measured garments that cannot hang stay outstanding.
- Shoes use whole-pair widths, measured lengths, and vertical openings.
- Bags use measured width, height including handles, and depth including clearance. Shelves grow to the required bag depth when the cabinet allows it.
- Shelf supports divide clear bays. Whole items cannot be counted across a divider. Supports appear in elevations and 3D.
- Folded storage is an approximate usable-volume comparison with reference drawers. Open shelves are not silently credited as folded drawer capacity.
- Ties count when measured tie trays are enabled. Measured jewelry collections replace the legacy yes/no tray request. Custom shelf, drawer, and hanging collections use actual envelopes, requested layers, optional horizontal rotation, and dedicated capacity; they never receive capacity from unrelated standard components.
- Unsupported or corrected inputs, shortages, survey status, and package omissions remain visible in review/export.

See [the audit and model boundaries](docs/repository-audit.md) before treating drawings as fabrication information.

## Validation

```powershell
npm test
npm run lint
npm run type-check
npm run build
npx playwright install chromium firefox webkit
npm run test:browser
npm run test:production
npm run test:visual
npm run benchmark
npm run benchmark:organizers
npm run check:bundle
npm audit
```

Run production browser tests and bundle checks after a build. Run development browser tests and production builds sequentially because they share `.next`. On Windows systems where full Chromium cannot launch because of a side-by-side runtime configuration error, functional and production tests support Playwright's installed headless shell:

```powershell
$env:PLAYWRIGHT_USE_HEADLESS_SHELL='1'
npm run test:browser
```

Visual baselines use full Chromium by default; the same explicit fallback is available for visual checks. Review renderer differences before updating snapshots. See [release checks](docs/release-checklist.md).

## Repository map

- `src/engine`: deterministic allocation and printable document generation.
- `src/lib`: dimensions, physical-fit assumptions, inventory budgets, geometry, imports, persistence, recovery, alternatives, and organizer operations.
- `src/renderer`: elevations, floor plans, spatial views, and storage/item symbols.
- `src/components/configurator`: workflow, canvas editing, settings, comparison, library, and export interfaces.
- `src/types/closet.ts`: shared configuration and layout schema.
- `src/__tests__`: model and regression tests.
- `tests/browser`: interaction, accessibility, recovery, production, cross-browser, and visual tests.

The app uses Next.js App Router, React, TypeScript, Tailwind CSS 3, Framer Motion, and SVG. Print output is generated locally; there is no external AI service in the design engine.
