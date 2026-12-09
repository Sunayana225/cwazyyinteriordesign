import type {ClosetConfiguration, ClosetLayout, LayoutColumn, ZoneOverrides} from '@/types/closet';
import {ClosetLayoutEngine} from '@/engine/ClosetLayoutEngine';
import {alternativeIssues} from './roomGeometry';
import {shortfallScore,decisionObjective,betterObjective} from './capacityScore';
import {organizerImpact} from './organizerImpact';
import {storageFit,unassessedStorage} from './storageFit';
import {columnsFromWall,columnMinimum,normalizeColumns,fittedColumnTypes,resizeColumn} from './layoutColumns';

type Columns=NonNullable<ZoneOverrides['columns']>;
export function explainSpaceOptions<T extends {objective:ReturnType<typeof decisionObjective>;fit:ReturnType<typeof storageFit>;recommended:boolean;reason:string}>(options:T[]):T[]{
 const ranked=[...options].sort((a,b)=>betterObjective(a.objective,b.objective)?-1:betterObjective(b.objective,a.objective)?1:b.fit.covered-a.fit.covered);
 const winner=ranked[0];
 return options.map(option=>{
  const recommended=!!winner&&!betterObjective(winner.objective,option.objective)&&option.fit.covered===winner.fit.covered;
  const reason=`${option.fit.covered} of ${option.fit.total} measured categories fit. ${option.objective.mustFitDeficit>0?'Protected collections still have a deficit. ':''}${option.fit.shortfalls.length?`Still short: ${option.fit.shortfalls.map(r=>`${r.label} by ${Math.max(0,r.required-r.available).toFixed(1)} ${r.unit}`).join('; ')}.`:(option.fit.total?'All quantified categories fit the entered capacity model.':'No quantified storage demand entered; fit has not been assessed.')} ${recommended?'Best measured fit among these options: protected collections first, then shortage weighted by your priorities, then categories covered.':'Another option has a better protected-demand, weighted-shortage or category-coverage result.'}`;
  return {...option,recommended,reason};
 });
}
export function sameSpaceDesigns(config:ClosetConfiguration) {
 const current=new ClosetLayoutEngine(config).calculateLayout();
 const options:Array<{id:string;title:string;description:string;patch:Partial<ClosetConfiguration>;layout:ClosetLayout;score:number;objective:ReturnType<typeof decisionObjective>;fit:ReturnType<typeof storageFit>;organizerChanges:ReturnType<typeof organizerImpact>['changes'];examined:number;recommended:boolean;reason:string}>=[];
 const unassessed=unassessedStorage(config);
 if(Object.keys(config.zoneOverrides?.freeform??{}).length)return {options,unassessed,message:'Your custom canvas compartments are protected. Save a copy and return the wall to automatic layout to compare new arrangements.'};
 const recipes=new Map<string,LayoutColumn[]>();
 for(const wall of current.walls){
  if(wall.wallId==='island-unit'||wall.reservations?.length)continue;
  const columns=columnsFromWall(wall);
  if(Math.abs(columns.reduce((n,c)=>n+c.width,0)-wall.width)<.001)recipes.set(wall.wallId,columns);
 }
 const styles=[
  {id:'hanging-centre',title:'Hanging in the centre',description:'Drawers and shelves to the left, hanging in the middle, shoes to the right.',order:['drawers','top-shelves','long-hang','short-hang','shoe-shelves']},
  {id:'hanging-left',title:'Hanging to the left',description:'Hanging first, then shoes and shelving, with drawers to the right.',order:['long-hang','short-hang','shoe-shelves','top-shelves','drawers']},
  {id:'hanging-right',title:'Hanging to the right',description:'Shoes and drawers to the left, shelving between them and the hanging area.',order:['shoe-shelves','drawers','top-shelves','short-hang','long-hang']},
  {id:'drawers-first',title:'Folded storage first',description:'Maximise drawer and shelf space at the entry side; hanging reserved for the far end.',order:['drawers','top-shelves','shoe-shelves','short-hang','long-hang']},
  {id:'shoes-first',title:'Shoes at the entry',description:'Shoe wall near the door for quick access; drawers and hanging arranged behind it.',order:['shoe-shelves','drawers','top-shelves','long-hang','short-hang']},
  {id:'max-hanging',title:'Maximum hanging',description:'Every wall that can hang does; drawers and shoes only where space remains.',order:['long-hang','short-hang','top-shelves','shoe-shelves','drawers']},
 ];
 const seen=new Set<string>();
 for(const style of styles){
  let examined=0;
  let best:{columns:Columns;layout:ClosetLayout;objective:ReturnType<typeof decisionObjective>}|undefined;
  const evaluated=new Set<string>();
  const evaluate=(columns:Columns)=>{
   const key=JSON.stringify(columns);if(evaluated.has(key)||examined>=60)return;evaluated.add(key);examined++;
   const layout=new ClosetLayoutEngine({...config,zoneOverrides:{...config.zoneOverrides,columns}}).calculateLayout();
   if(alternativeIssues(layout).length)return;
   const objective=decisionObjective(layout,config.userInfo.priorityItems);
   if(!best||betterObjective(objective,best.objective))best={columns,layout,objective};
  };
  const columns:Columns={...config.zoneOverrides?.columns};
  for(const wall of current.walls){const source=recipes.get(wall.wallId);if(source)columns[wall.wallId]=[...source].sort((a,b)=>style.order.indexOf(a.type)-style.order.indexOf(b.type));}
  evaluate(columns);
  // Extra drawer banks must earn their space; never add them at the expense of better fit.
  for(const wall of current.walls){const source=columns[wall.wallId];if(!recipes.has(wall.wallId)||!source||source.some(c=>c.type==='drawers')||!wall.zones.some(z=>z.drawers?.length)||!fittedColumnTypes(wall).includes('drawers'))continue;
   const extra:LayoutColumn={id:'choice-drawers',type:'drawers',width:15};
   if([...source,extra].reduce((n,c)=>n+columnMinimum(c),0)<=wall.width)evaluate({...columns,[wall.wallId]:normalizeColumns([...source,extra].sort((a,b)=>style.order.indexOf(a.type)-style.order.indexOf(b.type)),wall.width)});
  }
  // Bounded hill climb changes widths, retaining section order and every required type.
  for(let pass=0;pass<2&&examined<60;pass++){
   const base=best?.columns??columns;
   for(const wall of current.walls){const source=base[wall.wallId];if(!recipes.has(wall.wallId)||!source)continue;
    for(let i=0;i<source.length-1;i++)for(const delta of [4,-4,8,-8])evaluate({...base,[wall.wallId]:resizeColumn(source,source[i].id,source[i].width+delta,wall.width)});
   }
  }
  if(!best)continue;
  const selected=best as {columns:Columns;layout:ClosetLayout;objective:ReturnType<typeof decisionObjective>};
  // Deduplicate by column-type order and widths snapped to 0.25" — two layouts
  // that differ only by sub-snap float drift are the same arrangement.
  const key=JSON.stringify(selected.layout.walls.map(w=>[w.wallId,w.zones.map(z=>[z.type,Math.round(z.width*4)/4,Math.round(z.height*4)/4,z.storageItemId])]));if(seen.has(key))continue;seen.add(key);
  const impact=organizerImpact(config.drawerInteriors,current,selected.layout);
  options.push({id:style.id,title:style.title,description:style.description,patch:{zoneOverrides:{...config.zoneOverrides,columns:selected.columns},...(config.drawerInteriors?{drawerInteriors:impact.plans}:{})},layout:selected.layout,score:shortfallScore(selected.layout,config.userInfo.priorityItems),objective:selected.objective,fit:storageFit(selected.layout.capacity),organizerChanges:impact.changes,examined,recommended:false,reason:''});
 }
 const explained=explainSpaceOptions(options);
 return {options:explained,unassessed,message:`${options.length} distinct checked arrangements. Each searched up to 60 allocations for your belongings; results are a bounded search, not a guarantee of the global best. ${explained.filter(o=>o.recommended).length>1?'The recommended options tie on measured fit; choose your preferred arrangement.':''} Reserved spans and islands stay fixed.`};
}
