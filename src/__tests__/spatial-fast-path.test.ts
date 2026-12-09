import {it,expect} from 'vitest';
import {DEFAULT_CONFIG} from '@/lib/design';
import {ClosetLayoutEngine} from '@/engine/ClosetLayoutEngine';
import {prepareSpatialScene,projectSpatialPoint,renderSpatial} from '@/renderer/SpatialRenderer';
import {facePlane,planeMatrix} from '@/renderer/spatialDraft';
import {floorTriangles,gpuMatrix,gpuMesh} from '@/renderer/spatialGPU';
it('face-local matrices match the independent world projection for clipped and rotated solids',()=>{
 const layout=new ClosetLayoutEngine(DEFAULT_CONFIG).calculateLayout();layout.walls[0].placement={x:25,y:30,angle:Math.PI/5};
 const scene=prepareSpatialScene(layout,'luxury',36,6);
 for(const angle of [-179,-90,-25,0,35,90])for(const elevation of [10,33,90])for(const face of scene.faces.filter((_,i)=>i%7===0)){
  const plane=facePlane(face),a=angle*Math.PI/180,e=elevation*Math.PI/180,[A,B,C,D,E,F]=planeMatrix(plane,scene.center,Math.cos(a),Math.sin(a),Math.sin(e),Math.cos(e));
  for(const p of face.vertices){const expected=projectSpatialPoint(p,scene.center,angle,elevation),u=p[plane.axes[0]],v=p[plane.axes[1]];expect(Math.abs(A*u+C*v+E-expected.x)<1e-7&&Math.abs(B*u+D*v+F-expected.y)<1e-7).toBe(true);}
 }
});
it('GPU projection shares SVG framing and retains every solid across all seven families',()=>{
 for(const closetType of ['reach-in','wardrobe-wall','walkin-single','walkin-l','walkin-u','island','corridor'] as const){
  const layout=new ClosetLayoutEngine({...structuredClone(DEFAULT_CONFIG),closetType,roomDimensions:{roomWidth:192,roomDepth:180}}).calculateLayout(),scene=prepareSpatialScene(layout,'luxury',undefined,0,false),before=JSON.stringify(layout),mesh=gpuMesh(scene);
  expect(scene.tree).toBeUndefined();expect(mesh.parts).toBe(scene.parts.length);expect(mesh.vertices).toBeGreaterThan(0);expect([...mesh.opaque].every(Number.isFinite)).toBe(true);expect(JSON.stringify(layout)).toBe(before);
  for(const [width,height] of [[320,448],[900,520]])for(const angle of [-90,-25,0,90]){
   const m=gpuMatrix(scene,angle,33,width,height),scale=Math.min(width/(scene.horizontalRadius*2.16),height/(scene.radius*2.24));
   for(const p of scene.parts.filter((_,i)=>i%9===0).flatMap(p=>p.corners)){const projected=projectSpatialPoint(p,scene.center,angle,33),x=m[0]*p[0]+m[4]*p[1]+m[8]*p[2]+m[12],y=m[1]*p[0]+m[5]*p[1]+m[9]*p[2]+m[13];expect(Math.abs(x-projected.x*2*scale/width)<1e-5&&Math.abs(y+projected.y*2*scale/height)<1e-5).toBe(true);}
  }
 }
});
it('triangulates concave rooms without filling their recess or changing their floor area',()=>{
 const polygon:[number,number,number][]=[[0,0,0],[10,0,0],[10,4,0],[4,4,0],[4,10,0],[0,10,0]];
 for(const p of [polygon,[...polygon].reverse(),[...polygon,polygon[0]]]){const triangles=floorTriangles(p);let area=0;for(let i=0;i<triangles.length;i+=3){const [a,b,c]=triangles.slice(i,i+3);area+=Math.abs((b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]))/2;}expect(area).toBe(64);expect(triangles).toHaveLength(12);}
});
it('separates draw overlays from model geometry and honors hidden walls in the depth mesh',()=>{
 const layout=new ClosetLayoutEngine(DEFAULT_CONFIG).calculateLayout(),scene=prepareSpatialScene(layout,'modern',undefined,0,false);
 expect(gpuMesh(scene,{hiddenWalls:['back']}).parts).toBe(0);
 const svg=renderSpatial(layout,{overlayOnly:true,compartments:true,elementEditing:true,selectedCompartment:'back:0'},scene);expect(svg).toContain('data-spatial-compartment');expect(svg).toContain('data-spatial-resize');expect(svg).not.toContain('data-part=');expect(svg).not.toContain('data-contact-shadow=');
});

it('allocation-light face preparation matches the original independent centre, normal and shading calculation',()=>{for(const closetType of ['reach-in','walkin-l','island'] as const){const layout=new ClosetLayoutEngine({...structuredClone(DEFAULT_CONFIG),closetType,roomDimensions:{roomWidth:192,roomDepth:180}}).calculateLayout();layout.walls[0].placement={x:12,y:17,angle:Math.PI/7};const scene=prepareSpatialScene(layout,'luxury',undefined,0,false);for(const face of scene.faces){const vertices=face.vertices,middle=face.part.corners.reduce<number[]>((v,p)=>v.map((n,i)=>n+p[i]/face.part.corners.length),[0,0,0]),center=vertices.reduce<number[]>((v,p)=>v.map((n,i)=>n+p[i]/vertices.length),[0,0,0]),a=vertices[1].map((v,i)=>v-vertices[0][i]),b=vertices[2].map((v,i)=>v-vertices[0][i]),cross=[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],magnitude=Math.hypot(...cross),sign=cross.reduce((n,v,i)=>n+v*(center[i]-middle[i]),0)<0?-1:1,normal=cross.map(v=>v/magnitude*sign),illumination=normal[0]*-.45+normal[1]*.3+normal[2]*.84;expect(face.center).toEqual(center);expect(face.normal).toEqual(normal);expect(face.shade).toBe(illumination>.7?4:illumination>.25?2:illumination>0?1:illumination>-.3?3:0);}}});
