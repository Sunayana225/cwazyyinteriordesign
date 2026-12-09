import {describe,it,expect} from 'vitest';
import {sectionPart} from '@/renderer/spatialSection';
import {prepareSpatialScene,renderSpatial,type SpatialPart} from '@/renderer/SpatialRenderer';
import {spatialPresentation} from '@/renderer/SpatialPresentation';
import {architecturalDrawingSet} from '@/renderer/ArchitecturalDrawingSet';
import {ClosetLayoutEngine} from '@/engine/ClosetLayoutEngine';
import {DEFAULT_CONFIG} from '@/lib/design';
const box:SpatialPart={wallId:'back',kind:'side',corners:[[0,0,0],[2,0,0],[2,4,0],[0,4,0],[0,0,10],[2,0,10],[2,4,10],[0,4,10]]};
describe('measured horizontal section inspection',()=>{
 it('clips a solid at the exact height and closes every cut edge without mutating the source',()=>{
  const before=structuredClone(box),cut=sectionPart(box,6)!;
  expect(cut.corners).toHaveLength(8);expect(Math.max(...cut.corners.map(p=>p[2]))).toBe(6);expect(cut.indices).toHaveLength(6);expect(cut.sectionFaces).toEqual([5]);
  const edges=new Map<string,number>();for(const face of cut.indices!)for(let i=0;i<face.length;i++){const key=[face[i],face[(i+1)%face.length]].sort((a,b)=>a-b).join(':');edges.set(key,(edges.get(key)??0)+1);}expect([...edges.values()].every(n=>n===2)).toBe(true);expect(box).toEqual(before);
 });
 it('handles boundary, empty, unchanged and invalid cuts',()=>{
  expect(sectionPart(box,10)).toBe(box);expect(sectionPart(box,11)).toBe(box);expect(sectionPart(box,0)).toBeNull();expect(sectionPart(box,-1)).toBeNull();expect(sectionPart(box,NaN)).toBe(box);expect(sectionPart(box,Infinity)).toBe(box);
 });
 it('keeps projection bounds stable across cuts for all seven closet families',()=>{
  for(const closetType of ['reach-in','wardrobe-wall','walkin-single','walkin-l','walkin-u','island','corridor'] as const){const config={...structuredClone(DEFAULT_CONFIG),closetType,roomDimensions:{roomWidth:192,roomDepth:168}},layout=new ClosetLayoutEngine(config).calculateLayout(),before=JSON.stringify(layout),full=prepareSpatialScene(layout),cut=prepareSpatialScene(layout,'modern',36);
   expect(cut.center).toEqual(full.center);expect(cut.radius).toBe(full.radius);expect(cut.parts.flatMap(p=>p.corners).every(p=>p[2]<=36)).toBe(true);expect(cut.faces.every(f=>f.normal.every(Number.isFinite))).toBe(true);expect(JSON.stringify(layout)).toBe(before);
   const svg=renderSpatial(layout,{sectionHeight:36,interactive:true},cut);expect(svg).toContain('data-section-cap="true"');expect(svg).not.toMatch(/NaN|Infinity|data-spatial-drawer=/);
  }
 });
 it('retains cut height in SVG and concept exports while keeping full plan and elevation schedules',()=>{
  const layout=new ClosetLayoutEngine(DEFAULT_CONFIG).calculateLayout();
  expect(renderSpatial(layout,{sectionHeight:36})).toContain('&quot;sectionHeight&quot;:36');
  expect(spatialPresentation(layout,{sectionHeight:36})).toContain('Horizontal section at');expect(spatialPresentation(layout,{sectionHeight:36})).toContain('Model drawers');
  expect(architecturalDrawingSet(layout,{sectionHeight:36})).toContain('plans and elevations retain the complete model');
 });
});
