# Intelligence assessment and implementation plan

Assessment date: 24 October 2026. Status: implementation in progress. See [evaluation/README.md](evaluation/README.md) for implemented benchmarks, decision fixes, independent checks, background refinement, tested remedies, and measured results. The milestones below describe the full target; they are not all complete.

Follow-on implementation: [dynamic-space-implementation.md](dynamic-space-implementation.md) records positioned wall segments, conservative circulation routing, imported supplier catalogs, and optional conversational AI with locally checked, reversible proposals. The next [manufacturing implementation](manufacturing-intelligence.md) adds runner assemblies, tolerance intervals, independent final checks, public feeds, per-material stock, budget comparison and recorded review. Authenticated vendor adapters, manufacturer-specific drilling/joints/anchoring, full articulated motion, structural/regulatory approval, learned preferences and real-project expert holdouts remain open.

## Assessment

The current application is a capable deterministic closet planner with substantial geometric, inventory, editing, export, and persistence coverage. There is no evidence that it is the most intelligent closet-design system available or theoretically possible. The existing test record establishes useful correctness and workflow coverage; it does not establish design optimality, professional preference, manufacturing accuracy, or superiority over other products.

Define the ambition as **the most useful, verifiably feasible closet designer for the supported users and project classes**. Compare it against a published baseline and independently reviewed designs. Keep feasibility, usability, cost completeness, and aesthetic preference visible as separate outcomes.

This assessment inspected the engine, column selection, adaptive allocation, capacity objective, custom packing, local alternatives, geometry/access checks, workspace review, and benchmark approach. Existing test totals in `repository-audit.md` are historical verification evidence, not newly rerun tests for this planning-only assessment. Two focused diagnostic programs were run against the source at assessment time. The order/grouping findings below are historical baseline findings and now have regression coverage; see the implementation report for current behavior.

## Baseline decision-making limits (historical assessment)

| Finding | Source | Consequence | Priority |
| --- | --- | --- | --- |
| Adaptive mode tests at most eight role combinations, retaining sequential wall allocation. | `src/engine/ClosetLayoutEngine.ts`, `calculateLayout`, `buildAllWalls`, `buildWallForDemand` | Better arrangements outside those combinations can be missed. This is a heuristic incumbent, not an optimality proof. | P0 |
| Custom collections allocate in list order; a mixed wall grants them at most half its width. | Engine `customRemaining`, `customBudget`; `src/lib/customStorage.ts` | Input order and a fixed partition can determine which belongings fit, independently of the user's intended priorities. | P0 |
| The objective averages relative shortage per capacity row, with a fixed priority multiplier of two. | `src/lib/capacityScore.ts` | Collection grouping changes the score; frequency, effort, budget, movement, robustness, and fabrication complexity are absent from the objective. | P0 |
| Capacity, generation, and validation reuse several formulas and assumptions. | Engine, `design.ts`, `planning.ts`, `roomGeometry.ts` | Agreement between modules does not necessarily provide independent evidence of physical correctness. | P0 |
| Alternative feasibility is grouped by human-readable messages; adaptive candidates may retain baseline conflicts. | Engine `issueKeys`; `roomGeometry.ts`, `alternativeIssues` | “No new conflicts” does not mean “feasible.” Text changes and component indices are fragile constraint identities. | P0 |
| Width exploration moves one adjacent boundary by 2, 4, or 8 inches; default 24 evaluations and 250 ms. | `src/lib/widthAlternatives.ts` | Multi-step improvements and layouts with reservations/manual recipes are outside this search. | P1 |
| Custom width selection samples 65 widths; packing uses uniform orientations and explicit stacks. | `src/lib/customStorage.ts` | Packing thresholds can be missed; a general mixed-object arrangement is not solved. | P1 |
| Geometry follows fixed wall families; circulation uses bounding-room dimensions. | `planning.ts`, `roomGeometry.ts`, `roomOutline.ts` | A polygon mask does not establish diagonal-wall fitting, connected circulation, or every local pinch point. | P1 |
| Drawer motion uses rectangles; personal reach uses heights; loads use entered ratings. | `src/lib/accessPlanning.ts` | Full hardware motion, horizontal reach/obstruction, effort, deflection, and anchoring remain unverified. | P1 |
| Cost and fabrication are explicit but simplified worksheets. | `src/lib/fabrication.ts` | Supplier compatibility, joinery, installation uncertainty, and production approval are not established. | P1 |
| No evidence-based conversational reasoning or feedback evaluation loop. | Current engine and workflow architecture | The system cannot yet resolve an ambiguous brief or learn whether suggestions worked in practice. | P2 |

## Reproduced diagnostic evidence

### Collection order affects the design

Fixture: 48 × 96 × 24 inch reach-in; no standard wardrobe/shoe demand; shelf collections with one layer and no rotation:

- Large: 100 items, each 20 × 18 × 20 inches.
- Small: one item, 8 × 8 × 2 inches.

| Collection order | Large provided | Small provided | Current shortage score (lower is better) |
| --- | ---: | ---: | ---: |
| Large, Small | 8 | 0 | 0.96 |
| Small, Large | 4 | 3 | 0.48 |

Only array order changed. Capacity can exceed requested quantity, so the second layout provides three small slots for one requested item. These are two different tradeoffs; the planner should compare them using declared user priorities, rather than accidentally choosing through input order. The existing score itself prefers the second result.

### Grouping affects the score without changing demand

Feed `shortfallScore` a completely unmet 100-item collection and a fulfilled two-item collection, both in the same priority category: score **0.5**. Represent that fulfilled collection as two fulfilled one-item collections: score **0.3333333333**. Physical demand and fulfilled items are unchanged.

This is a representation sensitivity, not evidence that raw item counts should replace all category weights. One suitcase and one shirt should not automatically have identical importance. Define a stable demand/priority policy and test it explicitly.

## Target architecture

`Measurements + brief + inventory + user priorities + verified catalog`

→ **versioned project model with uncertainty and stable IDs**

→ **typed constraint compiler**

→ **fast heuristic incumbent + bounded optimization search**

→ **independent geometric/capacity/catalog validator**

→ **diverse feasible alternatives with objective breakdowns**

→ **drawings, editable design, construction/cost evidence, and reversible proposals**

A conversational assistant can read this model, ask consequential questions, and call these tools. Geometry, capacities, prices, and feasibility claims must come from the tools and recorded evidence. Each accepted result records input revision, catalog version, objective policy, engine version, search termination, and validation results.

## Ordered delivery plan

### Milestone 1 — establish what “better” means (P0)

1. Preserve the present engine as the named baseline.
2. Add `src/evaluation/` with versioned project fixtures, expected constraints, independent result checks, and machine-readable reports. Start with the two diagnostics above and 30 adversarial cases; expand to at least 200 representative cases before replacing the default planner.
3. Cover single/multiple users, mixed standard/custom inventory, permutations, equivalent collection splits, manual locks, infeasible demands, low/sloped roofs, irregular rooms, multiple doors, shallow cabinets, uncertainty, missing prices, and all current layout families.
4. Separate software regressions from design-quality evaluation. Build a held-out set reviewed by closet designers/installers; obtain physical measurements and actual-fit outcomes with permission. Define a separate, controlled competitor comparison before making market claims.
5. Publish objectives and policy versions: required vs optional demand, daily vs seasonal use, explicit must-fit collections, user-specific access, budget, material waste, and visual preferences. Preserve heterogeneous units; normalize within stable semantic groups rather than averaging an arbitrary number of UI rows.

**Acceptance:** exact reruns are deterministic; pure reordering preserves the same ranked solutions unless the user explicitly supplies ordering priority; equivalent splits preserve aggregate utility; unsupported assumptions remain explicit; evaluation reports identify every baseline comparison. “No fit found” is distinct from proven infeasibility.

Suggested first files: `src/evaluation/schema.ts`, `fixtures/`, `qualityMetrics.ts`, `independentChecks.ts`, `scripts/evaluate-designs.ts`; regression tests for grouping and order.

### Milestone 2 — make constraints explicit and independently checkable (P0)

1. Introduce typed constraints with stable IDs, affected entities, severity, evidence/source, tolerance, and user explanation. Distinguish required rules, preferences, unknown data, and informational estimates.
2. Return statuses such as validated-feasible, candidate-with-conflicts, unsupported, and insufficient-input. Search failure does not imply impossibility. Existing conflicted layouts can remain editable without receiving a feasible badge.
3. Extract immutable generation requests and results from the mutable engine. Replace conflict-message comparison with structured constraint results. Track which original inputs were corrected or omitted; invalid physical constraints must block reliance on a candidate.
4. Build a final-result checker that evaluates actual geometry, quantities, motion, and catalog compatibility. Use independent algorithms or small exact oracles where practical; do not simply call generation formulas and declare agreement.
5. Maintain separate internal precision and display rounding. For integer solvers, define the scale and conservative rounding policy; preserve source measurements and uncertainty. Never infer manufacturing tolerances from numeric precision.

**Acceptance:** every advertised hard rule has an independent check and boundary fixtures; stale validation cannot be attached to changed geometry; no candidate with a known hard violation is presented as feasible; all legacy project migrations preserve a downloadable original.

Suggested modules: `src/domain/project.ts`, `src/constraints/`, `src/validation/`, `src/migrations/`. Add adapters around existing code before replacing it.

### Milestone 3 — build a stronger optimization engine (P0/P1)

1. Use the current heuristic as a fast incumbent and offline fallback.
2. Search wall assignment, column types/counts/widths, vertical bands, storage methods, supports, and item allocation jointly. Remove the fixed custom/standard half-wall split as an optimization policy. Keep explicit manual locks authoritative; offer unlock suggestions separately.
3. Benchmark beam search/local improvement against a CP-SAT or mixed-integer prototype on the same discretized problem. Select the backend from measured solution quality, deployment compatibility, license, memory, latency, and maintainability. Do not assume a browser JavaScript binding or ship a large solver in the initial bundle.
4. Use a staged objective: satisfy hard constraints, reduce must-fit deficits, improve weighted everyday access and overall coverage, then evaluate cost/waste, simplicity, and user style. Include optional visual objectives such as aligned fronts, balanced proportions, repeated module sizes, finish consistency, and user-selected focal/display areas; assess these with designer/user review instead of claiming a universal aesthetic formula. Expose tradeoffs and return distinct alternatives such as capacity, access, and cost-oriented options. Compare only prices with declared completeness.
5. Run search outside the main UI thread with progress, cancellation, revision guards, and reproducible seeds/budgets. Local worker and optional service implementations share a versioned request/result protocol. A remote service requires a separate deployment/privacy decision.
6. Diagnose unsuccessful searches: provide conflict explanations or small conflicting rule sets when supported, then evaluate specific remedies such as changing a module, unlocking a selected column, reducing optional demand, or recording another measurement. Preview the effect and tradeoff of each remedy; never silently relax a hard requirement.
7. Expose feasible/optimal/unknown/infeasible statuses and bounds when the backend supports them. “Optimal” applies only to the encoded model and resolution; it never proves the best physical design imaginable.

**Acceptance:** no known hard-constraint regressions across the benchmark; exact agreement with exhaustive enumeration on small models; the improved search preserves its baseline incumbent and explains every objective tradeoff. Proposed quality target: at least 20% median reduction in avoidable weighted deficit on nonzero-deficit improvement cases, with no reduction in protected must-fit coverage. Calibrate that target after the baseline report; it is not an achieved result. Proposed interaction targets: first candidate within 2 seconds and refinement within a cancellable 10-second budget on a declared reference device; tune from measured p95 results.

CP-SAT is a candidate because it supports integer constraints and explicit solution statuses, not because its use alone establishes superiority. Source: [Google OR-Tools CP-SAT documentation](https://developers.google.com/optimization/cp/cp_solver/).

### Milestone 4 — generalize physical geometry and access (P1)

1. Replace fixed wall-ID transforms with positioned wall segments and local coordinates. Model diagonal walls, interior partitions, niches, thicknesses, openings, cabinet placement, ceiling surfaces, and floor levels in one spatial model.
2. Compute connected circulation and local clearance within the actual polygon, including obstacles and open hardware; report routes that are disconnected or narrower than the selected target.
3. Introduce supplier-specific hinges, slides, pull-outs, doors, and travel/swept volumes. Keep solid collision and a person's operating/service space as distinct constraints. Model operating states explicitly; not every drawer must be simultaneously open.
4. Extend personal reach to horizontal depth, obstruction, operating height, access frequency, and user-specific needs. Accessibility compliance requires a selected jurisdiction and verified rule source; personal targets remain separate.
5. Carry measurement intervals into robust-fit checks. Report nominal fit, fit across a declared tolerance range, and unresolved measurements. Do not invent statistical confidence without a justified error model.

**Acceptance:** plans, spatial views, validators, capacities, and exports consume the same positioned geometry; diagonal/concave/disconnected-route and hardware-state fixtures pass independent checks; a nominally fitting but tolerance-sensitive cabinet triggers a targeted measurement request.

### Milestone 5 — ground construction and procurement in real products (P1)

1. Add a versioned catalog: manufacturer, SKU, dimensions, compatible construction, usable interiors, operating clearance, load/span conditions, evidence URL/document revision, unit price/currency/date, availability and lead time when supplied.
2. Generate assembly-aware parts, joint details, edging, backs, fillers, scribes, service cutouts, fasteners, supplier-selected hardware, and installation allowances. Link every part and quoted item to the relevant assembly.
3. Replace generic quantities with catalog-backed compatibility and bills of materials. Include price completeness, waste, taxes, finishing, labor, and logistics as separate entered/verified costs. Stale or missing values stay visible.
4. Independently reconcile geometry, cut parts, nesting, BOM, and quote quantities. Require manufacturer/engineer review where engineering is not verified. An entered shelf rating is not an inferred anchoring design.
5. Add CAD/BIM interoperability after the spatial model stabilizes. Select an IFC exchange scope and supported entities; use round-trip fixtures rather than promising full IFC compliance. [buildingSMART's IFC introduction](https://standards.buildingsmart.org/IFC/RELEASE/IFC4_3/HTML/content/introduction.htm) defines the exchange standard; it does not certify our implementation.

**Acceptance:** every quoted selected product resolves to catalog evidence; every manufactured part maps to an assembly; unsupported hardware/material combinations are rejected; missing cost or engineering evidence prevents a complete/verified claim. Pilot projects must be reviewed against shop drawings and installed outcomes.

### Milestone 6 — add a grounded design assistant (P2, after Milestones 1–3)

1. Interpret text, sketches, room photographs and inventory lists into proposed structured inputs with provenance. Confirm scale, dimensions, occluded geometry and ambiguity before relying on inferred measurements.
2. Ask questions by consequence: simulate whether the missing answer changes feasibility, access, or the leading alternatives. Prioritize those questions over a long generic questionnaire.
3. Provide validated tools to inspect a project, propose a patch, evaluate constraints, search alternatives, compare tradeoffs, explain a result, and prepare exports. Tool calls run against the captured project revision; changes are previewable and reversible.
4. Retrieve source-backed catalog and design knowledge with revision references. The assistant must identify missing data and unsupported requests. It cannot invent a measurement, price, supplier approval, code requirement, or solver proof.
5. Evaluate task completion, unsupported claims, unsafe geometry proposals, ambiguous briefs, stale revisions, malicious instructions in imported documents, and correction/undo behavior. Keep a non-conversational workflow available.

**Acceptance:** every numerical design claim resolves to model/tool evidence or is explicitly identified as an assumption; edits pass the same validator as manual changes; user corrections persist; adversarial and ambiguous-brief evaluations pass before enabling automatic edits. Select a model/provider through these evaluations and cost/privacy constraints, rather than assuming a larger model fixes geometry.

### Milestone 7 — learn from outcomes and support real projects (P2)

1. Capture accepted/rejected alternatives, reasons, actual-fit feedback and post-installation measurements with explicit consent. Support local feedback first; do not silently upload a private room or wardrobe.
2. Learn preference ranking separately from hard constraints. Test new ranking policies on held-out projects and show their objective breakdowns; never silently relax feasibility or locked requirements.
3. Add authenticated collaboration only with a defined service, roles, revision/conflict policy, backups, recovery and retention. Cloud storage is a delivery capability, not proof of design intelligence.
4. Establish release scorecards, incident reproduction, rollback, engine/catalog version tracking, and periodic professional review.

**Acceptance:** improvement is demonstrated on unseen projects without safety or data-loss regressions; changes remain explainable, reversible, and versioned; backup restoration and concurrent-edit behavior are tested.

## Immediate implementation backlog

| Order | Concrete work | Done when |
| --- | --- | --- |
| 1 | Freeze baseline and add the order/grouping fixtures. | Reproducible JSON evaluation output records the current behavior. |
| 2 | Define stable objectives and explicit must-fit/priority inputs. | Grouping/permutation tests pass without disguising changed user intent. |
| 3 | Add typed constraint results and final-result validation. | Feasible/conflicted/unknown states are consistent in UI, alternatives and exports. |
| 4 | Prototype stronger allocation against small exact oracles. | Quality, latency and failure results identify which search backend merits integration. |
| 5 | Integrate cancellable search and distinct alternatives behind a feature flag. | Incumbent preservation, manual locks, stale-result handling and rollout gates pass. |
| 6 | Extend positioned geometry, hardware catalogs and tolerance analysis. | Physical model gates pass before assistant-generated geometry is trusted. |

Do not start by adding a chat box or inflating an “intelligence score.” The first release should establish measurable decision quality and trustworthy feasibility. Dates and staffing estimates should follow the evaluation/solver spike; this document does not imply that these milestones fit into a single small patch.

## Decisions needed before the relevant milestones

- Primary first-release audience and success criteria: homeowner planning, professional design, or fabrication coordination. Default assumption: homeowner/designer planning, with explicit professional verification boundaries.
- A representative set of real measured projects and access to designer/installer review for the independent holdout set.
- Initial supplier region/catalog and currency for verified procurement support.
- Browser-only vs optional service deployment, privacy requirements, and model/provider budget for remote optimization or assistant features.

These decisions do not block the first baseline, objective, and constraint work. This assessment predates implementation; the linked implementation reports at the top identify current behavior and remaining limits.
