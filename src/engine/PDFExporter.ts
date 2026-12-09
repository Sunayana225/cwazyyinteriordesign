'use client';
import {planningReviewState} from '@/lib/planningReview';
import {hardwareReport} from '@/lib/hardwareReport';
import {toleranceReport} from '@/lib/toleranceReport';
import {constraintReport} from '@/lib/constraintReport';
import {configuredDoors} from '@/lib/doorSettings';
import {accessReport} from '@/lib/accessPlanning';
import type { ClosetConfiguration, ClosetLayout, SavedDesign } from '@/types/closet';
import { ClosetLayoutEngine } from './ClosetLayoutEngine';
import { ClosetSVGRenderer } from '@/renderer/ClosetSVGRenderer';
import { renderFloorPlan } from '@/renderer/FloorPlanRenderer';
import { capacityReport, escapeHTML as esc, isWalkIn } from '@/lib/design';
import { validConfig } from '@/lib/storage';
import { drawerTargets, cellSize, interiorSVG, interiorWarnings, resolveOrganizers } from '@/lib/drawers';
import { combinedInventory, EMPTY_INVENTORY, INVENTORY_KEYS, inventoryValue, inventoryLabel } from '@/lib/inventoryPlanning';
import { DEFAULT_PRINT, dividerEstimate, configurationChanges } from '@/lib/printSettings';
import type { PrintSettings } from '@/lib/printSettings';
import { wallElevation } from '@/lib/wallElevation';
import { FOLDED_REFERENCE } from '@/lib/design';
import { hangerAssumptions, shoeAssumptions, bagAssumptions } from '@/lib/fitMeasurements';
import { surveyState } from '@/lib/surveyReview';
import { householdDemand,HOUSEHOLD_DEMAND_NOTE } from '@/lib/householdDemand';
import { drawingRecordLabel } from '@/lib/drawingRecord';
import {tieAssumptions} from '@/lib/tieStorage';
import {exportPreflight} from '@/lib/exportPreflight';
import {fabricationReport} from '@/lib/fabrication';

export interface PDFExportOptions {
  layout: ClosetLayout;
  config: Partial<ClosetConfiguration>;
  fileName?: string;
  showDimensions?: boolean;
  showLabels?: boolean;
  settings?:PrintSettings;
}
function renderDesign({ layout, config, fileName = 'Current design', showDimensions = true, showLabels = true, settings=DEFAULT_PRINT }: PDFExportOptions) {
  const p = config.userInfo;
  const options = { showDimensions, showLabels, style: p?.stylePreference ?? 'modern' as const, woodFinish: p?.woodFinish ?? 'medium' as const, hardwareFinish: p?.hardwareFinish, accentColor: p?.accentColor };
  const record=esc(drawingRecordLabel(config.drawingRecord));
  const drawings = layout.walls.filter(w=>!settings.walls||settings.walls.includes(w.wallId)).map(w => `<section class="drawing"><h2>${esc(w.label)} (${esc(w.elevationRef)})</h2><p>${record} · NOT TO SCALE · Not construction approval</p>${new ClosetSVGRenderer(wallElevation(layout,w), options).renderElevation()}</section>`).join('');
  const room = layout.roomDimensions;
  const floor = settings.floorPlan&&isWalkIn(layout.closetType) && room ? `<section class="drawing"><h2>Floor plan</h2>${renderFloorPlan(layout, { ...room, unitDepth: layout.dimensions.depth })}<p>${configuredDoors(layout.planning).length?'Configured doors; verify swing clearance on site.':'Door location and 30-inch width are illustrative; confirm on site.'}</p></section>` : '';
  const capacity = layout.capacity ?? (validConfig(config) ? capacityReport(config, layout.walls) : []);
  const checks=exportPreflight(layout,config,settings);
  const preflight=`<section class="preflight"><h2>Review before sharing</h2><p>${checks.geometry.length} modeled room conflicts · ${checks.shortages.length} storage shortages · ${checks.omitted.length} omitted elevations</p><p>${esc(checks.surveyNote)}</p>${checks.unassessed?`<p>${esc(checks.unassessed)}</p>`:''}${([['Room conflicts',checks.geometry],['Storage shortages',checks.shortages],['Package omissions',checks.scope]] as const).map(([label,items])=>items.length?`<h3>${label}</h3><ul>${items.map(text=>`<li>${esc(text)}</li>`).join('')}</ul>`:'').join('')}<p>Review outstanding model checks and site measurements before proceeding. These automated checks do not approve fabrication or installation.</p></section>`;
  const table = (rows: string[][], header=true) => `<table>${header&&rows.length?`<thead><tr>${rows[0].map(v=>`<th>${esc(v)}</th>`).join('')}</tr></thead>`:''}<tbody>${rows.slice(header?1:0).map(row => `<tr>${row.map(value => `<td>${esc(value)}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
  const demand=householdDemand(config);
  const householdFit=settings.household&&demand.members.length?`<section class="schedule"><h2>Demand by household and season</h2><p>${esc(HOUSEHOLD_DEMAND_NOTE)}</p><p>${demand.matches?'Profile totals match active inventory.':'Draft profile totals differ from active inventory. The layout uses active inventory; profile demand is for comparison.'}</p>${table([['Category / unit','Everyday profiles','Seasonal profiles','Active inventory','Reserve addition','Active total'],...demand.rows.filter(r=>r.current+r.everyday+r.seasonal>0).map(r=>[r.label+' / '+r.unit,...[r.everyday,r.seasonal,r.current,r.reserve,r.total].map(n=>n.toFixed(2))])])}${demand.members.map(m=>`<h3>${esc(m.name)} — ${m.season}</h3>${table([['Demand before reserve','Required','Unit'],...m.rows.filter(r=>r.required>0).map(r=>[r.label,r.required.toFixed(2),r.unit])])}`).join('')}${demand.differences.length?`<h3>Profile differences</h3>${table([['Category','Active','In profiles'],...demand.differences.map(d=>[d.label,String(d.current),String(d.profiles)])])}`:''}</section>`:'';
  const warnings = [...(layout.inputWarnings ?? []), ...layout.aisleWarnings, ...layout.layoutWarnings.map(w => w.message + ': ' + w.designerNote)];
  const specs = [
    ['Closet type', layout.closetType], ['Height', layout.dimensions.height + ' in'], ['Cabinet depth', layout.dimensions.depth + ' in'],
    ...(isWalkIn(layout.closetType) && room ? [['Room width', room.roomWidth + ' in'], ['Room depth', room.roomDepth + ' in']] : [['Wall width', layout.dimensions.width + ' in']]),
    ['Total zones', String(layout.walls.reduce((n,w) => n+w.zones.length,0))],
    ['Style / finish', (p?.stylePreference ?? 'modern') + ' / ' + (p?.woodFinish ?? 'medium')],
    ['Hardware / accent', (p?.hardwareFinish ?? 'wood tone') + ' / ' + (p?.accentColor ?? 'none')],
    ['Drawer preference', p?.drawerPreference ?? 'mixed'],
  ];
  const targets=drawerTargets(layout),plans=resolveOrganizers(config.drawerInteriors??{},targets);
  const organizers=(settings.organizers?targets:[]).filter(d=>plans[d.id]).map(d=>{
    const plan=plans[d.id];
    return `<section class="drawing organizer"><h2>Drawer organizer: ${esc(plan.name)}</h2>${settings.notes?`<p>${esc(d.label)} · ${esc(plan.material)} dividers · ${esc(plan.liner)} liner · ${plan.thickness} in dividers · ${plan.clearance} in edge allowance</p>`:''}${interiorSVG(plan,d.drawer,settings.notes,settings.notes)}<p>Top view; front at bottom. ${plan.measured?'Measured':'Estimated'} interior dimensions, not to scale.</p></section><section class="schedule"><h2>Organizer schedule: ${esc(plan.name)}</h2>${table([['Compartment','Contents','Width × depth (in)','Planned items',...(settings.notes?['Notes']:[])],...plan.cells.map(c=>{const s=cellSize(c,d.drawer,plan);return [c.label,c.category,`${s.width.toFixed(2)} × ${s.depth.toFixed(2)}`,String(c.quantity),...(settings.notes?[c.notes??'']:[])];})])}${settings.notes?`<p>${esc(plan.notes)}</p>`:''}${interiorWarnings(plan,d.drawer).map(w=>`<p>${esc(w)}</p>`).join('')}</section>`;
  }).join('');
  const materials=settings.materials?`<section class="schedule"><h2>Estimated organizer materials</h2><p>Planning worksheet only, not a fabrication cut list. Centerline lengths exclude joinery, kerf, waste and intersections. Verify measured interiors and divider height separately.</p>${table([['Organizer','Divider material','Thickness (in)','Continuous segments','Total centerline length (in)','Liner area (sq ft)'],...targets.filter(d=>plans[d.id]).map(d=>{const p=plans[d.id],estimate=dividerEstimate(p,d.drawer);return[p.name,p.material,p.dividerThickness?`H ${p.dividerThickness.horizontal} / V ${p.dividerThickness.vertical}`:String(p.thickness),String(estimate.segments.length),estimate.totalLength.toFixed(2),estimate.linerArea.toFixed(2)];})])}</section>`:'';
  const roomSchedule=settings.roomSchedule?`<section class="schedule"><h2>Room openings and obstacle schedule</h2>${table([['Object','Location','Measurements (in)'],...(layout.planning?.windows??[]).map((w,i)=>[`Window ${i+1}: ${w.label??''}`,w.wall,`Offset ${w.offset}; width ${w.width}; sill ${w.sill}; height ${w.height}`]),...(layout.planning?.obstacles??[]).map((o,i)=>[`Obstacle ${i+1}: ${o.label} (${o.mobility==='movable'?'movable furniture':'fixed structure'})`,`X ${o.x}; Y ${o.y}`,`${o.width} × ${o.depth}`]),...configuredDoors(layout.planning).map(door=>[`${door.label} (${door.swing})`,door.wall,`Offset ${door.offset}; width ${door.width}; ${door.hinge} hinge`])])}</section>`:'';
  const reservations=settings.roomSchedule&&layout.walls.some(w=>w.reservations?.length)?`<section class="schedule"><h2>Reserved wall spans</h2><p>Ranges are measured from the start of each elevation. Overlapping reservations count once.</p>${table([['Wall','Start–end (in)','Reserved length (in)','Reason'],...layout.walls.flatMap(w=>(w.reservations??[]).map(r=>[w.label,`${r.start.toFixed(2)}–${r.end.toFixed(2)}`,(r.end-r.start).toFixed(2),r.sources.map(s=>s.label).join(' + ')]))])}</section>`:'';
  const members=config.inventoryPlanning?.members??[];
  const wallSchedule=settings.roomSchedule?`<section class="schedule"><h2>Wall height coordination</h2>${table([['Wall','Survey ceiling (in)','Requested cabinet top (in)','Effective cabinet top (in)','Floor offset (in)'],...layout.walls.map(w=>[w.label,String(layout.planning?.walls?.[w.wallId]?.ceilingHeight??layout.dimensions.height),String(w.wallId==='island-unit'?36:config.dimensions?.cabinetHeight??config.dimensions?.height??layout.dimensions.height),String(w.height),String(layout.planning?.walls?.[w.wallId]?.floorOffset??0)])])}<p>Cabinet tops are above finished floor. Floor offsets consume usable height. Effective tops are constrained by the surveyed ceiling.</p></section>`:'';
  const survey=surveyState(config);
  const surveyNote=settings.notes?`<p>Room survey review: ${survey==='current'?`confirmed for the current geometry on ${esc(config.surveyConfirmation!.confirmedAt.slice(0,10))}`:survey==='stale'?'room geometry or survey record changed since confirmation; recheck required':'not confirmed'}. Survey confirmation records a user review, not installation approval.</p>`:'';
  const household=settings.household?`<section class="schedule"><h2>Household and season totals</h2><p>Stored profile totals; these may differ from the active inventory.</p>${table([['Profile','Season','Category','Count'],...members.flatMap(m=>INVENTORY_KEYS.map(k=>[m.name,m.season,inventoryLabel(k),String(inventoryValue(m.inventory,k))])),...(['everyday','seasonal'] as const).flatMap(season=>{const total=combinedInventory(members.filter(m=>m.season===season));return INVENTORY_KEYS.map(k=>['Season total',season,inventoryLabel(k),String(inventoryValue(total,k))]);})])}</section>`:'';
  const reserveNotes=settings.reserveNotes?`<section class="schedule"><h2>Reserve percentages and inventory notes</h2>${table([['Category','Reserve (%)'],...INVENTORY_KEYS.filter(k=>(config.inventoryPlanning?.reserve?.[k]??0)>0).map(k=>[inventoryLabel(k),String(config.inventoryPlanning?.reserve?.[k])])])}${Object.entries(config.inventoryPlanning?.notes??{}).map(([k,v])=>`<p>${esc(k)}: ${esc(v??'')}</p>`).join('')}</section>`:'';
  const changes=settings.comparison?`<section class="schedule"><h2>Changes from ${esc(settings.comparisonName??'reference design')}</h2>${table([['Dimension or quantity','Before','Current'],...configurationChanges(settings.comparison,config)])}</section>`:'';
  const fabrication=settings.fabrication&&config.planning?.fabrication?fabricationReport(layout,config.planning.fabrication):null;
  const hw=hardwareReport(layout),tol=toleranceReport(layout),review=config.planning?.review,reviewSchedule=settings.fabrication&&review?`<section class="schedule"><h2>Planning coordination review</h2><p>${esc(planningReviewState(config as ClosetConfiguration))}: ${esc(review.reviewer)} · ${esc(review.reviewedAt)} · ${esc(review.outcome)}</p><p>${esc(review.notes)}</p><p>Planning review only; this does not certify installation, anchoring or structural/regulatory compliance.</p></section>`:'',manufacturingChecks=settings.fabrication&&(hw.active||tol.active)?`<section class="schedule"><h2>Hardware compatibility and tolerance analysis</h2><p>Hardware: ${esc(hw.status)}. Tolerances: ${esc(tol.status)}.</p>${[...hw.issues.map(i=>i.message),...hw.notices,...tol.issues,...tol.notices].map(i=>`<p>${esc(i)}</p>`).join('')}<p>Imported product evidence: ${esc(layout.planning?.hardware?.source??'not configured')} · revision ${esc(layout.planning?.hardware?.revision??'none')}. No universal hardware, structural or regulatory approval.</p></section>`:'';
  const construction=fabrication?`<section class="schedule"><h2>Cabinet construction, cutting, and quote</h2><p>${esc(fabrication.assumptions)}</p><p>Status: ${esc(fabrication.status)}. Currency ${esc(fabrication.currency)}. Subtotal ${fabrication.subtotal.toFixed(2)}; tax ${fabrication.tax.toFixed(2)}; entered-price total ${fabrication.total.toFixed(2)}.</p>${fabrication.missingPrices.length?`<p>Unpriced costs excluded: ${esc(fabrication.missingPrices.join(', '))}.</p>`:''}${fabrication.unplaced.length?`<p>Incomplete nesting: ${fabrication.unplaced.reduce((sum,row)=>sum+row.quantity,0)} pieces are not placed on stock. Sheet quantities and total are incomplete.</p>`:''}${table([['Item / SKU','Quantity','Unit','Rate','Total'],...fabrication.lines.map(line=>[line.label+' / '+line.sku,line.quantity.toFixed(3),line.unit,line.unitPrice.toFixed(2),line.total.toFixed(2)])])}${table([['Cut part','Wall','Material','Quantity','Length × width × thickness (in)'],...fabrication.parts.map(part=>[part.id+' '+part.label,part.wallId,part.material,String(part.quantity),`${part.length.toFixed(3)} × ${part.width.toFixed(3)} × ${part.thickness}`])])}<p>Nesting uses ${Object.entries(fabrication.stockSizes).map(([material,size])=>`${material}: ${size.length} × ${size.width} in`).join('; ')} sheets; kerf ${fabrication.options.kerf} in; edge trim ${fabrication.options.margin} in; purchasing reserve ${fabrication.options.wastePercent}%. Download the nesting JSON for individual placement coordinates.</p></section>`:'';
  const profiles=Object.entries(layout.planning?.walls??{}).filter(([,wall])=>wall?.ceilingProfile?.length);
  const outlineSchedule=layout.planning?.roomOutline?`<section class="schedule"><h2>Measured room boundary</h2><p>Perimeter vertices in inches from back-left origin. Cabinets follow supported wall directions. Aisle dimensions describe bounding room; review local pinch points.</p>${table([['Vertex','x (in)','y (in)'],...layout.planning.roomOutline.map((point,index)=>[String(index+1),String(point.x),String(point.y)])])}</section>`:'';
  const access=accessReport(layout),accessSchedule=access.active?`<section class="schedule"><h2>Access and shelf load checks</h2><p>Personal reach ${layout.planning!.access!.minimumReach}–${layout.planning!.access!.maximumReach} in. Service clearance ${layout.planning!.access!.serviceClearance} in beyond drawer travel. Supplier reference: ${esc(layout.planning!.access!.ratingSource||'Not entered')}. Supplier shelf rating: ${layout.planning!.access!.shelfRatedKg} kg; maximum rated span: ${layout.planning!.access!.maximumRatedSpan} in.</p><p>Conservative opening envelopes; entered ratings do not certify material, fixing, anchoring or accessibility compliance.</p>${[...access.conflicts,...access.reachWarnings,...access.loadWarnings,...(access.ratingsMissing?['Shelf load ratings remain unverified.']:[])].map(message=>`<p>${esc(message)}</p>`).join('')}</section>`:'';
  const profileSchedule=profiles.length?`<section class="schedule"><h2>Measured ceiling profiles</h2><p>Offsets and heights above finished floor, in inches. Cabinet modules are stepped beneath the lowest ceiling point across their width.</p>${table([['Wall','Offset','Ceiling height'],...profiles.flatMap(([id,wall])=>wall!.ceilingProfile!.map(point=>[id,String(point.offset),String(point.height)]))])}</section>`:'';
  const decisionEvidence=layout.decision?`<section class="schedule"><h2>Design decision evidence</h2><p>Policy ${esc(layout.decision.policyVersion)}. ${layout.decision.candidatesExamined} candidates evaluated; ${esc(layout.decision.termination)}. Required collection deficit ${layout.decision.objective.mustFitDeficit}; weighted shortage ${(layout.decision.objective.shortfall*100).toFixed(1)}%. ${esc(layout.decision.status)}. Global optimality is not established.</p><p>${esc(constraintReport(layout).scope)}</p></section>`:'';
  return `<article><h1>${esc(settings.project||fileName)}</h1><p>${esc(fileName)} · ${esc(settings.contact)}</p><p>Alvéo · ${esc(new Date().toLocaleDateString())} · Planning layout</p><p>${record} · Not construction approval</p>
    ${preflight}<h2>Space specifications — effective dimensions</h2>${table(specs,false)}${surveyNote}${settings.notes&&config.surveyRecord?`<p>Site survey author: ${esc(config.surveyRecord.author?.trim()||'Not recorded')}; survey date: ${esc(config.surveyRecord.date||'Not recorded')}. This is the recorded site survey, separate from the review confirmation date.</p>`:''}
    <h2>Capacity and fit</h2><p>Utilization: ${layout.utilizationScore}%. A high utilization score does not mean every item fits.</p>
    ${config.wardrobe?.ties?`<p>${esc(tieAssumptions(config.planning))}</p>`:''}
    <p>${esc(hangerAssumptions(config.planning))}</p><p>${esc(shoeAssumptions(config.planning))}</p><p>${esc(bagAssumptions(config.planning))}</p>
    <p>Folded storage uses estimated usable volume relative to a ${FOLDED_REFERENCE.width} × ${FOLDED_REFERENCE.depth} × ${FOLDED_REFERENCE.height} in reference drawer, with ${FOLDED_REFERENCE.edgeClearance} in edge clearance and ${FOLDED_REFERENCE.bottomAllowance} in bottom allowance. Verify actual folded-item dimensions and packing.</p>
    ${table([['Storage', 'Required', 'Provided', 'Shortfall'], ...capacity.map(r => [r.label, r.required.toFixed(1) + ' ' + r.unit, r.available.toFixed(1), Math.max(0,r.required-r.available).toFixed(1)])])}
    <h2>Warnings</h2>${warnings.length ? `<ul>${warnings.map(w => `<li>${esc(w)}</li>`).join('')}</ul>` : '<p>No calculated warnings.</p>'}
    <h2>Recommendations</h2><ul>${layout.recommendations.map(r => `<li>${esc(r)}</li>`).join('')}</ul>
    <h2>Inventory</h2>${table(Object.entries({ ...config.wardrobe, ...config.shoes }).map(([k,v]) => [k.replace(/([A-Z])/g, ' $1'), typeof v === 'boolean' ? (v ? 'Yes' : 'No') : String(v)]),false)}
    ${layout.decision?`<h2>Design decision evidence</h2><p>${esc(layout.decision.policyVersion)}; ${layout.decision.candidatesExamined} candidates; ${esc(layout.decision.termination)}. Required collection deficit ${layout.decision.objective.mustFitDeficit}; weighted shortage ${(layout.decision.objective.shortfall*100).toFixed(1)}%. Bounded search; global optimality is not established.</p>`:''}
    ${config.planning?.storageItems?.length?`<h2>Measured collections</h2><p>Item envelopes include handling clearance. Uniform horizontal rotation and explicit stack layers are used; each collection receives dedicated components. Measured collections are additional to standard inventory.</p>${table([['Collection','Quantity','Method','Width × depth × height (in)','Layers','Rotation','Must fit','Unit weight (kg)'],...config.planning.storageItems.map(item=>[item.name,String(item.quantity),item.method,`${item.width} × ${item.depth} × ${item.height}`,String(item.layers),item.rotate?'Allowed':'Fixed',item.mustFit?'Required':'Preferred',item.weightKg===undefined?'Not measured':String(item.weightKg)])])}`:''}
    ${decisionEvidence}${floor}${drawings}${organizers}${materials}${roomSchedule}${reservations}${wallSchedule}${household}${householdFit}${reserveNotes}${changes}${construction}${manufacturingChecks}${reviewSchedule}${accessSchedule}${outlineSchedule}${profileSchedule}<footer>Planning purposes only. Not to scale. Verify dimensions, support, door clearance, and installation requirements before construction.</footer></article>`;
}
export function buildPrintDocument(designs: PDFExportOptions[]): string {
  const settings=designs[0]?.settings??DEFAULT_PRINT,paper=settings.paper==='Letter'?'Letter':'A4',orientation=settings.orientation==='landscape'?'landscape':'portrait';
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>${esc(designs.length === 1 ? designs[0].fileName ?? 'Alvéo current design' : 'Alvéo designs')}</title><style>
    *{box-sizing:border-box}body{font-family:Arial,sans-serif;color:#242424;margin:24px auto;max-width:1000px;padding:16px}h1{font-size:26px}h2{font-size:18px;margin-top:24px}p,li,td,th{font-size:12px;line-height:1.5}td,th{padding:6px;border-bottom:1px solid #bbb}table{width:100%;border-collapse:collapse}thead{display:table-header-group}th{text-align:left}td,th{overflow-wrap:anywhere}svg{width:100%;max-height:220mm;height:auto}footer{font-size:11px;margin-top:24px}article+article{break-before:page}.drawing{break-before:page;break-inside:avoid}.drawing h2{margin-top:0}@page{size:A4 portrait;margin:15mm}@media print{body{margin:0;padding:0}a{color:inherit}}
    .organizer svg{max-height:170mm}tr{break-inside:avoid}.schedule{break-before:page}.print-revision{font-size:9px;color:#444}@page{size:${paper} ${orientation}}${orientation==='landscape'?'svg,.organizer svg{max-height:130mm}':''}@media print{.print-revision{position:fixed;bottom:-10mm;left:0}}
    </style></head><body><div class="print-revision">Alvéo plan v1 · ${esc(new Date().toISOString())} · NOT TO SCALE</div>${designs.map(renderDesign).join('')}</body></html>`;
}
async function printHTML(html: string, target?:Window) {
  const popup = target??window.open('', '_blank');
  if (!popup) throw new Error('Print window was blocked. Allow pop-ups and try again.');
  if(popup.closed)throw new Error('The print window was closed before printing.');
  await new Promise<void>((resolve, reject) => {
    let started = false;
    const timeout = window.setTimeout(() => { popup.close(); reject(new Error('Print preparation timed out. Please try again.')); }, 15000);
    popup.document.open();
    popup.onload = async () => {
      if (started) return;
      started = true;
      try {
        if (popup.document.fonts) await popup.document.fonts.ready;
        if (popup.closed) throw new Error('The print window was closed before printing.');
        window.clearTimeout(timeout);
        popup.focus(); popup.print(); resolve();
      } catch (error) { reject(error); }
      finally { window.clearTimeout(timeout); }
    };
    popup.document.write(html); popup.document.close();
  });
}
export async function exportLayoutToPDF(options: PDFExportOptions, target?:Window) {
  await printHTML(buildPrintDocument([options]),target);
}
export async function exportMultipleDesignsToPDF(designs: SavedDesign[], target?:Window) {
  if (!designs.length) throw new Error('Select at least one saved design.');
  const invalid = designs.filter(d => !validConfig(d.config));
  if (invalid.length) throw new Error('Cannot export invalid designs: ' + invalid.map(d => d.name).join(', '));
  const prepared = designs.map(d => ({ config: d.config, fileName: d.name, layout: new ClosetLayoutEngine(d.config as ClosetConfiguration).calculateLayout() }));
  await printHTML(buildPrintDocument(prepared),target);
}


