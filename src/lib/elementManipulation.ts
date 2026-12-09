import type {CupboardElement} from './freeform';
export type DragAxis='free'|'horizontal'|'vertical';
/** Constraints apply to pointer editing; exact numeric fields remain independent. */
export function constrainElement(original:CupboardElement,candidate:CupboardElement,resize:boolean,axis:DragAxis,proportional:boolean):CupboardElement{
 if(![candidate.x,candidate.y,candidate.width,candidate.height,original.width,original.height].every(Number.isFinite))return original;
 const next={...candidate};
 if(!resize){if(axis==='horizontal')next.y=original.y;if(axis==='vertical')next.x=original.x;return next;}
 if(proportional&&original.width>0&&original.height>0){
  const x=candidate.width/original.width,y=candidate.height/original.height;
  const factor=axis==='horizontal'?x:axis==='vertical'?y:Math.abs(x-1)>=Math.abs(y-1)?x:y;
  const bounded=Math.max(1/original.width,1/original.height,Math.min(1200/original.width,1200/original.height,Number.isFinite(factor)?factor:1));
  next.width=original.width*bounded;next.height=original.height*bounded;
 }else{if(axis==='horizontal')next.height=original.height;if(axis==='vertical')next.width=original.width;}
 return next;
}
