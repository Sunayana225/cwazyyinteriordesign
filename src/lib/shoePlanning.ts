import type {ShelfConfig,ShoeCollection} from '@/types/closet';
import {ELEMENT_FIT,SHOE_SPACING} from './design';
import {shoePairWidths,shoeLengths} from './fitMeasurements';
import {shelfSupportOffsets,supportedShelfCount} from './shelfSupports';
const ORDER: Array<keyof ShoeCollection> = ['boots','heels','sneakers','flats'];
interface ShoeFit {pairWidths?:Partial<ShoeCollection>;lengths?:Partial<ShoeCollection>;usableDepth?:number;supportSpan?:number;}
/** Each row is a physical board with pair capacity; clearance excludes its one-inch allowance. */
export function shoeShelves(inventory:ShoeCollection,height:number,width:number,clearances?:ShoeCollection,fit:ShoeFit={}):ShelfConfig[]{
 const shelves:ShelfConfig[]=[];let bottom=2;
 if(!Number.isFinite(height)||!Number.isFinite(width)||height<=0||width<=4)return shelves;
 const widths=shoePairWidths({shoePairWidths:fit.pairWidths}),lengths=shoeLengths({shoeLengths:fit.lengths}),depth=fit.usableDepth??12;
 const supports=shelfSupportOffsets(width,fit.supportSpan);
 const kinds=ORDER.map(kind=>({kind,quantity:inventory[kind],capacity:supportedShelfCount(width,supports,widths[kind]),depth:Math.max(ELEMENT_FIT['shoe-shelves'].depth,lengths[kind]),opening:clearances?.[kind]??SHOE_SPACING[kind],rows:0}))
  .filter(k=>Number.isFinite(depth)&&k.depth<=depth&&Number.isFinite(k.quantity)&&k.quantity>0&&Number.isFinite(k.opening)&&k.opening>0&&k.capacity>0);
 // Allocate scarce height to the least-served category. For equal coverage,
 // prefer the smaller opening so one tall category cannot consume every row.
 // This is a deterministic fair-share heuristic, not a global optimum.
 let remaining=height-3;
 while(true){
  const next=kinds.filter(k=>k.rows*k.capacity<k.quantity&&k.opening+1<=remaining+.000001)
   .sort((a,b)=>a.rows*a.capacity/a.quantity-b.rows*b.capacity/b.quantity||a.opening-b.opening||ORDER.indexOf(a.kind)-ORDER.indexOf(b.kind))[0];
  if(!next)break;
  next.rows++;remaining-=next.opening+1;
 }
 // Keep heavy/tall shoes at the bottom after deciding how many rows each gets.
 for(const k of kinds)for(let row=0;row<k.rows;row++){
  shelves.push({height:bottom,depth:k.depth,spacing:k.opening,count:k.capacity,purpose:k.kind});bottom+=k.opening+1;
 }
 return shelves;
}
/** Try only widths where capacity changes. Choose the narrowest feasible column;
 * return the available width when inventory cannot all fit, leaving shortfalls visible.
 */
export function shoeColumnWidth(inventory:ShoeCollection,height:number,maxWidth:number,clearances?:ShoeCollection,minWidth=24,fit:ShoeFit={}):number{
 const max=Math.max(0,maxWidth),min=Math.min(minWidth,max);
 const widths=shoePairWidths({shoePairWidths:fit.pairWidths}),lengths=shoeLengths({shoeLengths:fit.lengths}),depth=fit.usableDepth??12;
 const eligible=ORDER.filter(k=>Number.isFinite(depth)&&Math.max(ELEMENT_FIT['shoe-shelves'].depth,lengths[k])<=depth&&inventory[k]>0);
 if(!eligible.length)return min;
 const fits=(width:number,withSupports=true)=>{
  let needed=2;
  const supports=withSupports?shelfSupportOffsets(width,fit.supportSpan):[];
  for(const kind of eligible){
   const capacity=supportedShelfCount(width,supports,widths[kind]);
   if(capacity<1)return false;
   needed+=Math.ceil(inventory[kind]/capacity)*((clearances?.[kind]??SHOE_SPACING[kind])+1);
  }
  return needed<=height-1;
 };
 // Keep a fitting minimum; otherwise examine supported-bay capacity thresholds.
 if(fits(min))return min;
 // Ignoring dividers gives an upper bound. Failure even at that capacity can
 // safely stop early; supported capacity itself is not monotonic at bay changes.
 if(!fits(max,false))return max;
 const candidates=new Set([min,max]);
 for(const kind of eligible){
  const pairWidth=widths[kind];
  const span=typeof fit.supportSpan==='number'&&Number.isFinite(fit.supportSpan)&&fit.supportSpan>=12&&fit.supportSpan<=48?fit.supportSpan:32;
  for(let bays=1;bays<=Math.max(1,Math.ceil((max-4)/span));bays++)
   for(let pairs=1;pairs<=Math.min(inventory[kind],Math.floor(span/pairWidth),Math.floor((max-4-bays+1)/(bays*pairWidth)));pairs++){
    const width=4+bays-1+bays*pairs*pairWidth;if(width>=min&&width<=max)candidates.add(width);
   }
 }
 for(const width of [...candidates].sort((a,b)=>a-b)){
  if(fits(width))return width;
 }
 return max;
}
