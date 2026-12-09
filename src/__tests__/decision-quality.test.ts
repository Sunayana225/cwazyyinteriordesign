import {buildPrintDocument} from '@/engine/PDFExporter';
import {DEFAULT_PRINT} from '@/lib/printSettings';
import {it,expect} from 'vitest';
import {ClosetLayoutEngine} from '@/engine/ClosetLayoutEngine';
import {evaluationFixtures} from '@/evaluation/fixtures';
import {shortfallScore,decisionObjective} from '@/lib/capacityScore';
import {constraintReport} from '@/lib/constraintReport';
import {canonicalConfig,validConfig} from '@/lib/storage';

it('scores equivalent collection splits identically and never uses spare capacity to cancel deficits',()=>{
 const common={category:'accessories' as const,unit:'items'},missing={...common,label:'A',required:100,available:0};
 expect(shortfallScore({capacity:[missing,{...common,label:'B',required:2,available:2}]},[])).toBeCloseTo(shortfallScore({capacity:[missing,{...common,label:'B1',required:1,available:1},{...common,label:'B2',required:1,available:1}]},[]),12);
 expect(shortfallScore({capacity:[missing,{...common,label:'B',required:2,available:2000}]},[])).toBeCloseTo(100/102,12);
});
it('produces the same geometry, capacity and objective independently of collection order',()=>{
 const pairs=evaluationFixtures().filter(f=>f.id.startsWith('order-')),layouts=pairs.map(f=>new ClosetLayoutEngine(f.config).calculateLayout());
 expect(layouts[0].walls).toEqual(layouts[1].walls);expect(layouts[0].decision).toEqual(layouts[1].decision);
 expect([...layouts[0].capacity!].sort((a,b)=>a.label.localeCompare(b.label))).toEqual([...layouts[1].capacity!].sort((a,b)=>a.label.localeCompare(b.label)));
});
it('protects explicit required collections, persists their policy and bounds the expanded search',()=>{
 const config=evaluationFixtures().find(f=>f.id==='order-large-small')!.config;
 config.planning!.storageItems!.find(item=>item.id==='small')!.mustFit=true;
 config.planning!.searchBudget=192;const before=JSON.stringify(config),engine=new ClosetLayoutEngine(config),layout=engine.calculateLayout();
 expect(decisionObjective(layout,[]).mustFitDeficit).toBe(0);expect(layout.capacity!.find(row=>row.itemId==='small')?.available).toBeGreaterThanOrEqual(1);
 expect(layout.decision!.candidatesExamined).toBeLessThanOrEqual(192);expect(engine.calculateLayout()).toEqual(layout);expect(JSON.stringify(config)).toBe(before);
 expect(canonicalConfig(config).planning?.storageItems?.find(item=>item.id==='small')?.mustFit).toBe(true);expect(validConfig({...config,planning:{...config.planning,searchBudget:100000}})).toBe(false);
 expect(validConfig({...config,planning:{storageItems:[{...config.planning!.storageItems![0],mustFit:'yes'}]}})).toBe(false);
});
it('independently rejects tampered final geometry with stable IDs that do not depend on labels',()=>{
 const layout=new ClosetLayoutEngine(evaluationFixtures()[0].config).calculateLayout();const wall=layout.walls[0];
 wall.zones=[{type:'drawers',x:0,y:3,width:wall.width+10,height:90,drawers:[{width:500,height:12,depth:500,position:200,purpose:'test'}]}];
 const first=constraintReport(layout);expect(first.errors.some(result=>result.rule==='zone-envelope')).toBe(true);expect(first.errors.some(result=>result.rule==='drawer-envelope')).toBe(true);
 wall.label='Renamed';expect(constraintReport(layout).errors.map(result=>result.id)).toEqual(first.errors.map(result=>result.id));
});
it('checks window collisions and unmet required demand without relying on generation formulas',()=>{
 const layout=new ClosetLayoutEngine(evaluationFixtures()[0].config).calculateLayout();layout.planning={windows:[{id:'w',wall:'back',offset:0,width:48,sill:0,height:96}]};layout.capacity=[{itemId:'needed',mustFit:true,label:'Needed',required:3,available:1,unit:'items'}];
 const report=constraintReport(layout);expect(report.status).toBe('candidate-with-conflicts');expect(report.errors.some(result=>result.rule==='window-volume')).toBe(true);expect(report.errors.some(result=>result.rule==='required-demand')).toBe(true);
});

it('includes decision policy, search limits and validation scope in the captured print package',()=>{
 const config=evaluationFixtures()[0].config,layout=new ClosetLayoutEngine(config).calculateLayout();const html=buildPrintDocument([{config,layout,settings:DEFAULT_PRINT}]);expect(html).toContain('Design decision evidence');expect(html).toContain('semantic-groups-v2');expect(html).toContain('Global optimality is not established');expect(html).toContain('Structural safety');
});

it('detects invented measured capacities instead of trusting the generated capacity report',()=>{
 const config=evaluationFixtures().find(f=>f.id==='order-large-small')!.config,layout=new ClosetLayoutEngine(config).calculateLayout();const row=layout.capacity!.find(row=>row.itemId==='large')!;row.available=9999;expect(constraintReport(layout).errors.some(issue=>issue.rule==='measured-capacity')).toBe(true);
});

it('rejects duplicated drawer volumes even when each individual drawer fits the column',()=>{
 const layout=new ClosetLayoutEngine(evaluationFixtures()[0].config).calculateLayout();layout.walls[0].zones=[{type:'drawers',x:0,y:3,width:48,height:90,drawers:[{width:40,depth:18,height:8,position:5,purpose:'one'},{width:40,depth:18,height:8,position:5,purpose:'duplicate'}]}];expect(constraintReport(layout).errors.some(issue=>issue.rule==='drawer-intersection')).toBe(true);
});
