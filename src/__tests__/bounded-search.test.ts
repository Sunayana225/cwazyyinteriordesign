import {expect,it} from 'vitest';
import {distinctCandidates} from '@/lib/boundedSearch';
it('spends the validation budget on distinct placements despite repeated nearby proposals',()=>{
 const candidates=[...Array.from({length:40},()=>({id:'blocked',distance:0})),...Array.from({length:30},(_,i)=>({id:`repair-${i}`,distance:i+1}))];
 const before=structuredClone(candidates),selected=distinctCandidates(candidates,c=>c.id,c=>c.distance,24);
 expect(selected).toHaveLength(24);expect(selected[1].id).toBe('repair-0');expect(selected[23].id).toBe('repair-22');expect(new Set(selected.map(c=>c.id)).size).toBe(24);expect(candidates).toEqual(before);
});
it('keeps the best duplicate, preserves stable ties and rejects invalid budgets and scores',()=>{
 const candidates=[{id:'a',distance:3},{id:'b',distance:1},{id:'a',distance:1},{id:'bad',distance:NaN}];
 expect(distinctCandidates(candidates,c=>c.id,c=>c.distance,3)).toEqual([candidates[2],candidates[1]]);
 for(const limit of [0,-1,NaN,Infinity])expect(distinctCandidates(candidates,c=>c.id,c=>c.distance,limit)).toEqual([]);
});
it('keeps nearby repair coordinates even when they occur after thirty earlier elements',()=>{
 const coordinates=[...Array.from({length:60},(_,i)=>i),99.75,100,100.25];
 const selected=distinctCandidates(coordinates,String,x=>Math.abs(x-100),30);
 expect(selected.slice(0,3)).toEqual([100,99.75,100.25]);expect(selected).toHaveLength(30);
 expect(distinctCandidates([...coordinates].reverse(),String,x=>Math.abs(x-100),30)).toContain(100);
});
