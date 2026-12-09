import {fabricationReport} from './fabrication';
import type {ClosetConfiguration,ClosetType} from '@/types/closet';
import {ClosetLayoutEngine} from '@/engine/ClosetLayoutEngine';
import {decisionObjective} from './capacityScore';
import {alternativeIssues} from './roomGeometry';
export function wholeSpaceDesign(config:ClosetConfiguration){
 const currentType=config.closetType??'reach-in';
 const locked=!!config.planning?.wallSegments?.length||Object.keys(config.zoneOverrides?.freeform??{}).length>0||Object.values(config.zoneOverrides?.columns??{}).some(v=>v?.length),walkin=!['reach-in','wardrobe-wall'].includes(currentType);
 const families:ClosetType[]=locked?[currentType]:walkin?['walkin-single','walkin-l','walkin-u','corridor','island']:['reach-in','wardrobe-wall'];
 const planning={...config.planning,allocationMode:'adaptive' as const,searchBudget:64 as const},rejected:{type:ClosetType;issues:string[]}[]=[],candidates=[];
 for(const type of families){const layout=new ClosetLayoutEngine({...config,closetType:type,planning}).calculateLayout(),issues=alternativeIssues(layout).flatMap(([,rows])=>rows);if(issues.length){rejected.push({type,issues:[...new Set(issues)].slice(0,6)});continue;}const budget=config.planning?.budget,worksheet=budget?fabricationReport(layout):null,priced=!!worksheet&&worksheet.geometryApplied&&!worksheet.unplaced.length&&!worksheet.missingPrices.length&&worksheet.currency===budget?.currency;
 const quote=worksheet?{currency:worksheet.currency,total:worksheet.total,status:priced?'within-entered-budget':'budget-not-established'}:undefined;if(priced&&worksheet!.total>budget!.amount){rejected.push({type,issues:[`Entered estimate ${worksheet!.currency} ${worksheet!.total.toFixed(2)} exceeds the ${budget!.amount.toFixed(2)} budget. Unentered costs are not included.`]});continue;}
 const objective=decisionObjective(layout,config.userInfo.priorityItems),columns=layout.walls.reduce((n,w)=>n+w.zones.length,0);const geometryKey=JSON.stringify(layout.walls.filter(w=>w.zones.length).map(w=>({wallId:w.wallId,width:w.width,depth:w.unitDepth,zones:w.zones})));candidates.push({type,planning,objective,columns,capacity:layout.capacity,...(quote?{quote}:{}),geometryKey});}
 candidates.sort((a,b)=>a.objective.mustFitDeficit-b.objective.mustFitDeficit||a.objective.shortfall-b.objective.shortfall||a.columns-b.columns||Number(b.type===currentType)-Number(a.type===currentType)||a.type.localeCompare(b.type));
 const seen=new Set<string>(),distinct=candidates.filter(c=>{if(seen.has(c.geometryKey))return false;seen.add(c.geometryKey);return true;}).map(({geometryKey:_key,...c})=>c);
 return {examined:families.length,candidates:distinct.slice(0,3),rejected,locked,assumptions:'Counts use the displayed reference garment and shoe sizes unless you enter measurements. No supplier is required. Proposed designs need measured openings and site verification before construction.'};
}
