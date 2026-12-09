import type {ClosetWall} from '@/types/closet';
import {canonicalCupboard,cupboardIssue,elementsOverlap,MAX_CUPBOARD_ELEMENTS,type CupboardDesign,type CupboardElement,type CupboardKind} from './freeform';
import {escapeHTML} from './design';
import {cabinetFittingElevation} from '@/renderer/CabinetFittingGeometry';
export const CANVAS_SNAP=.25;
export const snapCanvas=(value:number,step=CANVAS_SNAP)=>Math.round(value/step)*step;
export function nextElementId(elements:CupboardElement[]){let i=1;const ids=new Set(elements.map(e=>e.id));while(ids.has(`element-${i}`))i++;return `element-${i}`;}
export function designFromWall(wall:ClosetWall):CupboardDesign {
 const elements:CupboardElement[]=[];
 for(const z of wall.zones){
  if(z.drawers?.length){for(const drawer of z.drawers)elements.push({id:z.elementId??nextElementId(elements),kind:'drawer',x:z.x,y:drawer.position,width:z.width,height:drawer.height,label:drawer.label??drawer.purpose,purpose:drawer.purpose,...(z.storageItemId?{storageItemId:z.storageItemId}:{})});}
  else elements.push({id:z.elementId??nextElementId(elements),kind:z.rods?.length?(z.type==='long-hang'?'long-hang':z.rods.length>1?'double-hang':'short-hang'):z.shelves?.length?(z.type==='shoe-shelves'?'shoe-shelves':'shelves'):'open',x:z.x,y:z.y,width:z.width,height:z.height,label:z.userLabel??z.contentLabel??'',...(z.shelves?.length?{count:z.shelves.length,purpose:z.shelves[0].purpose}:{}),...(z.storageItemId?{storageItemId:z.storageItemId}:{})});
 }
 for(const element of elements){const zone=wall.zones.find(z=>z.elementId===element.id);if(zone?.frontOnly)element.frontOnly=true;if(zone?.front)element.front={...zone.front};if(zone?.fitting)element.fitting={...zone.fitting};}
 return {version:1,width:wall.width,height:wall.height,elements};
}
export function updateElement(design:CupboardDesign,id:string,patch:Partial<CupboardElement>):CupboardDesign {
 return {...design,elements:design.elements.map(e=>e.id===id?{...e,...patch,id:e.id}:e)};
}
export function addCupboardElement(design:CupboardDesign,kind:CupboardKind,floor=3):CupboardDesign {
 if(design.elements.length>=MAX_CUPBOARD_ELEMENTS)return design;
 const width=Math.min(design.width,kind.includes('hang')?30:24),height=Math.min(design.height-floor,kind==='drawer'?8:kind==='long-hang'?72:kind==='double-hang'?72:kind==='short-hang'?40:24);
 const element:CupboardElement={id:nextElementId(design.elements),kind,x:0,y:floor,width,height,label:''};
 // Find the first clear shelf-level position, without silently moving other elements.
 const xs=[0,...design.elements.map(e=>e.x+e.width)],ys=[floor,...design.elements.map(e=>e.y+e.height)];
 for(const y of ys.sort((a,b)=>a-b))for(const x of xs.sort((a,b)=>a-b)){const candidate={...element,x,y};if(x+width<=design.width+.001&&y+height<=design.height+.001&&!design.elements.some(e=>elementsOverlap(candidate,e)))return {...design,elements:[...design.elements,candidate]};}
 return {...design,elements:[...design.elements,element]};
}
export function splitCupboardElement(design:CupboardDesign,id:string,count:number,direction:'horizontal'|'vertical'):CupboardDesign {
 const element=design.elements.find(e=>e.id===id);if(!element||element.locked||element.front||element.fitting||!Number.isInteger(count)||count<2||count>12||design.elements.length+count-1>MAX_CUPBOARD_ELEMENTS)return design;
 const elements=design.elements.filter(e=>e.id!==id),partWidth=element.width/(direction==='vertical'?count:1),partHeight=element.height/(direction==='horizontal'?count:1);
 for(let i=0;i<count;i++)elements.push({...element,id:i===0?element.id:nextElementId(elements),x:element.x+(direction==='vertical'?i*partWidth:0),y:element.y+(direction==='horizontal'?i*partHeight:0),width:partWidth,height:partHeight,label:element.label?`${element.label.slice(0,76)} ${i+1}`:'',count:1});
 return {...design,elements};
}
export function cupboardSVG(design:CupboardDesign,depth=24):string {
 const palette={drawer:'#b7976f','long-hang':'#dcc5a5','short-hang':'#d9cbb3','double-hang':'#d9cbb3',shelves:'#ece0ca','shoe-shelves':'#d1baa1',open:'#f9f5ec'};
 const elements=[...design.elements].sort((a,b)=>Number(!!a.frontOnly)-Number(!!b.frontOnly));
 return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-2 -2 ${design.width+4} ${design.height+4}" role="img" aria-label="Editable cupboard elevation"><title>Cupboard design in inches</title><metadata>${escapeHTML(JSON.stringify({format:'alveo-cupboard-elements',version:1,units:'inches',width:design.width,height:design.height}))}</metadata><rect width="${design.width}" height="${design.height}" fill="#fffdf6" stroke="#6b5133" stroke-width=".3"/>${elements.map(e=>`<g id="${e.id}" data-element-id="${e.id}" data-kind="${e.kind}"><title>${escapeHTML(e.label||e.kind)}</title><rect x="${e.x}" y="${design.height-e.y-e.height}" width="${e.width}" height="${e.height}" fill="${e.frontOnly?'none':palette[e.kind]}" stroke="#816749" stroke-width=".2"/>${e.front||e.fitting?cabinetFittingElevation(e,design.height,depth):''}<text x="${e.x+e.width/2}" y="${design.height-e.y-e.height/2}" text-anchor="middle" dominant-baseline="middle" font-family="Arial,sans-serif" font-size="${Math.max(.7,Math.min(2,e.width/18,e.height/4))}">${escapeHTML(e.label||e.kind)}</text></g>`).join('')}</svg>`;
}
export function readCupboardFile(raw:string):CupboardDesign {
 if(new TextEncoder().encode(raw).length>150000)throw new Error('Canvas import exceeds 150 KB.');const value=JSON.parse(raw);const issue=cupboardIssue(value);if(issue)throw new Error(issue);return canonicalCupboard(value);
}




