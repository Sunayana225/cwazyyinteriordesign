import type {ClosetConfiguration,ClosetLayout,ClosetWall,PlanningOptions} from '@/types/closet';
import {designFromWall} from './cupboardCanvas';
import {cupboardZones,cupboardFitIssues,type CupboardDesign,type CupboardElement} from './freeform';
import {withShelfSupports} from './shelfSupports';
import {ClosetLayoutEngine} from '@/engine/ClosetLayoutEngine';
import {constraintReport} from './constraintReport';
import {organizerImpact} from './organizerImpact';
import {storageFit,unassessedStorage} from './storageFit';
import {shortfallScore} from './capacityScore';
export type ElementDesigns=Partial<Record<ClosetWall['wallId'],CupboardDesign>>;
export function usableElementDepth(wall:ClosetWall,planning:PlanningOptions={}){return Math.max(0,wall.unitDepth-(planning.fabrication?.backThickness??0)-(wall.wallId==='island-unit'?0:planning.walls?.[wall.wallId]?.baseboard??0));}
/** Split source shelves by physical board and purpose; preserve existing mechanism assemblies. */
export function individualElements(layout:ClosetLayout,stored?:ElementDesigns):ElementDesigns {
 const result:ElementDesigns={};
 for(const wall of layout.walls){
  const elements:CupboardElement[]=[];
  for(const [index,zone] of wall.zones.entries()){
   const original=stored?.[wall.wallId]?.elements.find(e=>e.id===zone.elementId);
   if(original&&(original.count??1)===1&&original.kind!=='double-hang'){elements.push({...original});continue;}
   const id=`${wall.wallId}-${zone.elementId??index}`.slice(0,65),link=zone.storageItemId?{storageItemId:zone.storageItemId}:{};
   const base={id,x:zone.x,y:zone.y,width:zone.width,height:zone.height,label:(zone.userLabel??zone.contentLabel??zone.type).slice(0,80),...(original?.locked?{locked:true}:{}),...link};
   if(zone.frontOnly||zone.fitting){elements.push(...designFromWall({...wall,zones:[zone]}).elements.map((e,i)=>({...e,id:`${id}-${i}`,...(original?.locked?{locked:true}:{})})));continue;}
   if(zone.front)elements.push({...base,id:`${id}-front`,kind:'open',frontOnly:true,front:{...zone.front}});
   if(zone.drawers?.length){zone.drawers.forEach((d,i)=>elements.push({...base,id:`${id}-d${i}`,kind:'drawer',y:d.position,height:d.height,label:(d.label??d.purpose).slice(0,80),purpose:d.purpose}));continue;}
   if(zone.shelves?.length){
    const shelves=[...zone.shelves].sort((a,b)=>a.height-b.height);
    shelves.forEach((s,i)=>{const y=zone.y+s.height,top=Math.min(zone.y+zone.height,wall.height-(wall.wallId==='island-unit'?1.5:0)),height=Math.max(1,Math.min(zone.y+(shelves[i+1]?.height??zone.height),top)-y);elements.push({...base,id:`${id}-s${i}`,kind:zone.type==='shoe-shelves'?'shoe-shelves':'shelves',y,height,count:1,purpose:s.purpose,label:(zone.userLabel?`${zone.userLabel} ${i+1}`:`${s.purpose} shelf ${i+1}`).slice(0,80),shelfAllowance:Math.max(layout.planning?.fabrication?.panelThickness??.75,height-s.spacing),shelfDepth:s.depth});});continue;
   }
   if(zone.rods?.length){let bottom=zone.y;[...zone.rods].sort((a,b)=>a.height-b.height).forEach((rod,i)=>{const top=Math.min(zone.y+zone.height,rod.height+3);elements.push({...base,id:`${id}-h${i}`,kind:zone.type==='long-hang'?'long-hang':'short-hang',y:bottom,height:Math.max(1,top-bottom),label:(zone.userLabel??rod.purpose).slice(0,80)});bottom=top;});continue;}
   elements.push({...base,kind:'open'});
  }
  result[wall.wallId]={version:1,width:wall.width,height:wall.height,elements};
 }
 const used=new Set<string>();
 for(const [wall,design] of Object.entries(result))for(const element of design.elements){if(used.has(element.id)){const base=`${wall}-${element.id}`.slice(0,70);let n=1,id=base;while(used.has(id))id=`${base}-${n++}`;element.id=id;}used.add(element.id);}
 return result;
}
export function elementPreview(base:ClosetLayout,designs:ElementDesigns):ClosetLayout {
 return {...base,walls:base.walls.map(w=>({...w,zones:designs[w.wallId]?withShelfSupports(cupboardZones(designs[w.wallId]!,usableElementDepth(w,base.planning),base.planning),base.planning??{}):w.zones}))};
}
export function reviewElements(config:ClosetConfiguration,base:ClosetLayout,designs:ElementDesigns){
 const columns={...config.zoneOverrides?.columns};for(const id of Object.keys(designs))delete columns[id as ClosetWall['wallId']];
 const zoneOverrides={...config.zoneOverrides,columns,freeform:{...config.zoneOverrides?.freeform,...designs}};
 const layout=new ClosetLayoutEngine({...config,zoneOverrides}).calculateLayout();
 const errors=[...base.walls.flatMap(w=>designs[w.wallId]?cupboardFitIssues(designs[w.wallId]!,w,config.planning,{floor:w.wallId==='island-unit'?0:3,depth:usableElementDepth(w,config.planning)}):[]),...constraintReport(layout).errors.map(e=>e.message)];
 const impact=organizerImpact(config.drawerInteriors,base,layout),fit=storageFit(layout.capacity),score=shortfallScore(layout,config.userInfo.priorityItems),before=shortfallScore(base,config.userInfo.priorityItems);
 return {layout,errors:[...new Set(errors)],fit,score,before,impact,unassessed:unassessedStorage(config),patch:{zoneOverrides,...(config.drawerInteriors?{drawerInteriors:impact.plans}:{})}};
}
export function transferElement(designs:ElementDesigns,from:ClosetWall['wallId'],id:string,to:ClosetWall['wallId'],patch:Partial<Pick<CupboardElement,'x'|'y'|'width'|'height'|'label'>>):ElementDesigns {
 const element=designs[from]?.elements.find(e=>e.id===id);if(!element||element.locked||!designs[to])return designs;
 if(from===to){if(Object.entries(patch).every(([key,value])=>element[key as keyof CupboardElement]===value))return designs;return {...designs,[from]:{...designs[from]!,elements:designs[from]!.elements.map(e=>e.id===id?{...e,...patch,id:e.id}:e)}};}
 const next={...designs};next[from]={...designs[from]!,elements:designs[from]!.elements.filter(e=>e.id!==id)};
 next[to]={...next[to]!,elements:[...next[to]!.elements,{...element,...patch,id:element.id}]};
 return next;
}
