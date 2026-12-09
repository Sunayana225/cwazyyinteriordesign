import {it,expect} from 'vitest';
import {supportedShelfCount,withShelfSupports} from '@/lib/shelfSupports';
import {ClosetLayoutEngine} from '@/engine/ClosetLayoutEngine';
import {DEFAULT_CONFIG,EMPTY_WARDROBE} from '@/lib/design';
import {spatialParts} from '@/renderer/SpatialRenderer';
import {shoeColumnWidth,shoeShelves} from '@/lib/shoePlanning';
import type {ClosetZone} from '@/types/closet';

it('counts whole items within clear bays instead of across divider panels',()=>{
  expect(supportedShelfCount(60,[],10)).toBe(5);
  expect(supportedShelfCount(60,[30],10)).toBe(4);
  expect(supportedShelfCount(60,[30],29)).toBe(0);
  expect(supportedShelfCount(60,[30],28)).toBe(1);
});

it('applies support losses before spending demand and carries remaining bags to later spans',()=>{
  const config=structuredClone(DEFAULT_CONFIG);config.dimensions.width=132;
  config.wardrobe={...EMPTY_WARDROBE,bags:18};config.shoes={boots:0,heels:0,sneakers:0,flats:0};
  config.planning={bagDimensions:{width:10},windows:[{id:'split',wall:'back',offset:60,width:12,sill:24,height:24}]};
  const layout=new ClosetLayoutEngine(config).calculateLayout();
  const first=layout.zones.filter(z=>z.x<60),second=layout.zones.filter(z=>z.x>=72);
  expect(first.flatMap(z=>z.shelves??[]).filter(s=>s.purpose==='bags').reduce((n,s)=>n+s.count,0)).toBe(16);
  expect(second.flatMap(z=>z.shelves??[]).some(s=>s.purpose==='bags'&&s.count>0)).toBe(true);
  const supports=layout.zones.reduce((n,z)=>n+(z.supports?.length??0),0);
  expect(spatialParts(layout).filter(p=>p.kind==='support')).toHaveLength(supports);
});

it('does not mutate existing shelves or count an oversized bag through a support',()=>{
  const zone:ClosetZone={type:'top-shelves',x:0,y:3,width:60,height:93,shelves:[{height:2,depth:16,spacing:14,count:1,purpose:'bags'}]};
  const snapshot=structuredClone(zone);
  expect(withShelfSupports([zone],{bagDimensions:{width:29}})[0].shelves![0].count).toBe(0);
  expect(zone).toEqual(snapshot);
});

it('uses clear shelf width for support limits and preserves a measured bag bay near the threshold',()=>{
  const zone:ClosetZone={type:'top-shelves',x:0,y:3,width:32.125,height:93,shelves:[{height:2,depth:16,spacing:31,count:1,purpose:'bags'}]};
  const fitted=withShelfSupports([zone],{bagDimensions:{width:28.125}})[0];
  expect(fitted.supports).toBeUndefined();expect(fitted.shelves![0].count).toBe(1);
});

it('chooses shoe widths using the same divided bays as generation',()=>{
  const shoes={boots:20,heels:0,sneakers:0,flats:0};
  const width=shoeColumnWidth(shoes,93,96);
  expect(width).toBe(61);
  expect(shoeShelves(shoes,93,width).reduce((n,s)=>n+s.count,0)).toBeGreaterThanOrEqual(20);
  expect(shoeShelves(shoes,93,width-.125).reduce((n,s)=>n+s.count,0)).toBeLessThan(20);
});
