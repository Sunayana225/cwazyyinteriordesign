import {it,expect} from 'vitest';
import {LatestQueue} from '@/lib/latestQueue';
it('runs one job, coalesces pending edits and never applies a stale result',()=>{
 const calls:Array<[string,number]>=[],queue=new LatestQueue<string>((v,id)=>calls.push([v,id]));queue.submit('first');queue.submit('second');queue.submit('latest');expect(calls).toEqual([['first',1]]);expect(queue.complete(99)).toBeNull();expect(queue.complete(1)).toBeNull();expect(calls).toEqual([['first',1],['latest',3]]);expect(queue.complete(3)).toBe('latest');expect(queue.complete(3)).toBeNull();
});
it('disposal prevents queued work and late callbacks from restarting a job',()=>{
 const calls:string[]=[],queue=new LatestQueue<string>(v=>calls.push(v));queue.submit('running');queue.submit('pending');queue.dispose();queue.submit('after-close');expect(queue.complete(1)).toBeNull();expect(queue.current(1)).toBe(false);expect(calls).toEqual(['running']);
});
