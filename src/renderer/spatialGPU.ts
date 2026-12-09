import {SpatialGlassBuffer} from './spatialGlass';
import {createSpatialInstancesGPU} from './spatialInstancedGPU';
import type {Point,SpatialPart,SpatialScene,SpatialOptions} from './SpatialRenderer';
import {HARDWARE} from '@/lib/design';
import {CABINET_STYLES} from '@/lib/cabinetStyle';
import {FrameMetrics} from '@/lib/frameMetrics';
import {InteractionResolution} from '@/lib/interactionResolution';
export interface GPUViewport {width:number;height:number;}
export type SpatialGPUCanvas=HTMLCanvasElement&{spatialPerformance?:FrameMetrics;spatialPhaseSamples?:Array<{viewport:number;instances:number;opaque:number;glass:number;scale:number}>};
export {SPATIAL_PALETTES} from './spatialMaterials';
import {spatialFinish,spatialGlassFinish} from './spatialMaterials';
const color=(hex:string,alpha=1)=>[parseInt(hex.slice(1,3),16)/255,parseInt(hex.slice(3,5),16)/255,parseInt(hex.slice(5,7),16)/255,alpha];
const glassColors={daylight:color(spatialGlassFinish(),.22),warm:color(spatialGlassFinish('warm'),.22),gallery:color(spatialGlassFinish('gallery'),.22)};
/** Ear clipping keeps concave room outlines intact instead of filling across a recess. */
export function floorTriangles(points:Point[]):Point[]{
 const p=points.filter((v,i)=>i===0||v[0]!==points[i-1][0]||v[1]!==points[i-1][1]);if(p.length>1&&p[0][0]===p.at(-1)![0]&&p[0][1]===p.at(-1)![1])p.pop();if(p.length<3)return [];
 const cross=(a:Point,b:Point,c:Point)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
 const signed=p.reduce((n,a,i)=>n+a[0]*p[(i+1)%p.length][1]-a[1]*p[(i+1)%p.length][0],0),ids=p.map((_,i)=>i);if(signed<0)ids.reverse();const triangles:Point[]=[];
 while(ids.length>3){let found=false;for(let i=0;i<ids.length;i++){const a=p[ids[(i+ids.length-1)%ids.length]],b=p[ids[i]],c=p[ids[(i+1)%ids.length]];if(cross(a,b,c)<=1e-9)continue;
   if(ids.some(id=>{const v=p[id];return v!==a&&v!==b&&v!==c&&cross(a,b,v)>=-1e-9&&cross(b,c,v)>=-1e-9&&cross(c,a,v)>=-1e-9;}))continue;
   triangles.push(a,b,c);ids.splice(i,1);found=true;break;
  }if(!found)return [];}
 triangles.push(...ids.map(i=>p[i]));return triangles;
}
export function gpuMatrix(scene:SpatialScene,angle:number,elevation:number,width:number,height:number,extent?:number):Float32Array{
 const a=(Number.isFinite(angle)?angle:-25)*Math.PI/180,e=Math.max(10,Math.min(90,Number.isFinite(elevation)?elevation:33))*Math.PI/180,c=Math.cos(a),s=Math.sin(a),t=Math.sin(e),r=Math.cos(e);
 const scale=Math.min(width/(scene.horizontalRadius*2.16),height/(scene.radius*2.24)),sx=2*scale/Math.max(1,width),sy=2*scale/Math.max(1,height);
 let depth=scene.radius;if(extent!==undefined&&Number.isFinite(extent)&&extent>=depth)depth=extent;else for(const part of scene.parts)for(const p of part.corners)depth=Math.max(depth,Math.hypot(p[0]-scene.center[0],p[1]-scene.center[1],p[2]-scene.center[2]));depth=Math.max(1,depth)*1.01;
 const x=[c*sx,-s*sx,0],y=[-s*t*sy,-c*t*sy,r*sy],z=[-s*r/depth,-c*r/depth,-t/depth],o=scene.center;
 return new Float32Array([x[0],y[0],z[0],0,x[1],y[1],z[1],0,x[2],y[2],z[2],0,-x.reduce((n,v,i)=>n+v*o[i],0),-y.reduce((n,v,i)=>n+v*o[i],0),-z.reduce((n,v,i)=>n+v*o[i],0),1]);
}
export function gpuMesh(scene:SpatialScene,options:SpatialOptions={}):{opaque:Float32Array;glass:SpatialScene['faces'];parts:number;vertices:number}{
 const opaque:number[]=[],glass:SpatialScene['faces']=[],palette=spatialFinish(options.woodFinish,options.lighting),hardware=HARDWARE[options.hardwareFinish as keyof typeof HARDWARE]??HARDWARE[CABINET_STYLES[options.style??'modern'].hardware];
 const floor=color('#e8dfd1');if(!options.islandOnly)for(const p of floorTriangles(scene.floor))opaque.push(...p,...floor);
 const visible=(id:string)=>(!options.islandOnly||id==='island-unit')&&!options.hiddenWalls?.includes(id);let parts=0;for(const p of scene.parts)if(visible(p.wallId))parts++;
 for(const face of scene.faces){if(!visible(face.part.wallId))continue;if(face.part.kind==='glass-panel'){glass.push(face);continue;}const rgb=color(face.part.sectionFaces?.includes(face.face)?'#775b3e':face.part.kind==='mirror-panel'?'#bbd0da':face.metal?hardware:palette[face.shade??2]);
  for(let i=1;i<face.vertices.length-1;i++)for(const p of [face.vertices[0],face.vertices[i],face.vertices[i+1]])opaque.push(...p,...rgb);
 }return {opaque:new Float32Array(opaque),glass,parts,vertices:opaque.length/7};
}
export function createSpatialGPU(canvas:HTMLCanvasElement){
 const gl=canvas.getContext('webgl',{alpha:true,antialias:true,depth:true,premultipliedAlpha:false});if(!gl)throw new Error('Graphics acceleration unavailable');
 const shaders:WebGLShader[]=[];let program:WebGLProgram|null=null,buffer:WebGLBuffer|null=null,transparent:WebGLBuffer|null=null;
 try{
  const compile=(kind:number,source:string)=>{const shader=gl.createShader(kind);if(!shader)throw new Error('Shader unavailable');shaders.push(shader);gl.shaderSource(shader,source);gl.compileShader(shader);if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw new Error('Shader failed');return shader;};
  program=gl.createProgram();if(!program)throw new Error('Program unavailable');gl.attachShader(program,compile(gl.VERTEX_SHADER,'attribute vec3 position;attribute vec4 tint;uniform mat4 camera;uniform vec3 movement;varying vec4 color;void main(){gl_Position=camera*vec4(position+movement,1.0);color=tint;}'));gl.attachShader(program,compile(gl.FRAGMENT_SHADER,'precision mediump float;varying vec4 color;void main(){gl_FragColor=color;}'));gl.bindAttribLocation(program,0,'position');gl.bindAttribLocation(program,1,'tint');gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw new Error('Link failed');
  buffer=gl.createBuffer();transparent=gl.createBuffer();if(!buffer||!transparent)throw new Error('Buffer unavailable');
 }catch(error){for(const shader of shaders)gl.deleteShader(shader);if(program)gl.deleteProgram(program);if(buffer)gl.deleteBuffer(buffer);if(transparent)gl.deleteBuffer(transparent);throw error;}
 const position=gl.getAttribLocation(program,'position'),tint=gl.getAttribLocation(program,'tint'),camera=gl.getUniformLocation(program,'camera'),movement=gl.getUniformLocation(program,'movement');
 const instanced=createSpatialInstancesGPU(gl);canvas.dataset.vertexArrays=String(instanced?.vertexArrays??false);
 const metrics=new FrameMetrics();(canvas as SpatialGPUCanvas).spatialPerformance=metrics;
 const resolution=new InteractionResolution();
 const coarsePointer=typeof window.matchMedia==='function'?window.matchMedia('(pointer: coarse)'):null;
 let previous:SpatialScene|null=null,previousKey='',mesh:{vertices:number;glass:SpatialScene['faces'];parts:number;depth:number}|null=null,disposed=false;
 const glassBuffer=new SpatialGlassBuffer();
 let preparationAttempted=false,preparationReady=false,primed=false,contextReleased=false,primedScene:SpatialScene|undefined,primedKey='';
 canvas.dataset.resizePrepared='false';canvas.dataset.resizeCanvasPrimed='false';delete canvas.dataset.resizePreparationMs;
 const faceBuckets:SpatialScene['faces'][]=[];
 const cached=new Map<string,{part?:SpatialPart;data:Float32Array;depth?:number;tints?:number[];faceSizes?:number[]}>();let previousCenter='',slots:Array<{id:string;length:number}>=[],packed=new Float32Array(0);
 const upload=(scene:SpatialScene,options:SpatialOptions,reset:boolean,knownDepth?:number)=>{
  if(reset){cached.clear();slots=[];}
  const palette=spatialFinish(options.woodFinish,options.lighting).map(hex=>color(hex)),metal=color(HARDWARE[options.hardwareFinish as keyof typeof HARDWARE]??HARDWARE[CABINET_STYLES[options.style??'modern'].hardware]),mirror=color('#bbd0da'),cut=color('#775b3e'),floor=color('#e8dfd1');
  const faces=new Map<SpatialPart,SpatialScene['faces']>();let bucketCount=0;for(const face of scene.faces){let list=faces.get(face.part);if(!list){list=faceBuckets[bucketCount]??(faceBuckets[bucketCount]=[]);bucketCount++;list.length=0;faces.set(face.part,list);}list.push(face);}for(let i=bucketCount;i<faceBuckets.length;i++)faceBuckets[i].length=0;
  const visible=(id:string)=>(!options.islandOnly||id==='island-unit')&&!options.hiddenWalls?.includes(id),segments:Array<{id:string;data:Float32Array;changed:boolean}>=[],glass:SpatialScene['faces']=[];
  const sameNumbers=(a:number[]|undefined,b:number[]|undefined)=>a===b||!!a&&!!b&&a.length===b.length&&a.every((n,i)=>n===b[i]);
  const equal=(a:SpatialPart,b:SpatialPart)=>{if(a.kind!==b.kind||a.corners.length!==b.corners.length)return false;for(let i=0;i<a.corners.length;i++){const p=a.corners[i],q=b.corners[i];if(p.length!==q.length)return false;for(let j=0;j<p.length;j++)if(p[j]!==q[j])return false;}if(!sameNumbers(a.sectionFaces,b.sectionFaces))return false;if(a.indices!==b.indices&&(!a.indices||!b.indices||a.indices.length!==b.indices.length||!a.indices.every((face,i)=>sameNumbers(face,b.indices![i]))))return false;return true;};
  const append=(id:string,vertices:Point[],rgba:number[])=>{const data=new Float32Array(vertices.length*7);let offset=0;for(const p of vertices){data.set(p,offset);data.set(rgba,offset+3);offset+=7;}segments.push({id,data,changed:true});};
  // The floor is small; retaining its data also avoids a whole-scene upload during movement.
  const floorId=`@floor:${scene.floor.map(p=>p.join(',')).join(';')}`;
  if(!options.islandOnly){const found=cached.get(floorId);if(found)segments.push({id:floorId,data:found.data,changed:false});else{append(floorId,floorTriangles(scene.floor),floor);cached.set(floorId,{data:segments.at(-1)!.data});}}
  let parts=0,depth=scene.radius,depthChecks=0;const centerKey=scene.center.join(','),centerChanged=centerKey!==previousCenter;previousCenter=centerKey;
  // Instance partitioning already measures every visible solid, including glass.
  const radialDepth=(part:SpatialPart)=>{if(knownDepth!==undefined&&Number.isFinite(knownDepth)&&knownDepth>=scene.radius)return knownDepth;depthChecks++;let squared=0;for(const p of part.corners){const x=p[0]-scene.center[0],y=p[1]-scene.center[1],z=p[2]-scene.center[2];squared=Math.max(squared,x*x+y*y+z*z);}if(Number.isFinite(squared))return Math.sqrt(squared);return Math.max(0,...part.corners.map(p=>Math.hypot(p[0]-scene.center[0],p[1]-scene.center[1],p[2]-scene.center[2])));};
  for(let index=0;index<scene.parts.length;index++){const part=scene.parts[index];
   if(!visible(part.wallId))continue;parts++;const id=part.renderId??`${part.wallId}:${index}:${part.kind}`,source=faces.get(part)??[],opaque=part.kind==='glass-panel'?[]:source;if(part.kind==='glass-panel')glass.push(...source);
   if(!opaque.length){depth=Math.max(depth,radialDepth(part));continue;}const old=cached.get(id),unchanged=!!old?.part&&equal(old.part,part)&&old.faceSizes?.length===opaque.length&&old.faceSizes.every((size,i)=>size===opaque[i].vertices.length)&&!!old.tints?.every((code,i)=>code===(part.sectionFaces?.includes(opaque[i].face)?-3:part.kind==='mirror-panel'?-2:opaque[i].metal?-1:opaque[i].shade??2)),partDepth=unchanged&&!centerChanged&&old.depth!==undefined?old.depth:radialDepth(part);depth=Math.max(depth,partDepth);if(unchanged&&old){old.depth=partDepth;segments.push({id,data:old.data,changed:false});continue;}
   const count=opaque.reduce((n,f)=>n+(f.vertices.length-2)*3,0),data=old?.data.length===count*7?old.data:new Float32Array(count*7),reuseColors=data===old?.data&&old.faceSizes?.length===opaque.length&&old.faceSizes.every((size,i)=>size===opaque[i].vertices.length),tints=old?.tints??[],faceSizes=old?.faceSizes??[];let offset=0;
   for(let faceIndex=0;faceIndex<opaque.length;faceIndex++){const face=opaque[faceIndex],code=part.sectionFaces?.includes(face.face)?-3:part.kind==='mirror-panel'?-2:face.metal?-1:face.shade??2,rgba=code===-3?cut:code===-2?mirror:code===-1?metal:palette[code],sameTint=reuseColors&&tints[faceIndex]===code;tints[faceIndex]=code;faceSizes[faceIndex]=face.vertices.length;for(let i=1;i<face.vertices.length-1;i++)for(let vertex=0;vertex<3;vertex++){const p=face.vertices[vertex===0?0:vertex===1?i:i+1];data[offset++]=p[0];data[offset++]=p[1];data[offset++]=p[2];if(sameTint)offset+=4;else{data[offset++]=rgba[0];data[offset++]=rgba[1];data[offset++]=rgba[2];data[offset++]=rgba[3];}}}
   tints.length=opaque.length;faceSizes.length=opaque.length;if(old){old.part=part;old.data=data;old.depth=partDepth;old.tints=tints;old.faceSizes=faceSizes;}else cached.set(id,{part,data,depth:partDepth,tints,faceSizes});segments.push({id,data,changed:true});
  }
  segments.sort((a,b)=>a.id<b.id?-1:a.id>b.id?1:0);const retained=new Set(segments.map(s=>s.id));for(const id of cached.keys())if(!retained.has(id))cached.delete(id);
  const repack=slots.length!==segments.length||slots.some((slot,i)=>slot.id!==segments[i].id||slot.length!==segments[i].data.length);gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
  let size=0;for(const segment of segments)size+=segment.data.length;
  let uploadCalls=0,uploadBytes=0;
  if(repack){packed=new Float32Array(size);let offset=0;for(const segment of segments){packed.set(segment.data,offset);offset+=segment.data.length;}gl.bufferData(gl.ARRAY_BUFFER,packed,gl.DYNAMIC_DRAW);uploadCalls=1;uploadBytes=packed.byteLength;slots=segments.map(s=>({id:s.id,length:s.data.length}));offset=0;for(const segment of segments){const entry=cached.get(segment.id);if(entry)entry.data=packed.subarray(offset,offset+segment.data.length);offset+=segment.data.length;}}
  else if(segments.some(s=>s.changed)&&segments.every(s=>s.changed||s.id.startsWith('@floor:'))){
   // Replace the storage for a full-model resize so the driver need not wait for
   // an earlier draw to finish reading the buffer. Partial edits keep dirty ranges.
   let offset=0;for(const segment of segments){if(segment.data.buffer!==packed.buffer||segment.data.byteOffset!==offset*4)packed.set(segment.data,offset);offset+=segment.data.length;}gl.bufferData(gl.ARRAY_BUFFER,packed,gl.DYNAMIC_DRAW);uploadCalls=1;uploadBytes=packed.byteLength;
  }
  else{let offset=0,start=-1;const flush=(end:number)=>{if(start<0)return;const range=packed.subarray(start,end);gl.bufferSubData(gl.ARRAY_BUFFER,start*4,range);uploadCalls++;uploadBytes+=range.byteLength;start=-1;};for(const segment of segments){if(segment.changed){if(segment.data.buffer!==packed.buffer||segment.data.byteOffset!==offset*4)packed.set(segment.data,offset);if(start<0)start=offset;}else flush(offset);offset+=segment.data.length;}flush(offset);}
  canvas.dataset.opaqueUploadCalls=String(uploadCalls);canvas.dataset.opaqueUploadBytes=String(uploadBytes);
  canvas.dataset.updatedParts=String(segments.filter(s=>s.changed).length);canvas.dataset.fullUpload=String(repack);canvas.dataset.depthBoundChecks=String(depthChecks);return {vertices:size/7,glass,parts,depth};
 };
 let groupIds:string[]|undefined,movingIds=new Set<string>(),ranges:Array<{first:number;count:number;moving:boolean}>=[],rangeSlots:typeof slots|undefined;
 const bind=(target:WebGLBuffer)=>{gl.bindBuffer(gl.ARRAY_BUFFER,target);gl.enableVertexAttribArray(position);gl.vertexAttribPointer(position,3,gl.FLOAT,false,28,0);gl.enableVertexAttribArray(tint);gl.vertexAttribPointer(tint,4,gl.FLOAT,false,28,12);};
 return {
  draw(scene:SpatialScene,options:SpatialOptions={},viewport?:GPUViewport,preparationScale?:number){if(disposed||gl.isContextLost())return;const began=performance.now(),key=JSON.stringify([options.woodFinish,options.hardwareFinish,options.style,options.lighting,options.hiddenWalls,options.islandOnly]);
   const profiling=preparationScale===undefined&&canvas.dataset.profilePhases==='true';let checkpoint=began;const phases={viewport:0,instances:0,opaque:0,glass:0,scale:1};const mark=(phase:'viewport'|'instances'|'opaque'|'glass')=>{if(profiling){const now=performance.now();phases[phase]=now-checkpoint;checkpoint=now;}};
   const observed=!!viewport&&[viewport.width,viewport.height].every(n=>Number.isFinite(n)&&n>0),pixelScale=preparationScale??resolution.begin(!!options.instancedResize&&((observed?viewport!.width:canvas.clientWidth)<600||!!coarsePointer?.matches),scene.parts.length>=512),width=Math.max(1,Math.round((observed?viewport!.width:canvas.clientWidth)*Math.min(2,window.devicePixelRatio||1)*pixelScale)),height=Math.max(1,Math.round((observed?viewport!.height:canvas.clientHeight)*Math.min(2,window.devicePixelRatio||1)*pixelScale));canvas.dataset.renderScale=String(pixelScale);canvas.dataset.viewportSource=observed?'observed':'measured';if(canvas.width!==width||canvas.height!==height){canvas.width=width;canvas.height=height;}
   mark('viewport');phases.scale=pixelScale;
   const instanceResult=options.instancedResize?instanced?.draw(scene,options,width,height,depth=>gpuMatrix(scene,options.angle??-25,options.elevation??33,width,height,depth),profiling):null;
   mark('instances');
   canvas.dataset.instancedParts=String(instanceResult?.parts??0);canvas.dataset.glassUploadBytes='0';canvas.dataset.glassUploadCalls='0';
   if(instanceResult&&!instanceResult.remainder.parts.length&&!instanceResult.remainder.floor.length){canvas.dataset.lighting=options.lighting??'daylight';canvas.dataset.rigidParts='0';canvas.dataset.opaqueDrawCalls='1';canvas.dataset.opaqueUploadCalls=String(instanceResult.calls);canvas.dataset.opaqueUploadBytes=String(instanceResult.bytes);canvas.dataset.fullUpload=String(instanceResult.fullUpload);canvas.dataset.updatedParts=String(instanceResult.updatedParts);canvas.dataset.depthBoundChecks=String(instanceResult.boundsChecks);const elapsed=performance.now()-began;if(preparationScale===undefined){metrics.record(elapsed);resolution.record(elapsed);}canvas.dataset.gpuParts=String(instanceResult.parts);canvas.dataset.drawMs=elapsed.toFixed(2);return;}
   const renderedScene=instanceResult?.remainder??scene;
   canvas.dataset.updatedParts='0';canvas.dataset.fullUpload='false';canvas.dataset.depthBoundChecks='0';canvas.dataset.lighting=options.lighting??'daylight';canvas.dataset.opaqueUploadCalls='0';canvas.dataset.opaqueUploadBytes='0';gl.useProgram(program);if(previous!==renderedScene||previousKey!==key){mesh=upload(renderedScene,options,previousKey!==key,instanceResult?.depth);previous=renderedScene;previousKey=key;}

   gl.viewport(0,0,width,height);gl.clearColor(0,0,0,0);if(!instanceResult)gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.disable(gl.CULL_FACE);gl.disable(gl.BLEND);gl.depthMask(true);const rigid=options.rigidMove&&options.rigidMove.delta.length===3&&options.rigidMove.delta.every(Number.isFinite)?options.rigidMove:undefined;
   if(groupIds!==rigid?.ids||rangeSlots!==slots){groupIds=rigid?.ids;rangeSlots=slots;movingIds=new Set(groupIds??[]);ranges=[];let first=0;for(const slot of slots){const moving=movingIds.has(slot.id),count=slot.length/7,last=ranges.at(-1);if(last&&last.moving===moving)last.count+=count;else ranges.push({first,count,moving});first+=count;}}
   const delta=rigid?.delta??[0,0,0],extent=Math.max(mesh!.depth,instanceResult?.depth??0)+(rigid?Math.hypot(...delta):0);gl.uniformMatrix4fv(camera,false,gpuMatrix(scene,options.angle??-25,options.elevation??33,width,height,extent));bind(buffer!);if(rigid){for(const range of ranges){gl.uniform3fv(movement,range.moving?delta:[0,0,0]);gl.drawArrays(gl.TRIANGLES,range.first,range.count);}}else{gl.uniform3fv(movement,[0,0,0]);gl.drawArrays(gl.TRIANGLES,0,mesh!.vertices);}canvas.dataset.rigidParts=String(rigid?scene.parts.filter((p,i)=>movingIds.has(p.renderId??`${p.wallId}:${i}:${p.kind}`)).length:0);canvas.dataset.opaqueDrawCalls=String((rigid?ranges.length:1)+(instanceResult?1:0));
   canvas.dataset.glassUploadBytes='0';canvas.dataset.glassUploadCalls='0';
   mark('opaque');
   if(mesh!.glass.length){const glass=glassBuffer.update(mesh!.glass,options);
    gl.uniform3fv(movement,[0,0,0]);gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);
    gl.bindBuffer(gl.ARRAY_BUFFER,transparent!);gl.enableVertexAttribArray(position);gl.vertexAttribPointer(position,3,gl.FLOAT,false,12,0);
    gl.disableVertexAttribArray(tint);const rgba=glassColors[options.lighting??'daylight'];gl.vertexAttrib4f(tint,rgba[0],rgba[1],rgba[2],rgba[3]);
    if(glass.changed){let bytes=0;for(const range of glass.ranges){if(glass.full)gl.bufferData(gl.ARRAY_BUFFER,range.data,gl.DYNAMIC_DRAW);else gl.bufferSubData(gl.ARRAY_BUFFER,range.offset,range.data);bytes+=range.data.byteLength;}canvas.dataset.glassUploadBytes=String(bytes);canvas.dataset.glassUploadCalls=String(glass.ranges.length);}
    gl.drawArrays(gl.TRIANGLES,0,glass.data.length/3);gl.depthMask(true);
   }
   mark('glass');if(profiling){const target=canvas as SpatialGPUCanvas;const samples=target.spatialPhaseSamples??(target.spatialPhaseSamples=[]);samples.push({...phases,...(instanceResult?.timing?{instancePartition:instanceResult.timing.partition,instanceUpload:instanceResult.timing.upload,instanceDraw:instanceResult.timing.draw}:{})});if(samples.length>120)samples.shift();}
   if(instanceResult){canvas.dataset.depthBoundChecks=String(Number(canvas.dataset.depthBoundChecks)+instanceResult.boundsChecks);canvas.dataset.updatedParts=String(Number(canvas.dataset.updatedParts)+instanceResult.updatedParts);canvas.dataset.fullUpload=String(canvas.dataset.fullUpload==='true'||instanceResult.fullUpload);canvas.dataset.opaqueUploadCalls=String(Number(canvas.dataset.opaqueUploadCalls)+instanceResult.calls);canvas.dataset.opaqueUploadBytes=String(Number(canvas.dataset.opaqueUploadBytes)+instanceResult.bytes);}
   const elapsed=performance.now()-began;if(preparationScale===undefined){metrics.record(elapsed);resolution.record(elapsed);}canvas.dataset.gpuParts=String(mesh!.parts+(instanceResult?.parts??0));canvas.dataset.drawMs=elapsed.toFixed(2);
  },
  // Warm the instance path on a private target, then optionally prime the hidden
  // complete preview for the selected tool. Preparation never counts as a drag frame.
  prepareResize(scene:SpatialScene,options:SpatialOptions={},viewport?:GPUViewport,resizeMode=false):boolean{
   if(disposed||!instanced||scene.parts.length<512||gl.isContextLost())return false;
   const began=performance.now();let ready=preparationReady;
   if(!preparationAttempted){preparationAttempted=true;let target:WebGLFramebuffer|null=null,color:WebGLRenderbuffer|null=null;
    try{target=gl.createFramebuffer();color=gl.createRenderbuffer();if(!target||!color)return false;
     gl.bindFramebuffer(gl.FRAMEBUFFER,target);gl.bindRenderbuffer(gl.RENDERBUFFER,color);gl.renderbufferStorage(gl.RENDERBUFFER,gl.RGBA4,1,1);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.RENDERBUFFER,color);
     if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)return false;
     ready=preparationReady=!!instanced.draw(scene,{...options,rigidMove:undefined},1,1,depth=>gpuMatrix(scene,options.angle??-25,options.elevation??33,1,1,depth));gl.flush();canvas.dataset.resizePrepared=String(ready);
    }catch{return false;}finally{gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.bindRenderbuffer(gl.RENDERBUFFER,null);gl.viewport(0,0,canvas.width,canvas.height);if(target)gl.deleteFramebuffer(target);if(color)gl.deleteRenderbuffer(color);canvas.dataset.resizePreparationMs=(performance.now()-began).toFixed(2);}
   }
   if(!ready)return false;
   const width=viewport?.width??canvas.clientWidth,height=viewport?.height??canvas.clientHeight;
   if(![width,height].every(n=>Number.isFinite(n)&&n>0))return false;
   const scale=resizeMode&&(width<600||coarsePointer?.matches)?.5:1;
   const key=JSON.stringify([width,height,scale,options.angle,options.elevation,options.woodFinish,options.hardwareFinish,options.style,options.lighting,options.hiddenWalls,options.islandOnly]);
   // The component calls this only while the finished SVG is visible. Render the
   // complete hidden preview and submit it while idle. A hidden canvas may not
   // receive a compositor flush before the first pointer event. Do not wait on
   // GPU completion: the normal active draw remains necessary.
   if((resizeMode||primed)&&(primedScene!==scene||primedKey!==key)){
    this.draw(scene,{...options,instancedResize:resizeMode,rigidMove:undefined},{width,height},scale);gl.flush();primed=resizeMode;primedScene=scene;primedKey=key;canvas.dataset.resizeCanvasPrimed=String(resizeMode);canvas.dataset.resizePreparationMs=(performance.now()-began).toFixed(2);
   }
   return true;
  },
  resetQuality(){resolution.reset();},
  dispose(releaseContext=false){
   if(!disposed){disposed=true;if(!gl.isContextLost()){instanced?.dispose();gl.deleteBuffer(buffer);gl.deleteBuffer(transparent);gl.deleteProgram(program);for(const shader of shaders)gl.deleteShader(shader);}}
   if(releaseContext&&!contextReleased){contextReleased=true;if(!gl.isContextLost())gl.getExtension('WEBGL_lose_context')?.loseContext();}
  },
 };
}
