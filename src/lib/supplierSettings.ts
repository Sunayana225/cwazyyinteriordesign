import {retrievalIssue,retrievalFields,type CatalogRetrieval} from './catalogRetrieval';
export interface SupplierBoard {sku:string;name:string;length:number;width:number;thickness:number;price:number;stock:number;}
export interface SupplierCatalog extends CatalogRetrieval {version:1;supplier:string;revision:string;source:string;currency:string;validUntil:string;boards:SupplierBoard[];}
export interface SupplierSelection {catalog:SupplierCatalog;carcass:string;back:string;drawer:string;}
const object=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==='object'&&!Array.isArray(v);
const text=(v:unknown,max=80):v is string=>typeof v==='string'&&v.trim().length>0&&v.length<=max;
export function supplierIssue(value:unknown):string|null {
 if(value===undefined)return null;
 if(!object(value)||!object(value.catalog))return 'planning.supplier: expected a catalog and three board selections';
 const c=value.catalog;
 if(retrievalIssue(c))return 'planning.supplier: invalid feed retrieval evidence';
 if(c.version!==1||!text(c.supplier)||!text(c.revision)||!text(c.source,500)||!/^https:\/\//.test(c.source as string)||!text(c.currency)||!/^[A-Z]{3}$/.test(c.currency)||!text(c.validUntil)||!/^\d{4}-\d{2}-\d{2}$/.test(c.validUntil)||!Number.isFinite(Date.parse(c.validUntil+'T00:00:00Z'))||new Date(c.validUntil+'T00:00:00Z').toISOString().slice(0,10)!==c.validUntil)return 'planning.supplier: invalid version, supplier, revision, HTTPS source, currency or validity date';
 try{const u=new URL(c.source);if(!u.hostname||u.username||u.password)return 'planning.supplier: invalid source URL';}catch{return 'planning.supplier: invalid source URL';}
 if(!Array.isArray(c.boards)||!c.boards.length||c.boards.length>200)return 'planning.supplier: use 1–200 boards';
 const ids=new Set();
 for(const b of c.boards){if(!object(b)||!text(b.sku)||!text(b.name)||ids.has(b.sku)||!['length','width','thickness','price','stock'].every(k=>typeof b[k]==='number'&&Number.isFinite(b[k]))||Number(b.length)<1||Number(b.length)>1200||Number(b.width)<1||Number(b.width)>1200||Number(b.thickness)<.125||Number(b.thickness)>1||Number(b.price)<0||Number(b.price)>1e9||!Number.isInteger(b.stock)||Number(b.stock)<0||Number(b.stock)>1e6)return 'planning.supplier: invalid or duplicate board dimensions, price or stock';ids.add(b.sku);}
 for(const key of ['carcass','back','drawer'])if(!ids.has(value[key]))return `planning.supplier.${key}: select a catalog SKU`;
 return null;
}
export function canonicalSupplier(s:SupplierSelection):SupplierSelection {const c=s.catalog;return {carcass:s.carcass,back:s.back,drawer:s.drawer,catalog:{...retrievalFields(c),version:1,supplier:c.supplier,revision:c.revision,source:c.source,currency:c.currency,validUntil:c.validUntil,boards:c.boards.map(({sku,name,length,width,thickness,price,stock})=>({sku,name,length,width,thickness,price,stock}))}};}
