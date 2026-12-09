import type {CupboardElement} from './freeform';
import {frontBlocksRect,frontIntersects} from './cabinetFrontAccess';
/** One atomic design update keeps the front and deployed mechanism consistent. */
export function coordinatedFittingMotion(element:CupboardElement,patch:Pick<CupboardElement,'front'|'fitting'>):CupboardElement {
 const next={...element,...patch};
 if(patch.fitting&&patch.fitting.kind!=='corner-carousel'&&patch.fitting.position>0&&next.front)next.front={...next.front,opening:100};
 if(patch.front&&patch.front.opening<100&&next.fitting&&next.fitting.kind!=='corner-carousel')next.fitting={...next.fitting,position:0};
 return next;
}
export function coordinatedCupboardMotion(elements:CupboardElement[],id:string,patch:Pick<CupboardElement,'front'|'fitting'>):CupboardElement[]{
 let next=elements.map(e=>e.id===id?coordinatedFittingMotion(e,patch):e);const changed=next.find(e=>e.id===id);if(!changed)return next;
 if(patch.fitting&&patch.fitting.kind!=='corner-carousel'&&patch.fitting.position>0){const rect={...changed,x:changed.x+1,width:Math.max(1,changed.width-2)};
  next=next.map(e=>{if(!e.frontOnly||!e.front||!frontIntersects(e,changed))return e;let front={...e.front,opening:100};if(front.kind==='sliding'&&frontBlocksRect({...e,front},rect))front={...front,hinge:front.hinge==='left'?'right':'left'};return {...e,front};});
 }
 if(patch.front&&changed.frontOnly)next=next.map(e=>e.fitting&&e.fitting.kind!=='corner-carousel'&&frontBlocksRect(changed,{...e,x:e.x+1,width:Math.max(1,e.width-2)})?{...e,fitting:{...e.fitting,position:0}}:e);
 return next;
}
