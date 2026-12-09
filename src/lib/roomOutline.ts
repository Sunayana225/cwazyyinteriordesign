export interface RoomPoint {x:number;y:number;}
interface Rect {x:number;y:number;width:number;depth:number;}
const EPS=1e-7;
const cross=(a:RoomPoint,b:RoomPoint,c:RoomPoint)=>(b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x);
function onSegment(p:RoomPoint,a:RoomPoint,b:RoomPoint){return Math.abs(cross(a,b,p))<EPS&&p.x>=Math.min(a.x,b.x)-EPS&&p.x<=Math.max(a.x,b.x)+EPS&&p.y>=Math.min(a.y,b.y)-EPS&&p.y<=Math.max(a.y,b.y)+EPS;}
function intersects(a:RoomPoint,b:RoomPoint,c:RoomPoint,d:RoomPoint){return cross(a,b,c)*cross(a,b,d)<-EPS&&cross(c,d,a)*cross(c,d,b)<-EPS||onSegment(a,c,d)||onSegment(b,c,d)||onSegment(c,a,b)||onSegment(d,a,b);}
export function outlineIssue(value:unknown):string|null{
  if(value===undefined)return null;
  if(!Array.isArray(value)||value.length<3||value.length>32)return 'planning.roomOutline: use 3–32 vertices';
  for(const point of value)if(!point||typeof point!=='object'||!['x','y'].every(key=>typeof point[key]==='number'&&Number.isFinite(point[key])&&point[key]>=0&&point[key]<=1200))return 'planning.roomOutline: coordinates must be finite inches from 0 to 1200';
  const points=value as RoomPoint[];
  for(let i=0;i<points.length;i++){
    const a=points[i],b=points[(i+1)%points.length];
    if(Math.hypot(a.x-b.x,a.y-b.y)<.125)return 'planning.roomOutline: vertices must be distinct and edges at least 0.125 inches';
    const prior=points[(i+points.length-1)%points.length];
    if(Math.abs(cross(prior,a,b))<EPS&&(a.x-prior.x)*(b.x-a.x)+(a.y-prior.y)*(b.y-a.y)<0)return 'planning.roomOutline: edges cannot double back';
    for(let j=i+1;j<points.length;j++)if(j!==i+1&&!(i===0&&j===points.length-1)&&intersects(a,b,points[j],points[(j+1)%points.length]))return 'planning.roomOutline: edges cannot cross or touch';
  }
  if(Math.abs(points.reduce((sum,p,i)=>sum+p.x*points[(i+1)%points.length].y-p.y*points[(i+1)%points.length].x,0))<.25)return 'planning.roomOutline: the polygon must enclose an area';
  return null;
}
export function pointInOutline(p:RoomPoint,points:RoomPoint[]):boolean{
  let inside=false;
  for(let i=0,j=points.length-1;i<points.length;j=i++){
    const a=points[j],b=points[i];if(onSegment(p,a,b))return true;
    if((a.y>p.y)!==(b.y>p.y)&&p.x<(b.x-a.x)*(p.y-a.y)/(b.y-a.y)+a.x)inside=!inside;
  }
  return inside;
}
/** World-space containment for a convex cabinet footprint, including concave
 * room notches. Boundary contact is permitted; boundary crossing is not. */
export function polygonInOutline(polygon:RoomPoint[],outline:RoomPoint[]):boolean{
  if(polygon.length<3||outline.length<3||polygon.some(p=>!pointInOutline(p,outline)))return false;
  for(let i=0;i<outline.length;i++){
    const a=outline[i],b=outline[(i+1)%outline.length];
    if(pointInOutline(a,polygon)&&!polygon.some((p,j)=>onSegment(a,p,polygon[(j+1)%polygon.length])))return false;
    for(let j=0;j<polygon.length;j++){const c=polygon[j],d=polygon[(j+1)%polygon.length];if(cross(a,b,c)*cross(a,b,d)<-EPS&&cross(c,d,a)*cross(c,d,b)<-EPS)return false;}
  }
  return polygon.every((a,i)=>{const b=polygon[(i+1)%polygon.length];return pointInOutline({x:(a.x+b.x)/2,y:(a.y+b.y)/2},outline);});
}
/** Corners alone miss a concave notch. Check boundary crossings and interior
 * polygon vertices as well, allowing coincident cabinet/room edges. */
export function rectInOutline(rect:Rect,points:RoomPoint[]):boolean{
  const corners=[{x:rect.x,y:rect.y},{x:rect.x+rect.width,y:rect.y},{x:rect.x+rect.width,y:rect.y+rect.depth},{x:rect.x,y:rect.y+rect.depth}];
  if(corners.some(point=>!pointInOutline(point,points)))return false;
  for(let i=0;i<points.length;i++){
    const a=points[i],b=points[(i+1)%points.length];
    if(a.x>rect.x+EPS&&a.x<rect.x+rect.width-EPS&&a.y>rect.y+EPS&&a.y<rect.y+rect.depth-EPS)return false;
    for(let j=0;j<4;j++){const c=corners[j],d=corners[(j+1)%4];if(cross(a,b,c)*cross(a,b,d)<-EPS&&cross(c,d,a)*cross(c,d,b)<-EPS)return false;}
  }
  return corners.every((point,i)=>pointInOutline({x:(point.x+corners[(i+1)%4].x)/2,y:(point.y+corners[(i+1)%4].y)/2},points));
}
/** Partition at every topology change: vertices and intersections with the
 * cabinet's two depth edges. Reject whole intervals, never crop capacity later. */
export function outlineExclusions(box:Rect,vertical:boolean,points:RoomPoint[]):Array<[number,number]>{
  const origin=vertical?box.y:box.x,length=vertical?box.depth:box.width,low=vertical?box.x:box.y,high=low+(vertical?box.width:box.depth);
  const local=points.map(p=>({x:(vertical?p.y:p.x)-origin,y:vertical?p.x:p.y})),cuts=[0,length];
  for(let i=0;i<local.length;i++){
    const a=local[i],b=local[(i+1)%local.length];cuts.push(a.x);
    if(Math.abs(a.y-b.y)>EPS)for(const y of [low,high]){const t=(y-a.y)/(b.y-a.y);if(t>=0&&t<=1)cuts.push(a.x+t*(b.x-a.x));}
  }
  const sorted=[...new Set(cuts.filter(x=>x>=0&&x<=length).map(x=>Math.round(x*1e7)/1e7))].sort((a,b)=>a-b),excluded:Array<[number,number]>=[];
  for(let i=1;i<sorted.length;i++){
    const a=sorted[i-1],b=sorted[i];if(b-a<EPS)continue;
    const rect=vertical?{x:box.x,y:origin+a,width:box.width,depth:b-a}:{x:origin+a,y:box.y,width:b-a,depth:box.depth};
    if(!rectInOutline(rect,points))excluded.push([a,b]);
  }
  return excluded;
}
