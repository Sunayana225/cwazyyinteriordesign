# Release checklist

## Automated checks

- `npm ci`, `npm audit`, `npm test`, `npm run lint`, and `npm run type-check`.
- `npm run build` followed by `npm run check:bundle`.
- Install test browsers with `npx playwright install chromium firefox webkit`.
- Run `npm run test:browser`, `npm run test:production`, and `npm run test:visual` separately. Do not run a build concurrently with the development test server.
- Use `PLAYWRIGHT_USE_HEADLESS_SHELL=1` when the Windows full Chromium runtime cannot start. Visual checks also accept this fallback; review renderer differences before updating baselines.
- Run `npm run evaluate:designs` and `npm run evaluate:designs -- --refined`; preserve the frozen input hashes and inspect quality deltas, order stability, and checked conflicts.
- Check background refinement, source-measurement remedy previews, guarded Apply/Undo, and late replies after cancellation or input changes.
- Run the engine/library and organizer benchmarks. Record environmental differences when a budget fails.

## Manual review

- All four routes work: `/`, `/configure`, `/gallery`, `/about`.
- Fractional dimensions, unit changes, cabinet height, and wall allowances survive reload.
- Active inventory, reserve, household demand, measured items, and capacity shortfalls agree.
- Adaptive allocation retains manual columns and wall priorities; category gains/losses are inspectable.
- Polygon boundaries exclude outside cabinets, preserve concave notches, and survive shell transfers; diagonal fitted walls are not implied.
- Ceiling profile envelopes and above/below-window storage preserve full inventory demand.
- Custom collections support shelf/drawer/hanging methods, explicit layers/rotation, quantities, unit weights, edit/undo and JSON transfers.
- Construction thickness updates usable depth; cut shelves fit support bays; nesting accounts for kerf/trim/grain and reports every unnested quantity. Quotes identify missing rates and include only entered costs.
- Reach/load checks and every measured door remain in review and print, including unverified supplier ratings and conservative inter-door overlaps.
- Openings and obstacles remain excluded; door and aisle issues remain visible.
- Shelf supports appear in elevations and spatial views; item capacities respect clear bays.
- Organizer editing, undo, resizing, template application, and orphan recovery preserve data.
- Named saves, revisions, duplicate, rename, deletion/undo, folder/tag changes, import/export, and two-tab changes persist correctly.
- Storage denial/quota errors remain explicit and do not overwrite unreadable data. Download a recovery backup before destructive cleanup.
- Print documents contain current captured geometry, shortages, assumptions, unassessed categories, survey status, and omitted elevations. Review long schedules and page breaks.
- Keyboard navigation, dialog focus, narrow/mobile layouts, and accessibility checks pass.

## Manufacturing and catalog checks

- Run `npm run evaluate:manufacturing` across the 168 synthetic cases and retain the report. Explicitly omitted incompatible banks do not count as fitted hardware.
- Verify runner dimensions, accessory quantities, stock reservation, unknown gross loads, currency separation and catalog expiration.
- Exercise public feed cancellation, schema/size rejection and preview/apply; do not imply that fixture catalogs verify real supplier availability.
- Verify tolerance partial-coverage notices, boundary/profile/window gaps, per-SKU sheet sizes and stale review records.

## Deployment

- Core planning requires no authentication or database. Optional AI needs server-only provider/model/access-token configuration and deployment-appropriate shared rate/spend limits.
- Confirm HTTPS and hosting configuration, current production dependencies, metadata, and public build revision.
- Tell users saves are local to their browser/device and offer JSON backups.
- Do not advertise cloud synchronization, direct PDF generation, procurement-ready costs, or fabrication approval as implemented features.
