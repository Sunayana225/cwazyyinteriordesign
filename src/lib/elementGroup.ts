import type {ClosetWall} from '@/types/closet';
import {elementsOverlap,type CupboardElement} from './freeform';
import type {ElementDesigns} from './spatialElements';
import type {ReferenceAlignment} from './elementPositioning';
export type GroupCommand={type:'move';x:number;y:number}|{type:'align';anchor:string;alignment:ReferenceAlignment}|{type:'distribute';axis:'horizontal'|'vertical'}|{type:'match';anchor:string;dimension:'width'|'height'|'both'};
export type GroupResult={designs:ElementDesigns;error?:string;changed:number};
/** Same-wall, all-or-nothing geometry edits. Full hardware and room review still gates Apply. */
export function arrangeElementGroup(designs:ElementDesigns,wall:ClosetWall,ids:readonly string[],command:GroupCommand):GroupResult{
 const fail=(error:string):GroupResult=>({designs,error,changed:0}),design=designs[wall.wallId],chosen=new Set(ids);
 if(!design||chosen.size<2)return fail('Choose at least two compartments on this wall.');
 const parts=design.elements.filter(e=>chosen.has(e.id));
 if(parts.length!==chosen.size||new Set(parts.map(e=>e.id)).size!==parts.length)return fail('The selection changed. Choose the compartments again.');
 if(parts.some(e=>e.locked))return fail('Unlock selected compartments before arranging them.');
 const valid=(e:CupboardElement)=>[e.x,e.y,e.width,e.height].every(Number.isFinite)&&e.x>=0&&e.y>=0&&e.x<=1200&&e.y<=1200&&e.width>=1&&e.height>=1&&e.width<=1200&&e.height<=1200;
 if(![wall.width,wall.height].every(n=>Number.isFinite(n)&&n>=1&&n<=1200)||parts.some(e=>!valid(e)))return fail('Valid wall and compartment dimensions are required.');
 const patches=new Map<string,Partial<CupboardElement>>();
 if(command.type==='move'){
  if(![command.x,command.y].every(n=>Number.isFinite(n)&&Math.abs(n)<=1200))return fail('Enter movement between -1200 and 1200 inches.');
  for(const e of parts)patches.set(e.id,{x:e.x+command.x,y:e.y+command.y});
 }else if(command.type==='distribute'){
  if(parts.length<3)return fail('Choose at least three compartments for equal spacing.');
  if(!['horizontal','vertical'].includes(command.axis))return fail('Choose a spacing direction.');
  const coordinate=command.axis==='horizontal'?'x':'y',size=command.axis==='horizontal'?'width':'height',ordered=[...parts].sort((a,b)=>a[coordinate]-b[coordinate]),first=ordered[0],last=ordered[ordered.length-1];
  const gap=(last[coordinate]+last[size]-first[coordinate]-ordered.reduce((sum,e)=>sum+e[size],0))/(ordered.length-1);
  if(gap<0)return fail('The outer compartments leave insufficient room for nonnegative spacing.');
  let position=first[coordinate];for(const [index,e] of ordered.entries()){patches.set(e.id,{[coordinate]:index===ordered.length-1?last[coordinate]:position});position+=e[size]+gap;}
 }else if(command.type==='align'||command.type==='match'){
  const anchor=parts.find(e=>e.id===command.anchor);if(!anchor)return fail('Choose a selected compartment as the reference.');
  for(const e of parts){if(e===anchor)continue;
   if(command.type==='match'){
    if(!['width','height','both'].includes(command.dimension))return fail('Choose dimensions to match.');
    patches.set(e.id,{...(command.dimension!=='height'?{width:anchor.width}:{}),...(command.dimension!=='width'?{height:anchor.height}:{})});
   }else{
    const align={left:{x:anchor.x},centre:{x:anchor.x+(anchor.width-e.width)/2},right:{x:anchor.x+anchor.width-e.width},bottom:{y:anchor.y},middle:{y:anchor.y+(anchor.height-e.height)/2},top:{y:anchor.y+anchor.height-e.height}};
    if(!align[command.alignment])return fail('Choose an alignment.');patches.set(e.id,align[command.alignment]);
   }
  }
 }else return fail('Choose an arrangement action.');
 const next=design.elements.map(e=>patches.has(e.id)?{...e,...patches.get(e.id)}:e),floor=wall.wallId==='island-unit'?0:3,top=wall.height-(wall.wallId==='island-unit'?1.5:0);
 let changed=0;
 for(const e of next.filter(e=>chosen.has(e.id))){const original=parts.find(p=>p.id===e.id)!;
  if(e.x===original.x&&e.y===original.y&&e.width===original.width&&e.height===original.height)continue;changed++;
  if(!valid(e)||e.x+e.width>wall.width+.001||e.y<floor||e.y+e.height>top+.001)return fail(`${e.label||e.kind} would cross the usable wall boundary. Reduce movement or choose another arrangement.`);
  if(next.some(other=>other.id!==e.id&&elementsOverlap(e,other)))return fail(`${e.label||e.kind} would overlap another compartment. Change the selection or arrangement.`);
 }
 return changed?{designs:{...designs,[wall.wallId]:{...design,elements:next}},changed}:{designs,changed:0,error:'The selected compartments already have this arrangement.'};
}
