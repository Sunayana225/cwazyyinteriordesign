import {expect,it} from 'vitest';
import {SpatialInstanceUpload} from '@/renderer/spatialInstanceUpload';
it('uploads only changed bytes while keeping its snapshot independent of mutable packing storage',()=>{
 const tracker=new SpatialInstanceUpload(),data=new Float32Array(1800);let gpu=tracker.prepare(data)!.ranges[0].data.slice();
 data[100]=4;data[117]=9;const delta=tracker.prepare(data)!;
 expect(delta.full).toBe(false);expect(delta.ranges[0].offset).toBe(400);expect(delta.ranges[0].data.byteLength).toBe(72);
 gpu.set(delta.ranges[0].data,delta.ranges[0].offset/4);expect(gpu).toEqual(data);expect(tracker.prepare(data.slice())).toBeNull();
 data[100]=0;const reverse=tracker.prepare(data)!;gpu.set(reverse.ranges[0].data,reverse.ranges[0].offset/4);expect(gpu).toEqual(data);
});
it('replaces storage for broad edits and topology changes, including shrink and empty batches',()=>{
 const tracker=new SpatialInstanceUpload();tracker.prepare(new Float32Array(1800));
 const data=new Float32Array(1800).fill(2);expect(tracker.prepare(data)).toMatchObject({full:true,ranges:[{offset:0}]});
 for(const size of [1900,900,0,1800]){const next=new Float32Array(size).fill(3);expect(tracker.prepare(next)).toMatchObject({full:true,ranges:[{offset:0,data:next}]});expect(tracker.prepare(next)).toBeNull();}
});

it('sends separate distant ranges and bounds the number of driver calls',()=>{const tracker=new SpatialInstanceUpload(),data=new Float32Array(1800);tracker.prepare(data);data[1]=2;data[1700]=5;const change=tracker.prepare(data)!;expect(change.full).toBe(false);expect(change.ranges.map(r=>[r.offset,r.data.byteLength])).toEqual([[4,4],[6800,4]]);const gpu=new Float32Array(1800);for(const r of change.ranges)gpu.set(r.data,r.offset/4);expect(gpu).toEqual(data);for(let i=0;i<9;i++)data[50+i*100]=3;expect(tracker.prepare(data)!.full).toBe(true);expect(tracker.prepare(data)).toBeNull();});
