import type {CupboardElement} from './freeform';
export const FITTINGS=['corner-carousel','pull-out-mirror','pull-down-rail','trouser-rack','pull-out-tray','basket','ironing-board'] as const;
export type FittingKind=typeof FITTINGS[number];
export const FITTING_NAMES:Record<FittingKind,string>={'corner-carousel':'Corner carousel','pull-out-mirror':'Pull-out turning mirror','pull-down-rail':'Pull-down rail','trouser-rack':'Trouser rack','pull-out-tray':'Pull-out tray',basket:'Pull-out basket','ironing-board':'Pull-out ironing board'};
export interface CabinetFront {kind:'hinged'|'double'|'bifold'|'sliding'|'fixed';finish:'solid'|'mirror'|'glass';hinge:'left'|'right';opening:number;}
export interface CabinetFitting {kind:FittingKind;position:number;travel:number;levels:number;plannedLoadKg:number;ratedLoadKg:number;source:string;}
const rec=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==='object'&&!Array.isArray(v);
const number=(v:unknown,lo:number,hi:number)=>typeof v==='number'&&Number.isFinite(v)&&v>=lo&&v<=hi;
export function fittingSchemaIssue(front:unknown,fitting:unknown):string|null {
 if(front!==undefined&&(!rec(front)||!['hinged','double','bifold','sliding','fixed'].includes(String(front.kind))||!['solid','mirror','glass'].includes(String(front.finish))||!['left','right'].includes(String(front.hinge))||!number(front.opening,0,100)))return 'Invalid cabinet front.';
 if(fitting!==undefined&&(!rec(fitting)||!FITTINGS.includes(fitting.kind as FittingKind)||!number(fitting.position,0,100)||!number(fitting.travel,1,60)||!number(fitting.levels,1,8)||!Number.isInteger(fitting.levels)||!number(fitting.plannedLoadKg,0,500)||!number(fitting.ratedLoadKg,0,500)||typeof fitting.source!=='string'||fitting.source.length>200))return 'Invalid cabinet fitting.';
 return null;
}
export const canonicalFront=(v:CabinetFront):CabinetFront=>({kind:v.kind,finish:v.finish,hinge:v.hinge,opening:v.opening});
export const canonicalFitting=(v:CabinetFitting):CabinetFitting=>({kind:v.kind,position:v.position,travel:v.travel,levels:v.levels,plannedLoadKg:v.plannedLoadKg,ratedLoadKg:v.ratedLoadKg,source:v.source});
export const defaultFront=():CabinetFront=>({kind:'hinged',finish:'solid',hinge:'left',opening:0});
export const defaultFitting=(kind:FittingKind):CabinetFitting=>({kind,position:0,travel:kind==='pull-down-rail'?24:kind==='ironing-board'?40:18,levels:kind==='corner-carousel'?4:1,plannedLoadKg:0,ratedLoadKg:0,source:''});
/** Cabinet-local, full-motion conservative envelope. Independent of preview position. */
export function fittingEnvelope(e:Pick<CupboardElement,'x'|'y'|'width'|'height'|'front'|'fitting'>,depth:number,garmentDepth=20){
 const f=e.fitting,front=e.front,door=front&&['hinged','double','bifold'].includes(front.kind)?e.width/(front.kind==='hinged'?1:2):0;
 const travel=f?(f.kind==='corner-carousel'?0:f.kind==='pull-down-rail'?f.travel:Math.max(0,f.travel-depth+1)):0;
 // Pull-out travel is extension from the front, not a total component length.
 const projection=f?.kind==='pull-down-rail'?f.travel+Math.max(0,garmentDepth/2-3):f&&['pull-out-mirror','trouser-rack','pull-out-tray','basket','ironing-board'].includes(f.kind)?f.travel:travel;
 const reach=Math.max(door,projection);
 const leftPad=door&&(front?.kind==='double'||front?.hinge==='left')?.5:0,rightPad=door&&(front?.kind==='double'||front?.hinge==='right')?.5:0;
 return {x:e.x-leftPad,y:depth,width:e.width+leftPad+rightPad,depth:reach?reach+.75:0,bottom:e.y,top:e.y+e.height};
}
export function fittingFitIssues(e:CupboardElement,depth:number,panel=.75):string[]{
 const issues:string[]=[],f=e.fitting,front=e.front,w=e.width-2*panel,h=e.height-2*panel,d=depth-panel;
 if(front&&front.kind!=='fixed'&&(w<8||h<8))issues.push('Front needs at least 8 in of usable width and height.');
 if(front?.kind==='sliding'&&w<24)issues.push('Two sliding leaves need at least 24 in of usable width.');
 if(front?.kind==='bifold'&&w<16)issues.push('A bi-fold front needs at least 16 in of usable width.');
 if(front?.kind==='sliding'&&e.kind==='drawer')issues.push('A full-width drawer cannot pass through the half-width opening of two sliding leaves.');
 if(front?.kind==='fixed'&&(e.kind!=='open'||f))issues.push('A fixed panel cannot cover accessible storage or a moving fitting.');
 if(f){
  if(e.kind!=='open')issues.push('A fitting needs its own open compartment; remove conflicting storage first.');
  if(f.kind==='corner-carousel'&&(w<18||d<18||Math.min(w,d)/2<8))issues.push('Carousel needs at least 18 in usable width and depth.');
  if(f.kind==='corner-carousel'&&h/f.levels<7)issues.push('Carousel tiers need at least 7 in clear spacing.');
  if(f.kind==='pull-down-rail'&&(w<18||d<18||h<f.travel+30))issues.push('Lift needs 18 in usable width/depth and arm travel plus 30 in garment clearance.');
  if(['trouser-rack','basket','pull-out-tray'].includes(f.kind)&&(w<12||d<12||h<(f.kind==='basket'?18:6)||f.travel>d))issues.push('Pull-out needs usable width/depth, vertical clearance and travel no greater than its interior depth.');
  if(f.kind==='trouser-rack'&&(d<20||h<36))issues.push('A trouser rack needs 20 in usable depth and 36 in usable hanging height below its upper mounting.');
  if(f.kind==='ironing-board'&&(w<14||d<20||h<8||f.travel<30))issues.push('Ironing board needs 14 × 20 × 8 in usable space and at least 30 in deployed length.');
  if(f.kind==='pull-out-mirror'&&(w<16||d<18||h<48||f.travel<13||f.travel>d))issues.push('Turning mirror needs 16 × 18 × 48 in usable space and travel between 13 in and the interior depth to turn clear of its case.');
  if(f.ratedLoadKg>0&&f.plannedLoadKg>f.ratedLoadKg)issues.push('Planned load exceeds the entered fitting rating.');
  if(f.ratedLoadKg>0&&!f.source.trim())issues.push('An entered load rating needs a supplier/reference source.');
  if(front&&front.kind==='sliding')issues.push('A two-leaf sliding front blocks full-width moving fittings. Use an opening front or separate the fitting into a clear bay.');
  if(f.kind!=='corner-carousel'&&f.position>0&&front&&front.opening<100)issues.push('Open the cabinet door fully before deploying its fitting; retract the fitting before closing the door.');
 }
 return issues;
}
