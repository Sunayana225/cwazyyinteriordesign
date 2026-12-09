import type {ClosetLayout} from '../types/closet';
/** Evaluation implementation intentionally does not call the production score.
 * Groups have stable semantic units; oversupply cannot offset a deficit. */
export function evaluationDeficit(layout:Pick<ClosetLayout,'capacity'>){
 const groups=new Map<string,{required:number;missing:number}>();
 for(const row of layout.capacity??[]){if(row.required<=0)continue;const category=row.category??(row.label.startsWith('Long')||row.label.startsWith('Short')?'hanging':row.label==='Folded storage'?'folded':['boots','heels','sneakers','flats'].includes(row.label)?'shoes':'accessories');const key=category+':'+row.unit,g=groups.get(key)??{required:0,missing:0};g.required+=row.required;g.missing+=Math.max(0,row.required-Math.min(row.required,row.available));groups.set(key,g);}
 return groups.size?[...groups.values()].reduce((sum,g)=>sum+g.missing/g.required,0)/groups.size:0;
}
