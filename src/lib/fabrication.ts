import type {ClosetLayout,ClosetWall} from '@/types/closet';
import {hardwareReport} from './hardwareReport';
import {DEFAULT_FABRICATION,type FabricationOptions} from './fabricationSettings';
export {DEFAULT_FABRICATION,fabricationIssue,canonicalFabrication,type FabricationOptions} from './fabricationSettings';
export interface CutPart {cutError?:number;id:string;wallId:ClosetWall['wallId'];label:string;material:'carcass'|'back'|'drawer';length:number;width:number;thickness:number;quantity:number;edgeBand:number;}
export interface PlacedPart {partId:string;sheet:number;material:CutPart['material'];x:number;y:number;length:number;width:number;rotated:boolean;}
export function fabricationParts(layout:ClosetLayout,options:FabricationOptions):CutPart[]{
  const parts:CutPart[]=[],t=options.panelThickness;
  const add=(wallId:CutPart['wallId'],label:string,material:CutPart['material'],length:number,width:number,quantity=1,edgeBand=0)=>{
    if(![length,width].every(n=>Number.isFinite(n)&&n>0))return;
    const thickness=material==='carcass'?t:material==='back'?options.backThickness:options.drawerSideThickness;
    const existing=parts.find(part=>part.wallId===wallId&&part.label===label&&part.material===material&&Math.abs(part.length-length)<.00001&&Math.abs(part.width-width)<.00001);
    if(existing){existing.quantity+=quantity;return;}
    parts.push({id:`part-${parts.length+1}`,wallId,label,material,length,width,quantity,thickness,edgeBand,...(layout.planning?.tolerances?.cutError?{cutError:layout.planning.tolerances.cutError}:{})});
  };
  for(const wall of layout.walls){
    const spans=new Map<string,{x:number;width:number;intervals:Array<[number,number]>}>();
    for(const zone of wall.zones.filter(z=>!z.frontOnly)){const key=`${zone.x.toFixed(5)}:${zone.width.toFixed(5)}`,span=spans.get(key)??{x:zone.x,width:zone.width,intervals:[]};span.intervals.push([zone.y,zone.y+zone.height]);spans.set(key,span);}
    const depth=Math.max(.125,wall.unitDepth-(layout.planning?.walls?.[wall.wallId]?.baseboard??0)-options.backThickness);
    for(const span of spans.values()){
      const merged:Array<[number,number]>=[];
      for(const interval of span.intervals.sort((a,b)=>a[0]-b[0])){const previous=merged.at(-1);if(previous&&interval[0]<=previous[1]+.00001)previous[1]=Math.max(previous[1],interval[1]);else merged.push([...interval]);}
      for(const [bottom,top]of merged){const height=top-bottom,inner=Math.max(0,span.width-2*t);
        add(wall.wallId,'Cabinet sides','carcass',height,depth,2,height);
        add(wall.wallId,'Cabinet top and base','carcass',inner,depth,2,inner);
        add(wall.wallId,'Applied cabinet back','back',height,span.width);
      }
    }
    for(const zone of wall.zones){
      for(const shelf of zone.shelves??[]){let start=t;for(const support of [...(zone.supports??[])].sort((a,b)=>a-b)){const length=Math.max(0,support-start);add(wall.wallId,'Shelf','carcass',length,shelf.depth,1,length);start=support+t;}const length=Math.max(0,zone.width-t-start);add(wall.wallId,'Shelf','carcass',length,shelf.depth,1,length);}
      for(const _support of zone.supports??[])add(wall.wallId,'Shelf divider','carcass',zone.height,depth,1,zone.height);
      for(const drawer of zone.drawers??[]){const boxT=options.drawerSideThickness,sideHeight=Math.max(.125,drawer.height-options.backThickness);
        add(wall.wallId,'Drawer face','carcass',drawer.width,drawer.height,1,2*(drawer.width+drawer.height));
        add(wall.wallId,'Drawer box sides','drawer',drawer.depth,sideHeight,2);
        add(wall.wallId,'Drawer box front and back','drawer',Math.max(0,drawer.width-2*boxT),sideHeight,2);
        add(wall.wallId,'Applied drawer bottom','back',drawer.width,drawer.depth);
      }
    }
  }
  return parts;
}
/** Deterministic guillotine nesting: disjoint free rectangles, explicit kerf and
 * edge trim, no rotation across locked grain. At most 2,000 pieces are nested. */
export type StockSizes=Record<CutPart['material'],{length:number;width:number}>;
export function nestParts(parts:CutPart[],options:FabricationOptions,stockSizes?:StockSizes){
  const placed:PlacedPart[]=[],unplaced:Array<{partId:string;quantity:number;reason:string}>=[],sheets={carcass:0,back:0,drawer:0};
  type Free={sheet:number;x:number;y:number;length:number;width:number};
  const free:Record<CutPart['material'],Free[]>={carcass:[],back:[],drawer:[]};
  let evaluated=0;
  for(const source of [...parts].sort((a,b)=>b.length*b.width-a.length*a.width||a.id.localeCompare(b.id))){
    const stock=stockSizes?.[source.material]??{length:options.stockLength,width:options.stockWidth},usableL=stock.length-2*options.margin,usableW=stock.width-2*options.margin;
    const part={...source,length:source.length+(source.cutError??0),width:source.width+(source.cutError??0)};
    if(!(part.length<=usableL+.00001&&part.width<=usableW+.00001)&&!(!options.grainLocked&&part.width<=usableL+.00001&&part.length<=usableW+.00001)){unplaced.push({partId:part.id,quantity:part.quantity,reason:'Part exceeds stock size with the selected trim and grain direction.'});continue;}
    for(let unit=0;unit<part.quantity;unit++){
      if(evaluated++>=2000){unplaced.push({partId:part.id,quantity:part.quantity-unit,reason:'Nesting evaluation limit reached; remaining parts require a separate batch.'});break;}
      const find=()=>{
        let best:{index:number;length:number;width:number;rotated:boolean;waste:number}|undefined;
        free[part.material].forEach((rect,index)=>{for(const rotated of options.grainLocked?[false]:[false,true]){const length=rotated?part.width:part.length,width=rotated?part.length:part.width;if(length>rect.length+.00001||width>rect.width+.00001)continue;const waste=rect.length*rect.width-length*width;if(!best||waste<best.waste)best={index,length,width,rotated,waste};}});
        return best;
      };
      let match=find();
      if(!match){free[part.material].push({sheet:++sheets[part.material],x:options.margin,y:options.margin,length:usableL,width:usableW});match=find();}
      if(!match)continue;
      const rect=free[part.material].splice(match.index,1)[0];
      placed.push({partId:part.id,sheet:rect.sheet,material:part.material,x:rect.x,y:rect.y,length:match.length,width:match.width,rotated:match.rotated});
      const right=rect.length-match.length-options.kerf,below=rect.width-match.width-options.kerf;
      if(right>0)free[part.material].push({sheet:rect.sheet,x:rect.x+match.length+options.kerf,y:rect.y,length:right,width:match.width});
      if(below>0)free[part.material].push({sheet:rect.sheet,x:rect.x,y:rect.y+match.width+options.kerf,length:rect.length,width:below});
    }
  }
  return {placed,unplaced,sheets};
}
const money=(n:number)=>Math.round((n+Number.EPSILON)*100)/100;
export function fabricationReport(layout:ClosetLayout,options:FabricationOptions=layout.planning?.fabrication??DEFAULT_FABRICATION){
  const stockSizes=Object.fromEntries((['carcass','back','drawer'] as const).map(material=>{const s=layout.planning?.supplier,board=s&&options[`${material}SKU`]===s[material]?s.catalog.boards.find(b=>b.sku===s[material]):undefined;return [material,{length:board?.length??options.stockLength,width:board?.width??options.stockWidth}];})) as StockSizes;
  const parts=fabricationParts(layout,options),nesting=nestParts(parts,options,stockSizes);
  const lines:Array<{label:string;sku:string;quantity:number;unit:string;unitPrice:number;total:number}>=[];
  for(const material of ['carcass','back','drawer'] as const){const quantity=Math.ceil(nesting.sheets[material]*(1+options.wastePercent/100));if(quantity)lines.push({label:`${material} stock sheets`,sku:options[`${material}SKU`],quantity,unit:'sheets',unitPrice:options[`${material}SheetPrice`],total:money(quantity*options[`${material}SheetPrice`])});}
  const zones=layout.walls.flatMap(wall=>wall.zones),drawers=zones.flatMap(zone=>zone.drawers??[]),rods=zones.flatMap(zone=>zone.rods??[]);
  const quantities={slidePair:drawers.length,handle:drawers.length,rodFoot:rods.reduce((n,rod)=>n+rod.length/12,0),bracket:rods.reduce((n,rod)=>n+Math.max(2,Math.ceil(rod.length/48)+1),0),shelfPin:zones.reduce((sum,zone)=>sum+(zone.shelves?.length??0)*((zone.supports?.length??0)+1)*4,0),edgeBandFoot:parts.reduce((n,part)=>n+part.edgeBand*part.quantity/12,0)};
  const hardwareNames:Record<string,string>={slidePair:'Drawer slide pairs',handle:'Handles',rodFoot:'Hanging rails',bracket:'Rail brackets',shelfPin:'Shelf pins',edgeBandFoot:'Edge banding'};
  const hardware=hardwareReport(layout);
  for(const [key,quantity] of Object.entries(quantities))if(quantity&&!(key==='slidePair'&&hardware.active)){const unitPrice=options[`${key}Price` as keyof FabricationOptions] as number;lines.push({label:hardwareNames[key],sku:'Supplier hardware not selected',quantity,unit:key.endsWith('Foot')?'feet':'units',unitPrice,total:money(quantity*unitPrice)});}
  if(hardware.currency===options.currency)for(const line of hardware.lines)lines.push({label:line.name,sku:line.sku,quantity:line.quantity,unit:'assemblies/components',unitPrice:line.unitPrice,total:line.total});
  if(options.laborHours)lines.push({label:'Labor',sku:'User-entered labor',quantity:options.laborHours,unit:'hours',unitPrice:options.laborRate,total:money(options.laborHours*options.laborRate)});
  const subtotal=money(lines.reduce((n,line)=>n+line.total,0)),tax=money(subtotal*options.taxPercent/100),total=money(subtotal+tax),missingPrices=lines.filter(line=>line.unitPrice<=0).map(line=>line.label);
  if(hardware.active&&hardware.currency!==options.currency)missingPrices.push(`Hardware catalog currency ${hardware.currency} differs from ${options.currency}; hardware costs are excluded, with no currency conversion.`);
  const geometryApplied=!!layout.planning?.fabrication&&(['panelThickness','backThickness','drawerSideThickness'] as const).every(key=>layout.planning!.fabrication![key]===options[key]);
  return {options,stockSizes,parts,...nesting,hardware,lines,subtotal,tax,total,missingPrices,geometryApplied,status:!geometryApplied?'construction settings not applied':nesting.unplaced.length?'incomplete nesting':hardware.active&&(hardware.issues.length||hardware.notices.length)?'hardware review required':missingPrices.length?'missing prices':'priced worksheet',currency:options.currency,assumptions:(layout.planning?.tolerances?.cutError?`Cut dimensions are nominal; nested footprints reserve +${layout.planning.tolerances.cutError} in per finished dimension for worst-case cutting variation. `:'')+'Butt-jointed cabinet panels; applied backs and drawer bottoms; inset drawer faces follow modeled face dimensions. Dimensions are inches. Grain locks the listed long direction. Kerf and stock edge trim are deducted during nesting. Waste is additional purchasing reserve. Hardware quantities are generic allowances; select and verify supplier hardware separately. Fasteners, anchoring, loading, finishing, transport and site tolerances require project-specific review.'};
}
const csv=(value:unknown)=>{const text=String(value);return '"'+(/^[=+\-@\t\r]/.test(text)?"'":'')+text.replace(/"/g,'""')+'"';};
export function fabricationCSV(layout:ClosetLayout,options?:FabricationOptions){const report=fabricationReport(layout,options);return [['part_id','wall','part','material','quantity','length_in','width_in','thickness_in','edge_band_in'],...report.parts.map(part=>[part.id,part.wallId,part.label,part.material,part.quantity,part.length,part.width,part.thickness,part.edgeBand])].map(row=>row.map(csv).join(',')).join('\r\n');}

