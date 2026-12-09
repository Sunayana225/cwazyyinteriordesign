import {runnerGeometry} from './runnerGeometry';
import type {ClosetZone,PlanningOptions,UserPreferences} from '@/types/closet';
import {shelfSupportOffsets,supportedShelfCount} from './shelfSupports';

export interface StorageItem {
  id:string;name:string;quantity:number;width:number;depth:number;height:number;
  method:'shelf'|'drawer'|'hanging';category:UserPreferences['priorityItems'][number];
  rotate:boolean;layers:number;collection?:'jewelry'|'folded'|'custom';
  weightKg?:number;mustFit?:boolean;
}
export function measuredEnvelope(item:StorageItem,p:PlanningOptions):StorageItem {const e=(p.tolerances?.itemError??0)+(p.tolerances?.cutError??0)+2*(p.tolerances?.materialError??0);return e?{...item,width:item.width+e,depth:item.depth+e,height:item.height+e}:item;}
const object=(value:unknown):value is Record<string,unknown>=>!!value&&typeof value==='object'&&!Array.isArray(value);
export function storageItemsIssue(value:unknown):string|null {
  if(value===undefined)return null;
  if(!Array.isArray(value)||value.length>30)return 'planning.storageItems: use up to 30 measured collections';
  const ids=new Set<string>(),names=new Set<string>();
  for(let index=0;index<value.length;index++){
    const item=value[index],path=`planning.storageItems[${index}]`;
    if(!object(item))return path;
    if(typeof item.id!=='string'||!item.id.trim()||item.id.length>80||ids.has(item.id))return path+'.id';ids.add(item.id);
    if(typeof item.name!=='string'||!item.name.trim()||item.name.length>80||names.has(item.name.trim().toLocaleLowerCase()))return path+'.name';names.add(item.name.trim().toLocaleLowerCase());
    for(const [key,max] of [['quantity',10000],['width',1200],['depth',120],['height',600],['layers',20]] as const){
      const n=item[key];if(typeof n!=='number'||!Number.isFinite(n)||n<(key==='quantity'?0:key==='layers'?1:.125)||n>max||(['quantity','layers'].includes(key)&&!Number.isInteger(n)))return path+'.'+key;
    }
    if(!['shelf','drawer','hanging'].includes(item.method as string))return path+'.method';
    if(!['hanging','folded','shoes','accessories'].includes(item.category as string))return path+'.category';
    if(typeof item.rotate!=='boolean')return path+'.rotate';
    if(item.collection!==undefined&&!['jewelry','folded','custom'].includes(item.collection as string))return path+'.collection';
    if(item.method==='hanging'&&item.layers!==1)return path+'.layers: hanging collections use one layer';
    if(item.mustFit!==undefined&&typeof item.mustFit!=='boolean')return path+'.mustFit';
    if(item.weightKg!==undefined&&(typeof item.weightKg!=='number'||!Number.isFinite(item.weightKg)||item.weightKg<0||item.weightKg>1000))return path+'.weightKg';
  }
  return null;
}
export function canonicalStorageItems(items:StorageItem[]):StorageItem[]{
  return items.map(({id,name,quantity,width,depth,height,method,category,rotate,layers,collection,weightKg,mustFit})=>({id,name:name.trim(),quantity,width,depth,height,method,category,rotate,layers,...(collection?{collection}:{}),...(mustFit!==undefined?{mustFit}:{}),...(weightKg!==undefined?{weightKg}:{})}));
}
/** Each item's envelope includes access clearance. Uniform rotation is permitted
 * within a bay; rows and layers are explicitly requested, never inferred from volume. */
export function packItems(item:StorageItem,width:number,depth:number,height:number):number {
  if(![width,depth,height].every(n=>Number.isFinite(n)&&n>0))return 0;
  const layers=Math.min(item.layers,Math.floor((height+1e-8)/item.height));
  const grid=(w:number,d:number)=>Math.floor((width+1e-8)/w)*Math.floor((depth+1e-8)/d);
  return Math.max(0,layers*Math.max(grid(item.width,item.depth),item.rotate?grid(item.depth,item.width):0));
}
function shelfCapacity(item:StorageItem,width:number,depth:number,p:PlanningOptions){
  const supports=shelfSupportOffsets(width,p.supportSpan);
  const orientations=[[item.width,item.depth],...(item.rotate?[[item.depth,item.width]]:[])];
  return Math.max(0,...orientations.map(([w,d])=>supportedShelfCount(width,supports,w)*Math.floor((depth+1e-8)/d)*item.layers));
}
/** The manual editor uses the same rotation, supports, tolerances and layers as allocation. */
export function measuredShelfCapacity(item:StorageItem,width:number,depth:number,opening:number,p:PlanningOptions){
 const envelope=measuredEnvelope(item,p);
 return opening+1e-8>=envelope.height*envelope.layers?shelfCapacity(envelope,width,depth,p):0;
}
function columnModel(item:StorageItem,width:number,height:number,depth:number,p:PlanningOptions){
  if(item.method==='hanging')return {capacity:depth>=item.depth+2&&height>=item.height+2.5?Math.floor(Math.max(0,width-4)/item.width):0,rows:1,opening:item.height};
  const opening=Math.max(item.method==='drawer'?2:1,item.height*item.layers);
  const pitch=opening+(item.method==='drawer'?2:1);
  const rows=Math.max(0,Math.min(item.method==='drawer'?24:128,Math.floor((height-(item.method==='drawer'?3:2))/pitch)));
  const side=p.fabrication?.drawerSideThickness??.25;
  const runner=p.hardware?runnerGeometry(width,depth,opening+1,p):null;
  const capacity=item.method==='drawer'?(p.hardware?(runner?packItems(item,runner.width-2*side,runner.depth-2*side,opening):0):packItems(item,width-4-2*side,depth-6-2*side,opening)):shelfCapacity(item,width,depth,p);
  return {capacity,rows,opening};
}
/** Frozen sampled-width incumbent retained so refinement cannot discard an
 * arrangement merely because a locally tighter column changes later allocation. */
export function sampledColumnWidth(item:StorageItem,height:number,depth:number,maxWidth:number,p:PlanningOptions):number{
  item=measuredEnvelope(item,p);
 const minimum=Math.max(item.method==='drawer'?14:12,4+(item.rotate&&item.method!=='hanging'?Math.min(item.width,item.depth):item.width));if(maxWidth<minimum)return 0;let best=0,provided=0;
 for(let i=0;i<=64;i++){const width=minimum+(maxWidth-minimum)*i/64,model=columnModel(item,width,height,depth,p),capacity=model.capacity*model.rows;if(capacity>=item.quantity&&capacity>0)return width;if(capacity>provided){best=width;provided=capacity;}}return best;
}
/** Enumerate capacity thresholds instead of sampling arbitrary widths. Shelf
 * thresholds include every support-bay regime; rotation is uniform per bay. */
export function customColumnWidth(item:StorageItem,height:number,depth:number,maxWidth:number,p:PlanningOptions):number{
  item=measuredEnvelope(item,p);
  const minimum=Math.max(item.method==='drawer'?14:12,4+(item.rotate&&item.method!=='hanging'?Math.min(item.width,item.depth):item.width));
  if(maxWidth<minimum||item.quantity<=0)return 0;
  const rows=columnModel(item,minimum,height,depth,p).rows;if(!rows)return 0;
  const widths=new Set<number>([minimum,maxWidth]),side=p.fabrication?.drawerSideThickness??.25;
  const orientations=[[item.width,item.depth],...(item.rotate&&item.method!=='hanging'?[[item.depth,item.width]]:[])];
  if(item.method==='hanging'){widths.add(4+item.width*item.quantity);widths.add(4+item.width*Math.floor((maxWidth-4+1e-8)/item.width));}
  else for(const [w,d]of orientations){
    const layers=item.layers,depthCount=Math.floor(((item.method==='drawer'?depth-6-2*side:depth)+1e-8)/d);if(depthCount<=0)continue;
    if(item.method==='drawer'){
      const across=Math.ceil(item.quantity/(rows*depthCount*layers)),best=Math.floor((maxWidth-4-2*side+1e-8)/w);widths.add(4+2*side+across*w);widths.add(4+2*side+best*w);
    }else for(let bays=1;bays<=Math.ceil(Math.max(0,maxWidth-4)/(p.supportSpan??32));bays++){
      const end=Math.min(maxWidth,4+bays*(p.supportSpan??32)),best=Math.floor((end-4-(bays-1)+1e-8)/(bays*w)),needed=Math.ceil(item.quantity/(rows*bays*depthCount*layers));
      widths.add(4+(bays-1)+bays*best*w);widths.add(4+(bays-1)+bays*needed*w);
    }
  }
  let fallback=0,fallbackCapacity=0;
  for(const width of [...widths].filter(w=>w>=minimum-1e-8&&w<=maxWidth+1e-8).sort((a,b)=>a-b)){
    const model=columnModel(item,width,height,depth,p),capacity=model.capacity*model.rows;
    if(capacity>=item.quantity&&capacity>0)return width;
    if(capacity>fallbackCapacity){fallback=width;fallbackCapacity=capacity;}
  }
  return fallback;
}
export function customColumn(item:StorageItem,width:number,height:number,depth:number,p:PlanningOptions):ClosetZone[] {
  item=measuredEnvelope(item,p);
  if(item.quantity<=0||width<=4||height<=0)return [];
  const model=columnModel(item,width,height,depth,p);
  if(!model.capacity||!model.rows)return [];
  const base={storageItemId:item.id,x:0,y:3,width,height,contentLabel:`${item.name} · ${item.quantity} items`};
  if(item.method==='hanging')return [{...base,type:'long-hang',rods:[{storageItemId:item.id,height:3+item.height+Math.min(2,height-item.height-2.5),depth:depth-2,length:width-4,purpose:'measured hanging'}]}];
  const rows=Math.min(model.rows,Math.ceil(item.quantity/model.capacity));
  if(item.method==='drawer'){const runner=p.hardware?runnerGeometry(width,depth,model.opening+1,p):null;return [{...base,type:'drawers',drawers:Array.from({length:rows},(_,index)=>({storageItemId:item.id,position:5+index*(model.opening+2),width:runner?.width??width-4,depth:runner?.depth??depth-6,...(runner??{}),height:model.opening+1,purpose:'measured collection'}))}];}
  return [{...base,type:'top-shelves',supports:shelfSupportOffsets(width,p.supportSpan),shelves:Array.from({length:rows},(_,index)=>({storageItemId:item.id,height:2+index*(model.opening+1),depth,spacing:model.opening,count:model.capacity,purpose:'measured collection'}))}];
}
export function customStorageRows(items:StorageItem[]=[],zones:ClosetZone[]=[],p:PlanningOptions={}){
  return items.map(raw=>{const item=measuredEnvelope(raw,p);return ({itemId:item.id,...(item.mustFit?{mustFit:true}:{}),category:item.category,label:`Measured: ${item.name}`,required:item.quantity,unit:'items',available:zones.reduce((sum,zone)=>{
    if(zone.storageItemId!==item.id)return sum;
    if(item.method==='hanging')return sum+(zone.rods??[]).filter(r=>r.storageItemId===item.id&&r.depth>=item.depth&&r.height-zone.y>=item.height).reduce((n,r)=>n+Math.floor(r.length/item.width),0);
    if(item.method==='drawer')return sum+(zone.drawers??[]).filter(d=>d.storageItemId===item.id).reduce((n,d)=>n+packItems(item,d.width-2*(d.sideThickness??p.fabrication?.drawerSideThickness??.25),d.depth-2*(d.sideThickness??p.fabrication?.drawerSideThickness??.25),d.height-1),0);
    return sum+(zone.shelves??[]).filter(s=>s.storageItemId===item.id&&s.spacing>=item.height*item.layers).reduce((n,s)=>n+Math.min(s.count,shelfCapacity(item,zone.width,s.depth,p)),0);
  },0)});});
}
