export interface ElevationCallout {y:number;main:string;sub:string;above:boolean;}
/** Move text upward when levels project too close together, retaining the true
 * measured anchor for a leader. Text bounds include font ascenders/descenders. */
export function placeElevationCallouts(entries:ElevationCallout[]){
  let lowerTop=Infinity;
  return [...entries].sort((a,b)=>b.y-a.y).map(entry=>{
    const top=entry.above?-22:-12,bottom=entry.above?-3:11;
    const labelY=Math.min(entry.y,lowerTop-5-bottom);
    lowerTop=labelY+top;
    return {...entry,labelY};
  });
}
