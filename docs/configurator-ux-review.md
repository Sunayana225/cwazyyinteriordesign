# Configurator UX and consistency review

Opened from a report that the island unit disappears from the 3D view, that
rotate controls should be icon buttons with captions, and that "there might be a
lot of mistakes like this".

Everything below is verified against the code at the cited lines. Nothing here
is speculative. Where a claim was checked in a running browser it says so.

---

## 1. Reported: island missing from the 3D view

**Not reproduced.** With the island preset (`/configure?preset=4`), the 3D room
view renders the island and it is plainly visible in the middle of the three
walls.

Verified two ways:

- DOM: `island-unit` appears on hundreds of projected faces, and the island
  group has a real bounding box (161 × 125 px) centred in the 806 × 620 stage.
- Rendered image: a freestanding counter with a countertop, an open cubby
  section and a closed drawer section, sitting clear of all three walls.

There are three legitimate ways it can disappear, all of them already surfaced
in the UI. If one of these is what you hit, this is a discoverability problem
rather than a rendering bug:

1. **The room cannot fit it.** `ClosetSVGRenderer`-independent path — see
   `ClosetLayoutEngine.ts:1094-1096`: an island narrower than 36 in is not
   generated at all, and a warning is pushed. The preview then shows an explicit
   notice at `SpatialPreview.tsx:94`: *"Island omitted: this room cannot fit the
   island with the configured aisle clearance."* The floor plan also prints
   "Island omitted: insufficient clearance" (`FloorPlanRenderer.ts:82`).
2. **The island wall is unchecked.** "Visible storage walls" lists
   `ISLAND UNIT` alongside the others (`SpatialPreview.tsx:89`). Unchecking it
   removes the island from the 3D view with no marker in the drawing itself —
   the view just quietly loses a unit.
3. **"Isolate island" is engaged** (`SpatialPreview.tsx:79`), which hides every
   wall that is not the island.

**Follow-up worth doing:** when any wall is hidden, show a small non-blocking
count in the view ("1 unit hidden — show all"), so a hidden unit is never
mistaken for a missing one.

---

## 2. Reported: rotate controls should be arrows with hover captions

Current state: `SpatialPreview.tsx:69-70` are text buttons reading "Rotate left"
and "Rotate right". They are correctly labelled, so this is a styling
preference, not a defect.

Two real gaps in the same toolbar:

- **Nothing in the toolbar has a `title` tooltip.** The icon-bearing controls
  (`−`/`+` zoom at `DrawingCanvas.tsx:44`, the `−`/`+` inventory steppers at
  `InventorySteps.tsx:37,52,173,189`) are glyph-only with no hover caption.
- The camera buttons carry no directional icon, so scanning the row is slow.

Suggested: give rotate/reset an arrow icon plus `aria-label` and `title`, and
add `title` to every glyph-only control in the toolbar.

---

## 3. The bygga/IKEA drawing style already exists

`renderSpatial` already supports `drawingStyle: 'architectural' | 'blueprint'`
(`SpatialRenderer.ts:153`), exposed as **"Drawing style → Architectural ink"**
at `SpatialPreview.tsx:83`. That mode already renders flat white faces with ink
outlines, and already suppresses contact shadows and wood grain.

Refined this pass so it matches the reference illustration properly:

- **Uniform outline weight.** The metal/panel hierarchy (`.16` vs `.25`) was
  removed; every edge is now one weight (`SpatialRenderer.ts:182`). A line-weight
  hierarchy is what makes a technical drawing read as a shaded illustration.
- **No warm floor wash.** The floor used a wood gradient and a beige stroke; in
  ink modes it is now a flat neutral with an ink hairline
  (`SpatialRenderer.ts:213`).
- **Flat sheet behind the drawing.** The stage carried a warm vignette; ink
  modes now get a flat field (`globals.css`, `.spatial-stage[data-drawing-style]`,
  set from `SpatialPreview.tsx:60`).

Verified in a browser: one stroke colour (#252525), one stroke width (0.25), and
the drawing reads as a furniture-assembly illustration.

**Known remaining gap (not done):** adjacent panels still produce some doubled
seam lines where faces meet, because every face is stroked. A true clean-outline
pass would stroke the silhouette and crease edges instead. That is a larger
change in the face-ordering code.

---

## 4. The "fitting mechanism" already exists

Also present, and also buried:

- **Doors and moving hardware** (`SpatialPreview.tsx:86`) — per-fitting
  position sliders for pull-down rails and corner carousels, with travel
  envelopes checked and supplier-verification notes.
- **Component separation** (`SpatialPreview.tsx:87`) — the exploded view.
  Labelled honestly: *"This is a concept study; use supplier drawings for
  assembly instructions."*
- **Section inspection** (`SpatialPreview.tsx:88`) — horizontal cutaway.

A true step-by-step assembly sequence is **planned but not built**, and is
tracked: `IMP-0826…0830` (assembly exploded sheets, P1) and `IMP-0536…0540`
(assembly sequence generation, P2). It should land as a verified capability with
acceptance evidence, not as a canvas decoration.

---

## 5. Prioritised defect list

Ordered by user impact. `file:line` refers to the current tree.

### High

| # | Location | Issue |
|---|---|---|
| 1 | `SpatialPreview.tsx:72` | Camera-preset `<select>` is pinned to `value=""`, so it never shows the applied preset and re-selecting the *same* preset fires no `change` event. The control silently looks broken. |
| 2 | `DrawingCanvas.tsx:41` | The element that handles all click and keyboard activation (drawers, walls, windows, doors) is `role="presentation"`, i.e. removed from the accessibility tree. |
| 3 | `SpatialPreview.tsx:60,64` | The 3D drag/select surface is a `role="group"` `<div>` with `onClick` and pointer-drag behaviour. Non-interactive role carrying interaction; the `eslint-disable` on line 59 acknowledges it. |
| 4 | `SpatialPreview.tsx:89` | Hiding a wall is silent — no indication in the drawing that a unit was removed (see §1). |

### Medium

| # | Location | Issue |
|---|---|---|
| 5 | `DrawingCanvas.tsx:44-45` | The same control group is rendered twice (inline + enlarge dialog), producing duplicate accessible names: two "Zoom in", two "Zoom out", two "Reset view", two "Fit to viewport" in one document, with nothing distinguishing their target. |
| 6 | `SpatialPreview.tsx:83` | Drawing style defaults to "Material study"; the ink styles that match the reference are two clicks away in the lower control strip. |
| 7 | `SpatialPreview.tsx:86-88` | Fittings, component separation and section inspection all live in collapsed `<details>`. Highest-value controls are the least visible. |
| 8 | `LivePreview.tsx:345` | The "Elevation" view switch is named as a noun while its siblings say "Show 3D room view" / "Show floor plan". Inconsistent and does not describe the state change. |
| 9 | `SpaceSteps.tsx:367` | Amenity toggles carry no `aria-pressed`; selection is conveyed only by border colour and a decorative check glyph. Every comparable toggle in `PreferenceSteps.tsx` and `InventorySteps.tsx` sets it. |

### Low

| # | Location | Issue |
|---|---|---|
| 10 | `InventorySteps.tsx:112` | Icon-only jewelry toggle named "Jewelry storage" — a noun on a toggle, no tooltip. |
| 11 | `InventorySteps.tsx:37,52,173,189`, `DrawingCanvas.tsx:44` | Glyph-only `−`/`+` controls have no `title`. |
| 12 | `SpatialPreview.tsx:74-75` | "Download architectural drawing set" / "Download presentation sheet" both save `.html`, not a drawing or a sheet file. |

### Checked and clean

- No completely unlabelled icon buttons exist anywhere in
  `src/components/configurator/`. (An early automated scan appeared to find
  eight; it was a false positive — the check used `innerText`, which is empty
  for content inside collapsed `<details>`.)
- Finish swatches, style/priority selectors, drag-rotate toggle, labels toggle
  and zoom range are all properly labelled with `aria-pressed` where applicable.
- `SpatialGPU.tsx` is a decorative `aria-hidden` canvas and is not a control.
