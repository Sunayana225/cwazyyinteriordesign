import {expect,it} from 'vitest';
import {ClosetLayoutEngine} from '@/engine/ClosetLayoutEngine';
import {DEFAULT_CONFIG,TYPES} from '@/lib/design';
import {prepareSpatialScene,renderSpatial,type SpatialOptions} from '@/renderer/SpatialRenderer';

it.each(TYPES)('keeps %s orbit framing stable and every projected face inside the frame',closetType=>{
 const layout=new ClosetLayoutEngine({...structuredClone(DEFAULT_CONFIG),closetType,roomDimensions:{roomWidth:192,roomDepth:180}}).calculateLayout();
 const scene=prepareSpatialScene(layout);let bounds='';
 for(const angle of [-180,-90,-25,0,90,179])for(const elevation of [10,33,90]){
  const svg=renderSpatial(layout,{angle,elevation},scene),view=svg.match(/viewBox="([^"]+)"/)![1];
  bounds||=view;expect(view).toBe(bounds);const [x,y,w,h]=view.split(' ').map(Number);
  const outside:Array<{point:string;angle:number;elevation:number;view:string}>=[];let checked=0;
  for(const match of svg.matchAll(/ points="([^"]+)"/g))for(const pair of match[1].split(' ')){
   const [px,py]=pair.split(',').map(Number);checked++;
   if(!Number.isFinite(px)||!Number.isFinite(py)||px<x-.001||px>x+w+.001||py<y-.001||py>y+h+.001)outside.push({point:pair,angle,elevation,view});
  }
  expect(checked).toBeGreaterThan(0);expect(outside).toEqual([]);
  expect(svg).not.toMatch(/NaN|Infinity/);
 }
 expect(renderSpatial(layout,{hiddenWalls:layout.walls.map(w=>w.wallId)},scene).match(/viewBox="([^"]+)"/)![1]).toBe(bounds);
});
it('cached rendering matches standalone export and draft quality reduces decorative work',()=>{
 const layout=new ClosetLayoutEngine(structuredClone(DEFAULT_CONFIG)).calculateLayout(),scene=prepareSpatialScene(layout,'luxury');
 const options={style:'luxury' as const,woodFinish:'dark' as const,lighting:'warm' as const};
 const studio=renderSpatial(layout,options,scene),draft=renderSpatial(layout,{...options,detail:'draft'},scene);
 expect(studio).toBe(renderSpatial(layout,options));expect(studio).toContain('data-material-grain');expect(draft).not.toContain('data-material-grain');
 expect(draft.length).toBeLessThan(studio.length);expect((draft.match(/data-part=/g)??[]).length).toBeLessThan(scene.parts.length*5);
 expect(renderSpatial(layout,{woodFinish:'white'},scene)).not.toContain('data-material-grain');
});
it('draft rendering retains every visible fragment in the studio occlusion order without material clip markup',()=>{
 const layout=new ClosetLayoutEngine(structuredClone(DEFAULT_CONFIG)).calculateLayout(),scene=prepareSpatialScene(layout);
 for(const angle of [-90,-25,20,155]){
  const studio=renderSpatial(layout,{angle},scene),draft=renderSpatial(layout,{angle,detail:'draft'},scene);
  const studioOrder=[...studio.matchAll(/data-surface-key="(\d+)"/g)].map(m=>m[1]);
  const draftOrder=[...draft.matchAll(/data-draft-face="([^"]+)"/g)].flatMap(m=>m[1].split(' '));
  expect(studioOrder.length).toBeGreaterThan(0);expect(draftOrder).toEqual(studioOrder);
  expect(draft).not.toContain('<clipPath');expect(draft).not.toContain('data-material-grain');expect(draft.length).toBeLessThan(studio.length);
 }
 expect(renderSpatial(layout,{detail:'draft',drawingStyle:'architectural'},scene)).toContain('<use href=');
});
it('outward normals remain valid for reflected and diagonal fitted cabinets',()=>{
 const layout=new ClosetLayoutEngine({...structuredClone(DEFAULT_CONFIG),closetType:'walkin-u',roomDimensions:{roomWidth:192,roomDepth:180}}).calculateLayout();
 layout.walls[0].placement={x:30,y:30,angle:Math.PI/4};
 const scene=prepareSpatialScene(layout);
 for(const face of scene.faces){
  const middle=face.part.corners.reduce<number[]>((a,p)=>a.map((v,i)=>v+p[i]/8),[0,0,0]);
  expect(face.normal.reduce((n,v,i)=>n+v*(face.center[i]-middle[i]),0)).toBeGreaterThan(0);
  expect(Math.hypot(...face.normal)).toBeCloseTo(1);
 }
 const svg=renderSpatial(layout,{},scene);expect(new Set([...svg.matchAll(/data-light-level="(\d)"/g)].map(m=>m[1])).size).toBeGreaterThan(1);
});
it('normalizes invalid camera values and preserves escaped window labels',()=>{
 const layout=new ClosetLayoutEngine({...structuredClone(DEFAULT_CONFIG),planning:{windows:[{id:'x',label:'<script>alert(1)</script>',wall:'back',offset:5,width:10,sill:40,height:20}]}}).calculateLayout();
 const svg=renderSpatial(layout,{angle:NaN,elevation:Infinity});expect(svg).not.toMatch(/NaN|Infinity|<script>/);expect(svg).toContain('&lt;script&gt;');
 expect(renderSpatial(layout,{lighting:'warm'})).not.toBe(renderSpatial(layout,{lighting:'daylight'}));
});
it('clips ordered fragments against continuous source materials without drawing split seams',()=>{
 const layout=new ClosetLayoutEngine(structuredClone(DEFAULT_CONFIG)).calculateLayout();
 const svg=renderSpatial(layout,{style:'luxury'});
 expect(svg).toContain('<clipPath');expect(svg).toContain('<use href=');
 for(const clip of svg.matchAll(/<clipPath[^>]*>(.*?)<\/clipPath>/g))expect(clip[1]).not.toContain('stroke=');
 const ids=[...svg.matchAll(/ id="([^"]+)"/g)].map(m=>m[1]);expect(new Set(ids).size).toBe(ids.length);
 for(const reference of svg.matchAll(/href="#([^"]+)"/g))expect(ids).toContain(reference[1]);
});

it('paints unsplit studio surfaces directly while keeping shared materials for split faces',()=>{
 const layout=new ClosetLayoutEngine(structuredClone(DEFAULT_CONFIG)).calculateLayout(),scene=prepareSpatialScene(layout),svg=renderSpatial(layout,{},scene);
 const direct=[...svg.matchAll(/<g[^>]*data-surface-key="(\d+)"[^>]*>/g)];expect(direct.length).toBeGreaterThan(0);
 for(const [,key] of direct)expect(svg).not.toContain(`id="alveo-light-default-modern-daylight-f${key}"`);
 expect(svg).toContain('<use href=');expect(svg).toContain('data-material-grain');
});

it('cached finished surfaces match fresh rendering through selection, materials, camera and visibility changes',()=>{
 const layout=new ClosetLayoutEngine(structuredClone(DEFAULT_CONFIG)).calculateLayout(),scene=prepareSpatialScene(layout);
 const variants:SpatialOptions[]=[{}, {compartments:true,selectedCompartment:'back:0'}, {compartments:true,selectedCompartment:'back:1',selectedDescription:'Selected shelf'}, {lighting:'warm'}, {lighting:'gallery',woodFinish:'dark'}, {angle:70,elevation:50}, {hiddenWalls:['back']}, {islandOnly:true}, {drawingStyle:'architectural'}, {drawingStyle:'blueprint'}, {detail:'draft'}, {overlayOnly:true}, {idPrefix:'another-view'}, {}];
 const canonical=(svg:string)=>svg.replace(/data-draft-model="\d+"/g,'data-draft-model="identity"');
 for(const options of variants){const expected=canonical(renderSpatial(layout,options,structuredClone(scene)));expect(canonical(renderSpatial(layout,options,scene))).toBe(expected);expect(canonical(renderSpatial(layout,options,scene))).toBe(expected);}
});


it('batches three independent grain strokes per surface without joining their ends',()=>{
 const layout=new ClosetLayoutEngine(structuredClone(DEFAULT_CONFIG)).calculateLayout();
 const svg=renderSpatial(layout,{woodFinish:'light'}),grains=[...svg.matchAll(/<path data-material-grain="true" d="([^"]+)"/g)];
 expect(grains.length).toBeGreaterThan(0);
 for(const [,path] of grains){expect(path.match(/M /g)).toHaveLength(3);expect(path.match(/ L /g)).toHaveLength(3);expect(path).not.toMatch(/NaN|Infinity|Z/);}
 expect(svg).not.toContain('<polyline data-material-grain');
});
