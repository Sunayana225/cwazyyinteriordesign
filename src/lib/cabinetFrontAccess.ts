import type {CupboardElement} from './freeform';
import type {CabinetFront} from './cabinetFittings';
type Rect={x:number;y:number;width:number;height:number};
export const frontIntersects=(a:Rect,b:Rect)=>a.x<b.x+b.width-.001&&a.x+a.width>b.x+.001&&a.y<b.y+b.height-.001&&a.y+a.height>b.y+.001;
/** Projected leaf obstruction at the selected pose, not just an open/closed flag. */
export function frontBlocksRect(element:Rect&{front?:CabinetFront},rect:Rect):boolean {
 const f=element.front;if(!f||!frontIntersects(element,rect))return false;
 if(f.kind==='fixed')return true;if(f.kind!=='sliding')return f.opening<100;
 const leaf=element.width/2,shift=f.opening/100*(leaf-.125);
 return [0,1].some(i=>frontIntersects({...element,x:element.x+i*leaf+.125+(f.hinge==='right'&&i===0?shift:f.hinge==='left'&&i===1?-shift:0),width:leaf-.25},rect));
}
export function overlayFrontIssues(elements:CupboardElement[]):string[]{
 const issues:string[]=[];
 for(const front of elements.filter(e=>e.frontOnly))for(const child of elements.filter(e=>!e.frontOnly&&frontIntersects(front,e))){
  const name=front.label||'Independent front';
  if(child.front)issues.push(`${name}: another front already covers ${child.label||'the storage element'}. Remove one front.`);
  if(front.front?.kind==='fixed'&&(child.kind!=='open'||child.fitting))issues.push(`${name}: a fixed panel covers usable storage. Choose an opening front.`);
  const moving=child.kind==='drawer'||child.fitting&&child.fitting.kind!=='corner-carousel';
  const rect={...child,x:child.x+(child.kind==='drawer'?2:1),width:Math.max(1,child.width-(child.kind==='drawer'?4:2))};
  if(moving&&front.front?.kind==='sliding'&&(['left','right'] as const).every(hinge=>frontBlocksRect({...front,front:{...front.front!,hinge,opening:100}},rect)))issues.push(`${name}: the sliding opening cannot expose ${child.label||'the moving compartment'} fully.`);
  if(child.fitting&&child.fitting.kind!=='corner-carousel'&&child.fitting.position>0&&frontBlocksRect(front,rect))issues.push(`${name}: open the covering front before deploying ${child.label||'the fitting'}.`);
 }
 return issues;
}
