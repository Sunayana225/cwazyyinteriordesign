import type {ClosetWall} from '@/types/closet';
import {outlineExclusions,rectInOutline,type RoomPoint} from './roomOutline';
export interface WallSegment {wallId:Exclude<ClosetWall['wallId'],'island-unit'>;label:string;start:RoomPoint;end:RoomPoint;}
export interface WallPlacement {x:number;y:number;angle:number;}
export interface PolygonBox {x:number;y:number;width:number;depth:number;polygon?:RoomPoint[];}
const ids=['back','left','right','corridor-a','corridor-b'];
export function segmentsIssue(value:unknown):string|null {
  if(value===undefined)return null;
  if(!Array.isArray(value)||!value.length||value.length>5)return 'planning.wallSegments: use 1–5 measured fitted segments';
  const seen=new Set<string>();
  for(const s of value){
    if(!s||!ids.includes(s.wallId)||seen.has(s.wallId)||typeof s.label!=='string'||!s.label.trim()||s.label.length>80)return 'planning.wallSegments: use unique wall slots and nonblank labels';
    seen.add(s.wallId);
    if(![s.start,s.end].every(p=>p&&[p.x,p.y].every(n=>typeof n==='number'&&Number.isFinite(n)&&n>=0&&n<=1200)))return 'planning.wallSegments: endpoints must be finite inches from 0 to 1200';
    const length=Math.hypot(s.end.x-s.start.x,s.end.y-s.start.y);
    if(length<12||length>1200)return 'planning.wallSegments: segment length must be 12–1200 inches';
  }
  return null;
}
export const segmentPlacement=(s:WallSegment):WallPlacement=>({x:s.start.x,y:s.start.y,angle:Math.atan2(s.end.y-s.start.y,s.end.x-s.start.x)});
export function worldPoint(p:WallPlacement,u:number,v:number):RoomPoint {const c=Math.cos(p.angle),s=Math.sin(p.angle);return {x:p.x+c*u-s*v,y:p.y+s*u+c*v};}
export function localPoint(p:WallPlacement,q:RoomPoint):RoomPoint {const c=Math.cos(p.angle),s=Math.sin(p.angle),x=q.x-p.x,y=q.y-p.y;return {x:c*x+s*y,y:-s*x+c*y};}
export const corners=(b:PolygonBox):RoomPoint[]=>b.polygon??[{x:b.x,y:b.y},{x:b.x+b.width,y:b.y},{x:b.x+b.width,y:b.y+b.depth},{x:b.x,y:b.y+b.depth}];
export function placedBox(p:WallPlacement,u:number,v:number,width:number,depth:number):PolygonBox {
  const polygon=[worldPoint(p,u,v),worldPoint(p,u+width,v),worldPoint(p,u+width,v+depth),worldPoint(p,u,v+depth)],xs=polygon.map(p=>p.x),ys=polygon.map(p=>p.y),x=Math.min(...xs),y=Math.min(...ys);
  return {x,y,width:Math.max(...xs)-x,depth:Math.max(...ys)-y,polygon};
}
/** Separating axes for convex cabinet rectangles. Boundary contact is allowed. */
export function polygonOverlap(a:PolygonBox,b:PolygonBox):boolean {
  const aa=corners(a),bb=corners(b);
  for(const poly of [aa,bb])for(let i=0;i<poly.length;i++){
    const p=poly[i],q=poly[(i+1)%poly.length],length=Math.hypot(q.x-p.x,q.y-p.y);if(length<1e-10)continue;
    const nx=-(q.y-p.y)/length,ny=(q.x-p.x)/length,pa=aa.map(v=>v.x*nx+v.y*ny),pb=bb.map(v=>v.x*nx+v.y*ny);
    if(Math.max(...pa)<=Math.min(...pb)+1e-7||Math.max(...pb)<=Math.min(...pa)+1e-7)return false;
  }
  return true;
}
export function segmentExclusions(p:WallPlacement,width:number,depth:number,outline:RoomPoint[]){return outlineExclusions({x:0,y:0,width,depth},false,outline.map(q=>localPoint(p,q)));}
export function placedInOutline(p:WallPlacement,u:number,v:number,width:number,depth:number,outline:RoomPoint[]){return rectInOutline({x:u,y:v,width,depth},outline.map(q=>localPoint(p,q)));}
