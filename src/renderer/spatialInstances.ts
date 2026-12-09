import type {Point,SpatialOptions,SpatialScene} from './SpatialRenderer';
export const BOX_FACES=[[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7],[4,5,6,7],[3,2,1,0]];
export const BOX_CORNERS:Point[]=[[0,0,0],[1,0,0],[1,1,0],[0,1,0],[0,0,1],[1,0,1],[1,1,1],[0,1,1]];
export const INSTANCE_FLOATS=18;

export class SpatialInstanceScratch {
 readonly faces=new Map<SpatialScene['parts'][number],SpatialScene['faces']>();
 readonly buckets:SpatialScene['faces'][]=[];
 collect(scene:SpatialScene){this.faces.clear();let count=0;for(const face of scene.faces){let bucket=this.faces.get(face.part);if(!bucket){bucket=this.buckets[count]??(this.buckets[count]=[]);count++;bucket.length=0;this.faces.set(face.part,bucket);}bucket.push(face);}for(let i=count;i<this.buckets.length;i++)this.buckets[i].length=0;return this.faces;}
}
function rectangularFloor(f:Point[]){return f.length===4&&f.every(p=>p[2]===0&&p.every(Number.isFinite))&&Math.abs(f[2][0]-f[1][0]-f[3][0]+f[0][0])<=1e-7&&Math.abs(f[2][1]-f[1][1]-f[3][1]+f[0][1])<=1e-7;}
function writeBox(part:SpatialScene['parts'][number],faces:SpatialScene['faces'],data:Float32Array,o:number,first=0,end=faces.length){
 const p=part.corners;if(p.length!==8||part.kind==='glass-panel'||end-first!==6)return false;
 for(let axis=0;axis<3;axis++){const a=p[1][axis]-p[0][axis],b=p[3][axis]-p[0][axis],c=p[4][axis]-p[0][axis];data[o+axis]=p[0][axis];data[o+3+axis]=a;data[o+6+axis]=b;data[o+9+axis]=c;
  for(let k=0;k<8;k++){const expected=p[0][axis]+BOX_CORNERS[k][0]*a+BOX_CORNERS[k][1]*b+BOX_CORNERS[k][2]*c;if(!Number.isFinite(expected)||Math.abs(expected-p[k][axis])>1e-7)return false;}
 }
 let seen=0;for(let i=first;i<end;i++){const face=faces[i];if(!Number.isInteger(face.face)||face.face<0||face.face>=6||face.vertices.length!==4||seen&(1<<face.face))return false;const indices=BOX_FACES[face.face];for(let j=0;j<4;j++)if(face.vertices[j]!==part.corners[indices[j]])return false;seen|=1<<face.face;data[o+12+face.face]=part.sectionFaces?.includes(face.face)?7:part.kind==='mirror-panel'?6:face.metal?5:face.shade??2;}return seen===63;
}
/** Partition once: exact boxes use instances; every other visible face retains the general path. */
export function partitionSpatialInstances(scene:SpatialScene,options:SpatialOptions,data:Float32Array,scratch=new SpatialInstanceScratch()){
 if(options.rigidMove||scene.parts.length<128||data.length<(scene.parts.length+1)*INSTANCE_FLOATS)return null;
 // Prepared scenes emit contiguous face runs in part order. Validate that order
 // before bypassing the per-frame map and hundreds of temporary face buckets.
 let cursor=0,ordered=true;
 for(const part of scene.parts){const first=cursor;while(cursor<scene.faces.length&&scene.faces[cursor].part===part)cursor++;if(cursor===first){ordered=false;break;}}
 ordered=ordered&&cursor===scene.faces.length;cursor=0;
 if(ordered&&scratch.faces.size){scratch.faces.clear();for(const bucket of scratch.buckets)bucket.length=0;}
 const visible=(id:string)=>(!options.islandOnly||id==='island-unit')&&!options.hiddenWalls?.includes(id),faces=ordered?undefined:scratch.collect(scene);
 const retained=new Set<SpatialScene['parts'][number]>(),remaining:SpatialScene['parts']=[],remainingFaces:SpatialScene['faces']=[];let count=0,squared=scene.radius*scene.radius;
 for(const part of scene.parts){const first=cursor;if(ordered)while(cursor<scene.faces.length&&scene.faces[cursor].part===part)cursor++;if(!visible(part.wallId))continue;for(const p of part.corners){const x=p[0]-scene.center[0],y=p[1]-scene.center[1],z=p[2]-scene.center[2];squared=Math.max(squared,x*x+y*y+z*z);}
  if(ordered?writeBox(part,scene.faces,data,count*INSTANCE_FLOATS,first,cursor):writeBox(part,faces!.get(part)??[],data,count*INSTANCE_FLOATS))count++;else{remaining.push(part);if(ordered){for(let i=first;i<cursor;i++)remainingFaces.push(scene.faces[i]);}else retained.add(part);}
 }
 if(!count||!Number.isFinite(squared))return null;
 const parts=count,includesFloor=!options.islandOnly&&rectangularFloor(scene.floor);
 if(includesFloor){const o=count++*INSTANCE_FLOATS,f=scene.floor;for(let axis=0;axis<3;axis++){data[o+axis]=f[0][axis];data[o+3+axis]=f[1][axis]-f[0][axis];data[o+6+axis]=f[3][axis]-f[0][axis];data[o+9+axis]=0;}data.fill(8,o+12,o+18);}
 return {count,parts,depth:Math.sqrt(squared),includesFloor,remainder:{...scene,parts:remaining,faces:ordered?remainingFaces:scene.faces.filter(face=>retained.has(face.part)),floor:includesFloor||options.islandOnly?[]:scene.floor} as SpatialScene};
}
/** Strict compatibility entry point retained for callers requiring a single complete batch. */
export function writeSpatialInstances(scene:SpatialScene,options:SpatialOptions,data:Float32Array):{count:number;depth:number}|null{
 if(options.islandOnly||options.hiddenWalls?.length||!rectangularFloor(scene.floor))return null;const result=partitionSpatialInstances(scene,options,data);return result&&!result.remainder.parts.length?{count:result.count,depth:result.depth}:null;
}
