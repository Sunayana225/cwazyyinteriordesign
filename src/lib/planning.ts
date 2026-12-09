import {additionalDoorsIssue,canonicalDoors} from './doorSettings';
import {reviewIssue,canonicalReview} from './planningReviewSettings';
import {hardwareIssue,toleranceIssue,canonicalHardware,canonicalTolerances} from './hardwareSettings';
import {supplierIssue,canonicalSupplier} from './supplierSettings';
import {segmentsIssue,placedBox,polygonOverlap} from './wallSegments';
import {outlineIssue} from './roomOutline';
import {accessIssue,canonicalAccess} from './accessSettings';
import { GENERATOR_CAPABILITIES, MEASUREMENT_MINIMUMS } from './measurementPolicy';
import {storageItemsIssue,canonicalStorageItems} from './customStorage';
import {fabricationIssue,canonicalFabrication} from './fabricationSettings';
import type { ClosetLayout, ClosetWall, PlanningOptions } from '@/types/closet';
import { HANGER_SPACING, SHOE_WIDTH_DEFAULTS } from './fitMeasurements';
export const WALL_IDS:ClosetWall['wallId'][]=['back','left','right','corridor-a','corridor-b','island-unit'];
export const MAX_DIMENSION=GENERATOR_CAPABILITIES.roomSpan,MAX_HEIGHT=GENERATOR_CAPABILITIES.ceilingHeight,MAX_CABINET_DEPTH=GENERATOR_CAPABILITIES.cabinetDepth,MAX_INVENTORY=10000;
const num=(v:unknown,min:number,max:number)=>typeof v==='number'&&Number.isFinite(v)&&v>=min&&v<=max;
const record=(value:unknown):value is Record<string,unknown>=>value!==null&&typeof value==='object'&&!Array.isArray(value);
export function planningIssues(value:unknown):string[] {
  if(value===undefined)return [];
  if(!record(value))return ['planning: expected an object'];
  const errors:string[]=[];
  const reviewError=reviewIssue(value.review);if(reviewError)errors.push(reviewError);
  if(value.budget!==undefined&&(!record(value.budget)||!num(value.budget.amount,0,1e12)||typeof value.budget.currency!=='string'||!/^([A-Z]{3})$/.test(value.budget.currency)))errors.push('planning.budget: use a finite nonnegative amount and three-letter currency');
  for(const issue of [hardwareIssue(value.hardware),toleranceIssue(value.tolerances)])if(issue)errors.push(issue);
  const catalogIssue=supplierIssue(value.supplier);if(catalogIssue)errors.push(catalogIssue);
  if(record(value.tolerances)&&typeof value.tolerances.materialError==='number'){const f=record(value.fabrication)?value.fabrication:{panelThickness:.75,backThickness:.25,drawerSideThickness:.25};if(value.tolerances.materialError>=Math.min(Number(f.panelThickness),Number(f.backThickness),Number(f.drawerSideThickness)))errors.push('planning.tolerances.materialError: thickness intervals must remain positive');}
  const segmentIssue=segmentsIssue(value.wallSegments);if(segmentIssue)errors.push(segmentIssue);
  const reachIssue=accessIssue(value.access);if(reachIssue)errors.push(reachIssue);
  const perimeterIssue=outlineIssue(value.roomOutline);if(perimeterIssue)errors.push(perimeterIssue);
  const doorsIssue=additionalDoorsIssue(value.doors);if(doorsIssue)errors.push(doorsIssue);
  if(value.searchBudget!==undefined&&value.searchBudget!==64&&value.searchBudget!==192)errors.push('planning.searchBudget: expected 64 or 192');
  const itemsIssue=storageItemsIssue(value.storageItems);if(itemsIssue)errors.push(itemsIssue);
  const constructionIssue=fabricationIssue(value.fabrication);if(constructionIssue)errors.push(constructionIssue);
  if(value.upperStorage!==undefined&&typeof value.upperStorage!=='boolean')errors.push('planning.upperStorage: expected a boolean');
  const number=(o:Record<string,unknown>,key:string,min:number,max:number,path:string,optional=false)=>{if(!(optional&&o[key]===undefined)&&!num(o[key],min,max))errors.push(`${path}.${key}: expected a number from ${min} to ${max}`);};
  const choice=(o:Record<string,unknown>,key:string,values:readonly string[],path:string,optional=false)=>{if(!(optional&&o[key]===undefined)&&!values.includes(o[key] as string))errors.push(`${path}.${key}: expected ${values.join(', ')}`);};
  choice(value,'allocationMode',['zoned','adaptive'],'planning',true);
  choice(value,'windowStrategy',['reserve-column','fit-around'],'planning',true);
  number(value,'accessoryShelfOpening',8,36,'planning',true);
  if(value.tieDimensions!==undefined){
    if(!record(value.tieDimensions))errors.push('planning.tieDimensions: expected folded tie dimensions');
    else for(const key of ['width','depth','height'])number(value.tieDimensions,key,.125,key==='height'?MAX_HEIGHT:key==='depth'?MAX_CABINET_DEPTH:MAX_DIMENSION,'planning.tieDimensions');
  }
  if(value.bagDimensions!==undefined){
    if(!record(value.bagDimensions))errors.push('planning.bagDimensions: expected width and height measurements');
    else for(const key of Object.keys(value.bagDimensions)){
      if(key!=='width'&&key!=='height'&&key!=='depth')errors.push(`planning.bagDimensions.${key}: unsupported bag measurement`);
      else number(value.bagDimensions,key,.125,key==='height'?MAX_HEIGHT:key==='depth'?MAX_CABINET_DEPTH:MAX_DIMENSION,'planning.bagDimensions');
    }
  }
  if(value.hangerSpacing!==undefined){
    if(!record(value.hangerSpacing))errors.push('planning.hangerSpacing: expected category measurements');
    else for(const key of Object.keys(value.hangerSpacing)){
      if(!Object.prototype.hasOwnProperty.call(HANGER_SPACING,key))errors.push(`planning.hangerSpacing.${key}: unsupported garment category`);
      else number(value.hangerSpacing,key,.125,MAX_DIMENSION,'planning.hangerSpacing');
    }
  }
  for(const key of ['shoePairWidths','shoeLengths'])if(value[key]!==undefined){
    const block=value[key];
    if(!record(block))errors.push(`planning.${key}: expected category measurements`);
    else for(const category of Object.keys(block)){
      if(!Object.prototype.hasOwnProperty.call(SHOE_WIDTH_DEFAULTS,category))errors.push(`planning.${key}.${category}: unsupported shoe category`);
      else number(block,category,.125,key==='shoeLengths'?MAX_CABINET_DEPTH:MAX_DIMENSION,`planning.${key}`);
    }
  }
  for(const key of ['supportSpan','clearanceTarget'])number(value,key,key==='supportSpan'?12:18,key==='supportSpan'?48:72,'planning',true);
  for(const key of ['garmentLengths','shoeHeights','walls','door']){
    const block=value[key];if(block===undefined)continue;const path=`planning.${key}`;
    if(!record(block)){errors.push(`${path}: expected an object`);continue;}
    if(key==='garmentLengths'){number(block,'long',24,100,path);number(block,'short',12,60,path);}
    if(key==='shoeHeights')for(const field of ['boots','heels','sneakers','flats'])number(block,field,2,36,path);
    if(key==='door'){choice(block,'wall',['front','back','left','right'],path);choice(block,'hinge',['left','right'],path);choice(block,'swing',['in','out'],path);choice(block,'check',['envelope','sector'],path,true);number(block,'offset',0,MAX_DIMENSION,path);number(block,'width',18,72,path);}
    if(key==='walls')for(const [id,wall]of Object.entries(block)){
      if(!WALL_IDS.includes(id as ClosetWall['wallId'])||!record(wall)){errors.push(`${path}.${id}: expected a supported wall object`);continue;}
      number(wall,'depth',MEASUREMENT_MINIMUMS.depth,MAX_CABINET_DEPTH,`${path}.${id}`,true);number(wall,'ceilingHeight',MEASUREMENT_MINIMUMS.height,MAX_HEIGHT,`${path}.${id}`,true);number(wall,'baseboard',0,6,`${path}.${id}`,true);number(wall,'floorOffset',0,12,`${path}.${id}`,true);
      choice(wall,'priority',['default','hanging','shoes','folded','accessories'],`${path}.${id}`,true);
      if(wall.ceilingProfile!==undefined){
        const profile=wall.ceilingProfile;
        if(!Array.isArray(profile)||profile.length<2||profile.length>32||profile.some((point,index)=>!record(point)||!num(point.offset,0,MAX_DIMENSION)||!num(point.height,0,MAX_HEIGHT)||(index>0&&Number(point.offset)<=Number(profile[index-1].offset))))errors.push(`${path}.${id}.ceilingProfile: use 2–32 points with increasing offsets and measured heights`);
      }
    }
  }
  for(const key of ['windows','obstacles']){
    const list=value[key];if(list===undefined)continue;
    if(!Array.isArray(list)||list.length>20){errors.push(`planning.${key}: expected up to 20 objects`);continue;}
    const ids=new Set<string>();
    list.forEach((entry,index)=>{
      const path=`planning.${key}[${index}]`;
      if(!record(entry)){errors.push(`${path}: expected an object`);return;}
      if(typeof entry.id!=='string'||!entry.id.trim()||entry.id.length>80||ids.has(entry.id))errors.push(`${path}.id: expected a nonblank unique ID of at most 80 characters`);
      if(typeof entry.id==='string')ids.add(entry.id);
      if((key==='obstacles'||entry.label!==undefined)&&(typeof entry.label!=='string'||entry.label.length>80))errors.push(`${path}.label: expected text of at most 80 characters`);
      if(key==='windows'){
        choice(entry,'wall',WALL_IDS.filter(id=>id!=='island-unit'),path);number(entry,'offset',0,MAX_DIMENSION,path);number(entry,'width',1,MAX_DIMENSION,path);number(entry,'sill',0,MAX_HEIGHT,path);number(entry,'height',1,MAX_HEIGHT,path);
      }else{number(entry,'x',0,MAX_DIMENSION,path);number(entry,'y',0,MAX_DIMENSION,path);number(entry,'width',1,MAX_DIMENSION,path);number(entry,'depth',1,MAX_DIMENSION,path);choice(entry,'mobility',['fixed','movable'],path,true);}
    });
  }
  return errors;
}
export function validPlanning(value:unknown):value is PlanningOptions|undefined {return planningIssues(value).length===0;}
export interface Footprint {x:number;y:number;width:number;depth:number;wallId:ClosetWall['wallId'];polygon?:import('./roomOutline').RoomPoint[];}
export function wallFootprint(w:ClosetWall,layout:Pick<ClosetLayout,'roomDimensions'|'dimensions'|'walls'>):Footprint {
  if(w.placement)return {...placedBox(w.placement,0,0,w.width,w.unitDepth),wallId:w.wallId};
  const rw=layout.roomDimensions?.roomWidth??layout.dimensions.width,rd=layout.roomDimensions?.roomDepth??rw*.75;
  const back=layout.walls.find(v=>v.wallId==='back')?.unitDepth??0,g=w.inset??0;
  switch(w.wallId){
    case 'left':return{x:g,y:back,width:w.unitDepth,depth:w.width,wallId:w.wallId};
    case 'right':return{x:rw-w.unitDepth-g,y:back,width:w.unitDepth,depth:w.width,wallId:w.wallId};
    case 'corridor-a':return{x:g,y:0,width:w.unitDepth,depth:w.width,wallId:w.wallId};
    case 'corridor-b':return{x:rw-w.unitDepth-g,y:0,width:w.unitDepth,depth:w.width,wallId:w.wallId};
    case 'island-unit':return{x:(rw-w.width)/2,y:back+(rd-back-w.unitDepth)/2,width:w.width,depth:w.unitDepth,wallId:w.wallId};
    default:return{x:0,y:g,width:w.width,depth:w.unitDepth,wallId:w.wallId};
  }
}
export const overlaps=polygonOverlap;
export function storageFootprints(layout:ClosetLayout){
  return layout.walls.flatMap(w=>{const box=wallFootprint(w,layout),vertical=['left','right','corridor-a','corridor-b'].includes(w.wallId);return w.zones.filter(z=>!z.frontOnly).map(z=>({...box,...(w.placement?placedBox(w.placement,z.x,0,z.width,w.unitDepth):vertical?{y:box.y+z.x,depth:z.width}:{x:box.x+z.x,width:z.width}),label:w.label}));});
}
export function storageObstacleConflicts(layout:ClosetLayout):string[]{
  const storage=storageFootprints(layout);
  return (layout.planning?.obstacles??[]).filter(o=>storage.some(b=>overlaps(b,o))).map(o=>o.label);
}
export function freeSpans(width:number,excluded:Array<[number,number]>):Array<[number,number]>{
  const spans=excluded.map(([a,b])=>[Math.max(0,a),Math.min(width,b)] as [number,number]).filter(([a,b])=>b>a).sort((a,b)=>a[0]-b[0]);
  const free:Array<[number,number]>=[];let end=0;
  for(const [a,b]of spans){if(a>end)free.push([end,a]);end=Math.max(end,b);}if(end<width)free.push([end,width]);return free;
}
export function canonicalPlanning(p:PlanningOptions):PlanningOptions{
  // Allocation is a saved design decision, not a transient preview setting.
  const next:PlanningOptions={};
  if(p.review)next.review=canonicalReview(p.review);
  if(p.budget)next.budget={amount:p.budget.amount,currency:p.budget.currency};
  if(p.hardware)next.hardware=canonicalHardware(p.hardware);
  if(p.tolerances)next.tolerances=canonicalTolerances(p.tolerances);
  if(p.supplier)next.supplier=canonicalSupplier(p.supplier);
  if(p.wallSegments)next.wallSegments=p.wallSegments.map(({wallId,label,start,end})=>({wallId,label,start:{x:start.x,y:start.y},end:{x:end.x,y:end.y}}));
  if(p.searchBudget)next.searchBudget=p.searchBudget;
  if(p.doors)next.doors=canonicalDoors(p.doors);
  if(p.roomOutline)next.roomOutline=p.roomOutline.map(({x,y})=>({x,y}));
  if(p.access)next.access=canonicalAccess(p.access);
  if(p.fabrication)next.fabrication=canonicalFabrication(p.fabrication);
  if(p.storageItems)next.storageItems=canonicalStorageItems(p.storageItems);
  if(p.allocationMode)next.allocationMode=p.allocationMode;
  if(p.windowStrategy)next.windowStrategy=p.windowStrategy;
  if(p.tieDimensions)next.tieDimensions={width:p.tieDimensions.width,depth:p.tieDimensions.depth,height:p.tieDimensions.height};
  if(p.upperStorage!==undefined)next.upperStorage=p.upperStorage;
  if(p.garmentLengths)next.garmentLengths={long:p.garmentLengths.long,short:p.garmentLengths.short};
  if(p.hangerSpacing)next.hangerSpacing={...p.hangerSpacing};
  if(p.shoeHeights)next.shoeHeights={boots:p.shoeHeights.boots,heels:p.shoeHeights.heels,sneakers:p.shoeHeights.sneakers,flats:p.shoeHeights.flats};
  if(p.shoePairWidths)next.shoePairWidths={...p.shoePairWidths};
  if(p.shoeLengths)next.shoeLengths={...p.shoeLengths};
  if(p.bagDimensions)next.bagDimensions={...p.bagDimensions};
  if(p.accessoryShelfOpening!==undefined)next.accessoryShelfOpening=p.accessoryShelfOpening;
  if(p.supportSpan!==undefined)next.supportSpan=p.supportSpan;
  if(p.clearanceTarget!==undefined)next.clearanceTarget=p.clearanceTarget;
  if(p.walls)next.walls=Object.fromEntries(Object.entries(p.walls).map(([id,v])=>[id,{depth:v?.depth,priority:v?.priority,ceilingHeight:v?.ceilingHeight,baseboard:v?.baseboard,floorOffset:v?.floorOffset,...(v?.ceilingProfile?{ceilingProfile:v.ceilingProfile.map(({offset,height})=>({offset,height}))}:{})}]));
  if(p.door){const {wall,offset,width,hinge,swing,check}=p.door;next.door={wall,offset,width,hinge,swing,check};}
  if(p.windows)next.windows=p.windows.map(({id,label,wall,offset,width,sill,height})=>({id,label,wall,offset,width,sill,height}));
  if(p.obstacles)next.obstacles=p.obstacles.map(({id,label,x,y,width,depth,mobility})=>({id,label,x,y,width,depth,...(mobility?{mobility}:{})}));
  return next;
}
