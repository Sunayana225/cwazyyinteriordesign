# Dynamic space implementation

The working objective is continuous adaptation: changing measured geometry, belongings, cabinet settings, or supplier board thickness regenerates the design and its evidence. It is not a claim of universal optimization or construction approval.

Fit tools → Design the whole space for my belongings compares complete room families from the existing space and counts, without supplier setup. It ranks up to three checked candidates by required-item deficit, weighted shortage, then storage-section count. Manual columns and positioned segments preserve their current family. Apply and guarded undo retain room measurements and inventory. Region is optional context in preferences; it is not treated as a supplier, a code jurisdiction determination, or evidence of product availability.

## Measured fitted walls

Room settings → Measured fitted walls replaces preset runs with 1–5 directed segments. Existing wall IDs are stable slots so window, ceiling, manual column and elevation references remain attached. Local width runs from start to end; positive cabinet depth has direction (-dy, +dx) in room coordinates (x right, y toward the front); a left-to-right segment faces toward the front. Coordinates are inches. Segments may be diagonal, interior, disconnected, or part of a concave perimeter. They need not represent the whole room boundary.

Allocation transforms the measured outline to the wall frame and excludes outside intervals before spending inventory. Adjacent cabinet overlaps reserve conservative projected intervals. Rotated rectangles use separating axes for actual collision checks. Floor plans, 3D panels, windows, ceiling profiles and drawer operating envelopes follow the same placement. Elevations and fabrication retain local dimensions. JSON persistence, room shells and survey invalidation retain segment measurements.

Circulation uses conservative square cells for a circular personal-clearance envelope. Accepted cells clear the complete room boundary, cabinetry and obstacles; four-neighbor routing prevents corner cutting. Results distinguish demonstrated, not demonstrated, and no measured entry. Resolution is reported; failure can be a discretization false negative. Doors remain on bounding-room edges, and door checks against angled cabinets use conservative axis-aligned envelopes. A demonstrated route is a static geometric estimate, not accessibility or egress certification. Manual corner reservations can overexclude space. Islands are not generated in measured-segment mode. Five fitted runs is the current bounded limit.

## Supplier integration

Construction → Supplier catalog integration accepts a versioned JSON selection. Download the schema at `/supplier-catalog.schema.json`. Required evidence: supplier, revision, HTTPS source, currency, validity date, unique SKUs, board dimensions, per-sheet prices and stock. Imported evidence is not independently authenticated. No invented production catalog is included.

Preview regenerates actual material thicknesses and shows required-fit and weighted-shortage changes. Apply persists both catalog selections and construction settings. Quote export aggregates demand by SKU, including shared backing/drawer SKUs, and checks expiration, stock, zero prices and nesting failures. Changing currency clears old nonboard hardware/labor rates. Each selected material now uses its own stock dimensions. Product-specific runner assemblies, bounded tolerance checks, budget comparison, public HTTPS feed loading and named review records are described in [manufacturing-intelligence.md](manufacturing-intelligence.md). Purchasing, delivery, authenticated vendor APIs and installation approval still need external services/evidence.

## Conversational AI

Fit tools → Conversational design assistant shows current computed shortages locally. Optional OpenAI Responses integration uses structured output with an explicit action vocabulary. Configure server-only `OPENAI_API_KEY`, `OPENAI_DESIGN_MODEL` and a `DESIGN_ASSISTANT_TOKEN` of at least 16 characters. Choose a model supporting Responses structured outputs. The token is entered in the panel and retained only in component memory. No provider call happens without user submission and opt-in.

The summary includes room geometry, inventory counts, capacity, checked conflicts, hardware/tolerance checks, entered quote totals, priorities and supplier name/revision/date; it excludes customer identity and the full catalog price list. Conversation history is bounded. Provider calls use `store:false`, a timeout, output limits, same-origin validation, token authentication and six requests/minute per server process. Public multi-instance deployments require an authenticated gateway and shared rate/spend limits. No key is exposed in browser bundles. No live model call was made during implementation; provider transport is mocked in tests.

AI text is advisory. Actions can change existing wall depths/priorities, personal clearance target, window strategy, search budget and explicit category inventory counts. Local regeneration rejects new checked conflicts and increased required-collection shortages. Room survey measurements and manual recipes remain protected. Explicit inventory-count proposals require a known category, whole count, local preview and user apply; footwear units must be clarified when ambiguous. Users inspect before/after objectives, apply and undo. Input changes and cancellation invalidate pending replies and previews. Hardware selection remains deterministic product-rule matching; live model quality and learned preferences are not established.

## Architecture and engineering references

Sources were consulted on 2026-10-24. Publisher listings establish scope, not access to paid design tables.

- [Metric Handbook: Planning and Design Data, 7th ed., Pamela Buxton, Routledge](https://www.routledge.com/Metric-Handbook-Planning-and-Design-Data/Buxton/p/book/9780367511364): dimensional planning reference identified through its publisher; full text was not available. No numerical compliance thresholds were copied from an unread table.
- [Architectural Graphic Standards, 12th ed., Wiley](https://www.wiley.com/en-us/shop/general-introductory-architecture/architectural-graphic-standards-12th-edition-p-9781119648789): reference for drawing/detail coordination; publisher scope only, not a basis for structural certification.
- [USDA Forest Products Laboratory, Wood Handbook, revised 2021, FPL-GTR-282](https://research.fs.usda.gov/fpl/wood-handbook): the official chapter guide distinguishes mechanical properties, fastenings, structural analysis and composite panels. These must not be collapsed into a universal shelf or anchor rating.
- [Bergman, Chapter 13: Drying and control of moisture content and dimensional changes](https://research.fs.usda.gov/treesearch/62261): the official abstract explains moisture equilibrium and dimensional changes in service. Site movement allowances require material/product and environmental evidence; no universal allowance is inferred.
- [American Wood Council, 2024 NDS](https://awc.org/resources/2024-nds/): wood-construction design reference. Its existence does not establish a specific cabinet, connection, substrate, seismic anchoring or jurisdictional compliance.
- [OpenAI structured outputs](https://developers.openai.com/api/docs/guides/structured-outputs): schema-constrained Responses transport. Schema validity does not establish factual accuracy; local verification remains necessary.

Remaining engineering work includes substrate/anchor selection, product-specific connection and shelf calculations, moisture/site tolerance inputs, jurisdictional review, installation and production approval. These need verified product and project data, not guessed textbook constants.

## Initial dynamic-space phase validation record

For the later manufacturing phase, see [manufacturing-intelligence.md](manufacturing-intelligence.md).

- 557 unit tests across 74 files; lint, TypeScript and production build passed.
- Rotation invariance exercises 72 orientations; separate cases cover frame inversion, separating axes, corner reservations, containment, survey/shell persistence, and irregular-entry routing.
- 44 production browser checks passed, including five new dynamic-space workflows. Five focused WebKit checks also passed; this is not a full cross-browser matrix.
- Six visual checks passed without updating baselines during this implementation.
- Both standard and refined 202-case frozen evaluations: 108 improvements, 94 unchanged, zero regressions, zero checked conflicts, permutation stable. These are synthetic fixtures, not expert holdout approval.
- Both existing performance benchmarks passed. Final configurator manifest bundle: 154,896 gzip bytes against the unchanged 155,721-byte budget. This measures referenced chunks, not a cold-network trace.
- Dependency audit: zero vulnerabilities. Provider transport was mocked; no live AI quality, live supplier availability, structural performance or regulatory compliance was established.
