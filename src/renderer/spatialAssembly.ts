import type {ClosetLayout} from '@/types/closet';
import type {Point,SpatialPart} from './SpatialRenderer';
/** Concept separation by component; preserves the shape of every solid and hardware assembly. */
export function separateAssembly(layout:ClosetLayout,parts:SpatialPart[],distance:number):SpatialPart[]{
 const gap=Number.isFinite(distance)?Math.max(0,Math.min(12,distance)):0;if(!gap)return parts;
 return parts.map(part=>{
  const wall=layout.walls.find(w=>w.wallId===part.wallId);if(!wall)return part;
  const left=['left','corridor-a'].includes(wall.wallId),right=['right','corridor-b'].includes(wall.wallId);
  const u:Point=wall.placement?[Math.cos(wall.placement.angle),Math.sin(wall.placement.angle),0]:left||right?[0,1,0]:[1,0,0];
  const v:Point=wall.placement?[-Math.sin(wall.placement.angle),Math.cos(wall.placement.angle),0]:left?[1,0,0]:right?[-1,0,0]:[0,1,0];
  const center=part.corners.reduce((a,p)=>a.map((n,i)=>n+p[i]/part.corners.length) as Point,[0,0,0] as Point),origin=part.assemblyCenter??center;
  let along=0,depth=0,z=0;
  if(part.kind==='back')depth=-gap;
  else if(part.kind==='side'||part.kind==='support')along=(center.reduce((n,x,i)=>n+(x-origin[i])*u[i],0)<0?-1:1)*gap;
  else if(part.kind==='base')z=-gap;
  else if(part.kind==='top'||part.kind==='countertop')z=gap;
  else if(part.kind==='shelf')z=gap*.5;
  else depth=gap*1.5; // Fronts, drawer details and mechanisms retain their internal relationships.
  const offset:Point=[u[0]*along+v[0]*depth,u[1]*along+v[1]*depth,z];
  return {...part,corners:part.corners.map(p=>p.map((n,i)=>n+offset[i]) as Point)};
 });
}
