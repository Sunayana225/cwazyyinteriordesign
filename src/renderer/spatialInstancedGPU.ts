import {SpatialInstanceUpload} from './spatialInstanceUpload';
import type {SpatialOptions,SpatialScene} from './SpatialRenderer';
import {BOX_CORNERS,BOX_FACES,INSTANCE_FLOATS,partitionSpatialInstances,SpatialInstanceScratch} from './spatialInstances';
import {spatialFinish} from './spatialMaterials';
import {HARDWARE} from '@/lib/design';
import {CABINET_STYLES} from '@/lib/cabinetStyle';
/** Optional WebGL1 instancing. Failure leaves the complete general path available. */
export function createSpatialInstancesGPU(gl:WebGLRenderingContext){
 const extension=gl.getExtension('ANGLE_instanced_arrays');if(!extension)return null;
 const arrays=gl.getExtension('OES_vertex_array_object');let vertexArray:WebGLVertexArrayObjectOES|null=null;
 const shaders:WebGLShader[]=[];let program:WebGLProgram|null=null,vertices:WebGLBuffer|null=null,instances:WebGLBuffer|null=null;
 const cleanup=()=>{if(vertexArray)arrays?.deleteVertexArrayOES(vertexArray);for(const shader of shaders)gl.deleteShader(shader);if(program)gl.deleteProgram(program);if(vertices)gl.deleteBuffer(vertices);if(instances)gl.deleteBuffer(instances);};
 try{
  const compile=(kind:number,source:string)=>{const shader=gl.createShader(kind);if(!shader)throw Error('shader');shaders.push(shader);gl.shaderSource(shader,source);gl.compileShader(shader);if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error('shader compile');return shader;};
  program=gl.createProgram();if(!program)throw Error('program');
  gl.attachShader(program,compile(gl.VERTEX_SHADER,`attribute vec3 position;attribute float face;attribute vec3 origin;attribute vec3 u;attribute vec3 v;attribute vec3 w;attribute vec3 tintsA;attribute vec3 tintsB;uniform mat4 camera;uniform vec4 tones[9];varying vec4 color;void main(){gl_Position=camera*vec4(origin+position.x*u+position.y*v+position.z*w,1.0);float code=face<0.5?tintsA.x:face<1.5?tintsA.y:face<2.5?tintsA.z:face<3.5?tintsB.x:face<4.5?tintsB.y:tintsB.z;color=tones[0];for(int i=1;i<9;i++){if(abs(code-float(i))<0.5)color=tones[i];}}`));
  gl.attachShader(program,compile(gl.FRAGMENT_SHADER,'precision mediump float;varying vec4 color;void main(){gl_FragColor=color;}'));gl.bindAttribLocation(program,0,'position');gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error('link');
  vertices=gl.createBuffer();instances=gl.createBuffer();if(!vertices||!instances)throw Error('buffer');
  const base:number[]=[];for(let f=0;f<6;f++)for(const k of [0,1,2,0,2,3])base.push(...BOX_CORNERS[BOX_FACES[f][k]],f);gl.bindBuffer(gl.ARRAY_BUFFER,vertices);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(base),gl.STATIC_DRAW);
  const names=['position','face','origin','u','v','w','tintsA','tintsB'],attributes=names.map(n=>gl.getAttribLocation(program!,n)),camera=gl.getUniformLocation(program,'camera'),tones=gl.getUniformLocation(program,'tones[0]');let data=new Float32Array(0),last:SpatialScene|undefined,count=0,depth=0,partition:ReturnType<typeof partitionSpatialInstances>=null,visibilityKey='',key='',colors=new Float32Array(36);
  const uploads=new SpatialInstanceUpload(),scratch=new SpatialInstanceScratch();
  const bindAttributes=()=>{
   gl.bindBuffer(gl.ARRAY_BUFFER,vertices);for(let i=0;i<2;i++){gl.enableVertexAttribArray(attributes[i]);gl.vertexAttribPointer(attributes[i],i===0?3:1,gl.FLOAT,false,16,i===0?0:12);extension.vertexAttribDivisorANGLE(attributes[i],0);}
   gl.bindBuffer(gl.ARRAY_BUFFER,instances);for(let i=2;i<8;i++){gl.enableVertexAttribArray(attributes[i]);gl.vertexAttribPointer(attributes[i],3,gl.FLOAT,false,INSTANCE_FLOATS*4,(i-2)*12);extension.vertexAttribDivisorANGLE(attributes[i],1);}
  };
  if(arrays){vertexArray=arrays.createVertexArrayOES();if(vertexArray){arrays.bindVertexArrayOES(vertexArray);try{bindAttributes();}finally{arrays.bindVertexArrayOES(null);}}}
  return {vertexArrays:!!vertexArray,draw(scene:SpatialScene,options:SpatialOptions,width:number,height:number,matrix:(depth:number)=>Float32Array,profile=false){
   if(options.rigidMove||scene.parts.length<128)return null;
   const timing=profile?{partition:0,upload:0,draw:0}:undefined;let checkpoint=profile?performance.now():0;
   const mark=(phase:'partition'|'upload'|'draw')=>{if(timing){const now=performance.now();timing[phase]=now-checkpoint;checkpoint=now;}};
   const viewKey=JSON.stringify([options.islandOnly,options.hiddenWalls]);let bytes=0,calls=0,fullUpload=false,updatedParts=0,boundsChecks=0;if(last!==scene||viewKey!==visibilityKey){const size=(scene.parts.length+1)*INSTANCE_FLOATS;if(data.length!==size)data=new Float32Array(size);const result=partitionSpatialInstances(scene,options,data,scratch);if(!result){last=undefined;return null;}boundsChecks=result.parts+result.remainder.parts.length;partition=result;visibilityKey=viewKey;count=result.count;depth=result.depth;last=scene;mark('partition');gl.bindBuffer(gl.ARRAY_BUFFER,instances);const used=data.subarray(0,count*INSTANCE_FLOATS);const change=uploads.prepare(used);if(change){fullUpload=change.full;calls=change.ranges.length;for(const range of change.ranges){if(change.full)gl.bufferData(gl.ARRAY_BUFFER,range.data,gl.DYNAMIC_DRAW);else gl.bufferSubData(gl.ARRAY_BUFFER,range.offset,range.data);bytes+=range.data.byteLength;updatedParts+=Math.max(0,Math.min(result.parts,Math.ceil((range.offset+range.data.byteLength)/(INSTANCE_FLOATS*4)))-Math.floor(range.offset/(INSTANCE_FLOATS*4)));}}}

   mark('upload');
   const nextKey=[options.woodFinish,options.hardwareFinish,options.style,options.lighting].join(':');if(nextKey!==key){key=nextKey;const hardware=HARDWARE[options.hardwareFinish as keyof typeof HARDWARE]??HARDWARE[CABINET_STYLES[options.style??'modern'].hardware];colors=new Float32Array([...spatialFinish(options.woodFinish,options.lighting),hardware,'#bbd0da','#775b3e','#e8dfd1'].flatMap(hex=>[parseInt(hex.slice(1,3),16)/255,parseInt(hex.slice(3,5),16)/255,parseInt(hex.slice(5,7),16)/255,1]));}
   gl.useProgram(program);gl.viewport(0,0,width,height);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.disable(gl.CULL_FACE);gl.disable(gl.BLEND);gl.depthMask(true);gl.uniformMatrix4fv(camera,false,matrix(depth));gl.uniform4fv(tones,colors);
   if(vertexArray)arrays!.bindVertexArrayOES(vertexArray);else bindAttributes();
   try{extension.drawArraysInstancedANGLE(gl.TRIANGLES,0,36,count);}
   finally{
    if(vertexArray)arrays!.bindVertexArrayOES(null);
    else for(const attribute of attributes){extension.vertexAttribDivisorANGLE(attribute,0);gl.disableVertexAttribArray(attribute);}
   }
   mark('draw');
   return {timing,parts:partition!.parts,bytes,calls,fullUpload,updatedParts,boundsChecks,depth,remainder:partition!.remainder};
  },dispose:cleanup};
 }catch{cleanup();return null;}
}
