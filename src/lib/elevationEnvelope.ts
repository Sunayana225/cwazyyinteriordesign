import type {PlanningOptions,ClosetWall} from '@/types/closet';
type Profile=NonNullable<NonNullable<PlanningOptions['walls']>[ClosetWall['wallId']]>['ceilingProfile'];
export function ceilingAt(profile:Profile,x:number,fallback:number):number{
  if(!profile?.length)return fallback;
  if(x<=profile[0].offset)return profile[0].height;
  for(let i=1;i<profile.length;i++)if(x<=profile[i].offset){const a=profile[i-1],b=profile[i];return a.height+(b.height-a.height)*(x-a.offset)/(b.offset-a.offset);}
  return profile[profile.length-1].height;
}
export function ceilingMinimum(profile:Profile,start:number,end:number,fallback:number){
  return Math.min(fallback,ceilingAt(profile,start,fallback),ceilingAt(profile,end,fallback),...(profile??[]).filter(point=>point.offset>start&&point.offset<end).map(point=>point.height));
}
export interface ElevationBand {start:number;end:number;bottom:number;top:number;}
/** Available local rectangles beneath a measured roof and around openings. The
 * stepped modules stay below the lowest roof point across their complete width. */
export function elevationBands(start:number,end:number,top:number,floorOffset:number,profile:Profile,windows:NonNullable<PlanningOptions['windows']>,fitAround:boolean):ElevationBand[]{
  const cuts=new Set([start,end]);
  for(const point of profile??[])if(point.offset>start&&point.offset<end)cuts.add(point.offset);
  if(profile?.length)for(let x=start+24;x<end;x+=24)cuts.add(x);
  if(fitAround)for(const window of windows)for(const x of [window.offset,window.offset+window.width])if(x>start&&x<end)cuts.add(x);
  const xs=[...cuts].sort((a,b)=>a-b),bands:ElevationBand[]=[];
  for(let i=1;i<xs.length;i++){
    const a=xs[i-1],b=xs[i],ceiling=ceilingMinimum(profile,a,b,top+floorOffset)-floorOffset;
    const blocked=fitAround?windows.filter(w=>w.offset<b&&w.offset+w.width>a).map(w=>[Math.max(3,w.sill-floorOffset),Math.min(top,ceiling,w.sill+w.height-floorOffset)] as [number,number]).filter(([lo,hi])=>hi>lo).sort((u,v)=>u[0]-v[0]):[];
    let bottom=3;const limit=Math.min(top,ceiling);
    for(const [lo,hi] of blocked){if(lo>bottom&&Math.min(lo,limit)>bottom)bands.push({start:a,end:b,bottom,top:Math.min(lo,limit)});bottom=Math.max(bottom,hi);}
    if(limit>bottom)bands.push({start:a,end:b,bottom,top:limit});
  }
  return bands;
}
