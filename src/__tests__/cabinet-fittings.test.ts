import {expect,it} from 'vitest';
import {ClosetLayoutEngine} from '@/engine/ClosetLayoutEngine';
import {DEFAULT_CONFIG} from '@/lib/design';
import {canonicalConfig,readBackup,serializeDesigns} from '@/lib/storage';
import {cupboardIssue,cupboardFitIssues,type CupboardElement,type CupboardDesign} from '@/lib/freeform';
import {FITTINGS,defaultFitting,defaultFront,fittingEnvelope,fittingFitIssues} from '@/lib/cabinetFittings';
import {cabinetFittingParts,cabinetFittingElevation} from '@/renderer/CabinetFittingGeometry';
import {prepareSpatialScene,renderSpatial} from '@/renderer/SpatialRenderer';
import {cabinetFittingReport} from '@/lib/cabinetFittingReport';
import {constraintReport} from '@/lib/constraintReport';
import {coordinatedFittingMotion,coordinatedCupboardMotion} from '@/lib/fittingMotion';
import {fabricationParts,DEFAULT_FABRICATION} from '@/lib/fabrication';
import {closedFrontDrawerIds} from '@/lib/drawers';
import {designFromWall,splitCupboardElement,cupboardSVG} from '@/lib/cupboardCanvas';
import {architecturalDrawingSet} from '@/renderer/ArchitecturalDrawingSet';
const element=():CupboardElement=>({id:'component',kind:'open',x:0,y:3,width:30,height:90,label:'Hardware <b>one</b>'});
const design=(e=element()):CupboardDesign=>({version:1,width:96,height:96,elements:[e]});
const config=(e=element())=>({...structuredClone(DEFAULT_CONFIG),zoneOverrides:{freeform:{back:design(e)}}});
it('validates, canonicalizes and saves fronts, finishes and mechanism settings without unknown fields',()=>{
 const e={...element(),front:{...defaultFront(),finish:'mirror' as const},fitting:defaultFitting('pull-down-rail')},c=config(e);
 Object.assign(e.front,{html:'unsafe'});Object.assign(e.fitting,{extra:'unsafe'});
 const canonical=canonicalConfig(c);expect(canonical.zoneOverrides?.freeform?.back?.elements[0].front).not.toHaveProperty('html');
 expect(canonical.zoneOverrides?.freeform?.back?.elements[0].fitting).not.toHaveProperty('extra');
 const saved=readBackup(serializeDesigns([{id:'hardware',name:'Hardware',savedAt:new Date().toISOString(),config:c}]))[0].config;
 expect(saved.zoneOverrides?.freeform?.back?.elements[0].front?.finish).toBe('mirror');
 expect(cupboardIssue(design({...e,front:{...e.front,opening:NaN}}))).toContain('front');
 expect(cupboardIssue(design({...e,fitting:{...e.fitting,levels:99}}))).toContain('fitting');
});
it('generates finite mesh geometry for every supported fitting throughout its full movement',()=>{
 for(const kind of FITTINGS)for(const position of [0,10,25,50,75,100]){
  const e={...element(),fitting:{...defaultFitting(kind),position}},parts=cabinetFittingParts(e,24),envelope=fittingEnvelope(e,24);
  expect(parts.length).toBeGreaterThan(0);
  for(const p of parts.flatMap(p=>p.corners)){expect(p.every(Number.isFinite)).toBe(true);expect(p[0]).toBeGreaterThanOrEqual(-.75);expect(p[0]).toBeLessThanOrEqual(e.width+.75);expect(p[1]).toBeLessThanOrEqual(24+envelope.depth+.75);expect(p[2]).toBeGreaterThanOrEqual(e.y-.75);expect(p[2]).toBeLessThanOrEqual(e.y+e.height+.75);}
 }
});
it('uses consistent hinge pivots, sliding tracks and material finishes',()=>{
 for(const hinge of ['left','right'] as const){const e={...element(),front:{...defaultFront(),hinge,finish:'mirror' as const,opening:100}},door=cabinetFittingParts(e,24).find(p=>p.kind==='mirror-panel')!;expect(Math.max(...door.corners.map(p=>p[1]))-Math.min(...door.corners.map(p=>p[1]))).toBeCloseTo(e.width-.25);}
 const sliding=cabinetFittingParts({...element(),front:{...defaultFront(),kind:'sliding',opening:100}},24).filter(p=>p.kind==='cabinet-door');expect(sliding).toHaveLength(2);expect(sliding[0].corners[0][0]).toBeCloseTo(sliding[1].corners[0][0]-.125);
 const paired=cabinetFittingParts({...element(),front:{...defaultFront(),kind:'double',hinge:'right',opening:100}},24).filter(p=>p.kind==='cabinet-door');expect(Math.max(...paired[0].corners.map(p=>p[0]))).toBeLessThan(1);expect(Math.min(...paired[1].corners.map(p=>p[0]))).toBeGreaterThan(29);
});
it('renders circular carousel tiers with valid BSP faces and moving lift arms',()=>{
 const c=config({...element(),fitting:defaultFitting('corner-carousel')}),layout=new ClosetLayoutEngine(c).calculateLayout(),scene=prepareSpatialScene(layout);
 expect(scene.faces.some(f=>f.vertices.length===16)).toBe(true);
 for(const angle of [-70,-25,35,160]){const svg=renderSpatial(layout,{angle},scene);expect(svg).toContain('carousel-tier');expect(svg).not.toMatch(/NaN|Infinity/);}
 const raised=cabinetFittingParts({...element(),fitting:defaultFitting('pull-down-rail')},24).find(p=>p.kind==='lift-rail')!,lowered=cabinetFittingParts({...element(),fitting:{...defaultFitting('pull-down-rail'),position:100}},24).find(p=>p.kind==='lift-rail')!;
 expect(lowered.corners[0][2]).toBeCloseTo(raised.corners[0][2]-24);expect(lowered.corners[0][1]).toBeCloseTo(raised.corners[0][1]+24);
 const assembly=cabinetFittingParts({...element(),fitting:defaultFitting('pull-down-rail')},24),housing=assembly.find(p=>p.kind==='lift-housing')!,arm=assembly.find(p=>p.kind==='lift-arm')!;expect(arm.corners[0][1]).toBeGreaterThanOrEqual(housing.corners[0][1]);expect(arm.corners[0][1]).toBeLessThanOrEqual(housing.corners[2][1]);
});
it('folds linked leaves about both side pivots and translates a mirror before turning it',()=>{
 for(const hinge of ['left','right'] as const)for(const opening of [0,25,50,75,100]){
  const e={...element(),front:{...defaultFront(),kind:'bifold' as const,hinge,opening}},parts=cabinetFittingParts(e,24),leaves=parts.filter(p=>p.kind==='cabinet-door');expect(leaves).toHaveLength(2);
  const envelope=fittingEnvelope(e,24);for(const p of parts.flatMap(p=>p.corners)){expect(p.every(Number.isFinite)).toBe(true);expect(p[1]).toBeLessThanOrEqual(24+envelope.depth+.75);}
  expect(cabinetFittingElevation(e,96).match(/data-cabinet-front="bifold"/g)).toHaveLength(2);
 }
 const e={...element(),fitting:defaultFitting('pull-out-mirror')},stowed=cabinetFittingParts(e,24).find(p=>p.kind==='mirror-panel')!,extended=cabinetFittingParts({...e,fitting:{...e.fitting,position:50}},24).find(p=>p.kind==='mirror-panel')!,turned=cabinetFittingParts({...e,fitting:{...e.fitting,position:100}},24).find(p=>p.kind==='mirror-panel')!;
 expect(extended.corners[0][1]-stowed.corners[0][1]).toBeCloseTo(e.fitting.travel);expect(Math.abs(turned.corners[2][0]-turned.corners[0][0])).toBeCloseTo(12);
 expect(Math.min(...turned.corners.map(p=>p[1]))).toBeGreaterThan(24);expect(fittingFitIssues({...e,fitting:{...e.fitting,travel:6}},24).join(' ')).toContain('turn clear');
});
it('rejects incompatible compartments, short lift travel space, excessive loads and sliding-front obstructions',()=>{
 const e={...element(),fitting:defaultFitting('pull-down-rail')};expect(fittingFitIssues(e,24)).toEqual([]);
 expect(fittingFitIssues({...e,height:40},24).join(' ')).toContain('Lift');
 expect(fittingFitIssues({...e,kind:'drawer'},24).join(' ')).toContain('own open compartment');
 expect(fittingFitIssues({...e,front:{...defaultFront(),kind:'sliding'}},24).join(' ')).toContain('sliding');
 expect(fittingFitIssues({...e,fitting:{...e.fitting,plannedLoadKg:12,ratedLoadKg:10,source:'SKU'}},24).join(' ')).toContain('exceeds');
 expect(fittingFitIssues({...e,fitting:{...e.fitting,ratedLoadKg:10}},24).join(' ')).toContain('source');
 expect(cupboardFitIssues(design({...e,width:16}),{wallId:'back',width:96,height:96,unitDepth:24}).length).toBeGreaterThan(0);
});
it('checks the full motion even when closed, including obstacles and adjoining cabinetry',()=>{
 const e={...element(),front:defaultFront()},c={...config(e),closetType:'walkin-u' as const,roomDimensions:{roomWidth:144,roomDepth:144}},layout=new ClosetLayoutEngine(c).calculateLayout();
 const report=cabinetFittingReport(layout);expect(report.errors.some(e=>e.includes('cabinetry'))).toBe(true);expect(constraintReport(layout).errors.some(e=>e.rule==='cabinet-fitting-motion')).toBe(true);
 const closed=cabinetFittingReport(new ClosetLayoutEngine(config(e)).calculateLayout());expect(closed.errors).toEqual([]);expect(closed.notices.join(' ')).toContain('not a measured room');
 c.planning={...c.planning,obstacles:[{id:'obstacle',label:'Desk',x:10,y:30,width:10,depth:10}]};expect(cabinetFittingReport(new ClosetLayoutEngine(c).calculateLayout()).errors.join(' ')).toContain('Desk');
});
it('coordinates a fitting and door atomically and hides closed drawer hit targets',()=>{
 const e={...element(),front:defaultFront(),fitting:defaultFitting('basket')};const opened=coordinatedFittingMotion(e,{fitting:{...e.fitting,position:80}});expect(opened.front?.opening).toBe(100);expect(opened.fitting?.position).toBe(80);
 const closed=coordinatedFittingMotion(opened,{front:{...opened.front!,opening:30}});expect(closed.fitting?.position).toBe(0);
 const c=config({...element(),kind:'drawer',height:12,front:defaultFront()}),layout=new ClosetLayoutEngine(c).calculateLayout();expect(closedFrontDrawerIds(layout).size).toBe(1);expect(renderSpatial(layout,{interactive:true})).not.toContain('data-spatial-drawer=');
 c.zoneOverrides.freeform.back.elements[0].front!.opening=100;expect(renderSpatial(new ClosetLayoutEngine(c).calculateLayout(),{interactive:true})).toContain('data-spatial-drawer=');
});
it('keeps mechanism identities and exports safe symbols and component schedules',()=>{
 const e={...element(),fitting:defaultFitting('basket')},c=config(e),layout=new ClosetLayoutEngine(c).calculateLayout(),imported=designFromWall(layout.walls[0]);expect(imported.elements[0].fitting).toEqual(e.fitting);expect(splitCupboardElement(imported,'component',2,'horizontal')).toEqual(imported);
 expect(cabinetFittingElevation(e,96)).toContain('data-cabinet-fitting="basket"');const html=architecturalDrawingSet(layout);expect(html).toContain('COMPONENT SCHEDULE');expect(html).toContain('&lt;b&gt;one&lt;/b&gt;');expect(html).not.toContain('<b>one');
 expect(layout.walls[0].zones[0].rods).toBeUndefined();expect(layout.walls[0].zones[0].shelves).toBeUndefined();
});
it('counts the lift rail once, independently of pose, while checking lowered garment clearance',()=>{
 const e={...element(),fitting:defaultFitting('pull-down-rail')};
 const raised=new ClosetLayoutEngine(config(e)).calculateLayout(),lowered=new ClosetLayoutEngine(config({...e,fitting:{...e.fitting,position:100}})).calculateLayout();
 expect(raised.capacity?.find(r=>r.label==='Short hanging (suits count twice)')?.available).toBe(28);expect(lowered.capacity).toEqual(raised.capacity);
 expect(prepareSpatialScene(raised).parts.filter(p=>p.kind==='rod')).toHaveLength(0);expect(prepareSpatialScene(raised).parts.filter(p=>p.kind==='lift-rail')).toHaveLength(1);
 expect(cupboardFitIssues(design(e),{wallId:'back',width:96,height:96,unitDepth:24},{garmentLengths:{long:68,short:70}}).join(' ')).toContain('lowered rail');
});
it('casts contact shadows only under occupied spans, without duplicating stacked bays',()=>{
 const c=config(),e=c.zoneOverrides.freeform.back.elements[0];e.height=30;
 c.zoneOverrides.freeform.back.elements.push({...e,id:'upper',y:40});
 const scene=prepareSpatialScene(new ClosetLayoutEngine(c).calculateLayout());expect(scene.contactShadows).toHaveLength(1);expect(Math.max(...scene.contactShadows[0].points.map(p=>p[0]))).toBe(30);
 c.zoneOverrides.freeform.back.elements.push({...e,id:'separate',x:60});expect(prepareSpatialScene(new ClosetLayoutEngine(c).calculateLayout()).contactShadows).toHaveLength(2);
});
it('reserves full mechanism travel in the camera frame before anything opens',()=>{
 for(const kind of FITTINGS){const e={...element(),fitting:defaultFitting(kind)},a=prepareSpatialScene(new ClosetLayoutEngine(config(e)).calculateLayout()),b=prepareSpatialScene(new ClosetLayoutEngine(config({...e,fitting:{...e.fitting,position:100}})).calculateLayout());expect(b.center).toEqual(a.center);expect(b.radius).toBeCloseTo(a.radius);expect(b.horizontalRadius).toBeCloseTo(a.horizontalRadius);}
});
it('places one full-height independent door over drawers and hanging without adding a cabinet body or capacity',()=>{
 const c=config({...element(),id:'drawer',kind:'drawer',height:24});c.zoneOverrides.freeform.back.elements.push({...element(),id:'hanging',kind:'short-hang',y:27,height:66});
 const body=new ClosetLayoutEngine(c).calculateLayout();c.zoneOverrides.freeform.back.elements.push({...element(),id:'full-door',frontOnly:true,front:{...defaultFront(),finish:'mirror'}});
 const covered=new ClosetLayoutEngine(c).calculateLayout();expect(constraintReport(covered).errors).toEqual([]);expect(covered.capacity).toEqual(body.capacity);expect(covered.totalStorage).toEqual(body.totalStorage);
 expect(prepareSpatialScene(covered).parts.filter(p=>p.kind==='back')).toHaveLength(prepareSpatialScene(body).parts.filter(p=>p.kind==='back').length);expect(fabricationParts(covered,DEFAULT_FABRICATION)).toEqual(fabricationParts(body,DEFAULT_FABRICATION));
 expect(designFromWall(covered.walls[0]).elements.find(e=>e.id==='full-door')?.frontOnly).toBe(true);expect(canonicalConfig(c).zoneOverrides?.freeform?.back?.elements.find(e=>e.id==='full-door')?.frontOnly).toBe(true);
 expect(closedFrontDrawerIds(covered).size).toBe(1);expect(cupboardSVG(c.zoneOverrides.freeform.back)).toContain('data-cabinet-front="hinged"');
});
it('coordinates a spanning sliding front with the fitting behind it and retracts blocked children',()=>{
 const e={...element(),x:32,id:'basket',fitting:defaultFitting('basket')},front={...element(),id:'door',width:64,frontOnly:true,front:{...defaultFront(),kind:'sliding' as const,hinge:'right' as const}},elements=[e,front];
 const opened=coordinatedCupboardMotion(elements,'basket',{fitting:{...e.fitting,position:100}});expect(opened[1].front?.opening).toBe(100);expect(opened[1].front?.hinge).toBe('left');expect(cupboardFitIssues({...design(),elements:opened},{wallId:'back',width:96,height:96,unitDepth:24})).toEqual([]);
 const closed=coordinatedCupboardMotion(opened,'door',{front:{...opened[1].front!,opening:0}});expect(closed[0].fitting?.position).toBe(0);
 expect(cupboardFitIssues({...design(),elements:[{...e,x:16},front]},{wallId:'back',width:96,height:96,unitDepth:24}).join(' ')).toContain('cannot expose');
 expect(cupboardFitIssues({...design(),elements:[e,{...front,front:{...front.front,kind:'fixed'}}]},{wallId:'back',width:96,height:96,unitDepth:24}).join(' ')).toContain('fixed panel covers');
});
it('uses the validated interior depth for carousel size and keeps the front at the cabinet face',()=>{
 const c=config({...element(),fitting:defaultFitting('corner-carousel')});c.planning={walls:{back:{baseboard:4}}};
 const layout=new ClosetLayoutEngine(c).calculateLayout(),z=layout.walls[0].zones[0];expect(z.fittingDepth).toBe(20);
 const tier=prepareSpatialScene(layout).parts.find(p=>p.kind==='carousel-tier')!;expect(Math.min(...tier.corners.map(p=>p[1]))).toBeGreaterThan(4);expect(Math.max(...tier.corners.map(p=>p[0]))-Math.min(...tier.corners.map(p=>p[0]))).toBeCloseTo(17);
 const door=cabinetFittingParts({...z,front:defaultFront()},24).find(p=>p.kind==='cabinet-door')!;expect(door.corners[0][1]).toBeCloseTo(24.1);
});
it('reserves lowered clothing depth and entered operator service clearance as well as the bare lift',()=>{
 const e={...element(),fitting:defaultFitting('pull-down-rail')};expect(fittingEnvelope(e,24).depth).toBeCloseTo(31.75);expect(fittingEnvelope(e,24,30).depth).toBeCloseTo(36.75);
 const c=config(e),plain=cabinetFittingReport(new ClosetLayoutEngine(c).calculateLayout()).sweeps[0].depth;c.planning={access:{minimumReach:20,maximumReach:72,drawerExtension:1,serviceClearance:6,plannedShelfKg:0,shelfRatedKg:0,maximumRatedSpan:0,ratingSource:''}};
 expect(cabinetFittingReport(new ClosetLayoutEngine(c).calculateLayout()).sweeps[0].depth).toBeCloseTo(plain+6);
});
it('mounts trouser rails above their garment drop and keeps telescoping runner stages overlapped',()=>{
 const e={...element(),fitting:{...defaultFitting('trouser-rack'),position:100}},parts=cabinetFittingParts(e,24),rail=parts.find(p=>p.kind==='trouser-rail')!;expect(rail.corners[0][2]).toBe(e.y+e.height-3);
 const fixed=parts.find(p=>p.kind==='runner')!,middle=parts.find(p=>p.kind==='runner-middle')!,inner=parts.find(p=>p.kind==='runner-inner')!;expect(middle.corners[0][1]).toBeLessThan(fixed.corners[2][1]);expect(inner.corners[0][1]).toBeLessThan(middle.corners[2][1]);
 expect(fittingFitIssues({...e,height:12},24).join(' ')).toContain('hanging height');
});

