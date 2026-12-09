import type {PlanningOptions} from '@/types/closet';
export type MeasuredDoor=NonNullable<PlanningOptions['door']>&{id:string;label:string};
export function configuredDoors(planning?:PlanningOptions):MeasuredDoor[]{return [...(planning?.door?[{...planning.door,id:'room-door',label:'Door'}]:[]),...(planning?.doors??[])];}
export function additionalDoorsIssue(value:unknown):string|null{
 if(value===undefined)return null;if(!Array.isArray(value)||value.length>12)return 'planning.doors: use up to 12 additional doors';
 const ids=new Set(['room-door']);for(const door of value){
  if(!door||typeof door!=='object'||Array.isArray(door))return 'planning.doors';
  if(typeof door.id!=='string'||!door.id.trim()||door.id.length>80||ids.has(door.id))return 'planning.doors.id';ids.add(door.id);
  if(typeof door.label!=='string'||!door.label.trim()||door.label.length>80)return 'planning.doors.label';
  if(!['front','back','left','right'].includes(door.wall)||!['left','right'].includes(door.hinge)||!['in','out'].includes(door.swing)||door.check!==undefined&&!['envelope','sector'].includes(door.check))return 'planning.doors.orientation';
  if(typeof door.offset!=='number'||!Number.isFinite(door.offset)||door.offset<0||door.offset>1200||typeof door.width!=='number'||!Number.isFinite(door.width)||door.width<18||door.width>72)return 'planning.doors.dimensions';
 }return null;
}
export const canonicalDoors=(doors:MeasuredDoor[])=>doors.map(({id,label,wall,offset,width,hinge,swing,check})=>({id,label,wall,offset,width,hinge,swing,...(check?{check}:{})}));
