import {expect,it} from 'vitest';
import {buildSurfaceTree,orderedSurfaces,type Vector3} from '@/renderer/spatialOcclusion';
import {prepareSpatialScene} from '@/renderer/SpatialRenderer';
import {ClosetLayoutEngine} from '@/engine/ClosetLayoutEngine';
import {DEFAULT_CONFIG} from '@/lib/design';
import {buildSurfaceTree as referenceTree} from '../../tests/fixtures/surface-tree-reference';

it('retains the exact tree and fragments for coplanar, one-sided, intersecting and epsilon-boundary faces',()=>{
 const faces=Array.from({length:30},(_,i)=>{const x=(i%5)*.5,z=Math.floor(i/5)*.4;return {id:i,normal:(i%2?[1,0,0]:[0,0,1]) as Vector3,center:[x,0,z] as Vector3,vertices:(i%2?[[x,-1,-1],[x,1,-1],[x,1,2],[x,-1,2]]:[[-1,-1,z],[2,-1,z],[2,1,z],[-1,1,z]]) as Vector3[]};});
 for(const delta of [0,1e-6,-1e-6,1.01e-6,-1.01e-6]){
  const shifted=structuredClone(faces);shifted[0].vertices.forEach(p=>p[2]+=delta);
  const before=structuredClone(shifted);expect(buildSurfaceTree(shifted)).toEqual(referenceTree(shifted));expect(shifted).toEqual(before);
 }
});

it('splits intersecting convex surfaces and traverses far to near in both directions',()=>{
 const wall={id:'wall',normal:[1,0,0] as Vector3,center:[0,0,0] as Vector3,vertices:[[0,-1,-1],[0,1,-1],[0,1,1],[0,-1,1]] as Vector3[]};
 const shelf={id:'shelf',normal:[0,0,1] as Vector3,center:[0,0,0] as Vector3,vertices:[[-1,-1,0],[1,-1,0],[1,1,0],[-1,1,0]] as Vector3[]};
 const tree=buildSurfaceTree([wall,shelf]);
 for(const camera of [[1,0,1],[-1,0,1]] as Vector3[]){const order=orderedSurfaces(tree,camera);expect(order).toHaveLength(3);expect(order[1].id).toBe('wall');expect(order[0].id).toBe('shelf');expect(order[2].id).toBe('shelf');expect(order[0].center[0]*camera[0]).toBeLessThan(0);expect(order[2].center[0]*camera[0]).toBeGreaterThan(0);}
 expect(orderedSurfaces(buildSurfaceTree([]),[1,1,1])).toEqual([]);
});

it('matches an independent ray depth oracle for long cabinet sides and shelves',()=>{
 const layout=new ClosetLayoutEngine(structuredClone(DEFAULT_CONFIG)).calculateLayout(),scene=prepareSpatialScene(layout);
 const dot=(a:Vector3,b:Vector3)=>a.reduce((n,v,i)=>n+v*b[i],0);
 for(const degrees of [-65,-25,20,70,155]){
  const angle=degrees*Math.PI/180,elevation=33*Math.PI/180;
  const horizontal:Vector3=[Math.cos(angle),-Math.sin(angle),0],vertical:Vector3=[Math.sin(angle)*Math.sin(elevation),Math.cos(angle)*Math.sin(elevation),-Math.cos(elevation)],camera:Vector3=[Math.sin(angle)*Math.cos(elevation),Math.cos(angle)*Math.cos(elevation),Math.sin(elevation)];
  const order=orderedSurfaces(scene.tree,camera).filter(f=>dot(f.normal,camera)>1e-8);
  const samples=scene.faces.filter(f=>f.part.kind==='shelf'||f.part.kind==='side').filter((_,i)=>i%5===0);
  for(const sample of samples){
   const x=dot(sample.center,horizontal)+.001,y=dot(sample.center,vertical)+.002;
   const hits=order.filter(face=>{
    const vertices=face.vertices.map(v=>[dot(v,horizontal),dot(v,vertical)]);let positive=false,negative=false;
    for(let i=0;i<vertices.length;i++){const a=vertices[i],b=vertices[(i+1)%vertices.length],cross=(b[0]-a[0])*(y-a[1])-(b[1]-a[1])*(x-a[0]);positive||=cross>1e-7;negative||=cross< -1e-7;}
    return !(positive&&negative);
   });
   if(!hits.length)continue;
   const base=horizontal.map((v,i)=>v*x+vertical[i]*y) as Vector3;
   const depth=(f:typeof hits[number])=>(dot(f.normal,f.vertices[0])-dot(f.normal,base))/dot(f.normal,camera);
   const expected=Math.max(...hits.map(depth));expect(depth(hits.at(-1)!)).toBeCloseTo(expected,4);
  }
 }
});
