import {describe,it,expect} from 'vitest';
import {placementSearchSteps,snapElement,elementCollisions,suggestElementPlacements,elementAlignment} from '@/lib/spatialEditing';
import {individualElements,reviewElements,transferElement} from '@/lib/spatialElements';
import {DEFAULT_CONFIG} from '@/lib/design';
import {ClosetLayoutEngine} from '@/engine/ClosetLayoutEngine';
import {renderSpatial} from '@/renderer/SpatialRenderer';
const wall={wallId:'back' as const,label:'Back',width:96,height:96,unitDepth:24,elevationRef:'A',zones:[]};
const element={id:'move',kind:'drawer' as const,x:24.4,y:3.4,width:20,height:8,label:'Moving'};
describe('spatial snapping, warnings and fixes',()=>{
 it('aligns independent elements precisely and respects locks, the plinth and island counter',()=>{
  expect(elementAlignment(element,wall,'left')).toEqual({x:0});expect(elementAlignment(element,wall,'centre')).toEqual({x:38});expect(elementAlignment(element,wall,'right')).toEqual({x:76});
  expect(elementAlignment(element,wall,'bottom')).toEqual({y:3});expect(elementAlignment(element,wall,'middle')).toEqual({y:45.5});expect(elementAlignment(element,wall,'top')).toEqual({y:88});
  expect(elementAlignment(element,{...wall,wallId:'island-unit'},'top')).toEqual({y:86.5});expect(elementAlignment({...element,locked:true},wall,'left')).toBeNull();expect(elementAlignment({...element,width:100},wall,'centre')).toBeNull();
 });
 it('snaps edges, centres, base and resize boundaries deterministically without mutation',()=>{
  const before={...element},other={...element,id:'neighbour',x:44,y:3};
  const result=snapElement(element,wall,[other],false,.5);expect(result.element.x).toBe(24);expect(result.element.y).toBe(3);expect(result.guides).toEqual([{wallId:'back',axis:'x',value:44},{wallId:'back',axis:'y',value:3}]);expect(element).toEqual(before);
  const resized=snapElement({...element,x:0,y:3,width:43.7,height:7.8},wall,[other],true,.5);expect(resized.element.width).toBe(44);expect(resized.element.height).toBeCloseTo(8);
  expect(snapElement(element,wall,[other],false,1,false)).toEqual({element,guides:[]});
 });
 it('does not magnetize another wall or an independent front layer',()=>{
  const front={...element,id:'front',frontOnly:true,x:70};expect(snapElement({...element,x:69.8,y:20},wall,[front],false,.3).guides).toEqual([]);
 });
 it('does not snap a centre onto a wall boundary when that leaves half the element outside',()=>{
  const snapped=snapElement({...element,x:85,y:0,width:24,height:6},wall,[],false,4);
  expect(snapped.guides.some(g=>g.axis==='x'&&g.value===96)).toBe(false);expect(snapped.element.y).toBe(3);
 });
 it('marks both overlapping elements, renders projected guides, and suggests only globally checked fixes',()=>{
  const base=new ClosetLayoutEngine(DEFAULT_CONFIG).calculateLayout(),designs=individualElements(base),a=designs.back!.elements.find(e=>e.kind==='drawer')!;
  const bad=transferElement(designs,'back',a.id,'back',{x:900}),collisions=elementCollisions(base,bad);expect(collisions.keys.length).toBeGreaterThan(0);expect(collisions.messages.join(' ')).toContain('outside');
  const before=structuredClone(bad),fixes=suggestElementPlacements(DEFAULT_CONFIG,base,bad,{wall:'back',id:a.id});expect(fixes.length).toBeGreaterThan(0);expect(fixes.length).toBeLessThanOrEqual(3);for(const fix of fixes)expect(reviewElements(DEFAULT_CONFIG,base,fix.designs).errors).toEqual([]);expect(bad).toEqual(before);
  const index=designs.back!.elements.findIndex(e=>e.id===a.id),overlap=transferElement(designs,'back',a.id,'back',{x:0,y:3});expect(elementCollisions(base,overlap).keys.length).toBeGreaterThan(1);
  const svg=renderSpatial(base,{compartments:true,collisionCompartments:[`back:${index}`],guides:[{wallId:'back',axis:'x',value:24}]});expect(svg).toContain('data-alignment-guide="x"');expect(svg).toContain('data-collision="true"');expect(svg).toContain('#b42318');
 });
 it('does not propose moving locked elements',()=>{
  const base=new ClosetLayoutEngine(DEFAULT_CONFIG).calculateLayout(),designs=individualElements(base),e=designs.back!.elements[0];e.locked=true;expect(suggestElementPlacements(DEFAULT_CONFIG,base,designs,{wall:'back',id:e.id})).toEqual([]);
 });
});

it('incremental placement search preserves checked results and can stop between candidate reviews',()=>{
 const config=structuredClone(DEFAULT_CONFIG),base=new ClosetLayoutEngine(config).calculateLayout(),designs=individualElements(base),wall=base.walls[0].wallId,element=designs[wall]!.elements[0],selection={wall,id:element.id};
 const before=structuredClone(designs),search=placementSearchSteps(config,base,designs,selection);let yields=0,step=search.next();
 while(!step.done){yields++;step=search.next();}
 expect(yields).toBeGreaterThan(0);expect(step.value).toEqual(suggestElementPlacements(config,base,designs,selection));expect(designs).toEqual(before);
 const cancelled=placementSearchSteps(config,base,designs,selection);cancelled.next();cancelled.return([]);expect(cancelled.next().done).toBe(true);expect(designs).toEqual(before);
});
