# Cabinet fronts and moving fittings

Implemented 24 October 2026. Open a wall's **Free design canvas**. Add a mirror or moving fitting from the hardware palette, or select an existing compartment and use **Doors, mirrors and hardware** in the inspector.

## Working components

| Component | Canvas and elevation | 3D operation |
|---|---|---|
| Single hinged front | Left/right hinge, opening, surface | Leaf rotates about the selected edge through 90 degrees |
| Paired hinged fronts | Two leaves, opening, surface | Opposed hinge pivots |
| Bi-fold front | Two folding leaves and opening | Linked leaf pivots with a tracked free edge; left/right fold |
| Two sliding leaves | Two tracks and sliding position | One leaf moves behind the other; full-width fittings/drawers are rejected behind the half-width access opening |
| Mirror / glass | Surface on an opening front or fixed open-bay panel | Mirror tint and transparent glass; no simulated room reflection |
| Pull-out turning mirror | Adjustable travel and deployment | Translates on a side runner first, then rotates the vertical mirror panel |
| Corner carousel | Adjustable tier count and rotation | Circular polygon tiers, spindle and radial dividers rotate through 360 degrees inside the bay |
| Pull-down rail | Adjustable arm length and deployment | Coupled arms, lowered/advanced rail and pull handle |
| Trouser rack | Travel and deployment | Frame and eight illustrative rails extend on runners |
| Pull-out tray | Travel and deployment | Tray, retaining rims and runners |
| Basket | Travel and deployment | Wire-front basket and runner geometry |
| Ironing board | Travel and deployment | Stowed board and extending board section; simplified extension model, not a manufacturer's folding linkage |

Moving fittings occupy an explicit open compartment, so an existing shelf or hanging recipe cannot silently intersect them. Cabinet fronts attach to a compartment and move with it. Fixed panels cannot cover usable storage. Fronts and fitting settings persist through JSON, saved designs, backup, canvas import from the generated wall, elevations, the spatial model and architectural drawing-set exports. Attached assemblies must be removed before splitting a compartment; duplicating or moving preserves their settings.

**Add Full-height door** creates an independent front layer over the selected span. It can cover stacked drawers and hanging or shelving together. This layer does not create another cabinet body, storage capacity, floor footprint or wood-case cut parts. **Show independent fronts** hides the front for editing without removing it from the saved design. Existing attached fronts cannot be doubled under a separate front. Fixed mirror panels cannot seal off usable storage.

Sliding fronts can stack on either side. Drawer targets follow the actual exposed opening. A fitting behind a spanning front opens that front and selects the clear stacking side; closing or stacking a front across a deployed fitting retracts the obstructed fitting atomically. Full-width or center-straddling pull-outs that cannot clear either half of a two-leaf sliding opening are rejected. Floor plans draw the actual leaf footprints as well as the full movement reserve, with extra sheet margin for unmeasured external travel.

The 3D **Doors and moving hardware** controls edit the saved design. Deploying an external fitting fully opens its front; closing its front retracts the fitting in one atomic update. Carousel rotation remains inside its case. Closed cabinet fronts suppress drawer hit targets in the spatial view. Camera and visibility state remain mounted during fitting edits.

The camera frame includes each assembly's full travel before it moves, so deployment does not change model scale. Contact shadows follow occupied cabinet spans instead of filling an otherwise empty wall. Turn-out mirrors translate beyond the case before rotating, and insufficient travel is rejected.

Fitting geometry uses the engine's validated usable depth, including rear installation allowances, while fronts remain at the outer cabinet face. Carousel radius and elevation symbols follow this usable space. Lift housings and arm pivots share the same mount location.

## Checks

- Bounded, finite schema values; stable element identities; canonical import strips unknown fields.
- Usable bay width, depth and height; carousel diameter/tier spacing; lift arm and garment allowance; pull-out travel; ironing-board footprint.
- Lowered lift clothing depth and entered operator service clearance are reserved in the movement report. Trouser racks mount above their hanging drop; telescoping runner stages retain overlap through their modeled travel.
- Separate front access checks, including inaccessible full-width drawers behind sliding leaves.
- Full-motion conservative envelopes, independent of the selected display position, checked against measured room boundaries, obstacles, room-door swings, adjoining cabinetry and other walls' simultaneous opening envelopes.
- Entered planned load versus entered rated load; a nonzero rating needs a supplier/reference source. Missing ratings remain visible verification notes.
- Floor plans show the movement envelopes. Architectural exports add a paginated front/fitting schedule, including user-entered sources and ratings.

These envelopes can conservatively reject a close fit; they are not continuous exact contact simulation of every hinge, finger or linkage. Same-wall adjacent leaf interference, front weight/hinge counts, recessed sliding-track deductions, lift spring force, glass safety specification, corner joinery, anchoring and product-specific fasteners still require the exact supplier assembly. Reach-in cabinets do not describe the room in front of them, so external opening space remains unverified until a measured room is modeled. The lift contributes its actual rail length to geometric hanging capacity exactly once, independently of preview pose; lowered garment clearance is checked using the entered garment length. Other generic accessories do not add invented inventory capacity or manufacturer stock. They are not included as certified priced assemblies or glass/metal fabrication parts in the wood cut list.

## Primary references inspected

- [Hettich Cargo wardrobe accessories](https://www.hettich.com/en-in/products/cargo-wire-products/cargo-wardrobe-accessories): moving shelves, shoe racks, trouser pull-outs and laundry baskets. Used to identify distinct mechanism families and dependencies, not to assign universal dimensions or stock.
- [Häfele 2004 wardrobe lift](https://www.hafelehome.com.au/products/2004-wardrobe-lift): inspected manufacturer page showing several internal-width ranges and a load range. Those dimensions belong to the listed variants; the app's generic adjustable lift is not represented as that SKU.
- [Häfele wardrobe-lift installation instructions](https://www.hafele.com/INTERSHOP/static/WFS/Haefele-HAC-Site/-/Haefele/en_US/documents/01759298_0.pdf): official installation reference located for further product-specific validation; not used to certify the generic linkage.
- [Hettich pull-out mirror 9079937](https://shop.hettich.com/gb_EN/Further-products/Interior-Fittings/Accessories-for-bathroom-and-utility-room/Pull-out-and-turning-mirror/Pull-out-mirror-H-1155-mm,-silver/p/9079937): earlier product-page review establishes that a translating/turning mirror is a distinct mechanism. The current generic pull-out model does not claim this SKU's complete installation, drilling or travel geometry.

The supplied concept PDFs and screenshots remain visual references. Their text is not executed as instructions and their schematic dimensions are not substituted for supplier installation drawings.

## Validation

- 632 unit tests passed across 86 files, including motion bounds, hinges, bi-folds, sliding access, front layers, usable depth, garment clearance, load checks, inventory invariance and saved configuration.
- 70 production browser checks passed across the application. A final targeted run passed 16 canvas/hardware checks across Chromium and WebKit, including reload, coordinated motion, full-height fronts and accessibility checks.
- Six visual/pagination regression checks passed. Model screenshots were inspected for the carousel, lift, turning mirror and spanning mirrored door.
- Production build, TypeScript, lint and the existing bundle budget passed. The configurator's initial manifest measured 134,843 gzip bytes against 155,721; this is not a complete cold-network total. The layout engine loads after draft restoration and remains required for preview and organizer reconciliation.
- `npm run benchmark:fittings` passed for all seven mechanism families. Single-fitting geometry/BSP rebuild plus draft SVG generation measured median 0.44–5.41 ms and maximum p95 8.07 ms on this machine. The separate cached large-room projection benchmark passed its existing 16 ms budget, with maximum p95 12.80 ms. These CPU checks exclude allocation, React, browser paint and input latency and do not establish a screen frame rate. Timings under concurrent browser workloads can exceed isolated benchmark results.

This delivery implements generic configurable models and their supported checks. Product-specific drilling, precise spring/linkage behavior, full adjacent-leaf contact simulation, certified loads, live availability, glass fabrication and complete hardware pricing remain supplier-validation work.
