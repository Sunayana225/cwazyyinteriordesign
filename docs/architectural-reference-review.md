# Architectural drawing and free design implementation

Reviewed 24 October 2026. The thirteen supplied images are composition and drawing references; their labels and dimensions are not verified construction requirements. No instructions embedded in those images are treated as user instructions.

The two subsequently supplied PDFs were also reviewed: a 9-page catalog and an 82-page atlas containing 80 named concepts. See the [complete concept index](supplied-pdf-reference-index.md). Eight editable starting compositions now cover mixed storage, drawer walls, shoe walls, double hanging, long hanging, split wardrobes, overhead storage and asymmetric storage. Their elements can all be moved, resized and relabelled. The fit review remains authoritative for a particular room.

## Implemented

- Native measured canvas with separately movable, resizable and labelled drawers and compartments; arbitrary stacking, hanging in the middle and drawers at either side; no required column template.
- Seven element types: long hanging, short hanging, double hanging, drawers, shelves, shoe shelves and open compartments. Individual drawers keep their organizer identities when reordered.
- Pointer placement, drag/drop palette, keyboard positioning, quarter-inch snapping, position/size locks, duplication, splitting, undo/redo and cancel without changing the design.
- Rough rectangles and straight dividers convert into editable compartments. This is deterministic vector sketch interpretation, not automatic interpretation of uploaded photographs.
- Reviewed application with real capacity and geometry checks; saved free designs remain explicit user intent when room dimensions change. Invalid designs are flagged rather than silently replaced.
- Editable JSON import/export and grouped, escaped SVG output.
- Three spatial display styles: material, architectural ink and blueprint ink. Technical views retain the same model geometry, visible-surface ordering and interactive drawer targets.
- Downloadable self-contained drawing set: room plan, complete axonometric model and a numbered, dimensioned elevation for every generated storage unit. A3 landscape print layout, drawing identifiers, revision field, units and model notes. Fit-to-sheet output uses written dimensions, not a claimed fixed physical scale.

## Reference image coverage

| Images | Design language | Current coverage / remaining work |
|---|---|---|
| 1, 7, 11 | Boutique perspective, vanity, seating, detailed contents | Multiwall geometry, islands and axonometric cabinetry supported. True perspective, shaped seating, vanity plumbing and detailed 3D contents remain separate work. |
| 2, 3, 4, 10 | Coordinated plans and elevations, dimension chains, varied bay widths | Coordinated drawing export, free bay arrangements, hinged/paired/bi-fold/sliding fronts and mirror/glass surfaces implemented as generic models. Product-specific hinge and track verification remains. |
| 5, 6 | Corner carousels, articulated ironing board, sliding trays | Rotating tiers, trays and a simplified extending ironing board now have mesh geometry, controls and conservative full-motion checks. Supplier-specific linkages, corner joinery and exact collision verification remain. |
| 8, 9 | Mixed hanging, individually positioned drawers, overhead and shoe compartments | Independent drawer/hanging/shelf arrangements supported. Shoe grid dividers, overhead hinge mechanics and joinery details require dedicated fabrication definitions. |
| 12, 13 | Zoned room, island and circulation | Existing room, island, door and aisle checks retained. Seated-user envelopes are not inferred from screenshots. |

## Primary references consulted

- [Hettich wardrobe CAD library](https://hettich.partcommunity.com/3d-cad-models/?info=hettich%2Fcabinet_interiors%2Fwardrobe_sys): manufacturer source for mechanism-specific CAD. Product geometry must be tied to its exact SKU and installation instructions before claiming fit.
- [Hettich pull-out mirror 9079937](https://shop.hettich.com/gb_EN/Further-products/Interior-Fittings/Accessories-for-bathroom-and-utility-room/Pull-out-and-turning-mirror/Pull-out-mirror-H-1155-mm,-silver/p/9079937): product page inspected; provides product dimensions, CAD and installation links. Its pull-out travel illustrates why a mirror needs a swept envelope, not simply a decorative panel.
- [Hettich wardrobe fittings catalogue](https://www.hettich.com/fileadmin/Media_Center/Catalogue/Fittings_Applications_2019_18483_HNZ_en.pdf): reference located for wardrobe rails, pull-out mirror and ironing board; older regional catalogue, not evidence of current local stock or compatibility.
- [Hettich Cargo catalogue](https://web.hettich.com/fileadmin/Company_website/HIN/Media/Cargo_Series_Master_Catalogue.pdf): reference located for pull-out shelves and runner/clamp dependencies. Specific assemblies still require technical-page verification.
- [Häfele furniture and wardrobe catalogue index](https://hafelethailand.com/en/catalogue/furniture-fittings/): reference located for wardrobe and sliding-door families; index alone does not validate any particular fitting.
- [Blum SPACE TOWER overview](https://www.blum.com/us/en/products/cabinet-applications/space-tower/overview/): page inspected for full-extension, individually accessible inner storage. This is a pantry application, not a universal wardrobe hardware specification.
- [United States National CAD Standard V7 FAQ](https://nationalcadstandard.org/ncs7/faqs.php): inspected public guidance on drawing-set organization and standard contents. The paid complete standard was not consulted; this application does not claim NCS compliance.

Manufacturer documentation informs the remaining mechanism work. None of these references provides blanket certification of the application's generated designs, and no unavailable textbook is represented as having been read.

## Validation for this delivery

615 unit tests passed across 85 files. Production build, lint, TypeScript and the unchanged configurator bundle budget passed (155,669 gzip bytes against 155,721). Fourteen distinct Chromium browser checks passed across the free canvas, existing luxury studio and tool discovery; the final pass verified the deferred tool directory and drawing-sheet centering. Visual inspection caught and corrected an inherited SVG auto-height rule that clipped elevations in the exported sheet. The repeated seven-scene CPU renderer benchmark passed its 16 ms cached projection budget; this is not a browser frame-rate measurement. Earlier concurrently executed timing exceeded the budget on the largest island scene, so performance is workload-dependent.

## Remaining engineering work

The [cabinet fitting implementation](cabinet-fittings.md) now covers generic doors, mirrors, carousels, pull-down rails, turning mirrors, trouser racks, trays, baskets and ironing-board extensions. Remaining work includes supplier-specific hinge/track assemblies, glass specifications, corner carousel product selection, exact articulated linkages and collision checks beyond conservative envelopes; shoe cubby panel fabrication; seating and vanity modules; detailed model contents; true perspective and section/detail drawing views; fixed-scale PDF/DXF authoring; and physical prototype/supplier validation. Generic motion models do not close these product-validation tasks.
