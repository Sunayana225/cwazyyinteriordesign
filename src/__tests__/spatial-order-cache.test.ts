import {it,expect} from 'vitest';
import {DEFAULT_CONFIG} from '@/lib/design';
import {ClosetLayoutEngine} from '@/engine/ClosetLayoutEngine';
import {prepareSpatialScene} from '@/renderer/SpatialRenderer';
import {orderedSurfaces} from '@/renderer/spatialOcclusion';
import {orderedSceneFaces} from '@/renderer/spatialOrderCache';
it('cached order exactly matches BSP traversal across axis boundaries, rotated walls, cuts and separated solids',()=>{
 const layout=new ClosetLayoutEngine({...structuredClone(DEFAULT_CONFIG),closetType:'walkin-l',roomDimensions:{roomWidth:180,roomDepth:160}}).calculateLayout();layout.walls[0].placement={x:15,y:20,angle:Math.PI/5};
 for(const scene of [prepareSpatialScene(layout),prepareSpatialScene(layout,'modern',36,6)])for(const angle of [-180,-90,-.00001,0,.00001,24,90,179])for(const elevation of [10,33,90]){
  const a=angle*Math.PI/180,e=elevation*Math.PI/180,camera:[number,number,number]=[Math.sin(a)*Math.cos(e),Math.cos(a)*Math.cos(e),Math.sin(e)];
  const expected=orderedSurfaces(scene.tree,camera),actual=orderedSceneFaces(scene,camera);expect(actual.length).toBe(expected.length);expect(actual.every((face,i)=>face===expected[i])).toBe(true);expect(orderedSceneFaces(scene,camera)).toBe(actual);
 }
});
it('isolates scene caches and returns an empty order for empty geometry',()=>{
 const a=prepareSpatialScene(new ClosetLayoutEngine(DEFAULT_CONFIG).calculateLayout()),b={...a,tree:undefined,faces:[]};
 expect(orderedSceneFaces(b,[0,1,0])).toEqual([]);expect(orderedSceneFaces(a,[0,1,0]).length).toBeGreaterThan(0);
});


it('unfinished scenes retain every face and invalidate depth order when the camera reverses',()=>{
 const scene=prepareSpatialScene(new ClosetLayoutEngine(structuredClone(DEFAULT_CONFIG)).calculateLayout(),'modern',undefined,0,false),original=scene.faces.slice();
 expect(scene.faces.length).toBeGreaterThan(0);
 for(const camera of [[1,0,0],[-1,0,0],[0,1,1]] as [number,number,number][]){const order=orderedSceneFaces(scene,camera);expect(order).toHaveLength(scene.faces.length);expect(new Set(order)).toEqual(new Set(scene.faces));const depth=order.map(f=>f.center.reduce((sum,n,i)=>sum+n*camera[i],0));expect(depth).toEqual([...depth].sort((a,b)=>a-b));expect(orderedSceneFaces(scene,camera)).toBe(order);}
 expect(scene.faces).toEqual(original);
});
