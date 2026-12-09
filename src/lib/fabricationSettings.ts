export interface FabricationOptions {
  panelThickness:number;backThickness:number;drawerSideThickness:number;
  stockLength:number;stockWidth:number;kerf:number;margin:number;wastePercent:number;grainLocked:boolean;
  currency:string;carcassSKU:string;backSKU:string;drawerSKU:string;
  carcassSheetPrice:number;backSheetPrice:number;drawerSheetPrice:number;
  slidePairPrice:number;handlePrice:number;rodFootPrice:number;bracketPrice:number;shelfPinPrice:number;edgeBandFootPrice:number;
  laborHours:number;laborRate:number;taxPercent:number;
}
export const DEFAULT_FABRICATION:FabricationOptions={panelThickness:.75,backThickness:.25,drawerSideThickness:.25,stockLength:96,stockWidth:48,kerf:.125,margin:.25,wastePercent:10,grainLocked:true,currency:'INR',carcassSKU:'Carcass board',backSKU:'Backing board',drawerSKU:'Drawer box board',carcassSheetPrice:0,backSheetPrice:0,drawerSheetPrice:0,slidePairPrice:0,handlePrice:0,rodFootPrice:0,bracketPrice:0,shelfPinPrice:0,edgeBandFootPrice:0,laborHours:0,laborRate:0,taxPercent:0};
export function fabricationIssue(value:unknown):string|null{
  if(value===undefined)return null;
  if(!value||typeof value!=='object'||Array.isArray(value))return 'planning.fabrication';
  const input=value as Record<string,unknown>;
  for(const [key,fallback] of Object.entries(DEFAULT_FABRICATION)){
    const n=input[key];
    if(typeof fallback==='number'){
      const min=['panelThickness','backThickness','drawerSideThickness'].includes(key)?.125:['stockLength','stockWidth'].includes(key)?1:0;
      const max=['panelThickness','backThickness','drawerSideThickness','kerf'].includes(key)?1:key==='margin'?6:['taxPercent','wastePercent'].includes(key)?100:['stockLength','stockWidth'].includes(key)?1200:1e9;
      if(typeof n!=='number'||!Number.isFinite(n)||n<min||n>max)return 'planning.fabrication.'+key;
    }else if(typeof fallback==='boolean'){if(typeof n!=='boolean')return 'planning.fabrication.'+key;}
    else if(typeof n!=='string'||(key==='currency'?!/^[A-Z]{3}$/.test(n):!n.trim()||n.length>80))return 'planning.fabrication.'+key;
  }
  if(Number(input.stockLength)<=2*Number(input.margin)||Number(input.stockWidth)<=2*Number(input.margin))return 'planning.fabrication.margin';
  return null;
}
export function canonicalFabrication(options:FabricationOptions):FabricationOptions{return Object.fromEntries(Object.keys(DEFAULT_FABRICATION).map(key=>[key,options[key as keyof FabricationOptions]])) as unknown as FabricationOptions;}
