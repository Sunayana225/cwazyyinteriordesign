import type {ClosetLayout} from '@/types/closet';
import {storageFootprints} from './planning';
import {corners} from './wallSegments';
import type {RoomPoint} from './roomOutline';
import {configuredDoors} from './doorSettings';
import {doorDistance} from './doorGeometry';
const distance=(p:RoomPoint,a:RoomPoint,b:RoomPoint)=>{const x=b.x-a.x,y=b.y-a.y,t=Math.max(0,Math.min(1,((p.x-a.x)*x+(p.y-a.y)*y)/(x*x+y*y||1)));return Math.hypot(p.x-a.x-t*x,p.y-a.y-t*y);};
const orient=(p:RoomPoint,q:RoomPoint,r:RoomPoint)=>Math.sign((q.x-p.x)*(r.y-p.y)-(q.y-p.y)*(r.x-p.x));
const onSegment=(p:RoomPoint,q:RoomPoint,r:RoomPoint)=>Math.min(p.x,q.x)-1e-9<=r.x&&r.x<=Math.max(p.x,q.x)+1e-9&&Math.min(p.y,q.y)-1e-9<=r.y&&r.y<=Math.max(p.y,q.y)+1e-9;
const segmentsCross=(p:RoomPoint,q:RoomPoint,r:RoomPoint,s:RoomPoint)=>{const o1=orient(p,q,r),o2=orient(p,q,s),o3=orient(r,s,p),o4=orient(r,s,q);return o1!==o2&&o3!==o4||(o1===0&&onSegment(p,q,r))||(o2===0&&onSegment(p,q,s))||(o3===0&&onSegment(r,s,p))||(o4===0&&onSegment(r,s,q));};
/** True footprint separation. Crossing/overlapping edges are zero, not the endpoint distance. */
const polygonGap=(p:RoomPoint[],q:RoomPoint[])=>{let best=Infinity;for(let i=0;i<p.length;i++){const a=p[i],b=p[(i+1)%p.length];for(let j=0;j<q.length;j++){const c=q[j],e=q[(j+1)%q.length];if(segmentsCross(a,b,c,e))return 0;best=Math.min(best,distance(a,c,e),distance(b,c,e),distance(c,a,b),distance(e,a,b));}}return best;};
export function toleranceReport(layout:ClosetLayout){
 const t=layout.planning?.tolerances,issues:string[]=[],notices:string[]=[];
 if(!t)return {active:false,issues,notices,status:'not-configured',minimumBoundaryGap:null as number|null};
 const w=layout.roomDimensions?.roomWidth??layout.dimensions.width,d=layout.roomDimensions?.roomDepth??layout.dimensions.depth,outline=layout.planning?.roomOutline??[{x:0,y:0},{x:w,y:0},{x:w,y:d},{x:0,y:d}];
 const gap=t.siteError+t.installationGap+t.movement+t.cutError,values:number[]=[];
 for(const wall of layout.walls)for(const z of wall.zones){
  for(const win of layout.planning?.windows??[])if(win.wall===wall.wallId){const separation=Math.hypot(Math.max(0,win.offset-z.x-z.width,z.x-win.offset-win.width),Math.max(0,win.sill-z.y-z.height,z.y-win.sill-win.height));if(separation+1e-5<gap)issues.push(`${wall.label}: clearance to window ${win.label||win.id} is below the entered allowance.`);}
  const profile=layout.planning?.walls?.[wall.wallId]?.ceilingProfile;
  if(profile?.length){const at=(x:number)=>{if(x<=profile[0].offset)return profile[0].height;for(let i=1;i<profile.length;i++)if(x<=profile[i].offset){const a=profile[i-1],b=profile[i];return a.height+(b.height-a.height)*(x-a.offset)/(b.offset-a.offset);}return profile[profile.length-1].height;},slope=profile.reduce((n,p,i)=>i?Math.max(n,Math.abs((p.height-profile[i-1].height)/(p.offset-profile[i-1].offset))):n,0),roof=Math.min(at(z.x),at(z.x+z.width),...profile.filter(p=>p.offset>z.x&&p.offset<z.x+z.width).map(p=>p.height));if(roof-z.y-z.height+1e-5<gap+slope*t.siteError)issues.push(`${wall.label}: roof clearance is below the entered vertical and profile-position uncertainty allowance.`);}
 }
 for(const box of storageFootprints(layout)){
  const poly=corners(box),nearest=polygonGap(poly,outline);
  values.push(nearest);if(nearest+1e-5<gap)issues.push(`${box.label}: boundary gap ${nearest.toFixed(3)} in is below the ${gap.toFixed(3)} in combined site/installation/movement/cutting allowance.`);
  for(const obstacle of layout.planning?.obstacles??[]){const separation=polygonGap(poly,corners(obstacle));if(separation+1e-5<gap)issues.push(`${box.label}: gap to ${obstacle.label} is below the entered allowance.`);}
  for(const door of configuredDoors(layout.planning))if(doorDistance(box,door,{width:w,depth:d})+1e-5<gap)issues.push(`${box.label}: clearance to ${door.label} is below the entered allowance (conservative door envelope for angled cabinets).`);
 }
 if(t.cutError||t.materialError)notices.push('Measured collection packing also reserves cutting and mating-panel uncertainty; drawer organizers and folded/tie capacities use reduced inner envelopes. Standard hanging, footwear and bag reference-size capacities remain nominal and need project-specific measurement checks.');
 if(t.itemError>0)notices.push(`Measured collection dimensions are enlarged by ${t.itemError} in per dimension before packing. Standard wardrobe counts still use their displayed reference envelopes; measure unusual belongings.`);
 if(t.materialError>0&&!layout.planning?.hardware)notices.push('Material thickness uncertainty is recorded; runner binding cannot be checked without product dimensions.');
 notices.push('Movement is a user-entered allowance, not a moisture prediction. Worst-case ranges assume independent bounded errors, not probability distributions or code compliance.');
 return {active:true,issues:[...new Set(issues)],notices,status:issues.length?'allowance-conflicts':t.cutError||t.materialError?'partially-checked':'checked-for-entered-allowances',minimumBoundaryGap:values.length?Math.min(...values):null};
}
