import type {ClosetWall} from '@/types/closet';
import {elementsOverlap,type CupboardElement} from './freeform';
import {truncateElementLabel} from './elementLabel';
import {transferElement,type ElementDesigns} from './spatialElements';
export type ElementSelection={wall:ClosetWall['wallId'];id:string};
export type ReferenceAlignment='left'|'centre'|'right'|'bottom'|'middle'|'top';
export type PlacementSide='left'|'right'|'above'|'below';
export type WallEdge='left'|'right'|'bottom'|'top';
const valid=(e:CupboardElement)=>[e.x,e.y,e.width,e.height].every(Number.isFinite)&&e.x>=0&&e.y>=0&&e.x<=1200&&e.y<=1200&&e.width>=1&&e.height>=1&&e.width<=1200&&e.height<=1200;
function target(designs:ElementDesigns,selection:ElementSelection){const e=designs[selection.wall]?.elements.find(e=>e.id===selection.id);return e&&!e.locked&&valid(e)?e:null;}
function position(designs:ElementDesigns,selection:ElementSelection,patch:{x?:number;y?:number}){const e=target(designs,selection);return e&&valid({...e,...patch})?transferElement(designs,selection.wall,e.id,selection.wall,patch):designs;}
/** Reference placement is a draft operation; the full placement and hardware review still gates Apply. */
export function alignElementToReference(designs:ElementDesigns,selection:ElementSelection,reference:string,alignment:ReferenceAlignment){
 const e=target(designs,selection),r=designs[selection.wall]?.elements.find(e=>e.id===reference);if(!e||!r||e.id===r.id||!valid(r))return designs;
 const patches={left:{x:r.x},centre:{x:r.x+(r.width-e.width)/2},right:{x:r.x+r.width-e.width},bottom:{y:r.y},middle:{y:r.y+(r.height-e.height)/2},top:{y:r.y+r.height-e.height}};
 return patches[alignment]?position(designs,selection,patches[alignment]):designs;
}
export function placeElementBeside(designs:ElementDesigns,selection:ElementSelection,reference:string,side:PlacementSide,gap:number){
 const e=target(designs,selection),r=designs[selection.wall]?.elements.find(e=>e.id===reference);if(!e||!r||e.id===r.id||!valid(r)||!Number.isFinite(gap)||gap<0||gap>1200)return designs;
 const patches={left:{x:r.x-e.width-gap},right:{x:r.x+r.width+gap},above:{y:r.y+r.height+gap},below:{y:r.y-e.height-gap}};
 return patches[side]?position(designs,selection,patches[side]):designs;
}
/** Insets use the same usable vertical envelope as wall alignment, including island top thickness. */
export function insetElementFromWall(designs:ElementDesigns,selection:ElementSelection,wall:ClosetWall,edge:WallEdge,gap:number){
 const e=target(designs,selection),floor=wall.wallId==='island-unit'?0:3,top=wall.height-(wall.wallId==='island-unit'?1.5:0);
 if(!e||wall.wallId!==selection.wall||![wall.width,top,gap].every(Number.isFinite)||gap<0||gap>1200||wall.width<e.width||top-floor<e.height)return designs;
 const patches={left:{x:gap},right:{x:wall.width-e.width-gap},bottom:{y:floor+gap},top:{y:top-e.height-gap}},patch=patches[edge];
 if(!patch)return designs;const moved={...e,...patch};if((edge==='left'||edge==='right')&&(moved.x<0||moved.x+e.width>wall.width)|| (edge==='bottom'||edge==='top')&&(moved.y<floor||moved.y+e.height>top))return designs;
 return position(designs,selection,patch);
}
export function reflectElementPosition(designs:ElementDesigns,selection:ElementSelection,wall:ClosetWall,axis:'horizontal'|'vertical'){
 const e=target(designs,selection);if(!e||wall.wallId!==selection.wall||![wall.width,wall.height].every(Number.isFinite))return designs;
 const floor=wall.wallId==='island-unit'?0:3,top=wall.height-(wall.wallId==='island-unit'?1.5:0);
 if(axis==='horizontal'){const x=wall.width-e.x-e.width;return x>=0&&x+e.width<=wall.width?position(designs,selection,{x}):designs;}
 if(axis==='vertical'){const y=floor+top-e.y-e.height;return y>=floor&&y+e.height<=top?position(designs,selection,{y}):designs;}
 return designs;
}
/** Swap the rectangle dimensions, not the direction or handedness of the hardware. */
export function swapElementDimensions(designs:ElementDesigns,selection:ElementSelection){const e=target(designs,selection);return e?transferElement(designs,selection.wall,e.id,selection.wall,{width:e.height,height:e.width}):designs;}
export function restoreElementGeometry(designs:ElementDesigns,initial:ElementDesigns,selection:ElementSelection){
 const e=target(designs,selection);if(!e)return null;
 const originals=Object.entries(initial).flatMap(([wall,d])=>d?.elements.filter(e=>e.id===selection.id).map(e=>({wall:wall as ClosetWall['wallId'],e}))??[]);if(originals.length!==1)return null;
 const original=originals[0],destination=designs[original.wall];if(!destination||!valid(original.e)||(original.wall!==selection.wall&&destination.elements.length>=100))return null;
 const {x,y,width,height}=original.e,next=transferElement(designs,selection.wall,e.id,original.wall,{x,y,width,height});return next===designs?null:{designs:next,wall:original.wall};
}

/** An atomic run: refuse the entire operation if any copy cannot be placed. */
export function repeatElementRun(designs:ElementDesigns,selection:ElementSelection,wall:ClosetWall,side:PlacementSide,gap:number,copies:number):{designs:ElementDesigns;error?:string}{
 const fail=(error:string)=>({designs,error}),source=target(designs,selection),design=designs[selection.wall];
 if(!source||!design||wall.wallId!==selection.wall)return fail('Select an unlocked compartment on this wall.');
 if(!Number.isInteger(copies)||copies<1||copies>20)return fail('Choose 1 to 20 additional compartments.');
 if(!Number.isFinite(gap)||gap<0||gap>1200)return fail('Enter spacing from 0 to 1200 in.');
 if(!['left','right','above','below'].includes(side))return fail('Choose a run direction.');
 if(design.elements.length+copies>100)return fail('This run would exceed the 100 compartments per wall limit.');
 const floor=wall.wallId==='island-unit'?0:3,top=wall.height-(wall.wallId==='island-unit'?1.5:0);
 if(![wall.width,top].every(Number.isFinite))return fail('Wall dimensions are unavailable.');
 const used=new Set(Object.values(designs).flatMap(d=>d?.elements.map(e=>e.id)??[])),added:CupboardElement[]=[];
 let serial=1;
 for(let i=1;i<=copies;i++){
  const x=source.x+(side==='right'?1:side==='left'?-1:0)*(source.width+gap)*i,y=source.y+(side==='above'?1:side==='below'?-1:0)*(source.height+gap)*i;
  let id=`${source.id.slice(0,60)}-copy-${serial++}`;while(used.has(id))id=`${source.id.slice(0,60)}-copy-${serial++}`;
  const copy={...structuredClone(source),id,x,y,label:truncateElementLabel(`${truncateElementLabel(source.label,65)} copy ${i}`)};
  if(!valid(copy)||x<0||y<floor||x+copy.width>wall.width+.001||y+copy.height>top+.001)return fail(`Compartment ${i} would extend beyond the usable wall. Reduce the count or spacing, or change direction.`);
  if([...design.elements,...added].some(e=>elementsOverlap(copy,e)))return fail(`Compartment ${i} would overlap another compartment. Change direction, spacing or the starting position.`);
  used.add(id);added.push(copy);
 }
 return {designs:{...designs,[selection.wall]:{...design,elements:[...design.elements,...added]}}};
}
