export type Vector3=[number,number,number];
export interface SpatialSurface {vertices:Vector3[];normal:Vector3;center:Vector3;}
export interface SurfaceTree<T> {normal:Vector3;offset:number;surfaces:T[];front?:SurfaceTree<T>;back?:SurfaceTree<T>;}
const EPS=1e-6;
const dot=(a:Vector3,b:Vector3)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const side=(distance:number)=>distance>EPS?1:distance< -EPS?-1:0;

/** Split convex faces at model-space planes, so long panels occlude shelves correctly. */
export function buildSurfaceTree<T extends SpatialSurface>(surfaces:T[]):SurfaceTree<T>|undefined {
 if(!surfaces.length)return;
 let plane=surfaces[0],best=Infinity;
 // Sample across input order to avoid chains of parallel cabinet faces.
 for(let k=0;k<Math.min(9,surfaces.length);k++){
  const candidate=surfaces[Math.floor(k*surfaces.length/Math.min(9,surfaces.length))];
  const offset=dot(candidate.normal,candidate.vertices[0]);let front=0,back=0,splits=0;
  for(const polygon of surfaces){let positive=false,negative=false;for(const vertex of polygon.vertices){const d=side(dot(candidate.normal,vertex)-offset);positive||=d>0;negative||=d<0;}if(positive)front++;if(negative)back++;if(positive&&negative)splits++;}
  const score=Math.abs(front-back)+splits*3;if(score<best){best=score;plane=candidate;}
 }
 const normal=plane.normal,offset=dot(normal,plane.vertices[0]),front:T[]=[],back:T[]=[],coplanar:T[]=[];
 for(const polygon of surfaces){
  const distances=polygon.vertices.map(v=>dot(normal,v)-offset),sides=distances.map(side);
  if(!sides.some(v=>v!==0)){coplanar.push(polygon);continue;}
  if(!sides.includes(-1)){front.push(polygon);continue;}
  if(!sides.includes(1)){back.push(polygon);continue;}
  const positive:Vector3[]=[],negative:Vector3[]=[];
  for(let i=0;i<polygon.vertices.length;i++){
   const next=(i+1)%polygon.vertices.length,a=polygon.vertices[i],b=polygon.vertices[next];
   if(sides[i]>=0)positive.push(a);if(sides[i]<=0)negative.push(a);
   if(sides[i]*sides[next]<0){const t=distances[i]/(distances[i]-distances[next]);const cut=a.map((v,j)=>v+(b[j]-v)*t) as Vector3;positive.push(cut);negative.push(cut);}
  }
  const fragment=(vertices:Vector3[])=>({...polygon,vertices,center:vertices.reduce((sum,p)=>sum.map((v,i)=>v+p[i]/vertices.length) as Vector3,[0,0,0] as Vector3)});
  if(positive.length>=3)front.push(fragment(positive));if(negative.length>=3)back.push(fragment(negative));
 }
 return {normal,offset,surfaces:coplanar,front:buildSurfaceTree(front),back:buildSurfaceTree(back)};
}

/** Orthographic viewing direction suffices; no camera-position approximation. */
export function orderedSurfaces<T>(tree:SurfaceTree<T>|undefined,camera:Vector3,result:T[]=[]):T[]{
 if(!tree)return result;
 const fromFront=dot(tree.normal,camera)>=0;
 orderedSurfaces(fromFront?tree.back:tree.front,camera,result);
 result.push(...tree.surfaces);
 orderedSurfaces(fromFront?tree.front:tree.back,camera,result);
 return result;
}
