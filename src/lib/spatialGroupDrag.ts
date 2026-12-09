import type {ClosetWall} from '@/types/closet';
import type {CupboardElement} from './freeform';
import type {ElementDesigns} from './spatialElements';
export type SpatialGroup={wall:ClosetWall['wallId'];ids:string[]};
export function groupRectangle(designs:ElementDesigns,group:SpatialGroup){
 const design=designs[group.wall],ids=new Set(group.ids),parts=design?.elements.filter(e=>ids.has(e.id));
 if(!parts||ids.size<2||parts.length!==ids.size||new Set(parts.map(e=>e.id)).size!==parts.length||parts.some(e=>e.locked||![e.x,e.y,e.width,e.height].every(Number.isFinite)||e.x<0||e.y<0||e.x>1200||e.y>1200||e.width<1||e.height<1||e.width>1200||e.height>1200))return null;
 const x=Math.min(...parts.map(e=>e.x)),y=Math.min(...parts.map(e=>e.y));
 return {parts,rectangle:{...parts[0],id:'__selected_group__',x,y,width:Math.max(...parts.map(e=>e.x+e.width))-x,height:Math.max(...parts.map(e=>e.y+e.height))-y} as CupboardElement};
}
/** Preview a rigid translation. Room/hardware collisions remain visible and checked before Apply. */
export function translateSpatialGroup(designs:ElementDesigns,group:SpatialGroup,destination:ClosetWall['wallId'],x:number,y:number){
 const source=groupRectangle(designs,group),target=designs[destination];
 if(!source||!target||![x,y].every(Number.isFinite))return {designs,group,error:'The group is unavailable, locked or has invalid coordinates.'};
 if(destination!==group.wall&&target.elements.length+source.parts.length>100)return {designs,group,error:'The destination wall would exceed 100 compartments. Move fewer parts or choose another wall.'};
 const bounds=source.rectangle,dx=Math.max(-bounds.x,Math.min(1200-Math.max(...source.parts.map(e=>e.x)),x-bounds.x)),dy=Math.max(-bounds.y,Math.min(1200-Math.max(...source.parts.map(e=>e.y)),y-bounds.y));
 if(destination===group.wall&&dx===0&&dy===0)return {designs,group};
 const ids=new Set(group.ids),moved=source.parts.map(e=>({...e,x:e.x+dx,y:e.y+dy})),byId=new Map(moved.map(e=>[e.id,e])),from=designs[group.wall]!;
 return {designs:destination===group.wall?{...designs,[group.wall]:{...from,elements:from.elements.map(e=>byId.get(e.id)??e)}}:{...designs,[group.wall]:{...from,elements:from.elements.filter(e=>!ids.has(e.id))},[destination]:{...target,elements:[...target.elements,...moved]}},group:{wall:destination,ids:[...group.ids]}};
}

/** Scale positions and dimensions from the group's lower-left anchor; reject schema overflow atomically. */
export function resizeSpatialGroup(designs:ElementDesigns,group:SpatialGroup,width:number,height:number){
 const source=groupRectangle(designs,group);
 if(!source||![width,height].every(n=>Number.isFinite(n)&&n>0))return {designs,group,error:'Choose positive, finite group dimensions.'};
 const b=source.rectangle,sx=width/b.width,sy=height/b.height;
 if(sx===1&&sy===1)return {designs,group};
 const clean=(n:number)=>Number(n.toFixed(9));
 const parts=source.parts.map(e=>({...e,x:clean(b.x+(e.x-b.x)*sx),y:clean(b.y+(e.y-b.y)*sy),width:clean(e.width*sx),height:clean(e.height*sy)}));
 if(parts.some(e=>e.width<1||e.height<1||e.width>1200||e.height>1200||e.x>1200||e.y>1200))return {designs,group,error:'Every compartment must remain at least 1 inch and within the editable dimension limits.'};
 const byId=new Map(parts.map(e=>[e.id,e])),wall=designs[group.wall]!;
 return {designs:{...designs,[group.wall]:{...wall,elements:wall.elements.map(e=>byId.get(e.id)??e)}},group};
}
