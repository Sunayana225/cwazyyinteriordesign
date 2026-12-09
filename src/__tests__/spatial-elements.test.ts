import {describe,it,expect} from 'vitest';
import {DEFAULT_CONFIG,EMPTY_WARDROBE} from '@/lib/design';
import {ClosetLayoutEngine} from '@/engine/ClosetLayoutEngine';
import {individualElements,reviewElements,transferElement} from '@/lib/spatialElements';
import {canonicalCupboard,cupboardIssue} from '@/lib/freeform';
import {renderFloorPlan} from '@/renderer/FloorPlanRenderer';
import {renderSpatial,prepareSpatialScene,spatialWallPoint,projectSpatialPoint,spatialWallCoordinates} from '@/renderer/SpatialRenderer';

describe('individual 3D elements',()=>{
 it.each(['shelf','drawer','hanging'] as const)('preserves measured %s collection packing through conversion',method=>{
  const config={...structuredClone(DEFAULT_CONFIG),wardrobe:{...EMPTY_WARDROBE},shoes:{boots:0,heels:0,sneakers:0,flats:0},planning:{storageItems:[{id:'measured',name:'Scarves',quantity:30,width:3,depth:5,height:2,method,category:'accessories' as const,rotate:true,layers:1,collection:'custom' as const}]}};
  const base=new ClosetLayoutEngine(config).calculateLayout(),review=reviewElements(config,base,individualElements(base));expect(review.errors).toEqual([]);expect(review.layout.capacity).toEqual(base.capacity);
 });
 it.each(['reach-in','wardrobe-wall','walkin-single','walkin-l','walkin-u','corridor','island'] as const)('imports %s without physical conflicts or worsening inventory fit',closetType=>{
  const config={...structuredClone(DEFAULT_CONFIG),closetType,roomDimensions:{roomWidth:220,roomDepth:220}},base=new ClosetLayoutEngine(config).calculateLayout(),review=reviewElements(config,base,individualElements(base));expect(review.errors).toEqual([]);expect(review.score).toBeCloseTo(review.before);
 });
 it('splits every drawer and shelf without changing entered inventory capacity',()=>{
  const base=new ClosetLayoutEngine(DEFAULT_CONFIG).calculateLayout(),designs=individualElements(base),review=reviewElements(DEFAULT_CONFIG,base,designs),elements=designs.back!.elements;
  expect(review.errors).toEqual([]);expect(review.layout.capacity).toEqual(base.capacity);
  expect(elements.filter(e=>e.kind==='drawer')).toHaveLength(base.totalStorage.drawerCount);
  expect(elements.filter(e=>e.kind==='shelves'||e.kind==='shoe-shelves')).toHaveLength(base.walls.flatMap(w=>w.zones).reduce((sum,z)=>sum+(z.shelves?.length??0),0));
  expect(new Set(elements.map(e=>e.id)).size).toBe(elements.length);
  expect(cupboardIssue(canonicalCupboard(designs.back!))).toBeNull();
  expect(canonicalCupboard(designs.back!).elements.find(e=>e.shelfAllowance!==undefined)?.shelfAllowance).toBeDefined();
 });
 it('resizes one drawer independently, recalculates fit and rejects outside placements',()=>{
  const base=new ClosetLayoutEngine(DEFAULT_CONFIG).calculateLayout(),designs=individualElements(base),before=structuredClone(designs),drawer=designs.back!.elements.find(e=>e.kind==='drawer')!;
  const changed=transferElement(designs,'back',drawer.id,'back',{width:drawer.width-2,label:'Edited drawer'});
  expect(designs).toEqual(before);expect(changed.back!.elements.filter(e=>e.id!==drawer.id)).toEqual(designs.back!.elements.filter(e=>e.id!==drawer.id));
  expect(reviewElements(DEFAULT_CONFIG,base,changed).score).toBeGreaterThanOrEqual(reviewElements(DEFAULT_CONFIG,base,designs).score);
  expect(reviewElements(DEFAULT_CONFIG,base,transferElement(designs,'back',drawer.id,'back',{x:900})).errors.some(e=>e.includes('outside'))).toBe(true);
 });
 it('moves an individual shelf between walls with stable identity and preserves locks after reopening',()=>{
  const config=structuredClone(DEFAULT_CONFIG);config.closetType='walkin-l';config.roomDimensions={roomWidth:200,roomDepth:180};config.zoneOverrides={freeform:{back:{version:1,width:200,height:96,elements:[{id:'travel',kind:'shelves',x:0,y:3,width:30,height:24,label:'Travel',count:1}]},left:{version:1,width:156,height:96,elements:[{id:'daily',kind:'shelves',x:60,y:3,width:30,height:24,label:'Daily',count:1,locked:true}]}}};
  const base=new ClosetLayoutEngine(config).calculateLayout(),designs=individualElements(base,config.zoneOverrides.freeform),moved=transferElement(designs,'back','travel','left',{x:0,y:3});
  expect(moved.back!.elements).toHaveLength(0);expect(moved.left!.elements.find(e=>e.id==='travel')?.label).toBe('Travel');expect(reviewElements(config,base,moved).errors).toEqual([]);
  expect(transferElement(designs,'left','daily','back',{x:0})).toBe(designs);
  const reviewed=reviewElements(config,base,moved),reopened=individualElements(reviewed.layout,reviewed.patch.zoneOverrides.freeform);expect(reopened.left!.elements.find(e=>e.id==='travel')?.id).toBe('travel');
 });
 it('maps screen projection back to wall-local position for standard and angled walls',()=>{
  const layout=new ClosetLayoutEngine({...DEFAULT_CONFIG,closetType:'walkin-l',roomDimensions:{roomWidth:200,roomDepth:180}}).calculateLayout(),scene=prepareSpatialScene(layout);
  for(const wall of layout.walls)for(const angle of [-40,35]){const p=projectSpatialPoint(spatialWallPoint(layout,wall,31,47),scene.center,angle,30),q=spatialWallCoordinates(layout,wall,scene.center,angle,30,p)!;expect(q.x).toBeCloseTo(31);expect(q.y).toBeCloseTo(47);}
 });
});
describe('architectural floor plan presentation',()=>{
 it.each(['luxury','technical','blueprint'] as const)('draws %s with dimensions, title block and local patterns',presentation=>{
  const layout=new ClosetLayoutEngine({...DEFAULT_CONFIG,closetType:'walkin-l',roomDimensions:{roomWidth:160,roomDepth:150}}).calculateLayout();
  const svg=renderFloorPlan(layout,{roomWidth:160,roomDepth:150,unitDepth:24,presentation,idPrefix:'test-plan'});
  expect(svg).toContain(`data-plan-presentation="${presentation}"`);expect(svg).toContain('data-plan-title-block');expect(svg).toContain('data-plan-dimension');expect(svg).toContain('data-elevation-reference');expect(svg).toContain('NOT TO PRINT SCALE');
  const ids=[...svg.matchAll(/\sid="([^"]+)"/g)].map(m=>m[1]);for(const match of svg.matchAll(/url\(#([^)]*)\)/g))expect(ids).toContain(match[1]);expect(svg).not.toMatch(/NaN|Infinity|(?:href|src)="https?:\/\//g);
 });
});
it('exposes independent doors and mirrors for selection without adding them to legacy bay rearrangement',()=>{
 const layout=new ClosetLayoutEngine(DEFAULT_CONFIG).calculateLayout(),wall=layout.walls[0];
 wall.zones.push({...wall.zones[0],frontOnly:true,userLabel:'Mirror face',elementId:'mirror-front',front:{kind:'hinged',finish:'mirror',hinge:'left',opening:0}});
 const individual=renderSpatial(layout,{compartments:true,elementEditing:true});
 expect(individual).toContain('data-element-layer="front"');expect(individual).toContain('aria-label="Move Mirror face on BACK WALL"');
 expect(renderSpatial(layout,{compartments:true})).not.toContain('aria-label="Move Mirror face on BACK WALL"');
});
it('limits resize chrome to the selected element with a scale-independent touch hit area',()=>{
 const layout=new ClosetLayoutEngine(DEFAULT_CONFIG).calculateLayout();
 expect(renderSpatial(layout,{compartments:true,elementEditing:true})).not.toContain('data-spatial-resize=');
 const svg=renderSpatial(layout,{compartments:true,elementEditing:true,selectedCompartment:'back:0'});
 expect(svg.match(/data-spatial-resize=/g)).toHaveLength(1);expect(svg).toContain('stroke-width="24" vector-effect="non-scaling-stroke" pointer-events="all"');
});

it('preserves scene ordering and neighbour identity when editing a compartment on its current wall',()=>{
 const base=new ClosetLayoutEngine(DEFAULT_CONFIG).calculateLayout(),designs=individualElements(base),elements=designs.back!.elements,first=elements[0],next=transferElement(designs,'back',first.id,'back',{label:'Edited first',x:first.x+.25});
 expect(next.back!.elements.map(e=>e.id)).toEqual(elements.map(e=>e.id));expect(next.back!.elements[0].label).toBe('Edited first');expect(next.back!.elements[1]).toBe(elements[1]);expect(designs.back!.elements[0]).toBe(first);expect(first.label).not.toBe('Edited first');
});
it('ignores empty and equivalent same-wall changes rather than creating redundant revisions',()=>{
 const base=new ClosetLayoutEngine(DEFAULT_CONFIG).calculateLayout(),designs=individualElements(base),first=designs.back!.elements[0];expect(transferElement(designs,'back',first.id,'back',{})).toBe(designs);expect(transferElement(designs,'back',first.id,'back',{x:first.x,label:first.label})).toBe(designs);
});
