import type {StorageItem} from './customStorage';
const key=(item:StorageItem)=>[item.category,item.method,item.width,item.depth,item.height,item.layers,item.rotate,item.quantity,item.id].join(':');
const stable=(a:StorageItem,b:StorageItem)=>key(a).localeCompare(key(b));
/** Input order is never an implicit priority. Small sets can be enumerated;
 * larger sets get deterministic, distinct scarcity/size/demand policies. */
export function collectionOrders(items:StorageItem[]):StorageItem[][]{
 const canonical=[...items].sort(stable),orders:StorageItem[][]=[];
 const permutations=(prefix:StorageItem[],rest:StorageItem[])=>{if(!rest.length){orders.push(prefix);return;}for(let i=0;i<rest.length;i++)permutations([...prefix,rest[i]],rest.filter((_,j)=>j!==i));};
 if(items.length<=3)permutations([],canonical);
 else for(const compare of [(a:StorageItem,b:StorageItem)=>Number(!!b.mustFit)-Number(!!a.mustFit),(a:StorageItem,b:StorageItem)=>a.quantity-b.quantity,(a:StorageItem,b:StorageItem)=>a.width*a.depth*a.height-b.width*b.depth*b.height,(a:StorageItem,b:StorageItem)=>b.width*b.depth*b.height-a.width*a.depth*a.height])orders.push([...canonical].sort((a,b)=>compare(a,b)||stable(a,b)));
 const seen=new Set<string>();return orders.filter(order=>{const id=order.map(item=>item.id).join('|');if(seen.has(id))return false;seen.add(id);return true;});
}
