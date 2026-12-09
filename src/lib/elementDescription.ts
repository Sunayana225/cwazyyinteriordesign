import type {ClosetWall} from '@/types/closet';
import {ELEMENT_NAMES,type CupboardElement} from './freeform';
/** Measured wall-envelope distances, not a hardware or installation clearance approval. */
export function elementDescription(element:CupboardElement,wall:ClosetWall):string {
 const number=(value:number)=>Number(value.toFixed(2)).toString();
 if(![element.x,element.y,element.width,element.height,wall.width,wall.height].every(Number.isFinite))return 'Geometry is unavailable. Check the entered dimensions.';
 const end=wall.width-element.x-element.width,top=wall.height-element.y-element.height;
 return `${element.label||ELEMENT_NAMES[element.kind]}. ${element.frontOnly?'Independent front':ELEMENT_NAMES[element.kind]} on ${wall.label}. Width ${number(element.width)} in; height ${number(element.height)} in. From wall start ${number(element.x)} in; above floor ${number(element.y)} in. ${end<0?`Extends beyond wall end by ${number(-end)}`:`Space to wall end ${number(end)}`} in. ${top<0?`Extends beyond wall top by ${number(-top)}`:`Space to wall top ${number(top)}`} in. ${element.locked?'Locked against movement and resizing.':'Unlocked.'}`;
}
