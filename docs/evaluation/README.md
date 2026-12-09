# Design-quality evaluation

The frozen `baseline-v1.json` was captured from the pre-roadmap engine before changing scoring or allocation. It contains input and geometry hashes, capacity rows, and an independently calculated category/unit deficit for 202 fixed configurations. The capture command refuses to overwrite an existing baseline.

Run:

```powershell
npm run evaluate:designs
npm run evaluate:designs -- --refined
```

Reports are written to `test-results/design-quality.json` and `test-results/design-quality-refined.json`. CI retains both reports. The command fails on changed fixture inputs, collection-order instability, a deficit regression, or a violation detected by the supported independent checks.

## Current results

Both standard and refined search: **108 cases improved, 94 unchanged, zero regressed; collection-order geometry stable; zero checked conflicts**. Among 163 cases with nonzero initial deficit, median deficit reduction is **11.8%**. This is below the roadmap's proposed 20% target. The deeper search did not improve this fixture set beyond the standard search; it must not be advertised as a demonstrated additional quality gain.

These are generated regression fixtures: five layout families, four room widths, ten scenarios, plus the two collection-order diagnostics. They include shallow cabinets, standard/custom demand, openings, roof slopes, manual recipes, obstacles, and polygon boundaries. They are **not** an expert-reviewed or installed-project holdout set and do not establish competitive superiority.

The evaluation metric independently aggregates unmet demand within category/unit groups and caps credited supply per collection. It does not call the production scoring function. It weights those semantic groups equally for baseline comparison. The production objective protects explicit must-fit collections first and doubles user-selected priority group weights; these are declared product policies, not inferred human preferences.

## Implemented decision changes

- The production objective is versioned as `semantic-groups-v2`. Equivalent collection splits cannot add row-based voting weight. Oversupply cannot offset a different collection's shortage.
- Collection input order is not an implicit priority. Small collection sets enumerate deterministic permutations; larger sets use deterministic demand/size/required policies. Search compares storage shares as well as adaptive wall roles while retaining manual rules.
- Standard search evaluates up to 64 candidates. Background refinement evaluates up to 192 and preserves the standard incumbent before testing capacity-threshold widths. Termination and candidate counts are visible; neither search claims global optimality.
- Capacity-threshold widths account for each support-bay regime and drawer interiors. An exhaustive eighth-inch oracle checks 48 small shelf/drawer models. A locally smaller column is not automatically accepted as a better whole layout.
- The independent checker validates supported component envelopes, cabinet intersections, measured roofs/windows, obstacle/door intersections, measured-item capacity, duplicated drawers, and required collections. It does not simply trust reported measured-item capacity. It is not a structural, regulatory, or arbitrary-hardware validator.
- Background refinement and tested cabinet-depth remedies run in a Web Worker. Results are revision-bound. Cancellation and changed-input tests deliberately deliver late replies and verify that they cannot overwrite the design.
- A depth remedy identifies its measured item, before/after dimensions, objective change, and checked conflicts. Applying is explicit; guarded Undo preserves subsequent planning changes. It never changes the room survey or inventory to make a design appear to fit.
- Decision evidence and required-item status persist through the relevant configuration and print paths. Detailed evidence and retained-organizer tools are deferred to protect the existing initial-JavaScript budget.

## Remaining evidence and implementation work

The [intelligence roadmap](../intelligence-roadmap.md) remains the larger program. In particular, these changes do not complete arbitrary positioned walls, polygon route solving, full hardware motion, manufacturing/catalog verification, measurement-uncertainty optimization, conversational/multimodal interpretation, authenticated collaboration, or consent-based outcome learning. Real measured projects, independent designer/installer review, and verified supplier data are still needed to establish professional design quality.

The typed constraint layer supplements existing geometry guards. Some legacy guards still supply message-based diagnostics; replacing that entire layer and providing exact infeasibility proofs remains unfinished. The small packing oracle proves only its encoded discrete cases, not a globally optimal closet.
