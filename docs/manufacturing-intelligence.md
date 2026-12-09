# Hardware, tolerances, cost and review implementation

Implemented 24 October 2026. Core design generation still needs only space and inventory inputs. Product rules and manufacturing assumptions are optional additions; missing evidence stays visible.

## Drawer runner assemblies

Open Construction → Hardware compatibility and tolerance analysis. Import JSON conforming to `/hardware-catalog.schema.json`.

The catalog records supplier, source, revision, validity date, currency, runner pairs, required component SKUs, prices and stock. Each runner defines nominal length, actual drawer-box length, allowed length error, required cabinet depth, permitted cabinet-opening minus **inner drawer width** range, side-thickness range, opening-width range, minimum drawer height, travel and gross load rating. All dimensions are inches and loads are kg. Prices are per pair/component, not per individual runner side.

The engine selects the longest compatible stocked runner, then lower pair price and stable SKU as tie breakers. An explicit selected SKU remains authoritative. It reserves runner and shared accessory stock only when committing actual drawers; probes and repeated candidate generation do not spend the same stock twice. Unbuildable drawers are omitted with visible warnings and lost capacity, not counted as fitted storage.

Automatic wide drawer banks split into compatible cabinet bays before capacity and fabrication are calculated, including island banks. Explicit manual column recipes are preserved and can remain incompatible until the user edits them. Splitting is bounded to 64 bays; this is a feasible heuristic, not proof of globally minimal hardware or material cost.

Actual box width follows the selected product equation: clear cabinet opening minus the midpoint of the allowed inner-width deduction, plus two nominal drawer-side thicknesses. The midpoint maximizes symmetric tolerance headroom; it is not a statistical assumption. Depth, organizer space, motion envelopes, nominal cut parts and quote quantities follow the resulting box. Final compatibility is checked separately from the selection helper, including required accessories and aggregate stock. Matching a SKU alone does not pass the check.

Gross load must include box, front, organizer and contents. Null remains unverified. Known measured-item contents also provide a lower-bound load check; the system does not invent board densities or box weights. Component, load, geometry and currency/price evidence are distinguished. Different hardware/material currencies are never silently converted or summed.

This model covers drawer runner dimensions and catalog assembly dependencies. It does not generate manufacturer-specific notches, drilling, front attachment, fixings, hinged cabinet-door hardware, anchoring or full articulated motion. The existing simplified butt-joint/applied-back construction model remains explicit. Product installation drawings and site verification are still required.

## Bounded tolerance model

The six entered assumptions are survey error, finished-part dimensional cutting error, mating-panel thickness error, installation gap, movement allowance and measured-item dimensional error. Zero preserves nominal behavior; no values are inferred from region or a textbook.

- Site, installation, movement and cutting values combine into a boundary allowance. Cabinet spans stand off free-span boundaries; depth and top/floor envelopes reduce before allocating inventory. Positioned cabinetry retains its original survey plane for window/profile drawings.
- Expanded depth checks against polygon room outlines and enlarged obstacle envelopes protect irregular boundaries. Independent final checks measure boundary, obstacle, window and conservative door-envelope clearance. Sloped-roof clearance also bounds profile-position error using the largest profile slope.
- Runner inner-width deduction is tested across `±(2 × cut error + 4 × thickness error)`, reflecting independently adverse cabinet and drawer dimensions. Side thickness, opening width, box length, cabinet depth, height and travel are checked against the entered product limits.
- Measured collection envelopes enlarge by `item error + cut error + 2 × thickness error` per dimension before packing. This is deliberately conservative for repeated items. Drawer organizers and standard folded/tie estimates also use reduced inner dimensions.
- Nesting reserves positive cutting variation per finished length/width while retaining nominal finished dimensions in the part list. This is additional to kerf and stock-edge trim.

Coverage is explicit: standard hanging, footwear and bag **reference-size** capacities remain nominal under cutting/material uncertainty. Their tolerance status is `partially-checked`; measuring those belongings as collections enables the conservative packing path. Personal reach, shelf/rod loading, wood moisture movement, substrate/anchor strength and regulatory tolerances are not inferred. Worst-case bounded errors are not a probability model or a guarantee of global optimum.

## Per-material stock and budget checks

Carcass, backing and drawer boards may use different stock dimensions. Nesting, diagrams, sheet quantities, quote evidence and print schedules use each selected SKU's dimensions; unlinked materials retain the entered fallback sheet size. Shared SKUs aggregate purchasing demand before stock checks.

Both material and hardware catalogs can load from public HTTPS JSON feeds that allow browser cross-origin access. Retrieval omits credentials, rejects redirects, enforces a 200 KB response cap and a 20-second timeout, and records transport URL/time separately from declared supplier source/revision. Loading only fills the draft. Cancellation and manual draft edits invalidate queued results; preview/apply remains explicit. There is no privileged server fetch proxy, automatic purchasing, authenticated vendor adapter or promise that a particular vendor exposes this schema.

An optional budget ceiling has an explicit currency. Complete-space comparison rejects an entered, fully priced estimate above that ceiling. Missing prices, incomplete nesting, unapplied geometry or a different currency produce `budget-not-established`, never an invented market price or exchange rate. Estimates cover the entered worksheet scope; omitted transport, anchoring, finishing and installation scope do not become free.

## Conversational inventory and recorded review

The optional AI contract now includes explicit inventory-count proposals. The model must identify a known wardrobe or shoe category and a whole-item/pair count. Ambiguous footwear units require clarification. Local validation preserves the room survey and manual recipes, regenerates geometry, rejects added checked conflicts, and exposes the complete patch before apply. Undo includes planning and inventory and is invalidated by subsequent edits. Provider transport remains opt-in and server configured; mocked tests do not establish live model quality.

Grounding includes bounded conflict summaries, hardware/tolerance findings and entered quote totals/missing-price status. Request payloads exclude customer/drawing records, organizer notes and recursively stored planning-review snapshots; the locally computed design objective is preserved by that filtering.

Planning review records contain reviewer, timestamp, outcome, notes and an exact bounded snapshot of relevant inputs. They are not authentication or professional certification. Changing the room, belongings, manufacturing assumptions, catalog evidence or other captured inputs makes the record stale. A requested-changes outcome remains visible. The coordination readiness list retains unresolved geometry, survey, hardware, shelf-rating and quote issues even when a reviewer records acceptance. Print packages include the record only when construction information is selected.

## Sources and scope

- [Blum: Building a MOVENTO drawer](https://ea.blum.com/en/building-a-movento-drawer/), manufacturer guidance published 2019 and updated 2021. It distinguishes inner drawer width, nominal runner length, actual drawer length, side limits, recesses and fixing requirements. The application imports product-specific dimensions rather than applying this family's values to every runner.
- [Hettich Technical Assistant: Quadro V6](https://hta.hettich.com/en-de/runner-systems/quadro/quadro-v6), manufacturer documentation consulted 24 October 2026. It distinguishes installed-width equations, runner-specific catches, push-to-open gaps and mounting positions. These differences motivate explicit product constraints and accessory references.
- [USDA Wood Handbook](https://research.fs.usda.gov/fpl/wood-handbook) and the architecture/wood-design references in [dynamic-space-implementation.md](dynamic-space-implementation.md) remain background references. No unsupported universal movement, shelf, anchor or structural rating is introduced.

Remaining external evidence includes actual supplier catalogs/live availability, product installation approval, substrate/anchor engineering and real measured-project expert holdouts. The repository provides the import, validation, comparison and review workflow; it cannot manufacture that evidence from inventory counts.

## Validation record — 24 October 2026

- 581 unit tests across 77 files; lint, TypeScript and production build passed.
- 52 Chromium production checks, 26 WebKit checks covering the configured core/extended/intelligence workflows, and six visual checks passed. Firefox was not validated in this Windows environment.
- `npm run evaluate:manufacturing`: 168 synthetic cases across all seven room families and four cabinet depths. Zero unstable reruns, unexpected fitted-geometry findings, stock overruns or overloaded fitted drawers. Explicitly omitted incompatible banks remain visible infeasibility evidence; they are not counted as fitted hardware.
- Observed manufacturing-fixture layout latency: median 9.05 ms, p95 23.47 ms. Diagnostic CPU measurements only, not browser paint, network or a guarantee for every project.
- Both frozen 202-case design evaluations: 108 improvements, 94 unchanged, zero regressions, zero checked conflicts, permutation stable.
- Both existing performance suites passed. Configurator manifest: 154,078 gzip bytes against the unchanged 155,721-byte budget. Dependency audit: zero vulnerabilities.
- Applied hardware/tolerance output was visually inspected. Catalog-feed and AI transports use mocked fixtures in tests; no real supplier stock, live model quality, structural safety or installation approval is claimed.

CI runs the manufacturing gate and retains `test-results/manufacturing-quality.json` alongside the existing quality reports. No performance or quality baseline was relaxed for this phase.
