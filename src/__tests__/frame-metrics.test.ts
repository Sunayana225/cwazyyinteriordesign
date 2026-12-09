import {it,expect} from 'vitest';
import {FrameMetrics} from '@/lib/frameMetrics';
it('retains a bounded recent window while reporting every submitted frame and ignores invalid timings',()=>{
 const metrics=new FrameMetrics(20);for(let i=1;i<=100;i++)metrics.record(i);for(const v of [NaN,Infinity,-1])metrics.record(v);expect(metrics.stats()).toEqual({frames:100,samples:20,medianMs:91,p95Ms:100,maxMs:100});metrics.reset();expect(metrics.stats()).toEqual({frames:0,samples:0,medianMs:0,p95Ms:0,maxMs:0});metrics.record(0);expect(metrics.stats().frames).toBe(1);
});
it('bounds invalid and excessive diagnostic capacities',()=>{for(const n of [-1,0,NaN,Infinity,100000]){const metrics=new FrameMetrics(n);for(let i=0;i<1100;i++)metrics.record(i);expect(metrics.stats().samples).toBeGreaterThan(0);expect(metrics.stats().samples).toBeLessThanOrEqual(1000);}});

it('keeps the first submission separate from the rolling window and resets it explicitly',()=>{const m=new FrameMetrics(2);expect(m.firstSample()).toBeNull();m.record(NaN);m.record(0);m.record(10);m.record(20);expect(m.firstSample()).toBe(0);expect(m.stats().maxMs).toBe(20);m.reset();expect(m.firstSample()).toBeNull();m.record(7);expect(m.firstSample()).toBe(7);});
