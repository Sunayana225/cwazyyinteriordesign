import {it,expect} from 'vitest';
import {matchElementDimensions,resizeElementDimension,stepElement} from '@/lib/spatialActions';
import {suggestElementPlacements} from '@/lib/spatialEditing';
import {individualElements,reviewElements} from '@/lib/spatialElements';
import {ClosetLayoutEngine} from '@/engine/ClosetLayoutEngine';
import {DEFAULT_CONFIG,EMPTY_WARDROBE} from '@/lib/design';
import type {ElementDesigns} from '@/lib/spatialElements';
const shelf={id:'silk',kind:'shelves' as const,x:12.1,y:3,width:24,height:24,label:'Silk',count:1,shelfDepth:22};
const designs:ElementDesigns={back:{version:1,width:96,height:96,elements:[shelf,{...shelf,id:'linen',x:50,width:30,height:36,locked:true}]}};
const selection={wall:'back' as const,id:'silk'},reference={wall:'back' as const,id:'linen'};
it('matches either dimension or both while preserving position, identity, hardware and neighbours',()=>{
 const before=structuredClone(designs);
 for(const dimension of ['width','height','both'] as const){const next=matchElementDimensions(designs,selection,reference,dimension),e=next.back!.elements[0];expect(e).toEqual({...shelf,width:dimension==='height'?24:30,height:dimension==='width'?24:36});expect(next.back!.elements[1]).toBe(designs.back!.elements[1]);}
 expect(designs).toEqual(before);
});
it('rejects locked targets, missing or invalid references and ignores equivalent matching',()=>{
 expect(matchElementDimensions(designs,reference,selection,'both')).toBe(designs);expect(matchElementDimensions(designs,selection,selection,'both')).toBe(designs);expect(matchElementDimensions(designs,selection,{...reference,id:'absent'},'both')).toBe(designs);
 const invalid=structuredClone(designs);invalid.back!.elements[1].width=NaN;expect(matchElementDimensions(invalid,selection,reference,'both')).toBe(invalid);
 expect(matchElementDimensions(designs,selection,{...reference,id:'silk'},'height')).toBe(designs);
});
it('steps exact decimals without drifting or changing the orthogonal coordinate',()=>{
 let e={...shelf,y:3.123456789};for(let i=0;i<10;i++)e={...e,...stepElement(e,'right',.25)!};expect(e.x).toBe(14.6);expect(e.y).toBe(shelf.y+.123456789);expect(shelf.x).toBe(12.1);
 expect(stepElement({...shelf,x:1200},'right',1)).toBeNull();expect(stepElement({...shelf,x:0},'left',1)).toBeNull();expect(stepElement({...shelf,width:1200},'right',1,true)).toBeNull();expect(stepElement({...shelf,height:1},'down',1,true)).toBeNull();expect(stepElement({...shelf,locked:true},'up',1)).toBeNull();expect(stepElement(shelf,'up',NaN)).toBeNull();
});
function fixture(){const config={...structuredClone(DEFAULT_CONFIG),closetType:'walkin-l' as const,roomDimensions:{roomWidth:200,roomDepth:180},wardrobe:{...EMPTY_WARDROBE},shoes:{boots:0,heels:0,sneakers:0,flats:0},zoneOverrides:{freeform:{back:{version:1 as const,width:200,height:96,elements:[{...shelf,x:12}]},left:{version:1 as const,width:156,height:96,elements:[{...shelf,id:'other',x:60}]}}}};const base=new ClosetLayoutEngine(config).calculateLayout();return {config,base,designs:individualElements(base,config.zoneOverrides.freeform)};}
it('finds only fully checked placements on the requested wall without changing size or source',()=>{
 const {config,base,designs}=fixture(),before=structuredClone(designs),proposals=suggestElementPlacements(config,base,designs,selection,{wall:'left',preserveSize:true,excludeUnchanged:true});expect(proposals.length).toBeGreaterThan(0);expect(proposals.length).toBeLessThanOrEqual(3);
 for(const p of proposals){expect(p.wall).toBe('left');expect(p.designs.left!.elements.find(e=>e.id==='silk')).toMatchObject({width:24,height:24,id:'silk',shelfDepth:22});expect(reviewElements(config,base,p.designs).errors).toEqual([]);}expect(designs).toEqual(before);
});
it('does not present an unchanged position or shrink an oversized part to fit the target',()=>{
 const {config,base,designs}=fixture(),proposals=suggestElementPlacements(config,base,designs,selection,{wall:'back',preserveSize:true,excludeUnchanged:true});for(const p of proposals){const e=p.designs.back!.elements.find(e=>e.id==='silk')!;expect(e.x!==12||e.y!==3).toBe(true);}
 designs.back!.elements[0].width=180;expect(suggestElementPlacements(config,base,designs,selection,{wall:'left',preserveSize:true})).toEqual([]);expect(suggestElementPlacements(config,base,designs,selection,{wall:'right',preserveSize:true})).toEqual([]);
});

it('links exact width and height edits while preserving a non-square ratio',()=>{
 const e={...shelf,width:24,height:36};expect(resizeElementDimension(e,'width',30,true)).toEqual({width:30,height:45});expect(resizeElementDimension(e,'height',18,true)).toEqual({width:12,height:18});expect(e.width).toBe(24);
});
it('independent exact sizing changes only the requested dimension',()=>{expect(resizeElementDimension({...shelf,height:36},'width',30)).toEqual({width:30,height:36});});
it('rejects linked sizes outside either dimension boundary rather than silently clipping',()=>{
 const e={...shelf,width:24,height:36};for(const value of [0,NaN,Infinity,801])expect(resizeElementDimension(e,'width',value,true)).toBeNull();expect(resizeElementDimension(e,'height',1,true)).toBeNull();expect(resizeElementDimension(e,'width',800,true)).toEqual({width:800,height:1200});
});
it('exact sizing cannot edit locked, invalid or unchanged elements',()=>{expect(resizeElementDimension({...shelf,locked:true},'width',30,true)).toBeNull();expect(resizeElementDimension({...shelf,height:0},'width',30,true)).toBeNull();expect(resizeElementDimension(shelf,'width',24,true)).toBeNull();});
