import type {ClosetConfiguration,PlanningOptions} from '@/types/closet';
import {ClosetLayoutEngine} from '@/engine/ClosetLayoutEngine';
import {constraintReport} from './constraintReport';
import {decisionObjective,betterObjective} from './capacityScore';
import {alternativeIssues} from './roomGeometry';
export interface DesignRemedy {title:string;evidence:string;patch:{planning:PlanningOptions};before:ReturnType<typeof decisionObjective>;after:ReturnType<typeof decisionObjective>;}
/** Evaluate explicit counterfactual cabinet changes against the captured model.
 * No room measurement, inventory requirement, or manual recipe is invented. */
export function designRemedies(config:ClosetConfiguration){
 const layout=new ClosetLayoutEngine(config).calculateLayout(),before=decisionObjective(layout,config.userInfo.priorityItems),known=new Set(constraintReport(layout).errors.map(issue=>issue.id)),roomKnown=new Set(alternativeIssues(layout).flatMap(([kind,issues])=>issues.map(issue=>kind+':'+issue)));
 const proposals:DesignRemedy[]=[],questions:string[]=[],seen=new Set<string>();let examined=0;
 for(const item of [...(config.planning?.storageItems??[])].sort((a,b)=>Number(!!b.mustFit)-Number(!!a.mustFit)||a.id.localeCompare(b.id))){
  const row=layout.capacity?.find(row=>row.itemId===item.id);if(!row||row.available>=row.required)continue;
  for(const wall of layout.walls.filter(w=>w.wallId!=='island-unit')){
   const baseboard=config.planning?.walls?.[wall.wallId]?.baseboard??0,back=config.planning?.fabrication?.backThickness??0,side=config.planning?.fabrication?.drawerSideThickness??.25;
   const required=(item.rotate&&item.method!=='hanging'?Math.min(item.depth,item.width):item.depth)+(item.method==='drawer'?6+2*side:item.method==='hanging'?2:0)+baseboard+back;
   if(required<=wall.unitDepth+.00001)continue;
   questions.push(`${item.name}: ${wall.label} has ${wall.unitDepth} in cabinet depth; its ${item.method} envelope needs at least ${required.toFixed(2)} in with the current allowances. Verify available depth before changing cabinetry.`);
   const key=wall.wallId+':'+required;if(required>120||seen.has(key)||examined>=6)continue;seen.add(key);examined++;
   const planning:PlanningOptions={...config.planning,walls:{...config.planning?.walls,[wall.wallId]:{...config.planning?.walls?.[wall.wallId],depth:required}}};
   const candidate=new ClosetLayoutEngine({...config,planning}).calculateLayout(),after=decisionObjective(candidate,config.userInfo.priorityItems);
   if(!betterObjective(after,before)||constraintReport(candidate).errors.some(issue=>!known.has(issue.id))||alternativeIssues(candidate).some(([kind,issues])=>issues.some(issue=>!roomKnown.has(kind+':'+issue))))continue;
   proposals.push({title:`Increase ${wall.label} cabinet depth to ${required.toFixed(2)} in`,evidence:`Tested for ${item.name}; cabinet depth ${wall.unitDepth} → ${required.toFixed(2)} in. Source item envelope ${item.width} × ${item.depth} × ${item.height} in. Recorded room dimensions and manual recipes are preserved; no new checked conflicts were found. Verify site clearances and supplier hardware.`,patch:{planning},before,after});
  }
 }
 proposals.sort((a,b)=>a.after.mustFitDeficit-b.after.mustFitDeficit||a.after.shortfall-b.after.shortfall||a.title.localeCompare(b.title));
 return {examined,proposals:proposals.slice(0,3),questions:[...new Set(questions)].slice(0,6),scope:'Only cabinet-depth remedies for measured collections were tested. Absence of a proposal does not prove the project impossible.'};
}
