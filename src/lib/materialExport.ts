import type { ClosetConfiguration, ClosetLayout } from '@/types/closet';
import { drawerTargets, resolveOrganizers, innerSize } from './drawers';
import type { DrawerInterior } from './drawers';
import type { DrawerConfig } from '@/types/closet';
import { isWalkIn } from './design';
const csv=(v:string)=>'"'+(/^[=+\-@\t\r]/.test(v)?"'":'')+v.replace(/"/g,'""')+'"';
export function materialEstimateCSV(layout:ClosetLayout,config:Partial<ClosetConfiguration>){
  const targets=drawerTargets(layout),plans=resolveOrganizers(config.drawerInteriors??{},targets),rows=[['alveo_material_estimate','version=1','length_unit=in','area_unit=sq_ft'],['drawer_id','organizer','material','horizontal_thickness_in','vertical_thickness_in','divider_length_in','liner_area_sq_ft','basis']];
  for(const t of targets){const p=plans[t.id];if(!p)continue;const e=dividerEstimate(p,t.drawer);rows.push([t.id,p.name,p.material,String(p.dividerThickness?.horizontal??p.thickness),String(p.dividerThickness?.vertical??p.thickness),e.totalLength.toFixed(2),e.linerArea.toFixed(2),'Estimate only; excludes joints, kerf, waste and hardware']);}
  return rows.map(row=>row.map(csv).join(',')).join('\r\n');
}
export function dividerEstimate(p:DrawerInterior,d:DrawerConfig){
  const size=innerSize(d,p),lines=new Map<string,{axis:string;position:number;spans:Array<[number,number]>}>();
  for(const c of p.cells)for(const [axis,position,start,end]of [['x',c.x,c.y,c.y+c.h],['x',c.x+c.w,c.y,c.y+c.h],['y',c.y,c.x,c.x+c.w],['y',c.y+c.h,c.x,c.x+c.w]] as const){
    if(position<.00001||position>1-.00001)continue;const key=axis+position.toFixed(5),line=lines.get(key)??{axis,position,spans:[]};line.spans.push([start,end]);lines.set(key,line);
  }
  const segments:Array<{axis:string;position:number;length:number}>=[];
  for(const line of lines.values()){let start=-1,end=-1;for(const [a,b]of line.spans.sort((a,b)=>a[0]-b[0])){if(a>end+.00001){if(end>=0)segments.push({axis:line.axis,position:line.position,length:(end-start)*(line.axis==='x'?size.depth:size.width)});start=a;end=b;}else end=Math.max(end,b);}if(end>=0)segments.push({axis:line.axis,position:line.position,length:(end-start)*(line.axis==='x'?size.depth:size.width)});}
  return {segments,totalLength:segments.reduce((n,s)=>n+s.length,0),linerArea:size.width*size.depth/144};
}
