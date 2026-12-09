import {it,expect} from 'vitest';
import {evaluationFixtures} from '@/evaluation/fixtures';
import {designRemedies} from '@/lib/designRemedies';
import {ClosetLayoutEngine} from '@/engine/ClosetLayoutEngine';
import {constraintReport} from '@/lib/constraintReport';
it('offers an evaluated, reversible depth remedy using measured evidence and preserves source inputs',()=>{
 const config=evaluationFixtures().find(f=>f.id==='order-large-small')!.config;config.planning!.storageItems=[{id:'deep',name:'Deep boxes',quantity:2,width:8,depth:30,height:5,method:'drawer',category:'accessories',rotate:false,layers:1,mustFit:true}];
 const before=JSON.stringify(config),result=designRemedies(config);expect(result.proposals.length).toBeGreaterThan(0);expect(result.examined).toBeLessThanOrEqual(6);expect(JSON.stringify(config)).toBe(before);
 const proposal=result.proposals[0];expect(proposal.after.mustFitDeficit).toBe(0);expect(proposal.before.mustFitDeficit).toBe(2);expect(proposal.evidence).toContain('8 × 30 × 5');
 const applied=new ClosetLayoutEngine({...config,...proposal.patch}).calculateLayout();expect(constraintReport(applied).errors).toEqual([]);expect(applied.roomDimensions).toEqual(new ClosetLayoutEngine(config).calculateLayout().roomDimensions);
});
it('does not invent room dimensions or propose depths beyond the supported envelope',()=>{
 const config=evaluationFixtures().find(f=>f.id==='order-large-small')!.config;config.planning!.storageItems=[{id:'deep',name:'Oversized',quantity:1,width:8,depth:120,height:5,method:'drawer',category:'accessories',rotate:false,layers:1,mustFit:true}];
 const result=designRemedies(config);expect(result.proposals).toEqual([]);expect(result.questions[0]).toContain('Verify available depth');expect(result.scope).toContain('does not prove');
});
