import {it,expect} from 'vitest';
import {DEFAULT_CONFIG} from '@/lib/design';
import {ClosetLayoutEngine} from '@/engine/ClosetLayoutEngine';
import {prepareSpatialScene,spatialParts,renderSpatial,projectSpatialPoint} from '@/renderer/SpatialRenderer';
import {separateAssembly} from '@/renderer/spatialAssembly';
import {spatialPresentation} from '@/renderer/SpatialPresentation';
import {architecturalDrawingSet} from '@/renderer/ArchitecturalDrawingSet';
it('separates components without changing any solid dimensions or the source model across seven room families',()=>{
 for(const closetType of ['reach-in','wardrobe-wall','walkin-single','walkin-l','walkin-u','island','corridor'] as const){
  const layout=new ClosetLayoutEngine({...structuredClone(DEFAULT_CONFIG),closetType,roomDimensions:{roomWidth:192,roomDepth:168}}).calculateLayout(),parts=spatialParts(layout),before=JSON.stringify({layout,parts}),separated=separateAssembly(layout,parts,6);
  expect(separated).toHaveLength(parts.length);expect(separated.some((p,i)=>p.corners.some((v,j)=>v.some((n,k)=>n!==parts[i].corners[j][k])))).toBe(true);
  for(const [i,part] of separated.entries())for(let j=1;j<part.corners.length;j++)expect(Math.hypot(...part.corners[j].map((n,k)=>n-part.corners[0][k]))).toBeCloseTo(Math.hypot(...parts[i].corners[j].map((n,k)=>n-parts[i].corners[0][k])),8);
  expect(JSON.stringify({layout,parts})).toBe(before);
  const scene=prepareSpatialScene(layout,'modern',undefined,6);expect(scene.faces.every(f=>f.normal.every(Number.isFinite))).toBe(true);expect(renderSpatial(layout,{separation:6,interactive:true},scene)).not.toMatch(/NaN|Infinity|data-spatial-drawer=/);
 }
});
it('preserves hardware relationships, supports rotated walls and bounds invalid separation inputs',()=>{
 const layout=new ClosetLayoutEngine(DEFAULT_CONFIG).calculateLayout();layout.walls[0].placement={x:30,y:20,angle:Math.PI/3};const parts=spatialParts(layout),separated=separateAssembly(layout,parts,6);
 const front=parts.findIndex(p=>p.kind==='drawer'),handle=parts.findIndex(p=>p.kind==='handle');expect(front).toBeGreaterThanOrEqual(0);expect(handle).toBeGreaterThanOrEqual(0);
 const offset=(i:number)=>separated[i].corners[0].map((n,j)=>n-parts[i].corners[0][j]);for(let j=0;j<3;j++)expect(offset(front)[j]).toBeCloseTo(offset(handle)[j]);
 for(const value of [-1,0,NaN,Infinity])expect(separateAssembly(layout,parts,value)).toBe(parts);
 expect(separateAssembly(layout,parts,999)).toEqual(separateAssembly(layout,parts,12));
});
it('coordinates separated exports and horizontal cuts without implying exploded dimensions are fabrication dimensions',()=>{
 const layout=new ClosetLayoutEngine(DEFAULT_CONFIG).calculateLayout(),options={separation:6,sectionHeight:36},cut=prepareSpatialScene(layout,'modern',36,6),full=prepareSpatialScene(layout,'modern',undefined,6);
 expect(cut.center).toEqual(full.center);expect(cut.parts.flatMap(p=>p.corners).every(p=>p[2]<=36)).toBe(true);
 expect(renderSpatial(layout,options)).toContain('&quot;separation&quot;:6');expect(spatialPresentation(layout,options)).toContain('not an assembly sequence');expect(architecturalDrawingSet(layout,options)).toContain('plans and elevations retain assembled dimensions');
});
it('keeps wall labels above every projected solid across orbit and section views',()=>{
 const layout=new ClosetLayoutEngine(DEFAULT_CONFIG).calculateLayout();
 for(const height of [undefined,36])for(const angle of [-90,-25,20,90]){
  const scene=prepareSpatialScene(layout,'modern',height,6),svg=renderSpatial(layout,{angle,separation:6,sectionHeight:height},scene);
  const labelY=Number(svg.match(/<text x="[^"]+" y="([^"]+)"/)![1]);
  const highest=Math.min(...scene.parts.flatMap(p=>p.corners).map(p=>projectSpatialPoint(p,scene.center,angle,33).y));
  expect(labelY).toBeLessThan(highest);
 }
});
