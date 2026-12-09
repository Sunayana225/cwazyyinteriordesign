import {describe,it,expect} from 'vitest';
import {sameSpaceDesigns,explainSpaceOptions} from '@/lib/sameSpaceDesigns';
import {decisionObjective,betterObjective} from '@/lib/capacityScore';
import {DEFAULT_CONFIG,EMPTY_WARDROBE} from '@/lib/design';
import {alternativeIssues} from '@/lib/roomGeometry';
import {ClosetLayoutEngine} from '@/engine/ClosetLayoutEngine';
import {drawerTargets,defaultInterior} from '@/lib/drawers';
import {designFromWall} from '@/lib/cupboardCanvas';
import {cupboardFitIssues} from '@/lib/freeform';
const positions=(layout:ReturnType<ClosetLayoutEngine['calculateLayout']>)=>JSON.stringify(layout.walls.map(w=>[w.wallId,w.zones.map(z=>[z.type,z.x,z.y,z.width,z.height])]));
describe('same-space choices',()=>{
 it('moves hanging, shoes, shelves and drawers without changing the brief',()=>{
  const config=structuredClone(DEFAULT_CONFIG),before=structuredClone(config);
  const result=sameSpaceDesigns(config);
  expect(result.options).toHaveLength(6);
  expect(new Set(result.options.map(o=>positions(o.layout))).size).toBeGreaterThanOrEqual(3);
  const hanging:number[]=[],shoes:number[]=[],drawers:number[]=[],shelves:number[]=[];
  for(const option of result.options){
   expect(Object.keys(option.patch)).toEqual(['zoneOverrides']);
   const applied={...config,...option.patch};
   for(const field of ['dimensions','roomDimensions','wardrobe','shoes','userInfo','planning','closetType'] as const)expect(applied[field]).toEqual(config[field]);
   expect(option.layout.dimensions).toEqual(config.dimensions);
   expect(alternativeIssues(option.layout)).toEqual([]);
   for(const wall of option.layout.walls)expect(cupboardFitIssues(designFromWall(wall),wall,config.planning)).toEqual([]);
   expect(positions(new ClosetLayoutEngine(applied).calculateLayout())).toBe(positions(option.layout));
   const zones=option.layout.walls[0].zones;
   hanging.push(zones.find(z=>z.type==='long-hang')!.x);shoes.push(zones.find(z=>z.type==='shoe-shelves')!.x);
   drawers.push(zones.find(z=>z.type==='drawers')!.x);shelves.push(zones.find(z=>z.type==='top-shelves')!.x);
  }
  for(const coordinates of [hanging,shoes,drawers,shelves])expect(new Set(coordinates).size).toBeGreaterThan(1);
  expect(config).toEqual(before);expect(sameSpaceDesigns(config)).toEqual(result);
 });
 it('groups identical results and rejects physical conflicts',()=>{
  const c=structuredClone(DEFAULT_CONFIG);c.wardrobe={...EMPTY_WARDROBE,shirts:5};c.shoes={boots:0,heels:0,sneakers:0,flats:0};
  expect(sameSpaceDesigns(c).options).toHaveLength(1);
  c.planning={windows:[{id:'outside',wall:'back',offset:90,width:24,sill:36,height:36}]};
  expect(sameSpaceDesigns(c).options).toHaveLength(0);
 });
 it('improves the default inventory rather than trading away accessory fit for spare drawers',()=>{
  const current=new ClosetLayoutEngine(DEFAULT_CONFIG).calculateLayout(),result=sameSpaceDesigns(DEFAULT_CONFIG);
  const recommended=result.options.filter(o=>o.recommended);expect(recommended.length).toBeGreaterThan(0);
  for(const option of recommended){expect(betterObjective(option.objective,decisionObjective(current,DEFAULT_CONFIG.userInfo.priorityItems))).toBe(true);expect(option.layout.capacity?.find(r=>r.label==='Belts')?.available).toBeGreaterThanOrEqual(2);expect(option.examined).toBeLessThanOrEqual(60);expect(option.reason).toContain('Still short:');}
  expect(result.unassessed).toContain('Jewelry');
 });
 it('recommends protected demand before weighted shortage and reports ties without inventing a winner',()=>{
  const fit={total:1,covered:0,shortfalls:[],percent:0};
  const options=explainSpaceOptions([{objective:{mustFitDeficit:1,shortfall:0},fit,recommended:false,reason:''},{objective:{mustFitDeficit:0,shortfall:.5},fit,recommended:false,reason:''},{objective:{mustFitDeficit:0,shortfall:.5},fit,recommended:false,reason:''}]);
  expect(options.map(o=>o.recommended)).toEqual([false,true,true]);
 });
 it('protects freeform and allows further comparisons after selecting a recipe',()=>{
  const c=structuredClone(DEFAULT_CONFIG);c.zoneOverrides={freeform:{back:{version:1,width:96,height:96,elements:[]}}};
  expect(sameSpaceDesigns(c).options).toEqual([]);
  delete c.zoneOverrides.freeform;
  const first=sameSpaceDesigns(c).options[0];expect(sameSpaceDesigns({...c,...first.patch}).options.length).toBeGreaterThan(1);
 });
 it('retains organizer plans and reports affected drawers',()=>{
  const c=structuredClone(DEFAULT_CONFIG);const current=new ClosetLayoutEngine(c).calculateLayout();
  c.drawerInteriors=Object.fromEntries(drawerTargets(current).map(t=>[t.id,{...defaultInterior(t.drawer),name:'Keep my organizer'}]));
  for(const option of sameSpaceDesigns(c).options){expect(Object.values(option.patch.drawerInteriors!).map(p=>p.name)).toEqual(Object.values(c.drawerInteriors).map(p=>p.name));expect(option.organizerChanges.every(change=>['resized','unassigned'].includes(change.kind))).toBe(true);}
 });
 it.each(['walkin-l','walkin-u','corridor'] as const)('keeps %s walls and room envelope fixed',type=>{
  const c={...structuredClone(DEFAULT_CONFIG),closetType:type,roomDimensions:{roomWidth:200,roomDepth:180}};
  const current=new ClosetLayoutEngine(c).calculateLayout(),result=sameSpaceDesigns(c);expect(result.options.length).toBeGreaterThan(0);
  for(const option of result.options){expect(option.layout.walls.map(w=>[w.wallId,w.width,w.height,w.unitDepth])).toEqual(current.walls.map(w=>[w.wallId,w.width,w.height,w.unitDepth]));expect(alternativeIssues(option.layout)).toEqual([]);}
 });
});
