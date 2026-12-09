import type {ClosetLayout} from '@/types/closet';
import {fittingEnvelope,FITTING_NAMES} from './cabinetFittings';
import {wallFootprint,storageFootprints} from './planning';
import {corners,placedBox,polygonOverlap} from './wallSegments';
import {polygonInOutline} from './roomOutline';
import {configuredDoors} from './doorSettings';
import {doorDistance} from './doorGeometry';
/** Movement geometry without collision validation; drawing previews use this path. */
export function cabinetFittingSweeps(layout:ClosetLayout,notices?:string[]){
 return layout.walls.flatMap(w=>{const b=wallFootprint(w,layout);return w.zones.flatMap((z,index)=>{
  if(!z.front&&!z.fitting)return [];
  const e={...z,id:z.elementId??String(index),kind:'open' as const,label:z.userLabel??''},local=fittingEnvelope(e,w.unitDepth,Math.max(20,layout.planning?.storageItems?.find(item=>item.id===z.storageItemId)?.depth??20));
  if(local.depth>0)local.depth+=layout.planning?.access?.serviceClearance??0;
  if(z.fitting&&!z.fitting.ratedLoadKg)notices?.push(`${w.label} / ${z.userLabel||index+1}: fitting has no supplier load rating.`);
  if(z.fitting||z.front)notices?.push(`${w.label} / ${z.userLabel||index+1}: generic geometry; verify exact installation, fixing, hinge/track and load specifications.`);
  if(local.depth<=0)return [];
  const box=w.placement?placedBox(w.placement,local.x,local.y,local.width,local.depth):['left','corridor-a'].includes(w.wallId)?{x:b.x+local.y,y:b.y+local.x,width:local.depth,depth:local.width}:['right','corridor-b'].includes(w.wallId)?{x:b.x+b.width-local.y-local.depth,y:b.y+local.x,width:local.depth,depth:local.width}:{x:b.x+local.x,y:b.y+local.y,width:local.width,depth:local.depth};
  return [{...box,wallId:w.wallId,id:z.elementId??String(index),label:`${w.label} / ${z.userLabel||z.fitting&&FITTING_NAMES[z.fitting.kind]||'cabinet front'}`,bottom:z.y,top:z.y+z.height}];
 });});
}
export function cabinetFittingReport(layout:ClosetLayout){
 const errors:string[]=[],notices:string[]=[],sweeps=cabinetFittingSweeps(layout,notices),doors=configuredDoors(layout.planning),storage=storageFootprints(layout);
 const single=['reach-in','wardrobe-wall'].includes(layout.closetType),room={width:layout.roomDimensions?.roomWidth??layout.dimensions.width,depth:layout.roomDimensions?.roomDepth??layout.dimensions.depth};
 for(const sweep of sweeps){
  if(!single&&corners(sweep).some(p=>p.x<-.001||p.y<-.001||p.x>room.width+.001||p.y>room.depth+.001))errors.push(`${sweep.label}: full opening envelope extends outside the room.`);
  if(layout.planning?.roomOutline&&!polygonInOutline(corners(sweep),layout.planning.roomOutline))errors.push(`${sweep.label}: full opening envelope crosses the measured room boundary.`);
  for(const obstacle of layout.planning?.obstacles??[])if(polygonOverlap(sweep,obstacle))errors.push(`${sweep.label}: opening envelope intersects ${obstacle.label}.`);
  for(const door of doors)if(doorDistance(sweep,door,room)<.001)errors.push(`${sweep.label}: opening envelope intersects room door ${door.label}.`);
  for(const box of storage)if(box.wallId!==sweep.wallId&&polygonOverlap(sweep,box))errors.push(`${sweep.label}: opening envelope intersects ${box.label} cabinetry.`);
 }
 for(let i=0;i<sweeps.length;i++)for(const b of sweeps.slice(i+1)){const a=sweeps[i];if(a.wallId!==b.wallId&&a.bottom<b.top&&a.top>b.bottom&&polygonOverlap(a,b))errors.push(`${a.label} and ${b.label}: simultaneous opening envelopes overlap.`);}
 if(single&&sweeps.length)notices?.push('Space in front of this reach-in/wardrobe is not a measured room. Verify external opening and standing clearance on site.');
 return {errors:[...new Set(errors)],notices:[...new Set(notices)],sweeps};
}
