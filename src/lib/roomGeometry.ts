import {segmentCirculation} from './segmentCirculation';
import {placedInOutline} from './wallSegments';
import {constraintReport} from './constraintReport';
import {configuredDoors} from './doorSettings';
import {rectInOutline} from './roomOutline';
import {accessReport} from './accessPlanning';
import type { ClosetLayout, PlanningOptions } from '@/types/closet';
import { overlaps, wallFootprint, storageFootprints, storageObstacleConflicts } from './planning';
import {ceilingMinimum} from './elevationEnvelope';

export interface Rect {x:number;y:number;width:number;depth:number;}
export const roomSize=(layout:ClosetLayout)=>({width:layout.roomDimensions?.roomWidth??layout.dimensions.width,depth:layout.roomDimensions?.roomDepth??layout.dimensions.depth});
export interface RoomIssue {kind:'window'|'obstacle';id:string;field:string;message:string;}
export function roomIssues(layout:ClosetLayout):RoomIssue[]{
  const issues:RoomIssue[]=[],p=layout.planning??{},room=roomSize(layout);
  (p.windows??[]).forEach((w,i)=>{
    const wall=layout.walls.find(v=>v.wallId===w.wall),title=`Window ${i+1}${w.label?` (${w.label})`:''}`;
    const add=(field:string,message:string)=>issues.push({kind:'window',id:w.id,field,message:`${title}: ${message}`});
    if(!wall)add('wall','the selected wall is not present in this layout.');
    else if(w.offset+w.width>wall.width)add('width',`extends ${(w.offset+w.width-wall.width).toFixed(2)} in beyond the wall.`);
    const ceiling=p.walls?.[w.wall]?.ceilingHeight??layout.dimensions.height;
    if(w.sill+w.height>ceiling)add('height',`extends ${(w.sill+w.height-ceiling).toFixed(2)} in above the ceiling.`);
    (p.windows??[]).slice(0,i).forEach((other,j)=>{if(other.wall===w.wall&&w.offset<other.offset+other.width&&w.offset+w.width>other.offset){add('offset',`wall reservation overlaps Window ${j+1}. Both measurements are retained.`);issues.push({kind:'window',id:other.id,field:'offset',message:`Window ${j+1}: wall reservation overlaps ${title}. Both measurements are retained.`});}});
  });
  (p.obstacles??[]).forEach((o,i)=>{
    if(o.x<0||o.y<0||o.x+o.width>room.width||o.y+o.depth>room.depth)issues.push({kind:'obstacle',id:o.id,field:'position',message:`Obstacle ${i+1} (${o.label}): extends outside the ${room.width} × ${room.depth} in room.`});
    (p.obstacles??[]).slice(0,i).forEach((other,j)=>{if(overlaps(o,other))for(const id of [o.id,other.id])issues.push({kind:'obstacle',id,field:'position',message:`Obstacle ${i+1} (${o.label}) overlaps Obstacle ${j+1} (${other.label}).`});});
  });
  return issues;
}
export {doorTransform,doorLocalRect,sectorDistance,doorDistance} from './doorGeometry';
import {doorDistance,doorEnvelope} from './doorGeometry';
function assessDoor(layout:ClosetLayout,door:PlanningOptions['door']){
  const room=roomSize(layout);
  if(!door)return {conflicts:[] as string[],clearance:null as number|null,obstacleClearance:null as number|null,closestPair:null as string|null,outside:false};
  const distance=(r:Rect)=>doorDistance(r,door,room);
  const storage=storageFootprints(layout),objects=[...storage,...(layout.planning?.obstacles??[]).map(o=>({...o,label:o.label||'Unnamed obstacle'}))];
  const closest=objects.map(o=>({label:o.label,distance:distance(o)})).sort((a,b)=>a.distance-b.distance)[0],obstacles=layout.planning?.obstacles??[];
  return {obstacleClearance:obstacles.length?Math.min(...obstacles.map(distance)):null,closestPair:closest?`Door and ${closest.label} (${closest.distance.toFixed(2)} in)`:null,conflicts:Array.from(new Set(objects.filter(o=>distance(o)<=.00001).map(o=>o.label))),clearance:storage.length?Math.min(...storage.map(distance)):null,outside:door.offset+door.width>(['front','back'].includes(door.wall)?room.width:room.depth)};
}
export function doorAssessment(layout:ClosetLayout){
 const doors=configuredDoors(layout.planning);if(doors.length<=1)return assessDoor(layout,doors[0]);
 const swingPairs=doors.flatMap((door,index)=>doors.slice(index+1).filter(other=>overlaps(doorEnvelope(door,roomSize(layout)),doorEnvelope(other,roomSize(layout)))).map(other=>`Conservative door swing envelopes overlap: ${door.label} / ${other.label}`));
 const reports=doors.map(door=>({door,report:assessDoor(layout,door)}));const min=(key:'clearance'|'obstacleClearance')=>{const values=reports.map(row=>row.report[key]).filter((n):n is number=>n!==null);return values.length?Math.min(...values):null;};
 const closest=reports.filter(row=>row.report.clearance!==null).sort((a,b)=>(a.report.clearance??Infinity)-(b.report.clearance??Infinity))[0];
 return {conflicts:[...swingPairs,...reports.flatMap(({door,report})=>report.conflicts.map(label=>`${door.label}: ${label}`))],outside:reports.some(row=>row.report.outside),clearance:min('clearance'),obstacleClearance:min('obstacleClearance'),closestPair:closest?`${closest.door.label}: ${closest.report.closestPair}`:null};
}
export function circulation(layout:ClosetLayout){
  if(layout.planning?.wallSegments?.length){const route=segmentCirculation(layout),aisles=[{name:route.status==='demonstrated'?'Conservative entry-to-storage route':route.status==='unverified-no-entry'?'Route unverified: configure an entry door':'Target route not demonstrated; review access',width:route.status==='demonstrated'?route.target:0}];return {aisles,narrowest:aisles[0],route};}
  const room=roomSize(layout),boxes=layout.walls.filter(w=>w.zones.length).map(w=>wallFootprint(w,layout));
  const depth=(...ids:string[])=>Math.max(0,...boxes.filter(b=>ids.includes(b.wallId)).map(b=>b.wallId==='back'?b.y+b.depth:['left','corridor-a'].includes(b.wallId)?b.x+b.width:room.width-b.x));
  const left=depth('left','corridor-a'),right=depth('right','corridor-b'),back=depth('back'),island=boxes.find(b=>b.wallId==='island-unit');
  const aisles=island?[{name:'Left of island',width:island.x-left},{name:'Right of island',width:room.width-right-island.x-island.width},{name:'Behind island',width:island.y-back},{name:'In front of island',width:room.depth-island.y-island.depth}]:[{name:'Between side storage',width:room.width-left-right},{name:'In front of back storage',width:room.depth-back}];
  return {aisles,narrowest:aisles.reduce((a,b)=>a.width<=b.width?a:b),route:undefined};
}
export function islandRequirement(layout:ClosetLayout){
  const d=(id:Parameters<typeof wallFootprint>[0]['wallId'])=>layout.planning?.walls?.[id]?.depth??layout.dimensions.depth,target=layout.planning?.clearanceTarget??36;
  return {width:2*Math.max(d('left'),d('right'))+36+2*target,depth:d('back')+d('island-unit')+2*target,target};
}
export function obstacleSuggestions(layout:ClosetLayout,id:string):Array<{x:number;y:number}>{
  const o=layout.planning?.obstacles?.find(v=>v.id===id);if(!o||o.mobility!=='movable')return [];
  const room=roomSize(layout),blocked=[...storageFootprints(layout),...(layout.planning?.obstacles??[]).filter(v=>v.id!==id)];
  const doors=configuredDoors(layout.planning);
  const clear=(r:Rect)=>r.x>=0&&r.y>=0&&r.x+r.width<=room.width&&r.y+r.depth<=room.depth&&!blocked.some(b=>overlaps(r,b))&&doors.every(door=>doorDistance(r,door,room)>.00001)&&(!layout.planning?.roomOutline||rectInOutline(r,layout.planning.roomOutline));
  if(clear(o))return [];
  const envelopes=doors.map(door=>doorEnvelope(door,room));
  // Stand off the door boundary by one input increment: touching its sweep is a conflict.
  const xs=Array.from(new Set([0,o.x,room.width-o.width,...blocked.flatMap(b=>[b.x-o.width,b.x+b.width]),...envelopes.flatMap(envelope=>[envelope.x-o.width-.125,envelope.x+envelope.width+.125])]));
  const ys=Array.from(new Set([0,o.y,room.depth-o.depth,...blocked.flatMap(b=>[b.y-o.depth,b.y+b.depth]),...envelopes.flatMap(envelope=>[envelope.y-o.depth-.125,envelope.y+envelope.depth+.125])]));
  return xs.flatMap(x=>ys.map(y=>({x,y}))).filter(p=>clear({...o,...p})).sort((a,b)=>Math.hypot(a.x-o.x,a.y-o.y)-Math.hypot(b.x-o.x,b.y-o.y)).slice(0,3);
}

export function ceilingWarnings(layout:ClosetLayout){return layout.walls.flatMap(w=>{
  const options=layout.planning?.walls?.[w.wallId],ceiling=options?.ceilingHeight,top=Math.max(0,...w.zones.map(z=>z.y+z.height));
  const warnings=ceiling!==undefined&&top>ceiling?[`${w.label}: generated storage reaches ${top.toFixed(2)} in, ${(top-ceiling).toFixed(2)} in above the measured ceiling note.`]:[];
  const profile=options?.ceilingProfile;
  if(profile?.length){
    if(profile.some(point=>point.offset>w.width||point.height>(ceiling??layout.dimensions.height)))warnings.push(`${w.label}: ceiling profile extends beyond the measured wall envelope.`);
    if(w.zones.some(zone=>zone.y+zone.height>ceilingMinimum(profile,zone.x,zone.x+zone.width,ceiling??layout.dimensions.height)+.00001))warnings.push(`${w.label}: storage intersects the measured ceiling profile.`);
  }
  return warnings;
});}
export function windowStorageConflicts(layout:ClosetLayout){return (layout.planning?.windows??[]).filter(window=>layout.walls.find(w=>w.wallId===window.wall)?.zones.some(zone=>zone.x<window.offset+window.width-.00001&&zone.x+zone.width>window.offset+.00001&&zone.y<window.sill+window.height-.00001&&zone.y+zone.height>window.sill+.00001)).map(window=>`Storage intersects window ${window.label||window.id}.`);}
export function outlineConflicts(layout:ClosetLayout){const outline=layout.planning?.roomOutline;if(!outline)return [];const room=roomSize(layout);return [...(outline.some(point=>point.x>room.width||point.y>room.depth)?['Measured room boundary extends beyond the room dimensions.']:[]),...storageFootprints(layout).filter(box=>{const wall=layout.walls.find(w=>w.wallId===box.wallId);if(wall?.placement)return wall.zones.some(z=>!placedInOutline(wall.placement!,z.x,0,z.width,wall.unitDepth,outline));return !rectInOutline(box,outline);}).map(box=>`${box.label}: storage extends outside the measured room boundary.`),...(layout.planning?.obstacles??[]).filter(box=>!rectInOutline(box,outline)).map(box=>`${box.label}: obstacle extends outside the measured room boundary.`)];}
export function alternativeIssues(layout:ClosetLayout){
  const door=doorAssessment(layout),groups:Record<string,string[]>={validation:constraintReport(layout).errors.map(result=>result.message),outline:outlineConflicts(layout),access:accessReport(layout).conflicts,aisles:layout.aisleWarnings,storage:storageObstacleConflicts(layout),door:[...door.conflicts,...(door.outside?['Opening extends beyond wall']:[])],room:roomIssues(layout).map(v=>v.message),ceiling:ceilingWarnings(layout),windows:windowStorageConflicts(layout)};return Object.entries(groups).filter(([,messages])=>messages.length);
}

