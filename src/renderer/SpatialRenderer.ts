import {spatialFinish,spatialGlassFinish} from './spatialMaterials';
import {renderDraft} from './spatialDraft';
import {orderedSceneFaces} from './spatialOrderCache';
import {separateAssembly} from './spatialAssembly';
import {sectionPart} from './spatialSection';
import {configuredDoors} from '@/lib/doorSettings';
import { faceDetails, CABINET_STYLES } from '@/lib/cabinetStyle';
import type { ClosetLayout, ClosetWall, UserPreferences } from '@/types/closet';
import { wallFootprint } from '@/lib/planning';
import { escapeHTML, HARDWARE } from '@/lib/design';
import {buildSurfaceTree,type SurfaceTree} from './spatialOcclusion';
import {drawerKey,closedFrontDrawerIds} from '@/lib/drawers';
import {cabinetFittingParts} from './CabinetFittingGeometry';
import {fittingEnvelope} from '@/lib/cabinetFittings';

export type Point = [number, number, number];
export function spatialWallPoint(layout:ClosetLayout,wall:ClosetWall,u:number,z:number):Point {
 const b=wallFootprint(wall,layout),v=wall.unitDepth;
 if(wall.placement)return [wall.placement.x+Math.cos(wall.placement.angle)*u-Math.sin(wall.placement.angle)*v,wall.placement.y+Math.sin(wall.placement.angle)*u+Math.cos(wall.placement.angle)*v,z];
 if(['left','corridor-a'].includes(wall.wallId))return [b.x+v,b.y+u,z];
 if(['right','corridor-b'].includes(wall.wallId))return [b.x+b.width-v,b.y+u,z];
 return [b.x+u,b.y+v,z];
}
export function projectSpatialPoint(p:Point,center:Point,angle:number,elevation:number){
 const a=angle*Math.PI/180,e=elevation*Math.PI/180,[x,y,z]=p.map((v,i)=>v-center[i]);
 return {x:x*Math.cos(a)-y*Math.sin(a),y:(x*Math.sin(a)+y*Math.cos(a))*Math.sin(e)-z*Math.cos(e)};
}
export function spatialWallCoordinates(layout:ClosetLayout,wall:ClosetWall,center:Point,angle:number,elevation:number,p:{x:number;y:number}){
 const project=(u:number,z:number)=>projectSpatialPoint(spatialWallPoint(layout,wall,u,z),center,angle,elevation),o=project(0,0),a=project(1,0),b=project(0,1),ax=a.x-o.x,ay=a.y-o.y,bx=b.x-o.x,by=b.y-o.y,det=ax*by-ay*bx;
 if(Math.abs(det)<.05)return null;
 return {x:((p.x-o.x)*by-(p.y-o.y)*bx)/det,y:(ax*(p.y-o.y)-ay*(p.x-o.x))/det};
}
export interface SpatialOptions { instancedResize?:boolean; overlayOnly?:boolean;rigidMove?:{ids:string[];delta:Point}; sectionHeight?:number; separation?:number; compartments?:boolean; elementEditing?:boolean;selectedCompartment?:string;selectedCompartments?:string[];groupEditing?:boolean;groupResizing?:boolean;interactionScale?:number; selectedDescription?:string; collisionCompartments?:string[]; guides?:Array<{wallId:ClosetWall['wallId'];axis:'x'|'y';value:number}>; drawingStyle?: 'material'|'architectural'|'blueprint'; idPrefix?:string; style?: UserPreferences['stylePreference']; angle?: number; labels?: boolean; islandOnly?: boolean; elevation?: number; hiddenWalls?: string[]; woodFinish?: UserPreferences['woodFinish']; hardwareFinish?: string; interactive?: boolean; lighting?: 'daylight'|'warm'|'gallery'; detail?: 'studio'|'draft'; }
export interface SpatialPart { renderId?:string; wallId: ClosetWall['wallId']; kind: string; drawerId?: string; corners: Point[]; indices?:number[][]; sectionFaces?:number[]; assemblyCenter?:Point; }
interface SpatialFace { part: SpatialPart; face: number; key:number; vertices: Point[]; sourceVertices:Point[]; center: Point; normal: Point; metal?:boolean; shade?:number; }
export interface SpatialScene { labelBounds?:Partial<Record<ClosetWall['wallId'],Point[]>>; parts: SpatialPart[]; faces: SpatialFace[]; tree?:SurfaceTree<SpatialFace>; floor: Point[]; contactShadows:Array<{wallId:ClosetWall['wallId'];points:Point[]}>; openings: ReturnType<typeof spatialOpenings>; center: Point; radius: number; horizontalRadius: number; }

/** Prepare immutable model geometry once; camera changes only project and sort faces. */
export function prepareSpatialScene(layout:ClosetLayout,style:UserPreferences['stylePreference']='modern',sectionHeight?:number,separation=0,occlusion=true,previous?:SpatialScene):SpatialScene {
  const single=['reach-in','wardrobe-wall'].includes(layout.closetType);
  const width=single?layout.dimensions.width:layout.roomDimensions?.roomWidth??layout.dimensions.width;
  const depth=single?layout.dimensions.depth:layout.roomDimensions?.roomDepth??layout.dimensions.depth;
  const floor:Point[]=layout.planning?.roomOutline?.map(p=>[p.x,p.y,0])??[[0,0,0],[width,0,0],[width,depth,0],[0,depth,0]];
  const originalParts=separateAssembly(layout,spatialParts(layout,style),separation),parts=sectionHeight!==undefined&&Number.isFinite(sectionHeight)?originalParts.map(p=>sectionPart(p,sectionHeight)).filter((p):p is SpatialPart=>p!==null):originalParts,openings=spatialOpenings(layout);
  const motionBounds:Point[]=[];
  for(const w of layout.walls){const b=wallFootprint(w,layout);for(const z of w.zones){if(!z.front&&!z.fitting)continue;const sweep=fittingEnvelope(z,w.unitDepth,Math.max(20,layout.planning?.storageItems?.find(item=>item.id===z.storageItemId)?.depth??20));if(!sweep.depth)continue;
    for(const u of [sweep.x,sweep.x+sweep.width])for(const v of [sweep.y,sweep.y+sweep.depth])for(const height of [z.y,z.y+z.height])motionBounds.push(w.placement?[w.placement.x+Math.cos(w.placement.angle)*u-Math.sin(w.placement.angle)*v,w.placement.y+Math.sin(w.placement.angle)*u+Math.cos(w.placement.angle)*v,height]:['left','corridor-a'].includes(w.wallId)?[b.x+v,b.y+u,height]:['right','corridor-b'].includes(w.wallId)?[b.x+b.width-v,b.y+u,height]:[b.x+u,b.y+v,height]);
  }}
  // Stream bounds: large hardware scenes should not allocate a second flattened
  // array containing every corner on each pointer or keyboard resize.
  const low:Point=[Infinity,Infinity,Infinity],high:Point=[-Infinity,-Infinity,-Infinity];
  const include=(points:Point[])=>{for(const p of points)for(let i=0;i<3;i++){low[i]=Math.min(low[i],p[i]);high[i]=Math.max(high[i],p[i]);}};
  include(floor);for(const part of originalParts)include(part.corners);for(const opening of openings)include(opening.points);include(motionBounds);
  const center=low.map((v,i)=>(v+high[i])/2) as Point;
  const horizontalRadius=Math.max(1,Math.hypot(high[0]-low[0],high[1]-low[1])/2);
  const radius=Math.hypot(horizontalRadius,(high[2]-low[2])/2);
  const faces:SpatialFace[]=[];
  const indices=[[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7],[4,5,6,7],[3,2,1,0]];
  const reusable=!occlusion&&!previous?.tree?previous:undefined;let previousCursor=0;
  const sameNumbers=(a:number[]|undefined,b:number[]|undefined)=>a===b||!!a&&!!b&&a.length===b.length&&a.every((n,i)=>n===b[i]);
  const samePart=(a:SpatialPart,b:SpatialPart)=>!!a.renderId&&a.renderId===b.renderId&&a.wallId===b.wallId&&a.kind===b.kind&&a.drawerId===b.drawerId&&sameNumbers(a.assemblyCenter,b.assemblyCenter)&&sameNumbers(a.sectionFaces,b.sectionFaces)&&a.corners.length===b.corners.length&&a.corners.every((p,i)=>sameNumbers(p,b.corners[i]))&&(a.indices===b.indices||!!a.indices&&!!b.indices&&a.indices.length===b.indices.length&&a.indices.every((face,i)=>sameNumbers(face,b.indices![i])));
  for(const [partIndex,part] of parts.entries()){
    const old=reusable?.parts[partIndex],first=previousCursor;
    if(old)while(previousCursor<reusable!.faces.length&&reusable!.faces[previousCursor].part===old)previousCursor++;
    if(old&&previousCursor>first&&samePart(part,old)){
      parts[partIndex]=old;
      for(let i=first;i<previousCursor;i++){const face=reusable!.faces[i];faces.push(face.key===faces.length?face:{...face,key:faces.length});}
      continue;
    }
    const metal=part.kind==='rod'||part.kind==='handle'||/rail|arm|wire|runner|spindle|housing|door-handle/.test(part.kind);
    const middle:Point=[0,0,0];for(const p of part.corners){middle[0]+=p[0]/part.corners.length;middle[1]+=p[1]/part.corners.length;middle[2]+=p[2]/part.corners.length;}
    const partIndices=part.indices??indices;for(let face=0;face<partIndices.length;face++){
      const vertices=partIndices[face].map(i=>part.corners[i]),center:Point=[0,0,0];for(const p of vertices){center[0]+=p[0]/vertices.length;center[1]+=p[1]/vertices.length;center[2]+=p[2]/vertices.length;}
      const ax=vertices[1][0]-vertices[0][0],ay=vertices[1][1]-vertices[0][1],az=vertices[1][2]-vertices[0][2],bx=vertices[2][0]-vertices[0][0],by=vertices[2][1]-vertices[0][1],bz=vertices[2][2]-vertices[0][2],cx=ay*bz-az*by,cy=az*bx-ax*bz,cz=ax*by-ay*bx;
      const magnitude=Math.hypot(cx,cy,cz);if(magnitude<1e-9)continue;
      const sign=cx*(center[0]-middle[0])+cy*(center[1]-middle[1])+cz*(center[2]-middle[2])<0?-1:1;
      const normal:Point=[cx/magnitude*sign,cy/magnitude*sign,cz/magnitude*sign],illumination=normal[0]*-.45+normal[1]*.3+normal[2]*.84;
      faces.push({part,face,key:faces.length,vertices,sourceVertices:vertices,center,normal,metal,shade:illumination>.7?4:illumination>.25?2:illumination>0?1:illumination>-.3?3:0});
    }
  }
  const labelBounds:SpatialScene['labelBounds']={};
  for(const wall of layout.walls){const low:Point=[Infinity,Infinity,Infinity],high:Point=[-Infinity,-Infinity,-Infinity];let count=0;for(const part of parts){if(part.wallId!==wall.wallId)continue;for(const point of part.corners){count++;for(let i=0;i<3;i++){low[i]=Math.min(low[i],point[i]);high[i]=Math.max(high[i],point[i]);}}}if(count)labelBounds[wall.wallId]=[...new Set([low[0],high[0]])].flatMap(x=>[...new Set([low[1],high[1]])].flatMap(y=>[...new Set([low[2],high[2]])].map(z=>[x,y,z] as Point)));}
  const contactShadows=layout.walls.flatMap(w=>{
    const spans:Array<[number,number]>=[];
    for(const z of w.zones.filter(z=>!z.frontOnly).sort((a,b)=>a.x-b.x)){const last=spans.at(-1);if(last&&z.x<=last[1]+.001)last[1]=Math.max(last[1],z.x+z.width);else spans.push([z.x,z.x+z.width]);}
    const box=wallFootprint(w,layout),point=(u:number,v:number):Point=>w.placement?[w.placement.x+Math.cos(w.placement.angle)*u-Math.sin(w.placement.angle)*v,w.placement.y+Math.sin(w.placement.angle)*u+Math.cos(w.placement.angle)*v,0]:['left','corridor-a'].includes(w.wallId)?[box.x+v,box.y+u,0]:['right','corridor-b'].includes(w.wallId)?[box.x+box.width-v,box.y+u,0]:[box.x+u,box.y+v,0];
    return spans.map(([a,b])=>({wallId:w.wallId,points:[point(a,0),point(b,0),point(b,w.unitDepth),point(a,w.unitDepth)]}));
  });
  return {labelBounds,parts,faces,tree:occlusion?buildSurfaceTree(faces):undefined,floor,contactShadows,openings,center,radius,horizontalRadius};
}

/** Cabinet-local coordinates: length along wall, depth into room, height above floor. */
export function spatialParts(layout: ClosetLayout, style: UserPreferences['stylePreference'] = 'modern'): SpatialPart[] {
  const parts: SpatialPart[] = [];
  for (const wall of layout.walls) {
    const box = wallFootprint(wall, layout),placement=wall.placement,cos=placement?Math.cos(placement.angle):1,sin=placement?Math.sin(placement.angle):0;
    const point = (u:number,v:number,z:number):Point => {
      if(placement)return [placement.x+cos*u-sin*v,placement.y+sin*u+cos*v,z];
      if (wall.wallId==='left'||wall.wallId==='corridor-a') return [box.x+v,box.y+u,z];
      if (wall.wallId==='right'||wall.wallId==='corridor-b') return [box.x+box.width-v,box.y+u,z];
      return [box.x+u,box.y+v,z];
    };
    let assemblyCenter:Point|undefined,assemblyId='',partSequence=0;
    const add = (kind:string,u:number,v:number,z:number,w:number,d:number,h:number,drawerId?:string) => {
      if(w<=0||d<=0||h<=0)return;
      parts.push({renderId:`${assemblyId}:${partSequence++}`,wallId:wall.wallId,kind,drawerId,assemblyCenter,corners:[point(u,v,z),point(u+w,v,z),point(u+w,v+d,z),point(u,v+d,z),point(u,v,z+h),point(u+w,v,z+h),point(u+w,v+d,z+h),point(u,v+d,z+h)]});
    };
    const depth=wall.unitDepth,t=layout.planning?.fabrication?.panelThickness??.75,island=wall.wallId==='island-unit';
    for(const [zi,zone] of wall.zones.entries()){
      const {x,y,width,height}=zone;assemblyId=`${wall.wallId}:${zone.elementId??zi}`;partSequence=0;assemblyCenter=point(x+width/2,depth/2,y+height/2);
      if(zone.frontOnly){for(const part of cabinetFittingParts(zone,depth))parts.push({...part,renderId:`${assemblyId}:${partSequence++}`,wallId:wall.wallId,assemblyCenter,corners:part.corners.map(p=>point(...p))});continue;}
      add('back',x,0,y,width,t,height);
      add('side',x,0,y,t,depth,height);
      add('side',x+width-t,0,y,t,depth,height);
      add('base',x,0,y,width,depth,t);
      if(!island)add('top',x,0,y+height-t,width,depth,t);
      for(const offset of zone.supports??[])add('support',x+offset,0,y,1,depth,height);
      for(const shelf of zone.shelves??[]){
        const z=y+shelf.height;
        if(z>=y&&z+t<=y+height)add('shelf',x+t,0,z,width-2*t,Math.min(depth,shelf.depth),t);
      }
      for(const [di,drawer] of (zone.drawers??[]).entries()){
        const w=Math.min(width-2*t,drawer.width),u=x+(width-w)/2;
        add('drawer',u,depth-t,drawer.position,w,t,drawer.height,drawerKey(wall.wallId,zi,di,zone.elementId));
        for(const detail of faceDetails(style,w,drawer.height)) add(detail.metal?'handle':'front-detail',u+w*detail.x,depth,drawer.position+drawer.height*detail.y,w*detail.w,detail.metal?.7:.08,drawer.height*detail.h);
      }
      if(zone.fitting?.kind!=='pull-down-rail')for(const rod of zone.rods??[])add('rod',x+t,Math.min(depth-1,rod.depth),rod.height,Math.min(width-2*t,rod.length),.7,.7);
      for(const part of cabinetFittingParts(zone,depth))parts.push({...part,renderId:`${assemblyId}:${partSequence++}`,wallId:wall.wallId,assemblyCenter,corners:part.corners.map(p=>point(...p))});
    }
    // A single continuous counter, within the engine's 36-inch island height.
    if(island&&wall.zones.some(z=>!z.frontOnly)){assemblyId=`${wall.wallId}:countertop`;partSequence=0;add('countertop',0,0,wall.height-1.5,wall.width,depth,1.5);}
  }
  return parts;
}

const finishedGeometry=new WeakMap<SpatialScene,{key:string;body:string;definitions:string}>();

/** Fixed framing keeps the same model scale throughout an orbit and wall filtering. */
export function renderSpatial(layout:ClosetLayout,options:SpatialOptions={},scene:SpatialScene=prepareSpatialScene(layout,options.style,options.sectionHeight,options.separation)):string {
  const safe=(value:number|undefined,fallback:number)=>value!==undefined&&Number.isFinite(value)?value:fallback;
  const degrees=safe(options.angle,-25),height=Math.max(10,Math.min(90,safe(options.elevation,33)));
  const angle=degrees*Math.PI/180,c=Math.cos(angle),s=Math.sin(angle),elevation=height*Math.PI/180,tilt=Math.sin(elevation),rise=Math.cos(elevation);
  const camera:Point=[s*rise,c*rise,tilt];
  const projection=new Map<Point,{x:number;y:number;depth:number}>();
  const project=(p:Point)=>{
    const cached=projection.get(p);if(cached)return cached;
    const x=p[0]-scene.center[0],y=p[1]-scene.center[1],z=p[2]-scene.center[2];
    const result={x:x*c-y*s,y:(x*s+y*c)*tilt-z*rise,depth:(x*s+y*c)*rise+z*tilt};projection.set(p,result);return result;
  };
  const pointText=new Map<Point,string>();
  const lightweight=options.detail==='draft'&&options.drawingStyle!=='architectural'&&options.drawingStyle!=='blueprint';
  const points=(vertices:Point[])=>{
    if(lightweight){let result='';for(const p of vertices){const x=p[0]-scene.center[0],y=p[1]-scene.center[1],z=p[2]-scene.center[2];result+=(result?' ':'')+(x*c-y*s).toFixed(3)+','+((x*s+y*c)*tilt-z*rise).toFixed(3);}return result;}
    return vertices.map(v=>{let text=pointText.get(v);if(text===undefined){const p=project(v);text=`${p.x.toFixed(3)},${p.y.toFixed(3)}`;pointText.set(v,text);}return text;}).join(' ');
  };
  const visible=(wallId:string)=>(!options.islandOnly||wallId==='island-unit')&&!options.hiddenWalls?.includes(wallId);
  const finish=spatialFinish(options.woodFinish,options.lighting);
  const blend=(hex:string,target:string,amount:number)=>'#'+[0,2,4].map(i=>Math.round(parseInt(hex.slice(i+1,i+3),16)*(1-amount)+parseInt(target.slice(i+1,i+3),16)*amount).toString(16).padStart(2,'0')).join('');
  const lighting=options.lighting??'daylight',warm=lighting==='warm',gallery=lighting==='gallery';
  const prefix=(options.idPrefix??`alveo-${options.woodFinish??'light'}-${options.hardwareFinish??'default'}-${options.style??'modern'}-${lighting}`).replace(/[^a-zA-Z0-9_-]/g,'-');
  const hardware=HARDWARE[options.hardwareFinish as keyof typeof HARDWARE]??HARDWARE[CABINET_STYLES[options.style??'modern'].hardware];
  const cacheKey=JSON.stringify([degrees,height,prefix,options.woodFinish,options.hardwareFinish,options.style,lighting,options.hiddenWalls,options.islandOnly,options.drawingStyle,options.detail,options.separation]);
  const cachedEntry=!lightweight&&!options.overlayOnly?finishedGeometry.get(scene):undefined,cached=cachedEntry?.key===cacheKey?cachedEntry:undefined;
  const materials=`<defs>${finish.map((color,i)=>`<linearGradient id="${prefix}-wood-${i}" x1="0" y1="0" x2=".3" y2="1"><stop stop-color="${blend(color,warm?'#ffe4ba':'#ffffff',gallery?.08:.05)}"/><stop offset=".68" stop-color="${color}"/><stop offset="1" stop-color="${blend(color,'#35291f',.1)}"/></linearGradient>`).join('')}<linearGradient id="${prefix}-metal" x1="0" y1="0" x2="0" y2="1"><stop stop-color="${blend(hardware,'#ffffff',.5)}"/><stop offset=".35" stop-color="${hardware}"/><stop offset=".55" stop-color="${blend(hardware,'#ffffff',.3)}"/><stop offset="1" stop-color="${blend(hardware,'#171613',.3)}"/></linearGradient><linearGradient id="${prefix}-floor" x2="0" y2="1"><stop stop-color="${gallery?'#d6cebf':'#e8dfd1'}"/><stop offset="1" stop-color="#f6f0e7"/></linearGradient></defs>`;
  const shadows=cached?'':scene.contactShadows.filter(w=>visible(w.wallId)).map(w=>{
    return `<polygon data-contact-shadow="${w.wallId}" points="${points(w.points)}" fill="#30251b" fill-opacity=".14" stroke="#30251b" stroke-opacity=".04" stroke-width="3" stroke-linejoin="round"/>`;
  }).join('');
  const technical=options.drawingStyle==='architectural'||options.drawingStyle==='blueprint',ink=options.drawingStyle==='blueprint'?'#173d77':'#252525';
  const timberEdge=blend(finish[1],'#32291f',.35);
  const faces:Array<{depth:number;svg:string}>=[],surfaceDefinitions=new Map<number,string>(),clips:string[]=[];
  const draftGeometry=lightweight&&!options.overlayOnly?renderDraft(scene,camera,c,s,tilt,rise,finish,hardware,options.hiddenWalls,options.islandOnly,spatialGlassFinish(options.lighting)):'';
  for(const face of lightweight||options.overlayOnly||cached?[]:orderedSceneFaces(scene,camera)){
    const {part,vertices,normal}=face;if(!visible(part.wallId))continue;
    // Outward normals also handle reflected left/right wall coordinate systems.
    if(normal[0]*camera[0]+normal[1]*camera[1]+normal[2]*camera[2]<=1e-8)continue;
    const metal=face.metal??(part.kind==='rod'||part.kind==='handle'||/rail|arm|wire|runner|spindle|housing|door-handle/.test(part.kind));
    const illumination=normal[0]*-.45+normal[1]*.3+normal[2]*.84;
    const shade=face.shade??(illumination>.7?4:illumination>.25?2:illumination>0?1:illumination>-.3?3:0);
    const section=part.sectionFaces?.includes(face.face);
    const fill=section?(technical?'#34302b':'#775b3e'):technical?'#ffffff':part.kind==='mirror-panel'?'#bbd0da':part.kind==='glass-panel'?spatialGlassFinish(options.lighting):metal?`url(#${prefix}-metal)`:`url(#${prefix}-wood-${shade})`;
    const control=part.kind==='handle'?' style="pointer-events:none"':'';
    // Thin grain lines remain inside each face; no filters, textures or external assets.
    let grain='';
    if(face.sourceVertices.length===4&&!section&&!technical&&!surfaceDefinitions.has(face.key)&&!metal&&!part.kind.endsWith('-panel')&&options.woodFinish!=='white'&&options.detail!=='draft'){
      const vertical=['side','support','back','drawer','front-detail'].includes(part.kind);
      const source=face.sourceVertices;
      const [a,b,c,d]=vertical?source:[source[0],source[3],source[2],source[1]];
      const span=Math.hypot(...b.map((v,i)=>v-a[i]));
      if(span>3)for(const t of [.19,.43,.76]){
        const line=[a.map((v,i)=>v+(b[i]-v)*t) as Point,d.map((v,i)=>v+(c[i]-v)*t) as Point];
        grain+=`M ${points(line).replace(' ',' L ')}`;
      }
    }
    if(grain)grain=`<path data-material-grain="true" d="${grain}" fill="none" stroke="#60492f" stroke-opacity=".09" stroke-width=".12" pointer-events="none"/>`;
    // Paint and stroke the original surface once, then clip each ordered fragment.
    // This prevents artificial seams and restarted grain at BSP partition planes.
    // Ink styles use one uniform outline weight: a hierarchy between metal and
    // panel edges makes a technical drawing read as a shaded illustration.
    const surface=surfaceDefinitions.get(face.key)??`<polygon points="${points(face.sourceVertices)}" fill="${fill}"${part.kind==='glass-panel'?' fill-opacity=".22"':''} stroke="${technical?ink:metal?hardware:timberEdge}" stroke-width="${technical?.25:.12}" stroke-linejoin="round"/>${grain}`;
    const attributes=`${control} data-surface-key="${face.key}" data-spatial-wall="${part.wallId}" data-part="${part.kind}" data-light-level="${shade}"${section?' data-section-cap="true"':''}`;
    // Unsplit faces are painted once: avoid a <use> shadow tree for each one.
    // Split surfaces still share the complete material and clip ordered fragments.
    let svg:string;
    if(vertices===face.sourceVertices)svg=`<g${attributes}>${surface}</g>`;
    else{
      surfaceDefinitions.set(face.key,surface);
      const clip=`${prefix}-c${clips.length}`;clips.push(`<clipPath id="${clip}"><polygon points="${points(vertices)}"/></clipPath>`);
      svg=`<use href="#${prefix}-f${face.key}" clip-path="url(#${clip})"${attributes}/>`;
    }
    faces.push({depth:project(face.center).depth,svg});
  }
  for(const opening of cached?[]:scene.openings){
    const style=opening.kind==='window'?'fill="#bed8df" fill-opacity=".4" stroke="#62828b"':'fill="none" stroke="#947d60"';
    faces.push({depth:opening.points.reduce((n,p)=>n+project(p).depth,0)/opening.points.length,svg:`<polyline data-opening="${opening.kind}" points="${points(opening.points)}" ${style} stroke-width=".6"><title>${escapeHTML(opening.label)}</title></polyline>`});
  }
  const font=Math.max(2.5,scene.horizontalRadius/40);
  const labels=options.labels===false?'':layout.walls.filter(w=>w.zones.length&&visible(w.wallId)).map(w=>{
    const b=wallFootprint(w,layout),x=w.placement?w.placement.x+Math.cos(w.placement.angle)*w.width/2-Math.sin(w.placement.angle)*w.unitDepth/2:b.x+b.width/2,y=w.placement?w.placement.y+Math.sin(w.placement.angle)*w.width/2+Math.cos(w.placement.angle)*w.unitDepth/2:b.y+b.depth/2;
    const p=project([x,y,Math.min(w.height+Math.max(0,Math.min(12,safe(options.separation,0))),safe(options.sectionHeight,Infinity))+4]);
    const top=scene.labelBounds?.[w.wallId]?.reduce((y,point)=>Math.min(y,project(point).y),p.y)??p.y;
    return `<text x="${p.x}" y="${Math.min(p.y,top-font)}" text-anchor="middle" font-size="${font}" fill="#44392c" stroke="#faf8f5" stroke-width="1" paint-order="stroke">${escapeHTML(w.label)}${w.wallId==='island-unit'?` · ${w.height} in high`:''}</text>`;
  }).join('');
  const x=scene.horizontalRadius*1.08,y=scene.radius*1.12;
  // One target per unsplit drawer face: BSP fragments never create duplicate tab stops.
  const blockedDrawers=closedFrontDrawerIds(layout);
  const controls=options.interactive&&options.sectionHeight===undefined&&!options.separation?scene.faces.filter(f=>f.part.drawerId&&!blockedDrawers.has(f.part.drawerId)&&f.face===2&&visible(f.part.wallId)&&f.normal.reduce((n,v,i)=>n+v*camera[i],0)>1e-8).map(f=>`<polygon role="button" tabindex="0" data-spatial-drawer="${f.part.drawerId}" aria-label="Design compartments for ${f.part.drawerId}" points="${points(f.vertices)}" fill="transparent" stroke="transparent" style="cursor:pointer"/>`).join(''):'';
  const dropWalls=options.elementEditing?layout.walls.filter(w=>visible(w.wallId)).map(w=>`<polygon data-spatial-drop-wall="${w.wallId}" points="${points([spatialWallPoint(layout,w,0,0),spatialWallPoint(layout,w,w.width,0),spatialWallPoint(layout,w,w.width,w.height),spatialWallPoint(layout,w,0,w.height)])}" fill="#a0825b" fill-opacity=".025" stroke="#a0825b" stroke-dasharray="1 1" stroke-width=".2"/>`).join(''):'';
  const resizeHandles=options.elementEditing&&!options.groupEditing?layout.walls.filter(w=>visible(w.wallId)).flatMap(w=>w.zones.map((z,i)=>{if(options.selectedCompartment!==`${w.wallId}:${i}`)return '';const p=project(spatialWallPoint(layout,w,z.x+z.width,z.y+z.height));return `<g data-spatial-resize="${w.wallId}:${i}" ${options.selectedDescription?`aria-describedby="${prefix}-selected-geometry"`:""} role="button" tabindex="0" aria-label="Resize ${escapeHTML(z.userLabel||z.type)} on ${escapeHTML(w.label)}" style="cursor:nwse-resize;touch-action:none"><circle data-resize-hit-area="true" cx="${p.x}" cy="${p.y}" r="1.3" fill="transparent" stroke="transparent" stroke-width="24" vector-effect="non-scaling-stroke" pointer-events="all"/><circle cx="${p.x}" cy="${p.y}" r="1.3" fill="#a58149" stroke="#fff" stroke-width=".3" pointer-events="none"/></g>`;})).join(''):'';
  const alignmentGuides=(options.guides??[]).map(guide=>{const wall=layout.walls.find(w=>w.wallId===guide.wallId);if(!wall||!visible(wall.wallId)||!Number.isFinite(guide.value))return '';const vertices=guide.axis==='x'?[spatialWallPoint(layout,wall,guide.value,0),spatialWallPoint(layout,wall,guide.value,wall.height)]:[spatialWallPoint(layout,wall,0,guide.value),spatialWallPoint(layout,wall,wall.width,guide.value)];return `<polyline data-alignment-guide="${guide.axis}" points="${points(vertices)}" stroke="#087f8c" stroke-width=".55" stroke-dasharray="2 1" fill="none" pointer-events="none"/>`;}).join('');
  const compartments=options.compartments?layout.walls.filter(w=>visible(w.wallId)).flatMap(w=>{
    const box=wallFootprint(w,layout),point=(u:number,z:number):Point=>w.placement?[w.placement.x+Math.cos(w.placement.angle)*u-Math.sin(w.placement.angle)*w.unitDepth,w.placement.y+Math.sin(w.placement.angle)*u+Math.cos(w.placement.angle)*w.unitDepth,z]:['left','corridor-a'].includes(w.wallId)?[box.x+w.unitDepth,box.y+u,z]:['right','corridor-b'].includes(w.wallId)?[box.x+box.width-w.unitDepth,box.y+u,z]:[box.x+u,box.y+w.unitDepth,z];
    const normal:Point=w.placement?[-Math.sin(w.placement.angle),Math.cos(w.placement.angle),0]:['left','corridor-a'].includes(w.wallId)?[1,0,0]:['right','corridor-b'].includes(w.wallId)?[-1,0,0]:[0,1,0];
    if(normal.reduce((n,v,i)=>n+v*camera[i],0)<=1e-8)return [];
    return w.zones.map((z,i)=>({depth:project(point(z.x+z.width/2,z.y+z.height/2)).depth,svg:z.frontOnly&&!options.elementEditing?'':`<polygon role="button" tabindex="0" data-spatial-compartment="${w.wallId}:${i}" ${options.selectedDescription&&options.selectedCompartment===`${w.wallId}:${i}`?`aria-describedby="${prefix}-selected-geometry"`:""} data-element-layer="${z.frontOnly?'front':'interior'}" aria-label="Move ${escapeHTML(z.userLabel||z.contentLabel||z.type)} on ${escapeHTML(w.label)}" points="${points([point(z.x,z.y),point(z.x+z.width,z.y),point(z.x+z.width,z.y+z.height),point(z.x,z.y+z.height)])}" fill="#b7976f" fill-opacity="${options.selectedCompartments?.includes(`${w.wallId}:${i}`)?.25:options.selectedCompartment===`${w.wallId}:${i}`?.22:.06}" aria-pressed="${options.selectedCompartments?.includes(`${w.wallId}:${i}`)||options.selectedCompartment===`${w.wallId}:${i}`?'true':'false'}" data-group-selected="${options.selectedCompartments?.includes(`${w.wallId}:${i}`)?'true':'false'}" data-collision="${options.collisionCompartments?.includes(`${w.wallId}:${i}`)?'true':'false'}" stroke="${options.collisionCompartments?.includes(`${w.wallId}:${i}`)?'#b42318':'#79552d'}" stroke-opacity=".7" stroke-width="${options.selectedCompartments?.includes(`${w.wallId}:${i}`)?1:options.selectedCompartment===`${w.wallId}:${i}`?.85:.3}" style="cursor:grab;touch-action:none"/>`}));
  }).sort((a,b)=>a.depth-b.depth).map(v=>v.svg).join(''):'';
  const interactionScale=Number.isFinite(options.interactionScale)&&options.interactionScale!>0?options.interactionScale!:1;
  const groupOutline=options.groupEditing?layout.walls.filter(w=>visible(w.wallId)).map(w=>{const normal:Point=w.placement?[-Math.sin(w.placement.angle),Math.cos(w.placement.angle),0]:['left','corridor-a'].includes(w.wallId)?[1,0,0]:['right','corridor-b'].includes(w.wallId)?[-1,0,0]:[0,1,0];if(normal.reduce((n,v,i)=>n+v*camera[i],0)<=1e-8)return '';const zones=w.zones.filter((z,i)=>options.selectedCompartments?.includes(`${w.wallId}:${i}`));if(zones.length<2)return '';const x=Math.min(...zones.map(z=>z.x)),y=Math.min(...zones.map(z=>z.y)),right=Math.max(...zones.map(z=>z.x+z.width)),top=Math.max(...zones.map(z=>z.y+z.height)),point=(x:number,y:number)=>spatialWallPoint(layout,w,x,y),handle=project(point(right,top)),index=w.zones.indexOf(zones[0]);return `<polygon data-spatial-group-outline="${w.wallId}" points="${points([point(x,y),point(right,y),point(right,top),point(x,top)])}" fill="none" stroke="#79552d" stroke-width="${1.5/interactionScale}" stroke-dasharray="${5/interactionScale} ${3/interactionScale}" vector-effect="non-scaling-stroke" pointer-events="none"><title>${zones.length} selected compartments · ${right-x} by ${top-y} inches</title></polygon>${options.groupResizing?`<g data-spatial-resize="${w.wallId}:${index}" data-spatial-group-resize="true" role="button" tabindex="0" aria-label="Resize selected group on ${escapeHTML(w.label)}" style="cursor:nwse-resize;touch-action:none"><circle cx="${handle.x}" cy="${handle.y}" r="${1.5/interactionScale}" fill="transparent" stroke="transparent" stroke-width="${44/interactionScale}" vector-effect="non-scaling-stroke" pointer-events="all"/><circle cx="${handle.x}" cy="${handle.y}" r="${1.5/interactionScale}" fill="#79552d" stroke="#fff8ea" stroke-width="${2/interactionScale}" vector-effect="non-scaling-stroke" pointer-events="none"/></g>`:''}`;}).join(''):'';
  const geometryDefinitions=cached?.definitions??([...surfaceDefinitions].map(([key,surface])=>`<g id="${prefix}-f${key}">${surface}</g>`).join('')+clips.join(''));
  const geometryBody=cached?.body??`${options.overlayOnly?'':`<polygon points="${points(scene.floor)}" fill="${technical?'#faf9f6':`url(#${prefix}-floor)`}" stroke="${technical?ink:'#c7b9a5'}" stroke-width="${technical?.25:.4}"/>`}${technical||options.separation||options.overlayOnly?'':shadows}${draftGeometry}${faces.map(f=>f.svg).join('')}`;
  if(!cached&&!lightweight&&!options.overlayOnly)finishedGeometry.set(scene,{key:cacheKey,body:geometryBody,definitions:geometryDefinitions});
  return `<svg xmlns="http://www.w3.org/2000/svg" role="${options.interactive||options.compartments?'group':'img'}" aria-label="3D closet spatial view" viewBox="${-x} ${-y} ${x*2} ${y*2}" preserveAspectRatio="xMidYMid meet" data-drawing-style="${options.drawingStyle??'material'}" data-render-detail="${options.detail??'studio'}" style="width:100%;height:100%;display:block;font-family:Arial,sans-serif"><title>3D closet spatial view</title><metadata>${escapeHTML(JSON.stringify({projection:'orthographic',separation:Number.isFinite(options.separation)?Math.max(0,Math.min(12,options.separation!)):0,sectionHeight:Number.isFinite(options.sectionHeight)?options.sectionHeight:undefined,drawingStyle:options.drawingStyle??'material',coordinateUnits:'inches',angle:degrees,elevation:height,woodFinish:options.woodFinish??'light',lighting,hiddenWalls:options.hiddenWalls??[],islandOnly:!!options.islandOnly,scale:'proportional; not a physical print scale'}))}</metadata><desc>Dimension-based orthographic view of generated cabinetry with illustrative directional lighting and wood grain. Open room boundaries; configured door swings and windows are shown. Obstacles are shown in the floor plan. Island included only when generated by the layout.</desc>${options.selectedDescription?`<desc id="${prefix}-selected-geometry">${escapeHTML(options.selectedDescription)}</desc>`:""}${materials}<defs>${geometryDefinitions}</defs>${!lightweight&&!options.overlayOnly?'<g data-studio-model="true">':''}${geometryBody}${!lightweight&&!options.overlayOnly?'</g><!--studio-model-end-->':''}<g data-spatial-overlay="true">${controls}${dropWalls}${compartments}${groupOutline}${resizeHandles}${alignmentGuides}</g>${labels}</svg>`;
}

/** Room opening coordinates share the floor plan's clockwise door origins. */
export function spatialOpenings(layout:ClosetLayout):Array<{kind:string;label:string;points:Point[]}> {
  const width=layout.roomDimensions?.roomWidth??layout.dimensions.width,depth=layout.roomDimensions?.roomDepth??layout.dimensions.depth;
  const result:Array<{kind:string;label:string;points:Point[]}>=[];
  for(const door of configuredDoors(layout.planning)){
    const point=(along:number,inward:number):Point=>door.wall==='front'?[along,depth-inward,0]:door.wall==='back'?[width-along,inward,0]:door.wall==='left'?[inward,along,0]:[width-inward,depth-along,0];
    const hinge=door.offset+(door.hinge==='right'?door.width:0),sign=door.hinge==='right'?-1:1,swing=door.swing==='in'?1:-1;
    const arc=Array.from({length:25},(_,i)=>{const a=i*Math.PI/48;return point(hinge+sign*door.width*Math.cos(a),swing*door.width*Math.sin(a));});
    result.push({kind:'door',label:`${door.label}: ${door.wall} door: ${door.width} in, ${door.hinge} hinge, swings ${door.swing}`,points:[point(hinge,0),...arc,point(hinge,0)]});
  }
  for(const w of layout.planning?.windows??[]){
    const wall=layout.walls.find(v=>v.wallId===w.wall);if(!wall)continue;
    const box=wallFootprint(wall,layout),left=['left','corridor-a'].includes(w.wall),right=['right','corridor-b'].includes(w.wall);
    const plane=wall.surveyPlacement??wall.placement;
    const point=(u:number,z:number):Point=>plane?[plane!.x+Math.cos(plane!.angle)*u,plane!.y+Math.sin(plane!.angle)*u,z]:left?[0,box.y+u,z]:right?[width,box.y+u,z]:[box.x+u,0,z];
    result.push({kind:'window',label:`${w.label||'Window'}: sill ${w.sill} in, height ${w.height} in`,points:[point(w.offset,w.sill),point(w.offset+w.width,w.sill),point(w.offset+w.width,w.sill+w.height),point(w.offset,w.sill+w.height),point(w.offset,w.sill)]});
  }
  for(const wall of layout.walls){
    const profile=layout.planning?.walls?.[wall.wallId]?.ceilingProfile;if(!profile?.length)continue;
    const box=wallFootprint(wall,layout),left=['left','corridor-a'].includes(wall.wallId),right=['right','corridor-b'].includes(wall.wallId);
    const plane=wall.surveyPlacement??wall.placement;
    result.push({kind:'ceiling',label:`${wall.label} measured ceiling profile`,points:profile.map(point=>plane?[plane!.x+Math.cos(plane!.angle)*point.offset,plane!.y+Math.sin(plane!.angle)*point.offset,point.height]:left?[0,box.y+point.offset,point.height]:right?[width,box.y+point.offset,point.height]:[box.x+point.offset,0,point.height])});
  }
  return result;
}
