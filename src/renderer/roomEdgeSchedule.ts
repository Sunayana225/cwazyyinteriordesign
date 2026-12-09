import {outlineIssue,pointInOutline,type RoomPoint} from '@/lib/roomOutline';
/** Polygon measurements, independent of winding and distinct from its bounding box. */
export function roomBoundaryMetrics(points:RoomPoint[]|undefined){
 if(!points||outlineIssue(points))return null;
 let twiceArea=0,perimeter=0;
 for(let i=0;i<points.length;i++){const a=points[i],b=points[(i+1)%points.length];twiceArea+=a.x*b.y-a.y*b.x;perimeter+=Math.hypot(b.x-a.x,b.y-a.y);}
 return {areaSqFt:Math.abs(twiceArea)/288,perimeterInches:perimeter};
}
/** Survey edges remain in inches; labels are optional, schedule entries never are. */
export function roomEdgeSchedule(points:RoomPoint[]|undefined){
 if(!points||outlineIssue(points))return [];
 const sign=Math.sign(points.reduce((sum,p,i)=>{const q=points[(i+1)%points.length];return sum+p.x*q.y-p.y*q.x;},0));
 const placed:RoomPoint[]=[];
 return points.map((from,i)=>{
  const to=points[(i+1)%points.length],dx=to.x-from.x,dy=to.y-from.y,length=Math.hypot(dx,dy);
  const candidate={x:(from.x+to.x)/2+sign*dy/length*6,y:(from.y+to.y)/2-sign*dx/length*6};
  const label=length>=24&&!pointInOutline(candidate,points)&&!placed.some(p=>Math.abs(p.x-candidate.x)<10&&Math.abs(p.y-candidate.y)<6)?candidate:undefined;
  if(label)placed.push(label);
  return {id:`E${String(i+1).padStart(2,'0')}`,from:{...from},to:{...to},length,label};
 });
}
