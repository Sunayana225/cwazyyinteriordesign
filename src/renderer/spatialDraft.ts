import type {Point,SpatialScene} from './SpatialRenderer';
import {orderedSceneFaces} from './spatialOrderCache';
type Face=SpatialScene['faces'][number];
export interface FacePlane {origin:Point;u:Point;v:Point;axes:[number,number];}
export function facePlane(face:Pick<Face,'normal'|'vertices'>):FacePlane{
 const n=face.normal,k=Math.abs(n[0])>=Math.abs(n[1])&&Math.abs(n[0])>=Math.abs(n[2])?0:Math.abs(n[1])>=Math.abs(n[2])?1:2;
 const axes=[0,1,2].filter(i=>i!==k) as [number,number],origin:Point=[0,0,0],u:Point=[0,0,0],v:Point=[0,0,0];
 origin[k]=(n[0]*face.vertices[0][0]+n[1]*face.vertices[0][1]+n[2]*face.vertices[0][2])/n[k];
 u[axes[0]]=1;u[k]=-n[axes[0]]/n[k];v[axes[1]]=1;v[k]=-n[axes[1]]/n[k];return {origin,u,v,axes};
}
export function planeMatrix(plane:FacePlane,center:Point,c:number,s:number,tilt:number,rise:number):number[]{
 const {origin:o,u,v}=plane,x=o[0]-center[0],y=o[1]-center[1],z=o[2]-center[2];
 return [u[0]*c-u[1]*s,(u[0]*s+u[1]*c)*tilt-u[2]*rise,v[0]*c-v[1]*s,(v[0]*s+v[1]*c)*tilt-v[2]*rise,x*c-y*s,(x*s+y*c)*tilt-z*rise];
}
interface Model {planes:FacePlane[];markup:string;id:number;}
let modelSequence=0;
const cache=new WeakMap<SpatialScene,{normals:Point[];orders:WeakMap<Face[],number>;sequence:number;models:Map<string,Model>;planes:FacePlane[];geometry:Map<Face,{plane:number;path:string}>}>();
/** Static face-local paths plus camera matrices preserve exact BSP order without reserializing vertices. */
export function renderDraft(scene:SpatialScene,camera:Point,c:number,s:number,tilt:number,rise:number,finish:string[],hardware:string,hiddenWalls:string[]=[],islandOnly=false,glassFinish='#e2eff2'):string{
 const order=orderedSceneFaces(scene,camera);
 let entry=cache.get(scene);if(!entry){
  const planes:FacePlane[]=[],planeIds=new Map<string,number>(),sourcePlanes=new Map<number,number>(),geometry=new Map<Face,{plane:number;path:string}>();
  for(const face of order){let id=sourcePlanes.get(face.key);if(id===undefined){const plane=facePlane({...face,vertices:face.sourceVertices}),key=[...face.normal,...plane.origin].join(',');id=planeIds.get(key);if(id===undefined){id=planes.length;planeIds.set(key,id);planes.push(plane);}sourcePlanes.set(face.key,id);}
   const axes=planes[id].axes;geometry.set(face,{plane:id,path:`M${face.vertices.map(p=>`${Number(p[axes[0]].toFixed(6))},${Number(p[axes[1]].toFixed(6))}`).join(' ')}Z`});
  }
  entry={normals:[...new Map(scene.faces.map(f=>[f.normal.join(','),f.normal])).values()],orders:new WeakMap(),sequence:0,models:new Map(),planes,geometry};cache.set(scene,entry);
 }
 let orderId=entry.orders.get(order);if(orderId===undefined){orderId=++entry.sequence;entry.orders.set(order,orderId);}
 const facing=entry.normals.map(n=>n[0]*camera[0]+n[1]*camera[1]+n[2]*camera[2]>1e-8?'1':'0').join('');
 const key=JSON.stringify([orderId,facing,finish,hardware,hiddenWalls,islandOnly]);let model=entry.models.get(key);
 if(!model){
  const planes=entry.planes,chunks:string[]=[];
  let run:{face:Face;plane:number;paths:string[];ids:number[]}|null=null;
  const flush=()=>{if(!run)return;const {face,plane,paths,ids}=run,part=face.part,section=part.sectionFaces?.includes(face.face),metal=face.metal??false,shade=face.shade??2;
   const tone=section?'#775b3e':part.kind==='mirror-panel'?'#bbd0da':part.kind==='glass-panel'?glassFinish:metal?hardware:finish[shade];
   chunks.push(`<path data-draft-face="${ids.join(' ')}" data-spatial-wall="${part.wallId}" data-part="${part.kind}" data-light-level="${shade}"${section?' data-section-cap="true"':''} style="transform:var(--sd-p${plane});transform-origin:0 0${part.kind==='handle'?';pointer-events:none':''}" d="${paths.join('')}" fill="${tone}"${part.kind==='glass-panel'?' fill-opacity=".22"':''}/>`);run=null;
  };
  for(const face of order){const n=face.normal;if(hiddenWalls.includes(face.part.wallId)||(islandOnly&&face.part.wallId!=='island-unit')||n[0]*camera[0]+n[1]*camera[1]+n[2]*camera[2]<=1e-8)continue;
   const geometry=entry.geometry.get(face)!;const id=geometry.plane;
   if(run?.face.key!==face.key){flush();run={face,plane:id,paths:[],ids:[]};}
   run!.paths.push(geometry.path);run!.ids.push(face.key);
  }
  flush();model={planes,markup:chunks.join(''),id:++modelSequence};if(entry.models.size>=8)entry.models.delete(entry.models.keys().next().value!);entry.models.set(key,model);
 }
 const matrices=model.planes.map((p,i)=>`--sd-p${i}:matrix(${planeMatrix(p,scene.center,c,s,tilt,rise).map(n=>Number(n.toFixed(9))).join(',')})`).join(';');
 return `<g data-draft-model="${model.id}" style="${matrices}">${model.markup}</g>`;
}
