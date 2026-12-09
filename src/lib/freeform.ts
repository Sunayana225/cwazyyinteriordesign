import type {ClosetWall,ClosetZone,PlanningOptions} from '@/types/closet';
import {ceilingMinimum} from './elevationEnvelope';
import {shoePairWidths,shoeLengths,bagDimensions} from './fitMeasurements';
import {fittingSchemaIssue,fittingFitIssues,canonicalFront,canonicalFitting,type CabinetFront,type CabinetFitting} from './cabinetFittings';
import {overlayFrontIssues} from './cabinetFrontAccess';
import {measuredEnvelope,measuredShelfCapacity} from './customStorage';
import {SHOE_SPACING} from './design';

export const ELEMENT_KINDS=['long-hang','short-hang','double-hang','drawer','shelves','shoe-shelves','open'] as const;
export type CupboardKind=typeof ELEMENT_KINDS[number];
export const ELEMENT_NAMES:Record<CupboardKind,string>={'long-hang':'Long hanging','short-hang':'Hanging','double-hang':'Double hanging',drawer:'Drawer',shelves:'Shelves','shoe-shelves':'Shoe shelves',open:'Open compartment'};
export interface CupboardElement {id:string;kind:CupboardKind;x:number;y:number;width:number;height:number;label:string;locked?:boolean;count?:number;purpose?:string;storageItemId?:string;front?:CabinetFront;fitting?:CabinetFitting;frontOnly?:boolean;shelfAllowance?:number;shelfDepth?:number;}
export interface CupboardDesign {version:1;width:number;height:number;elements:CupboardElement[];}
export const MAX_CUPBOARD_ELEMENTS=100;
const walls=['back','left','right','corridor-a','corridor-b','island-unit'];
const record=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==='object'&&!Array.isArray(v);
export function cupboardIssue(value:unknown):string|null {
 if(!record(value)||value.version!==1)return 'Unsupported cupboard canvas format.';
 if(![value.width,value.height].every(v=>typeof v==='number'&&Number.isFinite(v)&&v>=1&&v<=1200))return 'Canvas dimensions must be between 1 and 1200 inches.';
 if(!Array.isArray(value.elements)||value.elements.length>MAX_CUPBOARD_ELEMENTS)return `Use up to ${MAX_CUPBOARD_ELEMENTS} canvas elements.`;
 const ids=new Set<string>();
 for(const element of value.elements){
  if(!record(element)||typeof element.id!=='string'||!/^[a-zA-Z0-9_-]{1,80}$/.test(element.id)||ids.has(element.id))return 'Canvas element IDs must be unique letters, digits, underscores or hyphens, at most 80 characters.';
  ids.add(element.id);
  const fittingIssue=fittingSchemaIssue(element.front,element.fitting);if(fittingIssue)return fittingIssue;
  if(element.frontOnly!==undefined&&typeof element.frontOnly!=='boolean')return 'Invalid independent front layer.';
  if(element.frontOnly&&(element.kind!=='open'||!element.front||element.fitting))return 'An independent front needs an open element, a front and no fitting.';
  if(!ELEMENT_KINDS.includes(element.kind as CupboardKind))return 'Unknown canvas element type.';
  if(typeof element.label!=='string'||element.label.length>80)return 'Element labels must be at most 80 characters.';
  for(const key of ['x','y','width','height'])if(typeof element[key]!=='number'||!Number.isFinite(element[key])||(element[key] as number)<(key==='x'||key==='y'?0:1)||(element[key] as number)>1200)return 'Element dimensions must be finite, positive and at most 1200 inches.';
  if(element.count!==undefined&&(!Number.isInteger(element.count)||(element.count as number)<1||(element.count as number)>24))return 'Use between 1 and 24 shelves.';
  if(element.locked!==undefined&&typeof element.locked!=='boolean')return 'Invalid element lock.';
  for(const key of ['shelfAllowance','shelfDepth'])if(element[key]!==undefined&&(typeof element[key]!=='number'||!Number.isFinite(element[key])||(element[key] as number)<0||(element[key] as number)>120))return 'Invalid individual shelf geometry.';
  for(const key of ['purpose','storageItemId'])if(element[key]!==undefined&&(typeof element[key]!=='string'||(element[key] as string).length>80))return 'Invalid element collection or purpose.';
 }
 return null;
}
export function freeformIssue(value:unknown):string|null {
 if(value===undefined)return null;if(!record(value))return 'zoneOverrides.freeform';
 for(const [wall,design] of Object.entries(value)){if(!walls.includes(wall))return 'zoneOverrides.freeform wall';const issue=cupboardIssue(design);if(issue)return `zoneOverrides.freeform.${wall}: ${issue}`;}
 return null;
}
export function canonicalCupboard(design:CupboardDesign):CupboardDesign {
 return {version:1,width:design.width,height:design.height,elements:design.elements.map(e=>({id:e.id,kind:e.kind,x:e.x,y:e.y,width:e.width,height:e.height,label:e.label,...(e.shelfAllowance!==undefined?{shelfAllowance:e.shelfAllowance}:{}),...(e.shelfDepth!==undefined?{shelfDepth:e.shelfDepth}:{}),...(e.locked!==undefined?{locked:e.locked}:{}),...(e.count!==undefined?{count:e.count}:{}),...(e.purpose!==undefined?{purpose:e.purpose}:{}),...(e.storageItemId?{storageItemId:e.storageItemId}:{}),...(e.frontOnly!==undefined?{frontOnly:e.frontOnly}:{}),...(e.front?{front:canonicalFront(e.front)}:{}),...(e.fitting?{fitting:canonicalFitting(e.fitting)}:{})}))};
}
export const rectanglesOverlap=(a:Pick<CupboardElement,'x'|'y'|'width'|'height'>,b:typeof a)=>a.x<b.x+b.width-.001&&a.x+a.width>b.x+.001&&a.y<b.y+b.height-.001&&a.y+a.height>b.y+.001;
export const elementsOverlap=(a:CupboardElement,b:CupboardElement)=>!!a.frontOnly===!!b.frontOnly&&rectanglesOverlap(a,b);
export function cupboardFitIssues(design:CupboardDesign,wall:Pick<ClosetWall,'width'|'height'|'unitDepth'|'wallId'>,planning:PlanningOptions={},context:{floor?:number;depth?:number;spans?:[number,number][];profile?:Parameters<typeof ceilingMinimum>[0]}={}):string[]{
 const invalid=cupboardIssue(design);if(invalid)return [invalid];const issues:string[]=[],floor=context.floor??3,depth=context.depth??wall.unitDepth-(planning.walls?.[wall.wallId]?.baseboard??0)-(planning.fabrication?.backThickness??0),panel=planning.fabrication?.panelThickness??.75;
 for(const [i,e] of design.elements.entries()){
  const name=e.label||`Element ${i+1}`;
  issues.push(...fittingFitIssues(e,depth,panel).map(issue=>`${name}: ${issue}`));
  if(e.fitting?.kind==='pull-down-rail'&&(depth<20||e.height<e.fitting.travel+(planning.storageItems?.find(item=>item.id===e.storageItemId)?.height??planning.garmentLengths?.short??34)+3))issues.push(`${name}: lift hanging needs 20 in depth and room for the lowered rail plus entered garment drop.`);
  if(e.fitting?.kind==='trouser-rack'&&e.height<(planning.storageItems?.find(item=>item.id===e.storageItemId)?.height??planning.garmentLengths?.short??34)+3)issues.push(`${name}: trouser hanging drop exceeds the space below the upper rack.`);
  const top=wall.height-(wall.wallId==='island-unit'?1.5:0);
  if(e.x<0||e.y<floor-.001||e.x+e.width>wall.width+.001||e.y+e.height>top+.001)issues.push(`${name}: outside the usable wall or below the ${floor.toFixed(2)} in cabinet base${wall.wallId==='island-unit'?' (reserve 1.5 in for the countertop)':''}.`);
  if(e.width<=2*panel||e.height<=2*panel||depth<=panel)issues.push(`${name}: material thickness leaves no usable interior.`);
  const hanging=e.kind.includes('hang');
  const rawItem=planning.storageItems?.find(item=>item.id===e.storageItemId),item=rawItem?measuredEnvelope(rawItem,planning):undefined;
  if(hanging&&item&&(e.width<Math.max(12,item.width+4)||depth<item.depth+2||e.height<item.height+3))issues.push(`${name}: entered measured hanging item exceeds its usable width, depth or drop.`);
  if(hanging&&!item&&(e.width<24||depth<20||e.height<(e.kind==='long-hang'?68:e.kind==='double-hang'?64:30)))issues.push(`${name}: hanging needs 24 in width, 20 in depth and enough garment clearance.`);
  if(hanging&&!item&&e.height-3<(e.kind==='long-hang'?(planning.garmentLengths?.long??0):(planning.garmentLengths?.short??0))*(e.kind==='double-hang'?2:1))issues.push(`${name}: entered garment length exceeds its hanging clearance.`);
  if(e.kind==='drawer'&&(e.width<(item?14:15)||depth<12||e.height<(item||e.purpose==='jewelry'?3:4)))issues.push(`${name}: a drawer needs adequate case width, height and at least 12 in usable depth.`);
  if(context.spans&&!context.spans.some(([a,b])=>e.x>=a-.001&&e.x+e.width<=b+.001))issues.push(`${name}: intersects a reserved opening, obstacle, room boundary or installation margin.`);
  const profile=context.profile??planning.walls?.[wall.wallId]?.ceilingProfile;
  if(e.y+e.height>ceilingMinimum(profile,e.x,e.x+e.width,wall.height)+.001)issues.push(`${name}: exceeds the measured ceiling profile.`);
  for(const w of planning.windows??[])if(w.wall===wall.wallId&&e.x<w.offset+w.width&&e.x+e.width>w.offset&&e.y<w.sill+w.height&&e.y+e.height>w.sill)issues.push(`${name}: intersects ${w.label||'a measured window'}.`);
  for(const other of design.elements.slice(0,i))if(elementsOverlap(e,other))issues.push(`${name}: overlaps ${other.label||'another compartment'}.`);
 }
 return [...new Set([...issues,...overlayFrontIssues(design.elements)])];
}
export function cupboardZones(design:CupboardDesign,depth:number,planning:PlanningOptions={}):ClosetZone[]{
 const panel=planning.fabrication?.panelThickness??.75,shoeWidth=shoePairWidths(planning),shoeLength=shoeLengths(planning),bag=bagDimensions(planning);
 return design.elements.map(e=>{
  const link=e.storageItemId?{storageItemId:e.storageItemId}:{};
  const zone:ClosetZone={type:e.frontOnly?'accessories':e.kind==='drawer'?'drawers':e.kind==='long-hang'?'long-hang':e.kind.includes('hang')?'double-hang':e.kind==='shoe-shelves'?'shoe-shelves':'top-shelves',elementId:e.id,userLabel:e.label,contentLabel:e.label,x:e.x,y:e.y,width:e.width,height:e.height,...link};
  if(e.front)zone.front=canonicalFront(e.front);if(e.fitting){zone.fitting=canonicalFitting(e.fitting);zone.fittingDepth=depth;}
  if(e.frontOnly)zone.frontOnly=true;
  if(e.kind==='drawer')zone.drawers=[{width:e.width-4,height:e.height,depth:Math.max(0,depth-6),position:e.y,purpose:e.purpose??'folded',label:e.label,...link,...(planning.fabrication?{sideThickness:planning.fabrication.drawerSideThickness}:{})}];
  else if(e.kind.includes('hang')){const top=e.y+e.height-3;zone.rods=[{height:top,depth:depth-2,length:e.width-4,purpose:e.kind==='long-hang'?'long hang':'upper rod',...link}];if(e.kind==='double-hang')zone.rods.push({height:e.y+(e.height-3)/2,depth:depth-2,length:e.width-4,purpose:'lower rod',...link});}
  else if(e.kind!=='open'){
   const count=e.count??1,spacing=(e.height-panel)/count;
   const purpose=e.purpose??(e.kind==='shoe-shelves'?'sneakers':'folded'),shoe=Object.prototype.hasOwnProperty.call(shoeWidth,purpose)?purpose as keyof typeof shoeWidth:null;
   const item=planning.storageItems?.find(item=>item.id===e.storageItemId),shelfDepth=Math.max(0,Math.min(depth,e.shelfDepth??depth-1)),opening=Math.max(0,e.shelfAllowance!==undefined&&count===1?e.height-Math.max(panel,e.shelfAllowance):spacing-panel);
   const unitWidth=item?.width??(shoe?shoeWidth[shoe]:purpose==='bags'?bag.width:purpose==='belts'?2:12);
   let capacity=Math.max(0,Math.floor((e.width-4)/unitWidth));
   if(item)capacity=measuredShelfCapacity(item,e.width,shelfDepth,opening,planning);
   if(shoe&&(shelfDepth<shoeLength[shoe]||opening<(planning.shoeHeights?.[shoe]??SHOE_SPACING[shoe])))capacity=0;
   zone.shelves=Array.from({length:count},(_,i)=>({height:i*spacing,depth:shelfDepth,spacing:opening,count:capacity,purpose,...link}));
  }
  if(e.fitting?.kind==='pull-down-rail')zone.rods=[{height:e.y+e.height-3,depth:depth-3,length:e.width-2,purpose:'upper rod',...link}];
  return zone;
 });
}
