import type {Point,SpatialPart} from './SpatialRenderer';
const BOX_FACES=[[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7],[4,5,6,7],[3,2,1,0]];
/** Clip a convex solid below a measured horizontal plane and close its cut surface. */
export function sectionPart(part:SpatialPart,height:number):SpatialPart|null{
 if(!Number.isFinite(height))return part;
 if(part.corners.every(p=>p[2]<=height))return part;
 if(part.corners.every(p=>p[2]>=height))return null;
 const corners:Point[]=[],indices:number[][]=[],cut:Point[]=[];
 const same=(a:Point,b:Point)=>a.every((n,i)=>Math.abs(n-b[i])<1e-7);
 const index=(p:Point)=>{const i=corners.findIndex(v=>same(p,v));if(i>=0)return i;corners.push(p);return corners.length-1;};
 for(const ids of part.indices??BOX_FACES){
  const face=ids.map(i=>part.corners[i]),polygon:Point[]=[];
  for(let i=0;i<face.length;i++){
   const a=face[i],b=face[(i+1)%face.length],inside=a[2]<=height,nextInside=b[2]<=height;
   if(inside)polygon.push(a);
   if(inside!==nextInside){const t=(height-a[2])/(b[2]-a[2]);const point:Point=[a[0]+t*(b[0]-a[0]),a[1]+t*(b[1]-a[1]),height];polygon.push(point);if(!cut.some(p=>same(p,point)))cut.push(point);}
  }
  const unique=polygon.filter((p,i)=>!polygon.slice(0,i).some(v=>same(p,v)));
  if(unique.length>=3)indices.push(unique.map(index));
 }
 if(cut.length>=3){const cx=cut.reduce((n,p)=>n+p[0],0)/cut.length,cy=cut.reduce((n,p)=>n+p[1],0)/cut.length;cut.sort((a,b)=>Math.atan2(a[1]-cy,a[0]-cx)-Math.atan2(b[1]-cy,b[0]-cx));indices.push(cut.map(index));}
 return {...part,corners,indices,sectionFaces:cut.length>=3?[indices.length-1]:[]};
}
