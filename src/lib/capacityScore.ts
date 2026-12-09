import type {ClosetLayout,UserPreferences} from '@/types/closet';
export const OBJECTIVE_POLICY='semantic-groups-v2';
const category=(label:string):UserPreferences['priorityItems'][number]=>label.startsWith('Long')||label.startsWith('Short')?'hanging':label==='Folded storage'?'folded':['boots','heels','sneakers','flats'].includes(label)?'shoes':'accessories';
/** Each category/unit group has a stable weight. Equivalent collection splits
 * cannot create more voting weight; spare slots never cancel another deficit. */
export function shortfallScore(layout:Pick<ClosetLayout,'capacity'>,priorities:UserPreferences['priorityItems']):number {
 const groups=new Map<string,{required:number;missing:number;weight:number}>();
 for(const row of layout.capacity??[]){if(!(row.required>0))continue;const kind=row.category??category(row.label),key=kind+':'+row.unit,g=groups.get(key)??{required:0,missing:0,weight:priorities.includes(kind)?2:1};g.required+=row.required;g.missing+=Math.max(0,row.required-Math.min(row.required,row.available));groups.set(key,g);}
 const total=[...groups.values()].reduce((sum,g)=>sum+g.weight,0);return total?[...groups.values()].reduce((sum,g)=>sum+g.weight*g.missing/g.required,0)/total:0;
}
export function decisionObjective(layout:Pick<ClosetLayout,'capacity'>,priorities:UserPreferences['priorityItems']){return {mustFitDeficit:(layout.capacity??[]).filter(row=>row.mustFit).reduce((sum,row)=>sum+Math.max(0,row.required-row.available),0),shortfall:shortfallScore(layout,priorities)};}
export function betterObjective(a:ReturnType<typeof decisionObjective>,b:ReturnType<typeof decisionObjective>){return a.mustFitDeficit<b.mustFitDeficit-1e-9||Math.abs(a.mustFitDeficit-b.mustFitDeficit)<1e-9&&a.shortfall<b.shortfall-1e-9;}
