import type {CupboardDesign,CupboardElement} from './freeform';
import {elementsOverlap,MAX_CUPBOARD_ELEMENTS} from './freeform';
import {nextElementId,snapCanvas} from './cupboardCanvas';
export interface SketchPoint {x:number;y:number;}
export type SketchStroke=SketchPoint[];
/** Interpret rough rectangles or near-horizontal/vertical dividers. No image inference. */
export function cupboardFromSketch(strokes:SketchStroke[],width:number,height:number,floor=3):{design:CupboardDesign;notes:string[]} {
 if(![width,height,floor].every(Number.isFinite)||width<4||height-floor<4||floor<0||width>1200||height>1200)throw new Error('Sketch needs a valid measured frame with at least 4 inches of usable width and height.');
 if(strokes.length>200||strokes.some(s=>s.length>2000))throw new Error('Sketch is too large. Use up to 200 strokes.');
 const boxes:CupboardElement[]=[],guides:Array<{vertical:boolean;at:number;start:number;end:number}>=[],notes:string[]=[];let frameDrawn=false;
 for(const stroke of strokes){
  if(stroke.length<2)continue;
  if(stroke.some(p=>!Number.isFinite(p.x)||!Number.isFinite(p.y)))throw new Error('Sketch has an invalid point.');
  const xs=stroke.map(p=>p.x),ys=stroke.map(p=>p.y),x=Math.max(0,Math.min(...xs)),y=Math.max(floor,Math.min(...ys)),w=Math.min(width,Math.max(...xs))-x,h=Math.min(height,Math.max(...ys))-y;
  const tolerance=Math.max(1,Math.min(width,height)*.04),first=stroke[0],last=stroke.at(-1)!;
  const closed=stroke.length>=4&&Math.hypot(first.x-last.x,first.y-last.y)<=tolerance;
  const corners=[[x,y],[x+w,y],[x+w,y+h],[x,y+h]],rectangular=corners.every(([cx,cy])=>stroke.some(p=>Math.hypot(p.x-cx,p.y-cy)<=tolerance*1.5));
  const area=Math.abs(stroke.reduce((sum,p,i)=>{const next=stroke[(i+1)%stroke.length];return sum+p.x*next.y-next.x*p.y;},0))/2;
  if(closed&&rectangular&&area>=w*h*.5&&w>=4&&h>=4){
   if(w>=width*.9&&h>=(height-floor)*.9){frameDrawn=true;continue;}
   const element:CupboardElement={id:nextElementId(boxes),kind:'open',x:snapCanvas(x),y:snapCanvas(y),width:snapCanvas(w),height:snapCanvas(h),label:`Compartment ${boxes.length+1}`};
   if(boxes.some(b=>elementsOverlap(b,element)))throw new Error('Sketched compartments overlap. Redraw separate rectangles, or use divider lines within the frame.');boxes.push(element);continue;
  }
  const vertical=h>=4&&w<=tolerance,horizontal=w>=4&&h<=tolerance;
  if(vertical||horizontal)guides.push({vertical,at:snapCanvas(vertical?(x+w/2):(y+h/2)),start:vertical?y:x,end:vertical?y+h:x+w});
  else notes.push('A curved or diagonal stroke was ignored. Use rectangles or straight dividers.');
 }
 if(!boxes.length&&(guides.length||frameDrawn)){
  boxes.push({id:'element-1',kind:'open',x:0,y:floor,width,height:height-floor,label:'Compartment 1'});
 }
 for(let pass=0;pass<4;pass++)for(const guide of guides){
   for(const box of [...boxes]){
    const start=guide.vertical?box.x:box.y,end=start+(guide.vertical?box.width:box.height),lo=guide.vertical?box.y:box.x,hi=lo+(guide.vertical?box.height:box.width);
    if(guide.at-start<4||end-guide.at<4||guide.start>lo+2||guide.end<hi-2)continue;
    if(boxes.length>=MAX_CUPBOARD_ELEMENTS)throw new Error('Sketch creates more than 100 compartments.');
    const index=boxes.indexOf(box),a={...box},b={...box,id:nextElementId(boxes),label:`Compartment ${boxes.length+1}`};
    if(guide.vertical){a.width=guide.at-start;b.x=guide.at;b.width=end-guide.at;}else{a.height=guide.at-start;b.y=guide.at;b.height=end-guide.at;}
    boxes.splice(index,1,a,b);
   }
  }
 if(!boxes.length)throw new Error('No compartments recognized. Draw closed rectangles or straight dividers inside the measured frame.');
 if(boxes.length>MAX_CUPBOARD_ELEMENTS)throw new Error('Use up to 100 compartments.');
 if(guides.length&&strokes.length&&boxes.some(b=>b.label.startsWith('Compartment')))notes.push('Choose the storage type and label for each recognized compartment before applying.');
 return {design:{version:1,width,height,elements:boxes},notes:[...new Set(notes)]};
}
