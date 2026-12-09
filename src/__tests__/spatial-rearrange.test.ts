import {describe,it,expect} from 'vitest';
import {ClosetLayoutEngine} from '@/engine/ClosetLayoutEngine';
import {DEFAULT_CONFIG,EMPTY_WARDROBE} from '@/lib/design';
import {rearrangeSpatial} from '@/lib/spatialRearrange';
import {renderSpatial} from '@/renderer/SpatialRenderer';
describe('checked spatial rearrangement',()=>{
 it('moves an automatic bay with its hanging and drawer contents without mutating the source',()=>{
  const config=structuredClone(DEFAULT_CONFIG),before=structuredClone(config),current=new ClosetLayoutEngine(config).calculateLayout(),wall=current.walls[0];
  const a=wall.zones.findIndex(z=>z.type==='long-hang'),b=wall.zones.findIndex(z=>z.type==='shoe-shelves');
  const result=rearrangeSpatial(config,current,wall.wallId,a,b);expect(result.error).toBeUndefined();expect(result.patch?.zoneOverrides?.columns?.back?.some(c=>c.type==='long-hang')).toBe(true);expect(config).toEqual(before);
  expect(result.layout?.walls[0].zones.find(z=>z.type==='long-hang')?.x).not.toBe(wall.zones[a].x);
  expect(rearrangeSpatial(config,current,wall.wallId,a,a).error).toBeTruthy();
 });
 it('swaps canvas compartments, retains identities, rejects locked and overflowing swaps',()=>{
  const config=structuredClone(DEFAULT_CONFIG);config.wardrobe={...EMPTY_WARDROBE};config.zoneOverrides={freeform:{back:{version:1,width:96,height:96,elements:[{id:'a',kind:'shelves',x:0,y:3,width:40,height:60,label:'Left'},{id:'b',kind:'shelves',x:40,y:3,width:40,height:60,label:'Right'}]}}};
  const layout=new ClosetLayoutEngine(config).calculateLayout(),moved=rearrangeSpatial(config,layout,'back',0,1);expect(moved.error).toBeUndefined();
  expect(moved.patch?.zoneOverrides?.freeform?.back?.elements.map(e=>[e.id,e.x,e.label])).toEqual([['a',40,'Left'],['b',0,'Right']]);
  config.zoneOverrides.freeform!.back!.elements[0].locked=true;expect(rearrangeSpatial(config,layout,'back',0,1).error).toContain('Locked');
  config.zoneOverrides.freeform!.back!.elements[0].locked=false;config.zoneOverrides.freeform!.back!.elements[0].width=60;
  expect(rearrangeSpatial(config,layout,'back',0,1).error).toContain('rejected');
 });
 it('exposes focusable projected compartments only in explicit rearrangement mode',()=>{
  const layout=new ClosetLayoutEngine(DEFAULT_CONFIG).calculateLayout();
  expect(renderSpatial(layout)).not.toContain('data-spatial-compartment');
  const svg=renderSpatial(layout,{compartments:true,angle:0});expect(svg).toContain('data-spatial-compartment="back:0"');expect(svg).toContain('role="button" tabindex="0"');
  expect(renderSpatial(layout,{compartments:true,hiddenWalls:['back']})).not.toContain('data-spatial-compartment');
 });
});
