import type {ClosetLayout} from '@/types/closet';
import {packItems,measuredEnvelope} from './customStorage';
export interface HardwareFinding {id:string;kind:'geometry'|'stock'|'load'|'evidence'|'price';message:string;}
/** Verify final drawer geometry against imported equations independently of runner
 * selection. SKU assignment alone never establishes compatibility. */
export function hardwareReport(layout:ClosetLayout,now=new Date()){
 const h=layout.planning?.hardware,issues:HardwareFinding[]=[],notices:string[]=[],counts=new Map<string,number>();
 const add=(id:string,kind:HardwareFinding['kind'],message:string)=>issues.push({id,kind,message});
 if(!h)return {evidence:null,active:false,issues,notices,lines:[],currency:null,total:0,status:'not-configured'};
 const p=layout.planning!,t=p.tolerances,cut=t?.cutError??0,material=t?.materialError??0,panel=p.fabrication?.panelThickness??.75;
 let drawers=0;
 for(const wall of layout.walls)for(const [zi,zone]of wall.zones.entries()){
  if(zone.type==='drawers'&&!zone.drawers?.length)add(`${wall.wallId}:${zi}`,'geometry',`${wall.label}: requested drawer section has no compatible runner assembly.`);
  for(const [di,d]of(zone.drawers??[]).entries()){
   drawers++;const id=`${wall.wallId}:${zi}:${di}`,r=h.runners.find(r=>r.sku===d.runnerSKU);
   if(!r){add(id,'geometry',`${id}: drawer has no catalog runner.`);continue;}
   counts.set(r.sku,(counts.get(r.sku)??0)+1);for(const c of r.requires)counts.set(c.sku,(counts.get(c.sku)??0)+c.quantity);
   const side=d.sideThickness??p.fabrication?.drawerSideThickness??.25,opening=zone.width-2*panel,deduction=opening-(d.width-2*side),spread=2*cut+4*material;
   const usable=wall.unitDepth-(p.walls?.[wall.wallId]?.baseboard??0)-(p.fabrication?.backThickness??0);
   if(deduction-spread<r.deductionMin-1e-6||deduction+spread>r.deductionMax+1e-6)add(id+':width','geometry',`${id}: worst-case cabinet-to-inner-drawer deduction ${(deduction-spread).toFixed(3)}–${(deduction+spread).toFixed(3)} in is outside ${r.deductionMin}–${r.deductionMax} in.`);
   if(Math.abs(d.depth-r.drawerLength)>1e-6||cut>r.lengthTolerance+1e-6||r.cabinetDepth+cut+material>usable+1e-6||d.height-cut<r.minimumHeight-1e-6||opening-cut-2*material<r.openingMin-1e-6||opening+cut+2*material>r.openingMax+1e-6||side-material<r.sideMin-1e-6||side+material>r.sideMax+1e-6||d.width>opening+1e-6||d.extension!==r.extension)add(id+':envelope','geometry',`${id}: runner length, opening, thickness, height, travel or cabinet depth is incompatible.`);
   if(h.selection!=='auto'&&r.sku!==h.selection)add(id+':selection','geometry',`${id}: runner differs from the selected product.`);
   if(h.grossDrawerKg!==null&&h.grossDrawerKg>r.grossRatedKg)add(id+':load','load',`${id}: entered gross drawer load exceeds the runner rating.`);
   const raw=p.storageItems?.find(item=>item.id===d.storageItemId);
   if(raw?.weightKg!==undefined){const item=measuredEnvelope(raw,p),contents=Math.min(item.quantity,packItems(item,d.width-2*side,d.depth-2*side,d.height-1))*item.weightKg!;if(contents>r.grossRatedKg+1e-7||h.grossDrawerKg!==null&&contents>h.grossDrawerKg+1e-7)add(id+':contents','load',`${id}: measured contents at planned drawer capacity weigh ${contents.toFixed(2)} kg before box/front/organizer weight; this exceeds the runner rating or entered gross load.`);}
  }
 }
 if(!drawers)notices.push('No modeled drawers: runner compatibility has not been demonstrated.');
 if(h.grossDrawerKg===null)notices.push('Gross drawer load is unverified. Include the box, front, organizer and contents before checking the runner rating.');
 if(now.toISOString().slice(0,10)>h.validUntil)add('catalog-expired','evidence','Hardware catalog validity has expired; refresh product, price and stock evidence.');
 const lines=[...counts].map(([sku,quantity])=>{const product=h.runners.find(r=>r.sku===sku)??h.components.find(c=>c.sku===sku)!;if(quantity>product.stock)add(sku+':stock','stock',`${sku}: ${quantity} assemblies/components needed; ${product.stock} listed in stock.`);if(product.price<=0)add(sku+':price','price',`${sku}: price is unconfirmed.`);return {sku,name:product.name,quantity,unitPrice:product.price,total:Math.round(quantity*product.price*100)/100};});
 const physical=issues.filter(i=>['geometry','load','stock'].includes(i.kind));
 return {evidence:{supplier:h.supplier,revision:h.revision,source:h.source,validUntil:h.validUntil,retrievedFrom:h.retrievedFrom,retrievedAt:h.retrievedAt},active:true,issues,notices,lines,currency:h.currency,total:Math.round(lines.reduce((n,l)=>n+l.total,0)*100)/100,status:physical.length?'incompatible':issues.length?'requires-review':h.grossDrawerKg===null||!drawers?'dimensions-checked-load-unverified':'checked-against-imported-data'};
}
