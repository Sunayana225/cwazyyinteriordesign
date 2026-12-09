import type {SpatialOptions,SpatialScene} from './SpatialRenderer';

/** Position-only transparent triangles; one constant tint is applied by the draw.
 * Camera depth sorting remains independent of viewport size and material lighting. */
export class SpatialGlassBuffer {
 private source:SpatialScene['faces']|undefined;
 private key='';
 private storage=new Float32Array(0);
 private used=0;
 private ordered:Array<{face:SpatialScene['faces'][number];distance:number;moving:boolean}>=[];
 update(faces:SpatialScene['faces'],options:SpatialOptions={}){
  const angle=Number.isFinite(options.angle)?options.angle!:-25;
  const elevation=Math.max(10,Math.min(90,Number.isFinite(options.elevation)?options.elevation!:33));
  const rigid=options.rigidMove?.delta.length===3&&options.rigidMove.delta.every(Number.isFinite)?options.rigidMove:undefined;
  const key=JSON.stringify([angle,elevation,rigid?.ids,rigid?.delta]);
  if(this.source===faces&&this.key===key)return {data:this.storage.subarray(0,this.used),changed:false,full:false,ranges:[] as Array<{offset:number;data:Float32Array}>};
  this.source=faces;this.key=key;
  const a=angle*Math.PI/180,e=elevation*Math.PI/180,direction=[Math.sin(a)*Math.cos(e),Math.cos(a)*Math.cos(e),Math.sin(e)];
  const dot=(p:number[])=>p[0]*direction[0]+p[1]*direction[1]+p[2]*direction[2];
  const ids=new Set(rigid?.ids??[]),delta=rigid?.delta??[0,0,0],shift=dot(delta);
  let count=0,length=0;
  for(const face of faces){if(!(dot(face.normal)>1e-8)||face.vertices.length<3)continue;
   const moving=!!face.part.renderId&&ids.has(face.part.renderId);
   const entry=this.ordered[count]??(this.ordered[count]={face,distance:0,moving:false});
   entry.face=face;entry.distance=dot(face.center)+(moving?shift:0);entry.moving=moving;count++;
   length+=(face.vertices.length-2)*9;
  }
  this.ordered.length=count;this.ordered.sort((a,b)=>a.distance-b.distance);
  const grew=this.storage.length<length;
  if(grew)this.storage=new Float32Array(Math.max(length,this.storage.length*2,108));
  let offset=0,changed=grew||length!==this.used,full=changed;
  const spans:Array<{first:number;end:number}>=[];let changedFloats=0;
  for(const {face,moving} of this.ordered)for(let i=1;i<face.vertices.length-1;i++)for(let vertex=0;vertex<3;vertex++){
   const p=face.vertices[vertex===0?0:vertex===1?i:i+1];
   for(let axis=0;axis<3;axis++){const previous=this.storage[offset];this.storage[offset]=p[axis]+(moving?delta[axis]:0);if(previous!==this.storage[offset]){changed=true;if(!full){const last=spans.at(-1);if(last&&offset-last.end<=9){changedFloats+=offset+1-last.end;last.end=offset+1;}else{spans.push({first:offset,end:offset+1});changedFloats++;}if(spans.length>8||changedFloats>length/2)full=true;}}offset++;}
  }
  this.used=offset;const data=this.storage.subarray(0,offset);
  return {data,changed,full,ranges:!changed?[]:full?[{offset:0,data}]:spans.map(({first,end})=>({offset:first*4,data:this.storage.subarray(first,end)}))};
 }
}
