import {it,expect} from 'vitest';
import {DEFAULT_CONFIG} from '@/lib/design';
import {ClosetLayoutEngine} from '@/engine/ClosetLayoutEngine';
import {DEFAULT_ACCESS,accessReport,drawerSweeps} from '@/lib/accessPlanning';
import {canonicalConfig,validConfig} from '@/lib/storage';
import {workspaceReview} from '@/lib/workspaceReview';
import {alternativeIssues} from '@/lib/roomGeometry';
import {renderFloorPlan} from '@/renderer/FloorPlanRenderer';

it('keeps access opt-in and persists validated personal assumptions',()=>{
 const c=structuredClone(DEFAULT_CONFIG);expect(accessReport(new ClosetLayoutEngine(c).calculateLayout()).active).toBe(false);
 c.planning={access:{...DEFAULT_ACCESS}};expect(canonicalConfig(c).planning?.access).toEqual(DEFAULT_ACCESS);
 for(const patch of [{maximumReach:-1},{drawerExtension:0},{minimumReach:100},{plannedShelfKg:NaN},{ratingSource:12}])expect(validConfig({...c,planning:{access:{...DEFAULT_ACCESS,...patch}}})).toBe(false);
});
it('checks all drawer opening spaces against obstacles, the door, and opposite cabinets',()=>{
 const c=structuredClone(DEFAULT_CONFIG);c.closetType='walkin-u';c.roomDimensions={roomWidth:108,roomDepth:144};c.planning={access:{...DEFAULT_ACCESS,serviceClearance:40},door:{wall:'front',offset:0,width:60,hinge:'left',swing:'in',check:'sector'}};
 const layout=new ClosetLayoutEngine(c).calculateLayout(),sweeps=drawerSweeps(layout);expect(sweeps.length).toBeGreaterThan(0);
 const s=sweeps[0];layout.planning!.obstacles=[{id:'chair',label:'Chair',x:s.x,y:s.y,width:2,depth:2}];
 const report=accessReport(layout);expect(report.conflicts.some(message=>message.includes('Chair'))).toBe(true);expect(report.conflicts.some(message=>message.includes('door swing'))).toBe(true);
 expect(alternativeIssues(layout).find(([group])=>group==='access')).toBeTruthy();expect(workspaceReview('designer',layout).issues).toEqual(expect.arrayContaining(report.conflicts));
 expect(renderFloorPlan(layout,{roomWidth:108,roomDepth:144,unitDepth:24})).toContain('data-drawer-sweep');
});
it('detects opposing simultaneous drawer access and reports reach and unverified loads',()=>{
 const layout=new ClosetLayoutEngine(DEFAULT_CONFIG).calculateLayout();layout.closetType='corridor';layout.roomDimensions={roomWidth:72,roomDepth:120};layout.planning={access:{...DEFAULT_ACCESS,maximumReach:40,plannedShelfKg:20}};
 layout.walls=[{wallId:'corridor-a',label:'LEFT',elevationRef:'A',width:120,height:96,unitDepth:24,zones:[{type:'drawers',x:0,y:3,width:40,height:90,drawers:[{position:30,height:8,width:36,depth:18,purpose:'test'}],shelves:[{height:80,depth:20,spacing:9,count:1,purpose:'test'}]}]},{wallId:'corridor-b',label:'RIGHT',elevationRef:'B',width:120,height:96,unitDepth:24,zones:[{type:'drawers',x:0,y:3,width:40,height:90,drawers:[{position:30,height:8,width:36,depth:18,purpose:'test'}]}]}];
 const report=accessReport(layout);expect(report.conflicts.some(message=>message.includes('simultaneous'))).toBe(true);expect(report.reachWarnings.some(message=>message.includes('83.00'))).toBe(true);expect(report.loadWarnings.some(message=>message.includes('reference'))).toBe(true);
 layout.planning.access={...DEFAULT_ACCESS,shelfRatedKg:10,ratingSource:'Supplier XYZ 40-inch span',maximumRatedSpan:40,plannedShelfKg:20};expect(accessReport(layout).loadWarnings.some(message=>message.includes('exceeds the entered 10'))).toBe(true);
 layout.planning.access.plannedShelfKg=5;expect(accessReport(layout).loadWarnings).toEqual([]);
});
