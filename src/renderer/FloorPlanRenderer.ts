import {roomEdgeSchedule,roomBoundaryMetrics} from './roomEdgeSchedule';
import {wrapDrawingText} from './drawingText';
import {spatialFinish} from './spatialMaterials';
import {fittingPlanPolygon,fittingPlanSilhouettes} from './fittingPlan';
import {configuredDoors} from '@/lib/doorSettings';
import {drawerSweeps} from '@/lib/accessPlanning';
import {cabinetFittingSweeps} from '@/lib/cabinetFittingReport';
import {cabinetFittingParts} from './CabinetFittingGeometry';
import type { ClosetLayout } from '@/types/closet';
import { escapeHTML as esc, formatInches, isWalkIn } from '@/lib/design';
import { wallFootprint, storageObstacleConflicts, storageFootprints } from '@/lib/planning';
import { doorAssessment, doorTransform, roomSize } from '@/lib/roomGeometry';

interface FloorPlanOptions { woodFinish?:'light'|'medium'|'dark'|'white';lighting?:'daylight'|'warm'|'gallery'; selectedElement?:{wallId:string;id:string};selectedElements?:Array<{wallId:string;id:string}>;roomWidth:number;roomDepth:number;unitDepth:number;interactive?:boolean;presentation?:'luxury'|'technical'|'blueprint';idPrefix?:string; }
let drawingSequence=0;
/** Draw only generated storage. All coordinates are inches until the SVG transform. */
export function renderFloorPlan(layout:ClosetLayout,opts:FloorPlanOptions):string{
  const rw=layout.roomDimensions?.roomWidth??opts.roomWidth,rd=layout.roomDimensions?.roomDepth??opts.roomDepth;
  const style=opts.presentation??'luxury',prefix=(opts.idPrefix??`architectural-plan-${++drawingSequence}`).replace(/[^a-zA-Z0-9_-]/g,'-'),luxury=style==='luxury',ink=style==='blueprint'?'#21466c':'#3c352c';
  const timber=spatialFinish(opts.woodFinish,opts.lighting);
  const fittingMotion={sweeps:cabinetFittingSweeps(layout)},externalReach=Math.max(0,...fittingMotion.sweeps.flatMap(s=>[-s.x,-s.y,s.x+s.width-rw,s.y+s.depth-rd]));
  const planning=layout.planning??{},scale=3,margin=Math.max(76,externalReach>0?(externalReach+12)*3:0,configuredDoors(planning).length>1?(configuredDoors(planning).length*5+12)*3:40,...configuredDoors(layout.planning).filter(door=>door.swing==='out').map(door=>(door.width+12)*3));
  const horizontalMargin=Math.max(margin,(640-rw*scale)/2);
  const pieces:string[]=[];
  const defs=`<defs><pattern id="${prefix}-stone" width="24" height="24" patternUnits="userSpaceOnUse"><rect width="24" height="24" fill="${luxury?'#f1ece2':'#fff'}"/><path d="M 24 0 H 0 V 24" fill="none" stroke="${luxury?'#d6cbbb':'#e3e6e9'}" stroke-width=".16"/></pattern><pattern id="${prefix}-timber" width="6" height="24" patternUnits="userSpaceOnUse"><rect width="6" height="24" fill="${luxury?timber[2]:'#f3f4f4'}"/><path d="M 1 0 V 24 M 3 0 Q 4 12 3 24" fill="none" stroke="${luxury?timber[0]:'#b8bdc0'}" stroke-opacity=".3" stroke-width=".15"/></pattern><pattern id="${prefix}-poche" width="2" height="2" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="2" height="2" fill="#d4cec3"/><path d="M 0 0 V 2" stroke="#827b70" stroke-width=".35"/></pattern></defs>`;
  const boundary=planning.roomOutline?`M ${planning.roomOutline.map(p=>`${p.x} ${p.y}`).join(' L ')} Z`:`M 0 0 H ${rw} V ${rd} H 0 Z`;
  pieces.push(`<path data-architectural-floor="true" d="${boundary}" fill="url(#${prefix}-stone)" stroke="url(#${prefix}-poche)" stroke-width="4"/><path d="${boundary}" fill="none" stroke="${ink}" stroke-width=".5"/>`);
  for(const sweep of fittingMotion.sweeps)pieces.push(`<polygon data-fitting-sweep="${esc(sweep.id)}" points="${(sweep.polygon??[{x:sweep.x,y:sweep.y},{x:sweep.x+sweep.width,y:sweep.y},{x:sweep.x+sweep.width,y:sweep.y+sweep.depth},{x:sweep.x,y:sweep.y+sweep.depth}]).map(p=>`${p.x},${p.y}`).join(' ')}" fill="#9173440d" stroke="#856b48" stroke-width=".35" stroke-dasharray="3 1 .5 1"><title>${esc(sweep.label)} full movement envelope</title></polygon>`);
  if(planning.roomOutline)pieces.push(`<path data-room-outline="true" d="M ${planning.roomOutline.map(point=>`${point.x} ${point.y}`).join(' L ')} Z" fill="none" stroke="${ink}" stroke-width=".5"/><title>Measured room boundary; aisle labels describe the bounding room only.</title>`);
  const seenSweeps=new Set<string>();for(const sweep of (layout.planning?.access?drawerSweeps(layout):[])){const key=[sweep.x,sweep.y,sweep.width,sweep.depth].join(',');if(seenSweeps.has(key))continue;seenSweeps.add(key);pieces.push(sweep.polygon?`<polygon data-drawer-sweep="true" points="${sweep.polygon.map(p=>`${p.x},${p.y}`).join(' ')}" fill="#2563eb10" stroke="#2563eb" stroke-width=".4" stroke-dasharray="3 1"><title>${esc(sweep.label)} opening and service space</title></polygon>`:`<rect data-drawer-sweep="true" x="${sweep.x}" y="${sweep.y}" width="${sweep.width}" height="${sweep.depth}" fill="#2563eb10" stroke="#2563eb" stroke-width=".4" stroke-dasharray="3 1"><title>${esc(sweep.label)} opening and service space</title></rect>`);}

  const objectAttrs=(kind:'obstacle'|'window'|'door',id:string,label:string)=>opts.interactive?` data-room-object="true" role="button" tabindex="0" data-${kind}-id="${esc(id)}" aria-label="${esc(label)}"`:'';
  const hit=(x:number,y:number,width:number,depth:number)=>opts.interactive?`<rect x="${x-Math.max(0,8-width)/2}" y="${y-Math.max(0,8-depth)/2}" width="${Math.max(8,width)}" height="${Math.max(8,depth)}" fill="transparent" pointer-events="all"/>`:'';
  const text=(x:number,y:number,s:string,color='#5c493b')=>`<text x="${x}" y="${y}" font-size="3.5" text-anchor="middle" fill="${color}">${esc(s)}</text>`;
  const surveyEdges=roomEdgeSchedule(planning.roomOutline),boundaryMetrics=roomBoundaryMetrics(planning.roomOutline),number=(n:number)=>String(Number(n.toFixed(3)));
  for(const edge of surveyEdges)if(edge.label)pieces.push(`<text data-room-edge-reference="${edge.id}" x="${edge.label.x}" y="${edge.label.y}" text-anchor="middle" font-size="3" fill="${ink}"><title>${edge.id}: ${number(edge.length)} inches</title>${edge.id}</text>`);
  const footprints=layout.walls.filter(w=>w.zones.length).map(w=>({wall:w,box:wallFootprint(w,layout)}));
  const actual=storageFootprints(layout);
  const fittingDetails:string[]=[];
  for(const w of layout.walls){const b=wallFootprint(w,layout);for(const z of w.zones.filter(z=>z.front)){
    for(const part of cabinetFittingParts({...z,fitting:undefined},w.unitDepth).filter(p=>p.kind!=='door-handle')){
      const polygon=fittingPlanPolygon(part.corners,w,b);
      fittingDetails.push(`<polygon data-cabinet-front-plan="${esc(z.elementId??w.wallId)}" points="${polygon.map(p=>`${p.x},${p.y}`).join(' ')}" fill="${z.front?.finish==='solid'?(luxury?timber[1]:'#f3f4f4'):'#b9d1db'}" stroke="#5f5142" stroke-width=".3" pointer-events="none"><title>${esc(z.userLabel||w.label)} ${esc(z.front!.kind)} front at ${z.front!.opening}% opening</title></polygon>`);
    }
  }}
  for(const {wall,box} of footprints){
    const attrs=opts.interactive?` role="button" tabindex="0" data-wall-id="${wall.wallId}" aria-label="Show ${esc(wall.label)} elevation"`:'';
    pieces.push(`<g${attrs}><title>${esc(wall.label)}</title>`);
    for(const b of actual.filter(b=>b.wallId===wall.wallId))pieces.push(b.polygon?`<polygon points="${b.polygon.map(p=>`${p.x},${p.y}`).join(' ')}" fill="url(#${prefix}-timber)" stroke="${ink}" stroke-width=".65"/>`:`<rect x="${b.x}" y="${b.y}" width="${b.width}" height="${b.depth}" fill="url(#${prefix}-timber)" stroke="${ink}" stroke-width=".65"/>`);
    const selections=opts.selectedElements??(opts.selectedElement?[opts.selectedElement]:[]);for(const selected of wall.zones.filter(z=>selections.some(s=>s.wallId===wall.wallId&&s.id===z.elementId))){
    if(selected&&[selected.x,selected.y,selected.width,selected.height,wall.unitDepth].every(Number.isFinite)&&selected.width>0&&selected.height>0&&wall.unitDepth>0){
      const polygon=[[selected.x,0],[selected.x+selected.width,0],[selected.x+selected.width,wall.unitDepth],[selected.x,wall.unitDepth]].map(([u,v])=>wall.placement?{x:wall.placement.x+Math.cos(wall.placement.angle)*u-Math.sin(wall.placement.angle)*v,y:wall.placement.y+Math.sin(wall.placement.angle)*u+Math.cos(wall.placement.angle)*v}:['left','corridor-a'].includes(wall.wallId)?{x:box.x+v,y:box.y+u}:['right','corridor-b'].includes(wall.wallId)?{x:box.x+box.width-v,y:box.y+u}:{x:box.x+u,y:box.y+v});
      pieces.push(`<polygon data-selected-element-plan="${esc(selected.elementId??'')}" points="${polygon.map(p=>`${p.x},${p.y}`).join(' ')}" fill="#c99e5133" stroke="#79552d" stroke-width=".85" stroke-dasharray="2 1" pointer-events="none"><title>${esc(selected.userLabel||selected.type)} compartment envelope projection · ${selected.width} in wide · ${selected.height} in high · ${selected.y} in above floor · ${wall.unitDepth} in wall depth</title></polygon>`);
    }
    }
    const selectedZones=wall.zones.filter(z=>selections.some(s=>s.wallId===wall.wallId&&s.id===z.elementId)&&[z.x,z.width,z.y,z.height].every(Number.isFinite)&&z.width>0&&z.height>0);
    if(selectedZones.length>1){
      const start=Math.min(...selectedZones.map(z=>z.x)),end=Math.max(...selectedZones.map(z=>z.x+z.width)),v=wall.unitDepth+5;
      const toPlan=(u:number,v:number)=>wall.placement?{x:wall.placement.x+Math.cos(wall.placement.angle)*u-Math.sin(wall.placement.angle)*v,y:wall.placement.y+Math.sin(wall.placement.angle)*u+Math.cos(wall.placement.angle)*v}:['left','corridor-a'].includes(wall.wallId)?{x:box.x+v,y:box.y+u}:['right','corridor-b'].includes(wall.wallId)?{x:box.x+box.width-v,y:box.y+u}:{x:box.x+u,y:box.y+v};
      const a=toPlan(start,v),b=toPlan(end,v),mid=toPlan((start+end)/2,v),ticks=[toPlan(start,v-1.5),toPlan(start,v+1.5),toPlan(end,v-1.5),toPlan(end,v+1.5)],angle=Math.atan2(b.y-a.y,b.x-a.x)*180/Math.PI,readable=angle>90?angle-180:angle< -90?angle+180:angle;
      pieces.push(`<g data-selected-group-dimension="${esc(wall.wallId)}" pointer-events="none"><title>Selected group on ${esc(wall.label)}: ${formatInches(end-start)} span; ${selectedZones.length} compartments. Projection includes elevated storage.</title><path d="M ${a.x} ${a.y} L ${b.x} ${b.y} M ${ticks[0].x} ${ticks[0].y} L ${ticks[1].x} ${ticks[1].y} M ${ticks[2].x} ${ticks[2].y} L ${ticks[3].x} ${ticks[3].y}" fill="none" stroke="#79552d" stroke-width=".35"/><text transform="translate(${mid.x} ${mid.y}) rotate(${readable})" y="-2" text-anchor="middle" font-size="3.2" fill="#604623" stroke="#faf8f5" stroke-width="1.1" paint-order="stroke" font-family="Georgia,serif">${esc(formatInches(end-start))} · ${selectedZones.length} selected</text></g>`);
    }
    pieces.push('</g>');
  }
  for(const wall of layout.walls){const box=wallFootprint(wall,layout);for(const zone of wall.zones.filter(z=>z.fitting)){
   fittingDetails.push(`<g data-hardware-plan="${esc(zone.elementId??wall.wallId)}" pointer-events="none"><title>${esc(zone.userLabel||zone.fitting!.kind)} · actual hardware position ${zone.fitting!.position}% · plan projection</title>`);
   for(const part of fittingPlanSilhouettes(cabinetFittingParts({...zone,front:undefined},wall.unitDepth),wall,box)){const polygon=part.polygon;fittingDetails.push(`<polygon data-hardware-part-plan="${esc(part.kind)}" data-projected-solids="${part.count}" points="${polygon.map(p=>`${p.x},${p.y}`).join(' ')}" fill="${part.kind==='mirror-panel'?'#c2d4dc':luxury?'#d5c4a6':'#f5f5f3'}" fill-opacity=".65" stroke="${ink}" stroke-width=".22"><title>${esc(part.kind)} · ${part.count} solid${part.count===1?'':'s'} projected</title></polygon>`);}
   fittingDetails.push('</g>');
  }}
  pieces.push(...fittingDetails);
  const depth=(...ids:string[])=>Math.max(0,...footprints.filter(f=>ids.includes(f.wall.wallId)).map(f=>f.wall.unitDepth));
  const left=depth('left','corridor-a'),right=depth('right','corridor-b'),back=depth('back');
  const aisleWidth=rw-left-right,aisleDepth=rd-back;
  const target=planning.clearanceTarget??36,inadequate=aisleWidth<target||aisleDepth<target;
  if(inadequate&&!planning.wallSegments?.length)pieces.push(`<rect x="${Math.min(rw,left)}" y="${Math.min(rd,back)}" width="${Math.max(0,aisleWidth)}" height="${Math.max(0,aisleDepth)}" fill="#ef444433" stroke="#a11" stroke-width=".5"/>`);
  const island=footprints.find(f=>f.wall.wallId==='island-unit');
  if(island){
    const b=island.box,leftGap=b.x-left,rightGap=rw-right-b.x-b.width,backGap=b.y-back,frontGap=rd-b.y-b.depth;
    const aisle=(x:number,y:number,label:string,value:number)=>text(x,y,`${label}: ${formatInches(Math.max(0,value))}`,value<target?'#991b1b':'#5c493b');
    pieces.push(`<rect x="${b.x}" y="${b.y}" width="${b.width}" height="${b.depth}" fill="none" stroke="#59412a" stroke-width="1"/><title>Freestanding island countertop</title>`,
      aisle(b.x+b.width/2,b.y-4,'Behind island',backGap),aisle(b.x+b.width/2,b.y+b.depth+6,'In front',frontGap),
      aisle(left+leftGap/2,b.y+b.depth/2-3,'Left',leftGap),aisle(b.x+b.width+rightGap/2,b.y+b.depth/2+4,'Right',rightGap));
  }
  else if(!planning.wallSegments?.length)pieces.push(text(rw/2,back+Math.max(0,aisleDepth)/2,aisleWidth<=0?'STORAGE OVERLAP — no clear aisle':`${planning.roomOutline?'Bounding-room aisle':'Aisle'} ${formatInches(Math.max(0,Math.min(aisleWidth,aisleDepth)))} clear`,inadequate?'#991b1b':'#5c493b'));
  if(layout.closetType==='island'&&!island)pieces.push(text(rw/2,back+8,'Island omitted: insufficient clearance'));
  for(const o of planning.obstacles??[]){pieces.push(`<g${objectAttrs('obstacle',o.id,`Edit obstacle ${o.label}`)}>${hit(o.x,o.y,o.width,o.depth)}<rect x="${o.x}" y="${o.y}" width="${o.width}" height="${o.depth}" fill="${o.mobility==='movable'?'#d5dfca':'#d68b8b'}" stroke="${o.mobility==='movable'?'#405238':'#991b1b'}" stroke-width=".6" ${o.mobility==='movable'?'stroke-dasharray="1 1"':''}><title>${esc(o.label)} · ${o.mobility==='movable'?'Movable furniture':'Fixed structural object'}</title></rect>`,text(o.x+o.width/2,o.y+o.depth/2,o.label),'</g>');if(o.x+o.width>rw||o.y+o.depth>rd){const x=Math.max(5,Math.min(rw-5,o.x+o.width/2)),y=Math.max(5,Math.min(rd-5,o.y+o.depth/2));pieces.push(`<g ${opts.interactive?`role="button" tabindex="0" data-obstacle-id="${esc(o.id)}" aria-label="Review out-of-room obstacle ${esc(o.label)}"`:''}><circle cx="${x}" cy="${y}" r="4" fill="#991b1b"/>${text(x,y+1,'!','#fff')}<title>${esc(o.label)} extends beyond room</title></g>`);}}
  storageObstacleConflicts(layout).forEach((label,i)=>pieces.push(text(rw/2,8+i*5,`Storage intersects obstacle: ${label}`,'#991b1b')));
  for(const [index,win] of (planning.windows??[]).entries()){
    const wall=layout.walls.find(w=>w.wallId===win.wall);if(!wall)continue;
    if(wall.placement){const {x,y,angle}=wall.surveyPlacement??wall.placement,c=Math.cos(angle),t=Math.sin(angle),ax=x+c*win.offset,ay=y+t*win.offset,bx=x+c*(win.offset+win.width),by=y+t*(win.offset+win.width);pieces.push(`<g${objectAttrs('window',win.id,`Edit window ${win.label||index+1}`)}><line data-opening="window" x1="${ax}" y1="${ay}" x2="${bx}" y2="${by}" stroke="#1d7899" stroke-width="2"><title>${esc(win.label||`Window ${index+1}`)}</title></line></g>`);continue;}
    const box=wallFootprint(wall,layout),vertical=['left','right','corridor-a','corridor-b'].includes(win.wall),right=['right','corridor-b'].includes(win.wall);
    const x=vertical?(right?rw-2:0):box.x+win.offset,y=vertical?box.y+win.offset:0,width=vertical?2:win.width,height=vertical?win.width:2;
    pieces.push(`<g${objectAttrs('window',win.id,`Edit window ${win.label||index+1}`)}>${hit(x,y,width,height)}<rect data-opening="window" x="${x}" y="${y}" width="${width}" height="${height}" fill="#1d7899"><title>${esc(win.label||`Window ${index+1}`)} · ${esc(win.wall)} wall</title></rect></g>`);
  }
  if(isWalkIn(layout.closetType)){
    const configured=configuredDoors(planning);for(const [doorIndex,door] of (configured.length?configured:[{id:'assumed',label:'Assumed door',wall:'front' as const,width:30,offset:Math.max(0,(rw-30)/2),hinge:'left' as const,swing:'in' as const}]).entries()){
    const available=['front','back'].includes(door.wall)?rw:rd;
    const transform=doorTransform(door,roomSize(layout));
    const hx=door.offset+(door.hinge==='right'?door.width:0),sign=door.hinge==='right'?-1:1,dy=door.swing==='in'?-door.width:door.width;
    pieces.push(`<g transform="${transform}"${configured.length?objectAttrs('door',door.id,door.id==='room-door'?'Edit room door':`Edit ${door.label}`):''}>${configured.length?hit(door.offset,-2,door.width,4):''}<line x1="${door.offset}" y1="0" x2="${door.offset+door.width}" y2="0" stroke="#faf8f5" stroke-width="4.8"/><line x1="${hx}" y1="0" x2="${hx}" y2="${dy}" stroke="${ink}" stroke-width=".65"/><path data-door-sweep="true" d="M ${hx+sign*door.width} 0 A ${door.width} ${door.width} 0 0 ${sign*(door.swing==='in'?-1:1)>0?1:0} ${hx} ${dy} L ${hx} 0" fill="none" stroke="#6d4f40" stroke-width=".4" stroke-dasharray="1 1"/></g>`);
    pieces.push(text(rw/2,rd+5+doorIndex*5,configured.length?`${door.id==='room-door'?'':door.label+': '}${door.wall} door ${door.width} in · ${door.hinge} hinge · opens ${door.swing}`:'ASSUMED 30-IN DOOR'));
    if(door.offset+door.width>available)pieces.push(text(rw/2,rd-5,'Door opening extends beyond wall','#991b1b'));
    const assessment=doorAssessment({...layout,planning:{...planning,door,doors:[]}});
    if(assessment.conflicts.length)pieces.push(text(rw/2,rd-9,'Door swing clearance may intersect storage / obstacle','#991b1b'));
    }
  }
  const dimension=(x1:number,y1:number,x2:number,y2:number,label:string)=>`<g data-plan-dimension="true" stroke="${ink}" stroke-width=".22" fill="none"><path d="M ${x1} ${y1} L ${x2} ${y2} M ${x1-1.4} ${y1+1.4} l 2.8 -2.8 M ${x2-1.4} ${y2+1.4} l 2.8 -2.8"/></g>${text((x1+x2)/2+(x1===x2?-4:0),(y1+y2)/2-2,label,ink)}`;
  const dimensions=`<path d="M 0 -20 V 0 M ${rw} -20 V 0 M -20 0 H 0 M -20 ${rd} H 0" fill="none" stroke="${ink}" stroke-width=".18"/>${dimension(0,-14,rw,-14,formatInches(rw))}${dimension(-14,0,-14,rd,formatInches(rd))}`;
  // Model axes orient the drawing without inventing a surveyed north direction.
  const coordinateAxes=`<g data-plan-coordinate-axes="true" transform="translate(${rw+8} -10)" fill="${ink}" stroke="${ink}" stroke-width=".25"${opts.interactive?' pointer-events="none"':''}><title>Model coordinates: X right, Y down. This is not a north arrow.</title><path d="M 0 0 H 8 M 6 -1.2 L 8 0 L 6 1.2 M 0 0 V 8 M -1.2 6 L 0 8 L 1.2 6" fill="none"/><circle r=".6" stroke="none"/><text x="9.5" y="1" font-size="2.5" stroke="none">X</text><text x="-1" y="12" font-size="2.5" stroke="none">Y</text><text x="-6" y="-7" font-size="2.4" letter-spacing=".2" stroke="none">MODEL AXES</text></g>`;
  const references=footprints.map(({wall,box},i)=>`<g data-elevation-reference="${wall.wallId}"${opts.interactive?' pointer-events="none"':''}><circle cx="${box.x+box.width/2}" cy="${box.y+box.depth/2-5}" r="3.3" fill="#faf8f3" stroke="${ink}" stroke-width=".35"/><text x="${box.x+box.width/2}" y="${box.y+box.depth/2-3.8}" fill="${ink}" text-anchor="middle" font-size="3">${String.fromCharCode(65+i)}</text></g>`).join('');
  const width=rw*scale+horizontalMargin*2;
  const columns=Math.max(1,Math.floor((width-48)/190)),columnWidth=(width-48)/columns;
  const keyEntries=footprints.map(({wall},i)=>{return {wall,lines:wrapDrawingText(`${String.fromCharCode(65+i)} / ${wall.label}`)};});
  const keyRows:Array<typeof keyEntries>=[];for(let i=0;i<keyEntries.length;i+=columns)keyRows.push(keyEntries.slice(i,i+columns));
  const edgeRows=Math.ceil(surveyEdges.length/columns),edgeHeight=edgeRows?40+edgeRows*26:0;
  const keyHeight=keyRows.length?20+keyRows.reduce((sum,row)=>sum+Math.max(...row.map(entry=>entry.lines.length))*10+6,0):0;
  const projectionLines=wrapDrawingText('PLAN PROJECTION / Storage and hardware at all heights. Clear floor and headroom require elevation and access checks.',Math.max(30,Math.floor((width-48)/5)));
  const serviceEntries=[...(layout.walls.some(w=>w.zones.some(z=>z.fitting))?[{label:'Hardware at current position',dash:'',color:ink}]:[]),...(fittingMotion.sweeps.length?[{label:'Full travel / service envelope',dash:'9 3 1.5 3',color:'#856b48'}]:[]),...(seenSweeps.size?[{label:'Drawer opening + service space',dash:'9 3',color:'#2563eb'}]:[]),...(isWalkIn(layout.closetType)?[{label:'Room door swing',dash:'3 3',color:'#6d4f40'}]:[])];
  const serviceColumns=Math.max(1,Math.floor((width-48)/240)),serviceHeight=serviceEntries.length?22+Math.ceil(serviceEntries.length/serviceColumns)*14:0;
  const projectionHeight=projectionLines.length*11+12;
  const height=rd*scale+margin*2+104+keyHeight+edgeHeight+projectionHeight+serviceHeight;
  let keyY=height-104-keyHeight-edgeHeight-projectionHeight-serviceHeight+15;
  const materialName={light:'LIGHT TIMBER',medium:'MEDIUM TIMBER',dark:'DARK TIMBER',white:'WHITE FINISH'}[opts.woodFinish??'light'],lightName={daylight:'DAYLIGHT',warm:'WARM LIGHT',gallery:'GALLERY LIGHT'}[opts.lighting??'daylight'];
  const materialKey=luxury&&keyHeight?`<g data-plan-material-key="true"><rect x="${width-280}" y="${keyY-23}" width="9" height="9" fill="${timber[2]}" stroke="${ink}" stroke-width=".4"/><text x="${width-264}" y="${keyY-15}" font-size="8">${materialName} / ${lightName}</text></g>`:'';
  const elevationKey=keyHeight?`<g data-plan-elevation-key="true" fill="${ink}"><text x="24" y="${keyY-15}" font-size="8" letter-spacing="2">ELEVATION REFERENCES</text>${materialKey}${keyRows.map(row=>{const y=keyY;keyY+=Math.max(...row.map(entry=>entry.lines.length))*10+6;return row.map(({wall,lines},column)=>`<g data-elevation-key-entry="${esc(wall.wallId)}"><title>${esc(wall.label)}</title><text x="${24+column*columnWidth}" y="${y}" font-size="9">${lines.map((line,i)=>`<tspan x="${24+column*columnWidth}" dy="${i?10:0}">${esc(line)}</tspan>`).join('')}</text></g>`).join('');}).join('')}</g>`:'';
  const edgeY=height-104-edgeHeight-projectionHeight-serviceHeight+34;
  const edgeSchedule=edgeRows?`<g data-room-edge-schedule="true" fill="${ink}"><text x="24" y="${edgeY-30}" font-size="8" letter-spacing="1.5">ROOM BOUNDARY / EDGES (INCHES)</text><text data-room-boundary-metrics="true" x="24" y="${edgeY-16}" font-size="8">AREA ${number(boundaryMetrics!.areaSqFt)} sq ft / PERIMETER ${number(boundaryMetrics!.perimeterInches)} in / COORDINATES: X right, Y down from (0, 0)</text>${surveyEdges.map((edge,i)=>{const x=24+(i%columns)*columnWidth,y=edgeY+Math.floor(i/columns)*26;return `<g data-room-edge-entry="${edge.id}" data-length-inches="${edge.length}"><text x="${x}" y="${y}" font-size="9">${edge.id} / ${number(edge.length)} in</text><text x="${x}" y="${y+11}" font-size="8">(${number(edge.from.x)}, ${number(edge.from.y)}) → (${number(edge.to.x)}, ${number(edge.to.y)})</text></g>`;}).join('')}</g>`:'';
  const scaleInches=[1,3,6,12,24,36,48].filter(n=>n<=rw/3).at(-1)??1,barWidth=scaleInches*scale,barY=height-90;
  const graphicScale=`<g data-plan-graphic-scale="${scaleInches}" aria-label="Graphic scale: ${scaleInches} inches" fill="${ink}"><path d="M 24 ${barY} h ${barWidth} m ${-barWidth} -3 v 6 m ${barWidth/2} -6 v 6 m ${barWidth/2} -6 v 6" fill="none" stroke="${ink}" stroke-width=".7"/><text x="24" y="${barY-7}" font-size="8">0</text>${barWidth>=30?`<text x="${24+barWidth}" y="${barY-7}" text-anchor="end" font-size="8">${scaleInches} in</text>`:''}<text x="${34+barWidth}" y="${barY+3}" font-size="8">${barWidth<30?`${scaleInches} in / `:''}GRAPHIC SCALE</text></g>`;
  const hardwareLegend=serviceEntries.length?`<g data-plan-hardware-legend="true" data-plan-service-legend="true" fill="${ink}" font-size="8"><text x="24" y="${height-104-serviceHeight+12}" letter-spacing="1.5">MOVEMENT / LINE TYPES</text>${serviceEntries.map((entry,i)=>{const x=24+(i%serviceColumns)*(width-48)/serviceColumns,y=height-104-serviceHeight+26+Math.floor(i/serviceColumns)*14;return `<g data-plan-service-entry="${i}"><path d="M ${x} ${y-3} h 26" fill="none" stroke="${entry.color}" stroke-width=".7"${entry.dash?` stroke-dasharray="${entry.dash}"`:''}/><text x="${x+34}" y="${y}">${entry.label}</text></g>`;}).join('')}</g>`:'';
  const projectionKey=`<g data-plan-projection-note="true" fill="${ink}" font-size="8">${projectionLines.map((line,i)=>`<text x="24" y="${height-104-projectionHeight-serviceHeight+12+i*11}">${esc(line)}</text>`).join('')}</g>`;
  const titleBlock=`<g data-plan-title-block="true" fill="${ink}"><path d="M 14 ${height-71} H ${width-14} M ${width*.7} ${height-71} V ${height-14}" stroke="${ink}" stroke-width=".7"/><text x="24" y="${height-51}" font-size="10" letter-spacing="3">ALVÉO / SPATIAL ATELIER</text><text x="24" y="${height-31}" font-size="14" font-family="Georgia,serif">Wardrobe / Architectural room plan</text><text x="24" y="${height-17}" font-size="8">${luxury?'STONE FIELD · TIMBER CABINETRY · BRONZE INK':'TECHNICAL LINEWORK · MEASURED ENVELOPES'} / MATERIALS ILLUSTRATIVE</text><text x="${width*.72}" y="${height-48}" font-size="11">A–01 / ${style.toUpperCase()}</text><text x="${width*.72}" y="${height-32}" font-size="8">INCHES · NOT TO PRINT SCALE</text><text x="${width*.72}" y="${height-19}" font-size="8">VERIFY SITE + SERVICE CLEARANCES</text></g>`;
  return `<svg role="${opts.interactive?'group':'img'}" aria-label="Closet floor plan" data-plan-presentation="${style}" data-plan-wood-finish="${opts.woodFinish??'light'}" data-plan-lighting="${opts.lighting??'daylight'}" data-ruler-width="${rw}" data-ruler-origin="${horizontalMargin}" data-ruler-scale="${scale}" viewBox="0 0 ${width} ${height}" xmlns="http://www.w3.org/2000/svg" style="width:100%;height:auto;display:block;background:#faf8f5;font-family:Arial,sans-serif"><title>Closet floor plan</title><desc>Plan projection includes hardware at all heights, not a horizontal cut. Solid hardware linework shows its current position; dashed envelopes show full travel or service space. Generated storage walls, openings, obstacles and conservative door swing clearance. ${configuredDoors(planning).length?'Configured doors.':'The centered 30-inch door is illustrative.'} Proportional geometry with a graphic scale; no fixed print scale. Material patterns are illustrative; elevation references identify generated storage walls.</desc>${defs}<rect x="9" y="9" width="${width-18}" height="${height-18}" fill="none" stroke="${ink}" stroke-width=".5"/><g transform="translate(${horizontalMargin} ${margin}) scale(${scale})"><rect width="${rw}" height="${rd}" fill="${planning.roomOutline?'#dedad5':'#f5f1eb'}"/>${pieces.join('')}${references}${dimensions}${coordinateAxes}${text(rw/2,rd+10+Math.max(0,configuredDoors(planning).length-1)*5,`FLOOR PLAN · ${formatInches(rw)} × ${formatInches(rd)} · NOT TO SCALE`)}</g>${elevationKey}${edgeSchedule}${projectionKey}${graphicScale}${hardwareLegend}${titleBlock}</svg>`;
}

