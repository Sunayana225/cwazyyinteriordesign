import {expect,it,vi} from 'vitest';
import {createSpatialInstancesGPU} from '@/renderer/spatialInstancedGPU';
import {prepareSpatialScene} from '@/renderer/SpatialRenderer';
import {ClosetLayoutEngine} from '@/engine/ClosetLayoutEngine';
import {DEFAULT_CONFIG} from '@/lib/design';
function fixture(mode:'supported'|'absent'|'allocation-failure'='supported'){
 const attributes=['position','face','origin','u','v','w','tintsA','tintsB'];
 let current:object|null=null,bound:object|null=null;
 type Attribute={enabled?:boolean;divisor?:number;buffer?:object|null;stride?:number;offset?:number};
 const states=new Map<object|null,Map<number,Attribute>>([[null,new Map([[7,{enabled:true,divisor:0}]])]]);
 const state=(index:number)=>{const map=states.get(current)!;let value=map.get(index);if(!value){value={};map.set(index,value);}return value;};
 const pointers=vi.fn((index:number,_size:number,_type:number,_normalized:boolean,stride:number,offset:number)=>Object.assign(state(index),{buffer:bound,stride,offset}));
 const draw=vi.fn(()=>{expect(states.get(current)!.get(0)?.divisor).toBe(0);for(let i=2;i<8;i++)expect(states.get(current)!.get(i)?.divisor).toBe(1);});
 const deletion=vi.fn(),bind=vi.fn((vao:object|null)=>{current=vao;});
 const vao={createVertexArrayOES:()=>{if(mode==='allocation-failure')return null;const a={};states.set(a,new Map());return a;},bindVertexArrayOES:bind,deleteVertexArrayOES:deletion};
 const bindLocation=vi.fn();
 const base:Record<string,unknown>={getExtension:(name:string)=>name==='ANGLE_instanced_arrays'?{vertexAttribDivisorANGLE:(i:number,d:number)=>{state(i).divisor=d;},drawArraysInstancedANGLE:draw}:name==='OES_vertex_array_object'&&mode!=='absent'?vao:null,createShader:()=>({}),createProgram:()=>({}),createBuffer:()=>({}),getShaderParameter:()=>true,getProgramParameter:()=>true,getAttribLocation:(_p:unknown,n:string)=>attributes.indexOf(n),getUniformLocation:()=>({}),bindAttribLocation:bindLocation,bindBuffer:(_t:number,b:object)=>{bound=b;},enableVertexAttribArray:(i:number)=>{state(i).enabled=true;},disableVertexAttribArray:(i:number)=>{state(i).enabled=false;},vertexAttribPointer:pointers};
 const gl=new Proxy(base,{get(target,key){if(typeof key!=='string')return undefined;if(key in target)return target[key];return key===key.toUpperCase()?1:vi.fn();}}) as unknown as WebGLRenderingContext;
 const renderer=createSpatialInstancesGPU(gl)!;
 const scene=prepareSpatialScene(new ClosetLayoutEngine(structuredClone(DEFAULT_CONFIG)).calculateLayout());
 while(scene.parts.length<128){const copy=structuredClone(scene);scene.parts.push(...copy.parts);scene.faces.push(...copy.faces);}
 return {renderer,scene,pointers,draw,deletion,bindLocation,states,current:()=>current};
}
it('retains eight attribute bindings across frames and restores the caller vertex array',()=>{
 const f=fixture();expect(f.renderer).not.toBeNull();expect(f.pointers).toHaveBeenCalledTimes(8);
 for(let i=0;i<3;i++)f.renderer.draw(f.scene,{},320,200,()=>new Float32Array(16));
 expect(f.pointers).toHaveBeenCalledTimes(8);expect(f.draw).toHaveBeenCalledTimes(3);expect(f.current()).toBeNull();expect(f.states.get(null)!.get(7)).toEqual({enabled:true,divisor:0});
 expect(f.bindLocation).toHaveBeenCalledWith(expect.anything(),0,'position');f.renderer.dispose();expect(f.deletion).toHaveBeenCalledTimes(1);
});
it.each(['absent','allocation-failure'] as const)('keeps the full manual path when vertex arrays are %s',mode=>{
 const f=fixture(mode);for(let i=0;i<2;i++)f.renderer.draw(f.scene,{},320,200,()=>new Float32Array(16));expect(f.pointers).toHaveBeenCalledTimes(16);
 for(const a of f.states.get(null)!.values())expect(a).toMatchObject({enabled:false,divisor:0});f.renderer.dispose();expect(f.deletion).not.toHaveBeenCalled();
});
it('unbinds the private vertex array even if a driver draw throws',()=>{
 const f=fixture();f.draw.mockImplementationOnce(()=>{throw Error('lost draw');});expect(()=>f.renderer.draw(f.scene,{},320,200,()=>new Float32Array(16))).toThrow('lost draw');expect(f.current()).toBeNull();f.renderer.dispose();
});
