import type {ClosetConfiguration,ClosetLayout} from '@/types/closet';
import {ClosetLayoutEngine} from '@/engine/ClosetLayoutEngine';
import {columnsFromWall,moveColumn} from './layoutColumns';
import {alternativeIssues} from './roomGeometry';
import {cupboardFitIssues} from './freeform';
import {organizerImpact} from './organizerImpact';

/** Reorder bays or swap individual canvas compartments, always validating before commit. */
export function rearrangeSpatial(config:ClosetConfiguration,current:ClosetLayout,wallId:string,from:number,to:number){
 const wall=current.walls.find(w=>w.wallId===wallId);
 if(!wall||!Number.isInteger(from)||!Number.isInteger(to)||!wall.zones[from]||!wall.zones[to])return {error:'This compartment is no longer available. Select it again.'};
 if(from===to)return {error:'Drop onto a different compartment on the same wall.'};
 const source=wall.zones[from],target=wall.zones[to],free=config.zoneOverrides?.freeform?.[wall.wallId];
 let zoneOverrides=config.zoneOverrides;
 if(free){
  const a=free.elements.find(e=>e.id===source.elementId),b=free.elements.find(e=>e.id===target.elementId);
  if(!a||!b||a.frontOnly||b.frontOnly||a.locked||b.locked)return {error:'Locked compartments and independent fronts cannot be moved here. Use the canvas for front layers.'};
  const design={...free,elements:free.elements.map(e=>e.id===a.id?{...e,x:b.x,y:b.y}:e.id===b.id?{...e,x:a.x,y:a.y}:e)};
  const issues=cupboardFitIssues(design,wall,config.planning);
  if(issues.length)return {error:`Move rejected: ${issues[0]}`};
  zoneOverrides={...zoneOverrides,freeform:{...zoneOverrides?.freeform,[wall.wallId]:design}};
 }else{
  if(wall.wallId==='island-unit'||wall.reservations?.length)return {error:'This wall has reserved spans or an island. Use the compartment canvas for its measured arrangement.'};
  const columns=columnsFromWall(wall);
  if(Math.abs(columns.reduce((sum,c)=>sum+c.width,0)-wall.width)>.001)return {error:'This wall has unused or reserved spans. Use its measured canvas.'};
  const a=columns.findIndex(c=>Math.abs(c.width-source.width)<.001&&Math.abs(columns.slice(0,columns.indexOf(c)).reduce((n,p)=>n+p.width,0)-source.x)<.001);
  const b=columns.findIndex(c=>Math.abs(c.width-target.width)<.001&&Math.abs(columns.slice(0,columns.indexOf(c)).reduce((n,p)=>n+p.width,0)-target.x)<.001);
  if(a<0||b<0||a===b)return {error:'These compartments share one bay. Move the complete bay onto another bay, or use the canvas to separate its contents.'};
  zoneOverrides={...zoneOverrides,columns:{...zoneOverrides?.columns,[wall.wallId]:moveColumn(columns,columns[a].id,b)}};
 }
 const layout=new ClosetLayoutEngine({...config,zoneOverrides}).calculateLayout();
 const issues=alternativeIssues(layout);if(issues.length)return {error:`Move rejected: ${issues[0][1][0]}`};
 const impact=organizerImpact(config.drawerInteriors,current,layout);
 if(impact.changes.length)return {error:'This move changes organizer fit. Use the compartment canvas to review those changes before applying.'};
 return {patch:{zoneOverrides,...(config.drawerInteriors?{drawerInteriors:impact.plans}:{})},layout,message:free?'Compartments swapped. Measurements and labels preserved.':'Storage bay moved. All compartments in the bay moved together.'};
}
