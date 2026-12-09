import {retrievalIssue,retrievalFields,type CatalogRetrieval} from './catalogRetrieval';
export interface RunnerProduct {
 sku:string;name:string;nominalLength:number;drawerLength:number;lengthTolerance:number;cabinetDepth:number;
 deductionMin:number;deductionMax:number;sideMin:number;sideMax:number;
 openingMin:number;openingMax:number;minimumHeight:number;extension:number;grossRatedKg:number;
 price:number;stock:number;requires:Array<{sku:string;quantity:number}>;
}
export interface HardwareOptions extends CatalogRetrieval {version:1;supplier:string;revision:string;source:string;validUntil:string;currency:string;selection:string;grossDrawerKg:number|null;runners:RunnerProduct[];components:Array<{sku:string;name:string;price:number;stock:number}>;}
export interface ToleranceOptions {siteError:number;cutError:number;materialError:number;installationGap:number;movement:number;itemError:number;}
export const DEFAULT_TOLERANCES:ToleranceOptions={siteError:0,cutError:0,materialError:0,installationGap:0,movement:0,itemError:0};
const obj=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==='object'&&!Array.isArray(v);
const text=(v:unknown,max=80):v is string=>typeof v==='string'&&!!v.trim()&&v.length<=max;
const num=(v:unknown,min:number,max:number)=>typeof v==='number'&&Number.isFinite(v)&&v>=min&&v<=max;
export function toleranceIssue(value:unknown):string|null {if(value===undefined)return null;if(!obj(value))return 'planning.tolerances';for(const key of Object.keys(DEFAULT_TOLERANCES))if(!num(value[key],0,key==='itemError'?12:key==='materialError'?1:6))return 'planning.tolerances.'+key;return null;}
export const canonicalTolerances=(v:ToleranceOptions):ToleranceOptions=>Object.fromEntries(Object.keys(DEFAULT_TOLERANCES).map(k=>[k,v[k as keyof ToleranceOptions]])) as unknown as ToleranceOptions;
export function hardwareIssue(value:unknown):string|null {
 if(value===undefined)return null;if(!obj(value)||value.version!==1)return 'planning.hardware.version';
 if(retrievalIssue(value))return 'planning.hardware: invalid feed retrieval evidence';
 for(const k of ['supplier','revision','selection'])if(!text(value[k]))return 'planning.hardware.'+k;
 if(!text(value.source,500))return 'planning.hardware.source';try{const url=new URL(value.source);if(url.protocol!=='https:'||url.username||url.password)throw 0;}catch{return 'planning.hardware.source';}
 if(typeof value.validUntil!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(value.validUntil)||!Number.isFinite(Date.parse(value.validUntil+'T00:00:00Z'))||new Date(value.validUntil+'T00:00:00Z').toISOString().slice(0,10)!==value.validUntil)return 'planning.hardware.validUntil';
 if(typeof value.currency!=='string'||!/^[A-Z]{3}$/.test(value.currency))return 'planning.hardware.currency';
 if(value.grossDrawerKg!==null&&!num(value.grossDrawerKg,.001,1000))return 'planning.hardware.grossDrawerKg';
 if(!Array.isArray(value.runners)||!value.runners.length||value.runners.length>50||!Array.isArray(value.components)||value.components.length>100)return 'planning.hardware: use 1–50 runners and up to 100 components';
 const ids=new Set<string>();
 for(const c of [...value.runners,...value.components]){if(!obj(c)||!text(c.sku)||!text(c.name)||ids.has(c.sku)||!num(c.price,0,1e9)||!num(c.stock,0,1e6)||!Number.isInteger(c.stock))return 'planning.hardware: invalid or duplicate SKU, price or stock';ids.add(c.sku);}
 const components=new Set(value.components.map(c=>c.sku));
 for(const r of value.runners){
  for(const k of ['nominalLength','drawerLength','lengthTolerance','cabinetDepth','deductionMin','deductionMax','sideMin','sideMax','openingMin','openingMax','minimumHeight','extension','grossRatedKg'])if(!num(r[k],['deductionMin','deductionMax','lengthTolerance'].includes(k)?0:.001,k==='grossRatedKg'?1000:1200))return 'planning.hardware.runners.'+k;
  if(r.sideMin>r.sideMax||r.deductionMin>r.deductionMax||r.openingMin>r.openingMax||r.drawerLength>r.cabinetDepth||r.extension>r.nominalLength)return 'planning.hardware.runners: inconsistent geometry';
  if(!Array.isArray(r.requires)||r.requires.length>20||r.requires.some((c:unknown)=>!obj(c)||!components.has(c.sku)||!num(c.quantity,1,100)||!Number.isInteger(c.quantity)))return 'planning.hardware.runners.requires';
  if(new Set(r.requires.map((c:{sku:string})=>c.sku)).size!==r.requires.length)return 'planning.hardware.runners.requires: duplicate components';
 }
 if(value.selection!=='auto'&&!value.runners.some(r=>r.sku===value.selection))return 'planning.hardware.selection';
 return null;
}
export function canonicalHardware(v:HardwareOptions):HardwareOptions {return {...retrievalFields(v),version:1,supplier:v.supplier,revision:v.revision,source:v.source,validUntil:v.validUntil,currency:v.currency,selection:v.selection,grossDrawerKg:v.grossDrawerKg,runners:v.runners.map(r=>({sku:r.sku,name:r.name,nominalLength:r.nominalLength,drawerLength:r.drawerLength,lengthTolerance:r.lengthTolerance,cabinetDepth:r.cabinetDepth,deductionMin:r.deductionMin,deductionMax:r.deductionMax,sideMin:r.sideMin,sideMax:r.sideMax,openingMin:r.openingMin,openingMax:r.openingMax,minimumHeight:r.minimumHeight,extension:r.extension,grossRatedKg:r.grossRatedKg,price:r.price,stock:r.stock,requires:r.requires.map(c=>({sku:c.sku,quantity:c.quantity}))})),components:v.components.map(c=>({sku:c.sku,name:c.name,price:c.price,stock:c.stock}))};}
