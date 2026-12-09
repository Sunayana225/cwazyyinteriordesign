import {expect,it} from 'vitest';
import {COMPOSITIONS,cupboardComposition} from '@/lib/cupboardCompositions';
import {cupboardFitIssues,cupboardIssue} from '@/lib/freeform';
import {cupboardFromSketch} from '@/lib/cupboardSketch';
it('creates independently editable, nonoverlapping measured compositions',()=>{
 for(const [id] of COMPOSITIONS){const design=cupboardComposition(id,96,96);expect(cupboardIssue(design)).toBeNull();expect(cupboardFitIssues(design,{wallId:'back',width:96,height:96,unitDepth:24})).toEqual([]);expect(new Set(design.elements.map(e=>e.id)).size).toBe(design.elements.length);}
 const mixed=cupboardComposition('mixed',96,96);expect(mixed.elements.find(e=>e.kind==='long-hang')?.x).toBe(32);expect(mixed.elements.filter(e=>e.kind==='drawer').every(e=>e.x===0)).toBe(true);
});
it('leaves real fit warnings visible rather than pretending a small wall fits hanging',()=>{
 const design=cupboardComposition('mixed',48,60);expect(cupboardFitIssues(design,{wallId:'back',width:48,height:60,unitDepth:14}).length).toBeGreaterThan(0);
 expect(()=>cupboardComposition('mixed',NaN,96)).toThrow();expect(()=>cupboardFromSketch([],96,NaN)).toThrow();
});
