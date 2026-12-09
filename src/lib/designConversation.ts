import {fabricationReport} from './fabrication';
import {hardwareReport} from './hardwareReport';
import {toleranceReport} from './toleranceReport';
import type {ClosetConfiguration,PlanningOptions} from '@/types/closet';
import {ClosetLayoutEngine} from '@/engine/ClosetLayoutEngine';
import {decisionObjective} from './capacityScore';
import {constraintReport} from './constraintReport';
import {validConfig,canonicalConfig} from './storage';
import {alternativeIssues} from './roomGeometry';
import {segmentCirculation} from './segmentCirculation';
import {MEASUREMENT_MINIMUMS} from './measurementPolicy';
export interface DesignAction {kind:'wall-depth'|'wall-priority'|'clearance-target'|'window-strategy'|'search-budget'|'inventory-count';wallId:string|null;value:number|null;choice:string|null;}
export interface ConversationReply {answer:string;questions:string[];evidence:string[];actions:DesignAction[];}
export const conversationSchema={type:'object',additionalProperties:false,required:['answer','questions','evidence','actions'],properties:{answer:{type:'string'},questions:{type:'array',items:{type:'string'}},evidence:{type:'array',items:{type:'string'}},actions:{type:'array',items:{type:'object',additionalProperties:false,required:['kind','wallId','value','choice'],properties:{kind:{type:'string',enum:['wall-depth','wall-priority','clearance-target','window-strategy','search-budget','inventory-count']},wallId:{type:['string','null']},value:{type:['number','null']},choice:{type:['string','null']}}}}}};
/** Only engine inputs are needed by the provider route, not customer records,
 * organizer notes or recursively stored review snapshots. */
export function conversationRequestConfig(config:ClosetConfiguration):ClosetConfiguration {
 const c=canonicalConfig(config),{review:_review,...planning}=c.planning??{};
 return {...c,planning,drawerInteriors:undefined,drawingRecord:undefined,surveyRecord:undefined,surveyConfirmation:undefined,inventoryPlanning:c.inventoryPlanning?.reserve?{reserve:c.inventoryPlanning.reserve}:undefined};
}
export function conversationContext(config:ClosetConfiguration){
 const layout=new ClosetLayoutEngine(config).calculateLayout(),quote=config.planning?.fabrication?fabricationReport(layout):null,manufacturing=hardwareReport(layout),checks=constraintReport(layout),tolerance=toleranceReport(layout);
 return {units:'inches',scope:'Closet planning estimates, not verified construction or code compliance',objective:decisionObjective(layout,config.userInfo.priorityItems),facts:{cost:quote?{currency:quote.currency,total:quote.total,status:quote.status,missingPrices:quote.missingPrices,unplacedPieces:quote.unplaced.reduce((n,p)=>n+p.quantity,0),budget:config.planning?.budget??null,scope:'Entered worksheet estimate; unpriced and unentered costs are excluded.'}:null,inventory:{wardrobe:config.wardrobe,shoes:config.shoes},hardware:{status:manufacturing.status,issues:manufacturing.issues.slice(0,24),issueCount:manufacturing.issues.length,notices:manufacturing.notices},tolerances:{status:tolerance.status,issues:tolerance.issues.slice(0,24),issueCount:tolerance.issues.length,notices:tolerance.notices,minimumBoundaryGap:tolerance.minimumBoundaryGap},region:config.userInfo.region??'not supplied',room:config.roomDimensions??config.dimensions,walls:layout.walls.map(w=>({id:w.wallId,name:w.label,width:w.width,depth:w.unitDepth,height:w.height,placement:w.placement})),capacity:layout.capacity,conflicts:{total:checks.errors.length,shown:checks.errors.slice(0,24).map(e=>({id:e.id,message:e.message}))},priorities:config.userInfo.priorityItems,supplier:config.planning?.supplier?{name:config.planning.supplier.catalog.supplier,revision:config.planning.supplier.catalog.revision,validUntil:config.planning.supplier.catalog.validUntil}:null}};
}
export function validConversationReply(value:unknown):value is ConversationReply {
 if(!value||typeof value!=='object')return false;const v=value as ConversationReply;
 return typeof v.answer==='string'&&v.answer.length<=6000&&Array.isArray(v.questions)&&v.questions.length<=6&&v.questions.every(q=>typeof q==='string'&&q.length<=500)&&Array.isArray(v.evidence)&&v.evidence.length<=12&&v.evidence.every(e=>['cost','inventory','hardware','tolerances','region','room','walls','capacity','conflicts','priorities','supplier'].includes(e))&&Array.isArray(v.actions)&&v.actions.length<=6&&v.actions.every(a=>a&&['wall-depth','wall-priority','clearance-target','window-strategy','search-budget','inventory-count'].includes(a.kind)&&(a.wallId===null||typeof a.wallId==='string')&&(a.value===null||typeof a.value==='number'&&Number.isFinite(a.value))&&(a.choice===null||typeof a.choice==='string'&&a.choice.length<=80));
}
/** Allowlisted changes only. Room measurements and manual recipes cannot
 * be silently rewritten by a language model. Every proposed patch is regenerated. */
export function evaluateConversationActions(config:ClosetConfiguration,actions:DesignAction[]){
 if(actions.length>6)throw new Error('At most six design changes can be reviewed together.');
 const original=new ClosetLayoutEngine(config).calculateLayout();let planning:PlanningOptions=structuredClone(config.planning??{});const wardrobe={...config.wardrobe},shoes={...config.shoes};
 for(const a of actions){
  if(a.kind==='inventory-count'){
   const [group,key,...extra]=(a.choice??'').split('.');if(extra.length||!['wardrobe','shoes'].includes(group)||!key||a.value===null||!Number.isInteger(a.value)||a.value<0||a.value>10000)throw new Error('Inventory count must identify a wardrobe/shoe category and 0–10,000 whole items or pairs.');
   const target=group==='wardrobe'?wardrobe:shoes;if(!Object.prototype.hasOwnProperty.call(target,key)||typeof target[key as keyof typeof target]!=='number')throw new Error('Unsupported inventory category.');(target as unknown as Record<string,number>)[key]=a.value;
  }else if(a.kind==='wall-depth'||a.kind==='wall-priority'){
   const wall=original.walls.find(w=>w.wallId===a.wallId);if(!wall)throw new Error('The proposed wall is absent from this design.');
   if(a.kind==='wall-depth'){if(a.value===null||!Number.isFinite(a.value)||a.value<MEASUREMENT_MINIMUMS.depth||a.value>120)throw new Error('Cabinet depth must be 9–120 inches.');planning={...planning,walls:{...planning.walls,[wall.wallId]:{...planning.walls?.[wall.wallId],depth:a.value}}};}
   else{if(!['default','hanging','shoes','folded','accessories'].includes(a.choice??''))throw new Error('Unsupported wall priority.');planning={...planning,walls:{...planning.walls,[wall.wallId]:{...planning.walls?.[wall.wallId],priority:a.choice as 'default'}}};}
  }else if(a.kind==='clearance-target'){if(a.value===null||a.value<18||a.value>72)throw new Error('Clearance target must be 18–72 inches.');planning.clearanceTarget=a.value;}
  else if(a.kind==='window-strategy'){if(!['reserve-column','fit-around'].includes(a.choice??''))throw new Error('Unsupported window strategy.');planning.windowStrategy=a.choice as 'fit-around';}
  else if(a.kind==='search-budget'){if(a.value!==64&&a.value!==192)throw new Error('Unsupported search budget.');planning.searchBudget=a.value;}
  else throw new Error('Unsupported design action.');
 }
 const next={...config,planning,wardrobe,shoes};if(!validConfig(next))throw new Error('The proposed configuration is invalid.');
 const candidate=new ClosetLayoutEngine(next).calculateLayout(),before=decisionObjective(original,config.userInfo.priorityItems),after=decisionObjective(candidate,config.userInfo.priorityItems),known=new Set(alternativeIssues(original).flatMap(([kind,issues])=>issues.map(issue=>kind+':'+issue))),added=alternativeIssues(candidate).flatMap(([kind,issues])=>issues.filter(issue=>!known.has(kind+':'+issue)).map(issue=>kind+': '+issue));
 if(config.planning?.wallSegments?.length&&segmentCirculation(original).status==='demonstrated'&&segmentCirculation(candidate).status!=='demonstrated')throw new Error('Proposal loses the demonstrated entry-to-storage clearance route.');
 if(added.length)throw new Error(`Proposal adds checked conflicts: ${added.slice(0,3).join('; ')}`);
 if(after.mustFitDeficit>before.mustFitDeficit+.00001)throw new Error('Proposal increases required-collection shortages.');
 const canonical=canonicalConfig(next);return {planning:canonical.planning!,patch:{planning:canonical.planning!,wardrobe:canonical.wardrobe,shoes:canonical.shoes},before,after,layout:candidate};
}
