import type {ClosetWall} from '@/types/closet';
import type {FittingPart} from './CabinetFittingGeometry';

/** Stack coincident projections once, retaining the number of physical solids represented. */
export function fittingPlanSilhouettes(parts:FittingPart[],wall:ClosetWall,box:{x:number;y:number;width:number}){
 const silhouettes=new Map<string,{kind:string;polygon:ReturnType<typeof fittingPlanPolygon>;count:number}>();
 for(const part of parts){const polygon=fittingPlanPolygon(part.corners,wall,box);if(polygon.length<3)continue;
  const key=JSON.stringify([part.kind,polygon]),existing=silhouettes.get(key);
  if(existing)existing.count++;else silhouettes.set(key,{kind:part.kind,polygon,count:1});
 }
 return [...silhouettes.values()];
}
/** Convex plan silhouette of an individual hardware solid, projected from all its corners. */
export function fittingPlanPolygon(corners:ReadonlyArray<readonly number[]>,wall:ClosetWall,box:{x:number;y:number;width:number}){
 const points=corners.map(([u,v])=>wall.placement?{x:wall.placement.x+Math.cos(wall.placement.angle)*u-Math.sin(wall.placement.angle)*v,y:wall.placement.y+Math.sin(wall.placement.angle)*u+Math.cos(wall.placement.angle)*v}:['left','corridor-a'].includes(wall.wallId)?{x:box.x+v,y:box.y+u}:['right','corridor-b'].includes(wall.wallId)?{x:box.x+box.width-v,y:box.y+u}:{x:box.x+u,y:box.y+v}).filter(p=>Number.isFinite(p.x)&&Number.isFinite(p.y)).sort((a,b)=>a.x-b.x||a.y-b.y).filter((p,i,all)=>!i||p.x!==all[i-1].x||p.y!==all[i-1].y);
 if(points.length<3)return points;
 const cross=(a:typeof points[number],b:typeof a,c:typeof a)=>(b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x),half=(list:typeof points)=>{const result:typeof points=[];for(const p of list){while(result.length>1&&cross(result[result.length-2],result[result.length-1],p)<=0)result.pop();result.push(p);}return result;};
 return [...half(points).slice(0,-1),...half([...points].reverse()).slice(0,-1)];
}
