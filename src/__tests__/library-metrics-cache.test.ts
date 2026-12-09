import {afterEach,expect,it,vi} from 'vitest';
import {ClosetLayoutEngine} from '@/engine/ClosetLayoutEngine';
import {DEFAULT_CONFIG} from '@/lib/design';
import {designMetrics,libraryFilter} from '@/lib/libraryOrganization';
import type {SavedDesign} from '@/types/closet';
const record=(width:number):SavedDesign=>({id:'cache',name:'Collection',savedAt:'2026-11-03T00:00:00Z',config:{...structuredClone(DEFAULT_CONFIG),dimensions:{...DEFAULT_CONFIG.dimensions,width}}});
afterEach(()=>vi.restoreAllMocks());
it('shares fit work for restored copies, while preserving independent returned metrics',()=>{
 const spy=vi.spyOn(ClosetLayoutEngine.prototype,'calculateLayout'),a=record(213.125);
 const result=designMetrics(a),expected={...result};result.total=-1;
 expect(designMetrics({...structuredClone(a),id:'copy',name:'Renamed',pinnedOrder:2})).toEqual(expected);
 libraryFilter([a,structuredClone(a)],{folder:'',from:'',to:'',shortfalls:true,organizers:'missing'});
 expect(spy).toHaveBeenCalledTimes(1);
});
it('invalidates in-place measurement, inventory and organizer edits',()=>{
 const spy=vi.spyOn(ClosetLayoutEngine.prototype,'calculateLayout'),a=record(217.125);
 designMetrics(a);a.config.dimensions!.width+=1;designMetrics(a);
 a.config.wardrobe!.shirts+=100;designMetrics(a);
 a.config.drawerInteriors={};designMetrics(a);
 expect(spy).toHaveBeenCalledTimes(4);
});
it('evicts old configurations instead of retaining the whole library indefinitely',()=>{
 const a=record(221.125);designMetrics(a);
 for(let i=0;i<65;i++)designMetrics(record(300+i));
 const spy=vi.spyOn(ClosetLayoutEngine.prototype,'calculateLayout');designMetrics(a);
 expect(spy).toHaveBeenCalledTimes(1);
});
