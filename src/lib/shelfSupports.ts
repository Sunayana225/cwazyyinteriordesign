import type {ClosetZone,PlanningOptions,ShoeCollection} from '@/types/closet';
import {bagDimensions,shoePairWidths} from './fitMeasurements';

export function shelfSupportOffsets(width:number,span=32):number[]{
  const clear=Math.max(0,width-4);
  if(!Number.isFinite(clear)||!Number.isFinite(span)||span<=0||clear<=span)return [];
  const bays=Math.ceil(clear/span),bayWidth=(clear-(bays-1))/bays;
  return Array.from({length:bays-1},(_,i)=>2+(i+1)*bayWidth+i);
}

/** Support offsets mark the left edge of a one-inch divider, as in the elevation.
 * Items must fit within one clear bay; they cannot straddle a divider. */
export function supportedShelfCount(width:number,supports:number[],itemWidth:number):number {
  if(!Number.isFinite(width)||!Number.isFinite(itemWidth)||width<=4||itemWidth<=0)return 0;
  let start=2,count=0;
  for(const offset of [...supports].filter(n=>Number.isFinite(n)&&n>2&&n<width-2).sort((a,b)=>a-b)){
    count+=Math.floor(Math.max(0,offset-start)/itemWidth+1e-9);
    start=Math.max(start,offset+1);
  }
  return count+Math.floor(Math.max(0,width-2-start)/itemWidth+1e-9);
}

export function withShelfSupports(zones:ClosetZone[],planning:PlanningOptions):ClosetZone[]{
  const span=planning.supportSpan??32,shoes=shoePairWidths(planning);
  return zones.map(zone=>{
    const clearWidth=Math.max(0,zone.width-4);
    if(!zone.shelves||clearWidth<=span)return zone;
    const supports=shelfSupportOffsets(zone.width,span);
    return {...zone,supports,shelves:zone.shelves.map(shelf=>{
      if(shelf.storageItemId)return shelf;
      const itemWidth=Object.prototype.hasOwnProperty.call(shoes,shelf.purpose)?shoes[shelf.purpose as keyof ShoeCollection]:shelf.purpose==='bags'?bagDimensions(planning).width:shelf.purpose==='belts'?2:12;
      return {...shelf,count:Math.min(shelf.count,supportedShelfCount(zone.width,supports,itemWidth))};
    })};
  });
}
