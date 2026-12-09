import {hardwareReport} from './hardwareReport';
import {toleranceReport} from './toleranceReport';
import type {ClosetLayout} from '@/types/closet';
import {polygonInOutline} from './roomOutline';
import {configuredDoors} from './doorSettings';
import {doorDistance} from './doorGeometry';
import {drawerSweeps} from './accessPlanning';
import {cabinetFittingReport} from './cabinetFittingReport';
export interface ConstraintResult {id:string;rule:string;entities:string[];severity:'error'|'notice';message:string;}
const EPS=1e-5;
const rectangularOverlap=(a:{x:number;y:number;width:number;depth:number},b:typeof a)=>Math.min(a.x+a.width,b.x+b.width)-Math.max(a.x,b.x)>EPS&&Math.min(a.y+a.depth,b.y+b.depth)-Math.max(a.y,b.y)>EPS;
type Box={x:number;y:number;width:number;depth:number;polygon?:{x:number;y:number}[]};
// Independent separating projections; deliberately does not use generation transforms.
const overlap=(a:Box,b:Box)=>{
 if(!a.polygon&&!b.polygon)return rectangularOverlap(a,b);
 const points=(r:Box)=>r.polygon??[{x:r.x,y:r.y},{x:r.x+r.width,y:r.y},{x:r.x+r.width,y:r.y+r.depth},{x:r.x,y:r.y+r.depth}];
 const aa=points(a),bb=points(b);
 return [aa,bb].every(poly=>poly.every((p,i)=>{const q=poly[(i+1)%poly.length],d=Math.hypot(q.x-p.x,q.y-p.y),nx=(p.y-q.y)/d,ny=(q.x-p.x)/d,pa=aa.map(v=>v.x*nx+v.y*ny),pb=bb.map(v=>v.x*nx+v.y*ny);return Math.min(Math.max(...pa),Math.max(...pb))-Math.max(Math.min(...pa),Math.min(...pb))>EPS;}));
};
/** Independent final-geometry checks: no allocation/capacity-builder calls.
 * This checks the supported wall transforms, not structural certification. */
export function constraintReport(layout:ClosetLayout){
 const results:ConstraintResult[]=[],room={width:layout.roomDimensions?.roomWidth??layout.dimensions.width,depth:layout.roomDimensions?.roomDepth??layout.dimensions.depth};
 const add=(rule:string,entities:string[],message:string,severity:'error'|'notice'='error')=>results.push({id:JSON.stringify([rule,...entities]),rule,entities,severity,message});
 const back=layout.walls.find(w=>w.wallId==='back')?.unitDepth??0;
 const boxes=layout.walls.flatMap(w=>w.zones.filter(z=>!z.frontOnly).map((zone,index)=>{
  const entity=`${w.wallId}:zone:${index}`,side=['left','right','corridor-a','corridor-b'].includes(w.wallId),right=['right','corridor-b'].includes(w.wallId),offset=['left','right'].includes(w.wallId)?back:0;
  const origin=w.wallId==='island-unit'?{x:(room.width-w.width)/2,y:back+(room.depth-back-w.unitDepth)/2}:{x:0,y:0};
  let box:Box=side?{x:right?room.width-w.unitDepth-(w.inset??0):(w.inset??0),y:offset+zone.x,width:w.unitDepth,depth:zone.width}:{x:origin.x+zone.x,y:origin.y+(w.inset??0),width:zone.width,depth:w.unitDepth};
  if(w.placement){const p=w.placement,c=Math.cos(p.angle),t=Math.sin(p.angle),polygon=[[zone.x,0],[zone.x+zone.width,0],[zone.x+zone.width,w.unitDepth],[zone.x,w.unitDepth]].map(([u,v])=>({x:p.x+c*u-t*v,y:p.y+t*u+c*v})),xs=polygon.map(v=>v.x),ys=polygon.map(v=>v.y);box={x:Math.min(...xs),y:Math.min(...ys),width:Math.max(...xs)-Math.min(...xs),depth:Math.max(...ys)-Math.min(...ys),polygon};if(polygon.some(v=>v.x< -EPS||v.y< -EPS||v.x>room.width+EPS||v.y>room.depth+EPS))add('room-envelope',[entity],`${w.label}: cabinet extends beyond measured room dimensions.`);}
  if(![zone.x,zone.y,zone.width,zone.height].every(Number.isFinite)||zone.x< -EPS||zone.y< -EPS||zone.width<=0||zone.height<=0||zone.x+zone.width>w.width+EPS||zone.y+zone.height>w.height+EPS)add('zone-envelope',[entity],`${w.label}: storage extends outside its wall envelope.`);
  for(const [i,d] of (zone.drawers??[]).entries())if(![d.width,d.depth,d.height,d.position].every(Number.isFinite)||d.width<=0||d.depth<=0||d.height<=0||d.width>zone.width+EPS||d.depth>w.unitDepth+EPS||d.position<zone.y-EPS||d.position+d.height>zone.y+zone.height+EPS)add('drawer-envelope',[entity,String(i)],`${w.label}: a drawer extends outside its column.`);
  for(let i=0;i<(zone.drawers?.length??0);i++)for(let j=i+1;j<(zone.drawers?.length??0);j++){const a=zone.drawers![i],b=zone.drawers![j];if(Math.min(a.position+a.height,b.position+b.height)-Math.max(a.position,b.position)>EPS)add('drawer-intersection',[entity,String(i),String(j)],`${w.label}: two drawer volumes occupy the same height.`);}
  for(const [i,r]of(zone.rods??[]).entries())if(![r.length,r.depth,r.height].every(Number.isFinite)||r.length<=0||r.length>zone.width+EPS||r.depth>w.unitDepth+EPS||r.height<zone.y-EPS||r.height>zone.y+zone.height+EPS)add('rod-envelope',[entity,String(i)],`${w.label}: a rail extends outside its column.`);
  for(const [i,s]of(zone.shelves??[]).entries())if(![s.depth,s.height,s.spacing,s.count].every(Number.isFinite)||s.depth<=0||s.depth>w.unitDepth+EPS||s.height< -EPS||s.height>zone.height+EPS||s.spacing<0||s.count<0)add('shelf-envelope',[entity,String(i)],`${w.label}: a shelf has invalid dimensions or capacity.`);
  const profile=layout.planning?.walls?.[w.wallId]?.ceilingProfile;
  if(profile?.length){const at=(x:number)=>{if(x<=profile[0].offset)return profile[0].height;for(let i=1;i<profile.length;i++)if(x<=profile[i].offset){const a=profile[i-1],b=profile[i];return a.height+(b.height-a.height)*(x-a.offset)/(b.offset-a.offset);}return profile.at(-1)!.height;};const ceiling=Math.min(at(zone.x),at(zone.x+zone.width),...profile.filter(p=>p.offset>zone.x&&p.offset<zone.x+zone.width).map(p=>p.height));if(zone.y+zone.height>ceiling+EPS)add('ceiling-envelope',[entity],`${w.label}: storage crosses the measured roof.`);}
  for(const window of layout.planning?.windows??[])if(window.wall===w.wallId&&overlap({x:zone.x,y:zone.y,width:zone.width,depth:zone.height},{x:window.offset,y:window.sill,width:window.width,depth:window.height}))add('window-volume',[entity,window.id],`${w.label}: storage intersects window ${window.label||window.id}.`);
  if(box.polygon&&layout.planning?.roomOutline&&!polygonInOutline(box.polygon,layout.planning.roomOutline))add('room-outline',[entity],`${w.label}: cabinet crosses the measured room boundary.`);
  for(const obstacle of layout.planning?.obstacles??[])if(overlap(box,obstacle))add('obstacle-volume',[entity,obstacle.id],`${w.label}: storage intersects ${obstacle.label}.`);
  return {...box,entity,wallId:w.wallId,bottom:zone.y,top:zone.y+zone.height};
 }));
 for(let i=0;i<boxes.length;i++)for(let j=i+1;j<boxes.length;j++){const a=boxes[i],b=boxes[j];if(a.bottom<b.top-EPS&&b.bottom<a.top-EPS&&overlap(a,b))add('storage-volume',[a.entity,b.entity],`${a.wallId} and ${b.wallId}: cabinet volumes overlap.`);}
 for(const door of configuredDoors(layout.planning)){
  if(door.offset+door.width>(['front','back'].includes(door.wall)?room.width:room.depth)+EPS)add('door-wall',[door.id],`${door.label}: opening extends beyond its wall.`);
  for(const box of boxes)if(doorDistance(box,door,room)<=EPS)add('door-storage',[door.id,box.entity],`${door.label}: swing clearance intersects ${box.wallId} storage.`);
 }
 if(layout.planning?.access)for(const sweep of drawerSweeps(layout)){
  const id=[sweep.wallId,sweep.x,sweep.y,sweep.width,sweep.depth,sweep.bottom].join(':');
  for(const box of boxes)if(box.wallId!==sweep.wallId&&overlap(sweep,box))add('drawer-service',[id,box.entity],`${sweep.label}: operating space intersects ${box.wallId} storage.`);
 }
 for(const rawItem of layout.planning?.storageItems??[]){
  const e=(layout.planning?.tolerances?.itemError??0)+(layout.planning?.tolerances?.cutError??0)+2*(layout.planning?.tolerances?.materialError??0),item={...rawItem,width:rawItem.width+e,depth:rawItem.depth+e,height:rawItem.height+e};
  let physical=0;
  const grid=(width:number,depth:number,height:number)=>{const layers=Math.max(0,Math.min(item.layers,Math.floor((height+EPS)/item.height)));const fit=(w:number,d:number)=>Math.max(0,Math.floor((width+EPS)/w))*Math.max(0,Math.floor((depth+EPS)/d));return layers*Math.max(fit(item.width,item.depth),item.rotate?fit(item.depth,item.width):0);};
  for(const wall of layout.walls)for(const zone of wall.zones){if(zone.storageItemId!==item.id)continue;
   if(item.method==='hanging')for(const rod of zone.rods??[])if(rod.storageItemId===item.id&&rod.depth+EPS>=item.depth&&rod.height-zone.y+EPS>=item.height)physical+=Math.max(0,Math.floor((rod.length+EPS)/item.width));
   if(item.method==='drawer')for(const drawer of zone.drawers??[])if(drawer.storageItemId===item.id){const side=drawer.sideThickness??layout.planning?.fabrication?.drawerSideThickness??.25;physical+=grid(drawer.width-2*side,drawer.depth-2*side,drawer.height-1);}
   if(item.method==='shelf')for(const shelf of zone.shelves??[])if(shelf.storageItemId===item.id){
    const next=Math.min(zone.height,...(zone.shelves??[]).filter(other=>other.height>shelf.height+EPS).map(other=>other.height)),height=Math.min(shelf.spacing,next-shelf.height-1);
    let start=2,provided=0;for(const end of [...(zone.supports??[]),zone.width-2]){provided+=grid(end-start,shelf.depth,height);start=end+1;}physical+=Math.min(shelf.count,provided);
   }
  }
  const row=layout.capacity?.find(row=>row.itemId===item.id);
  if(row&&(row.required!==item.quantity||row.available>physical+EPS))add('measured-capacity',[item.id],`${item.name}: reported demand or capacity disagrees with independently checked component envelopes.`);
  if(item.mustFit&&Math.min(row?.available??0,physical)<item.quantity-EPS)add('required-demand',[item.id],`${item.name}: required measured storage is incomplete.`);
 }
 const unmet=(layout.capacity??[]).filter(row=>row.mustFit&&row.required>row.available+EPS);
 for(const row of unmet.filter(row=>!layout.planning?.storageItems?.some(item=>item.id===row.itemId)))add('required-demand',[row.itemId??row.label],`${row.label}: ${row.required-row.available} required items still need storage.`);
 if(layout.inputCorrections?.length||layout.inputWarnings?.some(w=>w.startsWith('Invalid planning constraints')||(w.startsWith('Free design')&&w.includes('not applied'))))add('corrected-input',['project'],'Some source measurements, manual canvas elements or constraints were corrected or rejected; review them before relying on this result.');
 for(const issue of hardwareReport(layout).issues)if(['geometry','stock','load'].includes(issue.kind))add('hardware-compatibility',[issue.id],issue.message);
 for(const issue of toleranceReport(layout).issues)add('tolerance-clearance',[issue],issue);
 for(const issue of cabinetFittingReport(layout).errors)add('cabinet-fitting-motion',[issue],issue);
 const errors=results.filter(result=>result.severity==='error');
 return {version:1 as const,status:errors.length?'candidate-with-conflicts' as const:'checked-for-supported-rules' as const,results,errors,scope:'Wall/component envelopes, cabinet intersections, measured roofs/windows, obstacles, configured door/storage clearance, drawer/storage service space, measured-item packing and required collections. Structural safety, arbitrary hardware motion and regulatory compliance are not certified.'};
}

