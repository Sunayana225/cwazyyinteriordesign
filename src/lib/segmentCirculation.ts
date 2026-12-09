import type {ClosetLayout} from '@/types/closet';
import {storageFootprints} from './planning';
import {corners,worldPoint,polygonOverlap} from './wallSegments';
import {pointInOutline,rectInOutline,type RoomPoint} from './roomOutline';
import {configuredDoors} from './doorSettings';
const distance=(p:RoomPoint,a:RoomPoint,b:RoomPoint)=>{const dx=b.x-a.x,dy=b.y-a.y,t=Math.max(0,Math.min(1,((p.x-a.x)*dx+(p.y-a.y)*dy)/(dx*dx+dy*dy||1)));return Math.hypot(p.x-a.x-t*dx,p.y-a.y-t*dy);};
/** Conservative square-cell routing for a circular clearance envelope. Each accepted
 * cell's entire area clears all measured boundaries; no diagonal corner cutting. */
export function segmentCirculation(layout:ClosetLayout){
 const width=layout.roomDimensions?.roomWidth??layout.dimensions.width,depth=layout.roomDimensions?.roomDepth??layout.dimensions.depth,target=layout.planning?.clearanceTarget??36,cell=Math.max(3,Math.max(width,depth)/100),radius=target/2,padding=cell*Math.SQRT2/2;
 const outline=layout.planning?.roomOutline??[{x:0,y:0},{x:width,y:0},{x:width,y:depth},{x:0,y:depth}],polys=storageFootprints(layout).map(corners).concat((layout.planning?.obstacles??[]).map(corners)),nx=Math.ceil(width/cell),ny=Math.ceil(depth/cell),centers:RoomPoint[]=[],clear:boolean[]=[];
 const edgeDistance=(p:RoomPoint,poly:RoomPoint[])=>Math.min(...poly.map((v,i)=>distance(p,v,poly[(i+1)%poly.length])));
 for(let y=0;y<ny;y++)for(let x=0;x<nx;x++){const p={x:(x+.5)*cell,y:(y+.5)*cell};centers.push(p);clear.push(pointInOutline(p,outline)&&edgeDistance(p,outline)>=radius+padding&&polys.every(poly=>!pointInOutline(p,poly)&&edgeDistance(p,poly)>=radius+padding));}
 const nearest=(p:RoomPoint)=>{let best=-1,d=Infinity;for(let i=0;i<centers.length;i++)if(clear[i]){const q=Math.hypot(p.x-centers[i].x,p.y-centers[i].y);if(q<d){best=i;d=q;}}return d<=cell*1.5?best:-1;};
 const doors=configuredDoors(layout.planning).filter(d=>d.width>=target),seeds=doors.map(d=>{const along=d.offset+d.width/2,inset=radius+2*padding,reach=inset+2*cell;
  const throat=d.wall==='front'?{x:along-radius,y:depth-reach,width:target,depth:reach}:d.wall==='back'?{x:width-along-radius,y:0,width:target,depth:reach}:d.wall==='left'?{x:0,y:along-radius,width:reach,depth:target}:{x:width-reach,y:depth-along-radius,width:reach,depth:target};
  if(!rectInOutline(throat,outline)||polys.some(polygon=>polygonOverlap(throat,{x:0,y:0,width:0,depth:0,polygon})))return -1;
  return nearest(d.wall==='front'?{x:along,y:depth-inset}:d.wall==='back'?{x:width-along,y:inset}:d.wall==='left'?{x:inset,y:along}:{x:width-inset,y:depth-along});}).filter(i=>i>=0);
 const reached=new Set(seeds),queue=[...reached];for(let head=0;head<queue.length;head++){const i=queue[head],x=i%nx,y=Math.floor(i/nx);for(const [xx,yy]of [[x-1,y],[x+1,y],[x,y-1],[x,y+1]])if(xx>=0&&xx<nx&&yy>=0&&yy<ny){const j=yy*nx+xx;if(clear[j]&&!reached.has(j)){reached.add(j);queue.push(j);}}}
 const blocked=layout.walls.flatMap(w=>w.placement?w.zones.filter(z=>{const p=worldPoint(w.placement!,z.x+z.width/2,w.unitDepth+radius+2*padding),i=nearest(p);return i<0||!reached.has(i);}).map((_,i)=>`${w.label} access ${i+1}`):[]);
 return {target,cell,status:!configuredDoors(layout.planning).length?'unverified-no-entry' as const:blocked.length||!seeds.length?'not-demonstrated' as const:'demonstrated' as const,blocked:[...new Set(blocked)],reachableCells:reached.size};
}
