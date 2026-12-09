import type {PlanningOptions} from '@/types/closet';
interface Rect {x:number;y:number;width:number;depth:number;}
type Door=NonNullable<PlanningOptions['door']>;
/** Same clockwise wall origins as the floor-plan door drawing. */
export function doorTransform(door:Door,room:{width:number;depth:number}){
  return door.wall==='front'?`translate(0 ${room.depth})`:door.wall==='back'?`translate(${room.width} 0) rotate(180)`:door.wall==='left'?'rotate(90)':`translate(${room.width} ${room.depth}) rotate(-90)`;
}
export function doorLocalRect(rect:Rect,door:Door,room:{width:number;depth:number}):Rect{
  const point=(x:number,y:number)=>{
    const [s,t]=door.wall==='front'?[x,room.depth-y]:door.wall==='back'?[room.width-x,y]:door.wall==='left'?[y,x]:[room.depth-y,room.width-x];
    return {x:(s-door.offset-(door.hinge==='right'?door.width:0))*(door.hinge==='right'?-1:1),y:t*(door.swing==='out'?-1:1)};
  };
  const a=point(rect.x,rect.y),b=point(rect.x+rect.width,rect.y+rect.depth);
  return{x:Math.min(a.x,b.x),y:Math.min(a.y,b.y),width:Math.abs(a.x-b.x),depth:Math.abs(a.y-b.y)};
}
function gap(a:Rect,b:Rect){return Math.hypot(Math.max(0,a.x-b.x-b.width,b.x-a.x-a.width),Math.max(0,a.y-b.y-b.depth,b.y-a.y-a.depth));}
/** Exact distance to a quarter disk: the radial arc and its two straight edges. */
export function sectorDistance(rect:Rect,radius:number):number{
  const lines=Math.min(gap(rect,{x:0,y:0,width:radius,depth:0}),gap(rect,{x:0,y:0,width:0,depth:radius}));
  if(rect.x+rect.width<0||rect.y+rect.depth<0)return lines;
  return Math.min(lines,Math.max(0,Math.hypot(Math.max(0,rect.x),Math.max(0,rect.y))-radius));
}
/** One clearance predicate for both diagnostics and proposed object positions. */
export function doorDistance(rect:Rect,door:Door,room:{width:number;depth:number}):number{
  const local=doorLocalRect(rect,door,room);
  return door.check==='sector'?sectorDistance(local,door.width):gap(local,{x:0,y:0,width:door.width,depth:door.width});
}
export function doorEnvelope(door:Door,room:{width:number;depth:number}):Rect{
  const point=(x:number,y:number)=>{
    const s=door.offset+(door.hinge==='right'?door.width-x:x),t=y*(door.swing==='out'?-1:1);
    return door.wall==='front'?{x:s,y:room.depth-t}:door.wall==='back'?{x:room.width-s,y:t}:door.wall==='left'?{x:t,y:s}:{x:room.width-t,y:room.depth-s};
  };
  const a=point(0,0),b=point(door.width,door.width);
  return {x:Math.min(a.x,b.x),y:Math.min(a.y,b.y),width:Math.abs(a.x-b.x),depth:Math.abs(a.y-b.y)};
}
