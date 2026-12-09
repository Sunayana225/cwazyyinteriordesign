import type {Point,SpatialScene} from './SpatialRenderer';
import {orderedSurfaces} from './spatialOcclusion';
type Face=SpatialScene['faces'][number];
const cache=new WeakMap<SpatialScene,{normals:Point[];orders:Map<string,Face[]>}>();
/** BSP order depends on the exact signs of its plane normals against the camera. */
export function orderedSceneFaces(scene:SpatialScene,camera:Point):Face[]{
 let entry=cache.get(scene);
 if(!entry){
  const normals=new Map<string,Point>(),pending=scene.tree?[scene.tree]:[];
  while(pending.length){const tree=pending.pop()!;normals.set(tree.normal.join(','),tree.normal);if(tree.front)pending.push(tree.front);if(tree.back)pending.push(tree.back);}
  entry={normals:[...normals.values()],orders:new Map()};cache.set(scene,entry);
 }
 const key=scene.tree?entry.normals.map(n=>n[0]*camera[0]+n[1]*camera[1]+n[2]*camera[2]>=0?'1':'0').join(''):camera.join(',');
 let order=entry.orders.get(key);
 if(!order){order=scene.tree?orderedSurfaces(scene.tree,camera):[...scene.faces].sort((a,b)=>(a.center[0]-b.center[0])*camera[0]+(a.center[1]-b.center[1])*camera[1]+(a.center[2]-b.center[2])*camera[2]);if(entry.orders.size>=32)entry.orders.delete(entry.orders.keys().next().value!);entry.orders.set(key,order);}
 return order;
}
