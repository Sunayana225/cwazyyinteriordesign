import {expect,it} from 'vitest';
import {SpatialGlassBuffer} from '@/renderer/spatialGlass';
import {prepareSpatialScene,type SpatialOptions,type SpatialScene} from '@/renderer/SpatialRenderer';
import {ClosetLayoutEngine} from '@/engine/ClosetLayoutEngine';
import {DEFAULT_CONFIG} from '@/lib/design';
const faces=()=>prepareSpatialScene(new ClosetLayoutEngine(structuredClone(DEFAULT_CONFIG)).calculateLayout(),'modern',undefined,0,false).faces;
// Independent reference for face ordering, winding and movement; GPU tests cover tint.
function reference(source:SpatialScene['faces'],options:SpatialOptions={}){
 const a=(options.angle??-25)*Math.PI/180,e=(options.elevation??33)*Math.PI/180;
 const direction=[Math.sin(a)*Math.cos(e),Math.cos(a)*Math.cos(e),Math.sin(e)],dot=(p:number[])=>p.reduce((sum,n,i)=>sum+n*direction[i],0);
 const moving=(f:SpatialScene['faces'][number])=>options.rigidMove?.ids.includes(f.part.renderId!)??false,delta=options.rigidMove?.delta??[0,0,0];
 const distance=(f:SpatialScene['faces'][number])=>dot(f.center)+(moving(f)?dot(delta):0),out:number[]=[];
 for(const f of source.filter(f=>dot(f.normal)>1e-8).sort((a,b)=>distance(a)-distance(b)))for(let i=1;i<f.vertices.length-1;i++)for(const p of [f.vertices[0],f.vertices[i],f.vertices[i+1]])out.push(...p.map((n,j)=>n+(moving(f)?delta[j]:0)));
 return new Float32Array(out);
}
it('matches sorted transparent triangles through camera changes, partial movement and reversal',()=>{
 const source=faces(),buffer=new SpatialGlassBuffer();
 for(const options of ([{},{angle:65,elevation:70},{rigidMove:{ids:[source[0].part.renderId!],delta:[7,-3,8]}},{rigidMove:{ids:[source[0].part.renderId!],delta:[-40,2,0]}},{}] satisfies SpatialOptions[]))expect(buffer.update(source,options).data).toEqual(reference(source,options));
});
it('retains storage and skips uploads for unchanged geometry, viewport-independent and material-only redraws',()=>{
 const source=faces(),buffer=new SpatialGlassBuffer(),first=buffer.update(source);
 expect(first.changed).toBe(true);expect(buffer.update(source).changed).toBe(false);
 expect(buffer.update(source,{lighting:'warm',woodFinish:'dark'}).changed).toBe(false);
 const camera=buffer.update(source,{angle:20});expect(camera.changed).toBe(true);expect(camera.data.buffer).toBe(first.data.buffer);
 const revised=structuredClone(source);for(const f of revised){f.center[0]+=10;for(const p of f.vertices)p[0]+=10;}
 expect(buffer.update(revised,{angle:20}).changed).toBe(true);
 const empty=buffer.update([]);expect(empty.data).toHaveLength(0);expect(buffer.update(source).data).toEqual(reference(source));
});
it('normalizes invalid camera values and ignores invalid rigid offsets without poisoning the glass pass',()=>{
 const source=faces(),buffer=new SpatialGlassBuffer();expect(buffer.update(source,{angle:NaN,elevation:Infinity,rigidMove:{ids:[source[0].part.renderId!],delta:[NaN,0,0]}}).data).toEqual(reference(source));
 expect(buffer.update(source,{elevation:150}).data).toEqual(reference(source,{elevation:90}));
 const invalid=structuredClone(source);invalid[0].normal=[NaN,0,0];expect(buffer.update(invalid).data).toEqual(reference(invalid));
});

it('skips transparent uploads for rebuilt identical geometry and refreshes changed visible vertices',()=>{const source=faces(),buffer=new SpatialGlassBuffer();const original=buffer.update(source).data.slice();expect(buffer.update(structuredClone(source)).changed).toBe(false);const moved=structuredClone(source);for(const face of moved)for(const p of face.vertices)p[0]+=.125;const result=buffer.update(moved);expect(result.changed).toBe(true);expect(result.data).toEqual(reference(moved));expect(result.data).not.toEqual(original);expect(buffer.update(source).data).toEqual(original);});


it('replays bounded partial uploads exactly through local edits, reordering, shrink and recovery',()=>{
 const source=faces(),buffer=new SpatialGlassBuffer();let uploaded=new Float32Array(0);
 const apply=(input:SpatialScene['faces'],options:SpatialOptions={})=>{const update=buffer.update(input,options);if(update.full)uploaded=update.data.slice();else for(const range of update.ranges)uploaded.set(range.data,range.offset/4);expect(uploaded).toEqual(reference(input,options));expect(update.ranges.length).toBeLessThanOrEqual(8);return update;};
 apply(source);const local=structuredClone(source);const target=local.find(f=>f.normal[2]>0)!;target.vertices=target.vertices.map(p=>[p[0]+.125,p[1],p[2]]);target.center=[target.center[0]+.125,target.center[1],target.center[2]];
 const edited=apply(local);expect(edited.changed).toBe(true);expect(edited.full).toBe(false);expect(edited.ranges.reduce((n,r)=>n+r.data.byteLength,0)).toBeLessThan(edited.data.byteLength/2);
 apply(local,{angle:80});apply(local.slice(0,10));apply([]);apply(source);expect(apply(structuredClone(source)).changed).toBe(false);
});
