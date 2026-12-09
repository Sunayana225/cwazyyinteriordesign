import type {ClosetConfiguration,ClosetLayout,ClosetWall} from '@/types/closet';
import {cupboardFitIssues,elementsOverlap,type CupboardElement} from './freeform';
import {reviewElements,transferElement,usableElementDepth,type ElementDesigns} from './spatialElements';
import {distinctCandidates} from './boundedSearch';
export interface AlignmentGuide {wallId:ClosetWall['wallId'];axis:'x'|'y';value:number;}
export type ElementAlignment='left'|'centre'|'right'|'bottom'|'middle'|'top';
/** Precise alignment is explicit; the normal collision review still checks the draft. */
export function elementAlignment(element:CupboardElement,wall:ClosetWall,alignment:ElementAlignment):{x?:number;y?:number}|null{
 if(element.locked)return null;
 const floor=wall.wallId==='island-unit'?0:3,top=wall.height-(wall.wallId==='island-unit'?1.5:0);
 if(![element.width,element.height,wall.width,top].every(Number.isFinite)||element.width>wall.width||element.height>top-floor)return null;
 switch(alignment){
  case 'left':return {x:0};case 'centre':return {x:(wall.width-element.width)/2};case 'right':return {x:wall.width-element.width};
  case 'bottom':return {y:floor};case 'middle':return {y:floor+(top-floor-element.height)/2};case 'top':return {y:top-element.height};
 }
}
export function snapElement(element:CupboardElement,wall:ClosetWall,others:CupboardElement[],resize:boolean,threshold=1,enabled=true){
 const guides:AlignmentGuide[]=[];if(!enabled)return {element,guides};
 const floor=wall.wallId==='island-unit'?0:3,top=wall.height-(wall.wallId==='island-unit'?1.5:0);
 const xs=[0,wall.width/2,wall.width],ys=[floor,(floor+top)/2,top];
 for(const e of others.filter(e=>e.id!==element.id&&!!e.frontOnly===!!element.frontOnly)){xs.push(e.x,e.x+e.width/2,e.x+e.width);ys.push(e.y,e.y+e.height/2,e.y+e.height);}
 const best=(anchors:number[],targets:number[],valid:(delta:number)=>boolean)=>{let result:{delta:number;value:number}|null=null;for(const value of targets)for(const anchor of anchors){const delta=value-anchor;if(valid(delta)&&Math.abs(delta)<=threshold&&(!result||Math.abs(delta)<Math.abs(result.delta)-1e-8))result={delta,value};}return result;};
 const x=best(resize?[element.x+element.width]:[element.x,element.x+element.width/2,element.x+element.width],xs,delta=>resize?element.width+delta>=1&&element.x+element.width+delta<=wall.width+.001:element.x+delta>=0&&element.x+delta+element.width<=wall.width+.001),y=best(resize?[element.y+element.height]:[element.y,element.y+element.height/2,element.y+element.height],ys,delta=>resize?element.height+delta>=1&&element.y+element.height+delta<=top+.001:element.y+delta>=floor-.001&&element.y+delta+element.height<=top+.001);
 const next={...element};if(x){if(resize)next.width=Math.max(1,next.width+x.delta);else next.x+=x.delta;guides.push({wallId:wall.wallId,axis:'x',value:x.value});}if(y){if(resize)next.height=Math.max(1,next.height+y.delta);else next.y+=y.delta;guides.push({wallId:wall.wallId,axis:'y',value:y.value});}
 return {element:next,guides};
}
export function elementCollisions(base:ClosetLayout,designs:ElementDesigns){
 const keys:string[]=[],messages:string[]=[];
 for(const wall of base.walls){const design=designs[wall.wallId];if(!design)continue;for(const [i,e] of design.elements.entries()){
  const issues=cupboardFitIssues({...design,elements:[e]},wall,base.planning,{floor:wall.wallId==='island-unit'?0:3,depth:usableElementDepth(wall,base.planning)});
  if(issues.length){keys.push(`${wall.wallId}:${i}`);messages.push(...issues);}
  for(const [j,other] of design.elements.slice(0,i).entries())if(elementsOverlap(e,other)){keys.push(`${wall.wallId}:${i}`,`${wall.wallId}:${j}`);messages.push(`${e.label||e.kind} overlaps ${other.label||other.kind} on ${wall.label}.`);}
 }}return {keys:[...new Set(keys)],messages:[...new Set(messages)]};
}
export interface PlacementOptions {wall?:ClosetWall['wallId'];preserveSize?:boolean;excludeUnchanged?:boolean;}
export function* placementSearchSteps(config:ClosetConfiguration,base:ClosetLayout,designs:ElementDesigns,selection:{wall:ClosetWall['wallId'];id:string},options:PlacementOptions={}){
 const element=designs[selection.wall]?.elements.find(e=>e.id===selection.id);if(!element||element.locked)return [];
 const candidates:Array<{wall:ClosetWall['wallId'];x:number;y:number;width:number;height:number;title:string;distance:number}>=[];
 for(const wall of base.walls){const design=designs[wall.wallId];if(!design||(options.wall&&options.wall!==wall.wallId)||(wall.wallId!==selection.wall&&design.elements.length>=100))continue;const floor=wall.wallId==='island-unit'?0:3,top=wall.height-(wall.wallId==='island-unit'?1.5:0);
  const widths=[element.width,...(!options.preserveSize&&element.width>wall.width?[wall.width]:[])],heights=[element.height,...(!options.preserveSize&&element.height>top-floor?[top-floor]:[])];
  for(const width of widths)for(const height of heights){const xs=[Math.max(0,Math.min(element.x,wall.width-width)),0,wall.width-width],ys=[Math.max(floor,Math.min(element.y,top-height)),floor,top-height];
   for(const other of design.elements.filter(e=>e.id!==element.id)){xs.push(other.x+other.width,other.x-width);ys.push(other.y+other.height,other.y-height);}
   for(const x of distinctCandidates(xs,String,x=>Math.abs(x-element.x),30))for(const y of distinctCandidates(ys,String,y=>Math.abs(y-element.y),30)){
    if(x<0||y<floor||width<1||height<1||x+width>wall.width+.001||y+height>top+.001)continue;
    if(options.excludeUnchanged&&wall.wallId===selection.wall&&x===element.x&&y===element.y&&width===element.width&&height===element.height)continue;
    const placed={...element,x,y,width,height};if(design.elements.some(other=>other.id!==element.id&&elementsOverlap(placed,other)))continue;if(cupboardFitIssues({...design,elements:[placed]},wall,config.planning,{floor,depth:usableElementDepth(wall,base.planning)}).length)continue;
    candidates.push({wall:wall.wallId,x,y,width,height,title:`${width!==element.width||height!==element.height?'Resize and place':'Place'} on ${wall.label} at ${x.toFixed(2)}, ${y.toFixed(2)} in${width!==element.width||height!==element.height?` (${width.toFixed(2)} × ${height.toFixed(2)} in)`:''}`,distance:Math.abs(x-element.x)+Math.abs(y-element.y)+(wall.wallId===selection.wall?0:1000)+Math.abs(width-element.width)*10+Math.abs(height-element.height)*10});
   }
  }
 }
 const result:Array<{designs:ElementDesigns;title:string;score:number;wall:ClosetWall['wallId']}>=[];
 for(const candidate of distinctCandidates(candidates,c=>JSON.stringify([c.wall,c.x,c.y,c.width,c.height]),c=>c.distance,24)){const designsNext=transferElement(designs,selection.wall,element.id,candidate.wall,{x:candidate.x,y:candidate.y,width:candidate.width,height:candidate.height});const reviewed=reviewElements(config,base,designsNext);if(!reviewed.errors.length){result.push({designs:designsNext,title:candidate.title,score:reviewed.score,wall:candidate.wall});if(result.length===3)break;}yield;}
 return result;
}

/** Synchronous API for workers and checked placement tools. The iterator also lets
 * compatible browsers yield between expensive full-layout candidate reviews. */
export function suggestElementPlacements(...args:Parameters<typeof placementSearchSteps>){
 const search=placementSearchSteps(...args);let step=search.next();while(!step.done)step=search.next();return step.value;
}
