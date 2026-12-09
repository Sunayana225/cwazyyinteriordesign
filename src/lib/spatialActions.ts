import {truncateElementLabel} from './elementLabel';
import type {ClosetWall} from '@/types/closet';
import {elementsOverlap} from './freeform';
import {transferElement,type ElementDesigns} from './spatialElements';
import {distinctCandidates} from './boundedSearch';
/** Duplicate only into a free rectangle; full hardware/capacity review still gates Apply. */
export function duplicateElement(designs:ElementDesigns,wall:ClosetWall,id:string){
 const design=designs[wall.wallId],source=design?.elements.find(e=>e.id===id);if(!design||!source||source.locked||design.elements.length>=100)return null;
 const floor=wall.wallId==='island-unit'?0:3,top=wall.height-(wall.wallId==='island-unit'?1.5:0),xs=[source.x+source.width,0,wall.width-source.width],ys=[source.y,floor,top-source.height];
 for(const other of design.elements){xs.push(other.x+other.width,other.x-source.width);ys.push(other.y+other.height,other.y-source.height);}
 const candidates=distinctCandidates(xs,String,x=>Math.abs(x-source.x),30).flatMap(x=>distinctCandidates(ys,String,y=>Math.abs(y-source.y),30).map(y=>({x,y,distance:Math.abs(x-source.x)+Math.abs(y-source.y)}))).sort((a,b)=>a.distance-b.distance);
 const location=candidates.find(({x,y})=>x>=0&&y>=floor&&x+source.width<=wall.width+.001&&y+source.height<=top+.001&&!design.elements.some(e=>elementsOverlap({...source,x,y},e)));if(!location)return null;
 const used=new Set(Object.values(designs).flatMap(d=>d?.elements.map(e=>e.id)??[]));let serial=1,nextId=`${id.slice(0,60)}-copy-${serial}`;while(used.has(nextId))nextId=`${id.slice(0,60)}-copy-${++serial}`;
 const copy={...structuredClone(source),id:nextId,x:location.x,y:location.y,label:`${truncateElementLabel(source.label,75)} copy`};
 return {id:nextId,designs:{...designs,[wall.wallId]:{...design,elements:[...design.elements,copy]}}};
}

export type MatchDimension='width'|'height'|'both';
/** Copy dimensions only; placement and hardware review still gate the final Apply. */
export function matchElementDimensions(designs:ElementDesigns,selection:{wall:ClosetWall['wallId'];id:string},reference:{wall:ClosetWall['wallId'];id:string},dimension:MatchDimension){
 const element=designs[selection.wall]?.elements.find(e=>e.id===selection.id),source=designs[reference.wall]?.elements.find(e=>e.id===reference.id);
 if(!element||!source||element.locked||(selection.wall===reference.wall&&element.id===source.id)||!['width','height','both'].includes(dimension)||![source.width,source.height].every(n=>Number.isFinite(n)&&n>=1&&n<=1200))return designs;
 return transferElement(designs,selection.wall,element.id,selection.wall,{...(dimension!=='height'?{width:source.width}:{}),...(dimension!=='width'?{height:source.height}:{})});
}

export type StepDirection='left'|'right'|'up'|'down';
/** Stable decimal increments shared by keyboard and held nudges, within schema bounds. */
export function stepElement(element:import('./freeform').CupboardElement,direction:StepDirection,step:number,resize=false){
 if(element.locked||![element.x,element.y,element.width,element.height,step].every(Number.isFinite)||step<=0||!['left','right','up','down'].includes(direction))return null;
 const x=direction==='left'?-step:direction==='right'?step:0,y=direction==='down'?-step:direction==='up'?step:0;
 const bound=(n:number,min:number)=>Math.round(Math.max(min,Math.min(1200,n))*1e8)/1e8;
 if(resize){const width=x?bound(element.width+x,1):element.width,height=y?bound(element.height+y,1):element.height;return width===element.width&&height===element.height?null:{width,height};}
 const nextX=x?bound(element.x+x,0):element.x,nextY=y?bound(element.y+y,0):element.y;return nextX===element.x&&nextY===element.y?null:{x:nextX,y:nextY};
}

/** Exact dimension edits preserve the chosen ratio without silently clipping either dimension. */
export function resizeElementDimension(element:import('./freeform').CupboardElement,key:'width'|'height',value:number,linked=false){
 if(element.locked||![element.width,element.height,value].every(Number.isFinite)||element.width<1||element.height<1)return null;
 const factor=value/element[key],width=key==='width'?value:linked?element.width*factor:element.width,height=key==='height'?value:linked?element.height*factor:element.height;
 if(width<1||height<1||width>1200||height>1200||width===element.width&&height===element.height)return null;
 return {width,height};
}
