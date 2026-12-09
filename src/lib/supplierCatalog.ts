import type {ClosetLayout} from '@/types/closet';
import {DEFAULT_FABRICATION,type FabricationOptions} from './fabricationSettings';
import {fabricationReport} from './fabrication';
import {supplierIssue,type SupplierSelection} from './supplierSettings';
export * from './supplierSettings';
export function supplierConstruction(s:SupplierSelection,current:FabricationOptions=DEFAULT_FABRICATION):FabricationOptions {
 const issue=supplierIssue(s);if(issue)throw new Error(issue);
 const boards=(['carcass','back','drawer'] as const).map(key=>s.catalog.boards.find(b=>b.sku===s[key])!);
 const rates=s.catalog.currency===current.currency?current:{...current,slidePairPrice:0,handlePrice:0,rodFootPrice:0,bracketPrice:0,shelfPinPrice:0,edgeBandFootPrice:0,laborRate:0};
 return {...rates,stockLength:boards[0].length,stockWidth:boards[0].width,panelThickness:boards[0].thickness,backThickness:boards[1].thickness,drawerSideThickness:boards[2].thickness,currency:s.catalog.currency,carcassSKU:s.carcass,backSKU:s.back,drawerSKU:s.drawer,carcassSheetPrice:boards[0].price,backSheetPrice:boards[1].price,drawerSheetPrice:boards[2].price};
}
export function supplierQuote(layout:ClosetLayout,s:SupplierSelection,now=new Date()){
 const options=supplierConstruction(s,layout.planning?.fabrication),report=fabricationReport({...layout,planning:{...layout.planning,supplier:s}},options),issues:string[]=[],required=new Map<string,number>();
 if(now.toISOString().slice(0,10)>s.catalog.validUntil)issues.push('Supplier quote has expired; refresh prices and stock.');
 if(!report.geometryApplied)issues.push('Supplier construction differs from applied geometry. Apply and regenerate before purchasing.');
 for(const issue of report.hardware.issues)issues.push(issue.message);
 if(report.hardware.active&&report.hardware.currency!==s.catalog.currency)issues.push('Hardware currency differs; hardware costs are listed separately without conversion.');
 if(report.unplaced.length)issues.push('Some cut parts do not fit the selected sheet stock.');
 for(const key of ['carcass','back','drawer'] as const)required.set(s[key],(required.get(s[key])??0)+Math.ceil(report.sheets[key]*(1+options.wastePercent/100)));
 const lines=[...required].filter(([,quantity])=>quantity>0).map(([sku,quantity])=>{const board=s.catalog.boards.find(b=>b.sku===sku)!;if(quantity>board.stock)issues.push(`${sku}: need ${quantity} sheets, supplier lists ${board.stock}.`);if(!board.price)issues.push(`${sku}: zero price requires supplier confirmation.`);return {sku,quantity,stock:board.stock,unitPrice:board.price,total:Math.round(quantity*board.price*100)/100};});
 return {...(s.catalog.retrievedFrom?{retrievedFrom:s.catalog.retrievedFrom,retrievedAt:s.catalog.retrievedAt}:{}),supplier:s.catalog.supplier,revision:s.catalog.revision,source:s.catalog.source,validUntil:s.catalog.validUntil,currency:s.catalog.currency,hardware:report.hardware,lines,materialSubtotal:Math.round(lines.reduce((n,l)=>n+l.total,0)*100)/100,issues,status:issues.length?'requires-review':'catalog-materials-priced',scope:'Imported catalog evidence, not a live reservation or purchase order. Hardware, installation, transport and engineering are separate.'};
}
