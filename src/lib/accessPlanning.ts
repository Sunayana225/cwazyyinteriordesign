import {placedBox,placedInOutline,localPoint} from './wallSegments';
import {configuredDoors} from './doorSettings';
import {rectInOutline} from './roomOutline';
import {doorDistance} from './doorGeometry';
import type {ClosetLayout,ClosetWall} from '@/types/closet';
import {storageFootprints,wallFootprint,overlaps} from './planning';

import {DEFAULT_ACCESS,type AccessOptions} from './accessSettings';
export * from './accessSettings';
export interface DrawerSweep {wallId:ClosetWall['wallId'];label:string;x:number;y:number;width:number;depth:number;bottom:number;top:number;polygon?:import('./roomOutline').RoomPoint[];}
export function drawerSweeps(layout:ClosetLayout,options:AccessOptions=layout.planning?.access??DEFAULT_ACCESS):DrawerSweep[]{
  return layout.walls.flatMap(wall=>{
    const box=wallFootprint(wall,layout);
    return wall.zones.flatMap((zone,zi)=>(zone.drawers??[]).map((drawer,di)=>{
      const width=Math.min(zone.width,drawer.width),offset=zone.x+(zone.width-width)/2,travel=(drawer.extension??drawer.depth*options.drawerExtension)+options.serviceClearance;
      const rect=wall.placement?placedBox(wall.placement,offset,wall.unitDepth,width,travel):['left','corridor-a'].includes(wall.wallId)?{x:box.x+box.width,y:box.y+offset,width:travel,depth:width}:['right','corridor-b'].includes(wall.wallId)?{x:box.x-travel,y:box.y+offset,width:travel,depth:width}:{x:box.x+offset,y:box.y+box.depth,width,depth:travel};
      return {...rect,wallId:wall.wallId,label:`${wall.label} drawer ${zi+1}.${di+1}`,bottom:drawer.position,top:drawer.position+drawer.height};
    }));
  });
}
export function accessReport(layout:ClosetLayout){
  const options=layout.planning?.access;
  if(!options)return {active:false,conflicts:[] as string[],reachWarnings:[] as string[],loadWarnings:[] as string[],sweeps:[] as DrawerSweep[],ratingsMissing:false};
  const room={width:layout.roomDimensions?.roomWidth??layout.dimensions.width,depth:layout.roomDimensions?.roomDepth??layout.dimensions.depth},single=['reach-in','wardrobe-wall'].includes(layout.closetType),storage=storageFootprints(layout),sweeps=drawerSweeps(layout,options);
  const conflicts:string[]=[],reachWarnings:string[]=[],loadWarnings:string[]=[];
  for(const sweep of sweeps){
    const placedWall=layout.walls.find(w=>w.wallId===sweep.wallId);
    const poly=sweep.polygon?.map(q=>placedWall?.placement?localPoint(placedWall.placement,q):q);
    const inside=layout.planning?.roomOutline?(placedWall?.placement&&poly?placedInOutline(placedWall.placement,Math.min(...poly.map(q=>q.x)),Math.min(...poly.map(q=>q.y)),Math.max(...poly.map(q=>q.x))-Math.min(...poly.map(q=>q.x)),Math.max(...poly.map(q=>q.y))-Math.min(...poly.map(q=>q.y)),layout.planning.roomOutline):rectInOutline(sweep,layout.planning.roomOutline)):true;
    if(!inside)conflicts.push(`${sweep.label}: opening and service space extends outside the measured room boundary.`);
    if(!single&&(sweep.x<-.00001||sweep.y<-.00001||sweep.x+sweep.width>room.width+.00001||sweep.y+sweep.depth>room.depth+.00001))conflicts.push(`${sweep.label}: opening and service space extends outside the room.`);
    for(const door of configuredDoors(layout.planning))if(doorDistance(sweep,door,room)<=.00001)conflicts.push(`${sweep.label}: opening and service space intersects the door swing (${door.label}).`);
    for(const obstacle of layout.planning?.obstacles??[])if(overlaps(sweep,obstacle))conflicts.push(`${sweep.label}: opening and service space intersects ${obstacle.label}.`);
    for(const footprint of storage)if(footprint.wallId!==sweep.wallId&&overlaps(sweep,footprint))conflicts.push(`${sweep.label}: opening and service space intersects ${footprint.label}.`);
  }
  for(let index=0;index<sweeps.length;index++)for(const other of sweeps.slice(index+1))if(other.wallId!==sweeps[index].wallId&&other.bottom<sweeps[index].top&&other.top>sweeps[index].bottom&&overlaps(other,sweeps[index]))conflicts.push(`${sweeps[index].label} and ${other.label}: simultaneous opening/service spaces overlap.`);
  const checkReach=(height:number,label:string)=>{if(height<options.minimumReach-.00001||height>options.maximumReach+.00001)reachWarnings.push(`${label}: ${height.toFixed(2)} in above floor is outside your ${options.minimumReach}–${options.maximumReach} in reach range.`);};
  for(const wall of layout.walls)for(const [index,zone]of wall.zones.entries()){
    for(const rod of zone.rods??[])checkReach(rod.height,`${wall.label} rail ${index+1}`);
    for(const drawer of zone.drawers??[])checkReach(drawer.position+drawer.height/2,`${wall.label} drawer handle ${index+1}`);
    for(const shelf of zone.shelves??[]){
      checkReach(zone.y+shelf.height,`${wall.label} shelf ${index+1}`);
      const edges=[2,...(zone.supports??[]),zone.width-2];let maximumSpan=0;
      for(let i=1;i<edges.length;i++)maximumSpan=Math.max(maximumSpan,edges[i]-edges[i-1]-(i>1?1:0));
      if(options.maximumRatedSpan>0&&maximumSpan>options.maximumRatedSpan+.00001)loadWarnings.push(`${wall.label} shelf ${index+1}: ${maximumSpan.toFixed(2)} in clear span exceeds the entered ${options.maximumRatedSpan} in rated span.`);
      const item=layout.planning?.storageItems?.find(item=>item.id===shelf.storageItemId),load=item?.weightKg!==undefined?shelf.count*item.weightKg:options.plannedShelfKg;
      if(load>0&&options.shelfRatedKg>0&&load>options.shelfRatedKg)loadWarnings.push(`${wall.label} shelf ${index+1}: load at planned shelf capacity ${load.toFixed(2)} kg exceeds the entered ${options.shelfRatedKg} kg rating.`);
      if(load>0&&(!options.shelfRatedKg||!options.ratingSource.trim()))loadWarnings.push(`${wall.label} shelf ${index+1}: load rating and supplier/reference source must be supplied before assessing ${load.toFixed(2)} kg.`);
    }
  }
  return {active:true,conflicts:[...new Set(conflicts)],reachWarnings:[...new Set(reachWarnings)],loadWarnings:[...new Set(loadWarnings)],sweeps,ratingsMissing:!options.shelfRatedKg||!options.ratingSource.trim()};
}
