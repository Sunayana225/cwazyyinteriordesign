import type {SpatialGroup} from './spatialGroupDrag';
export type MarqueeMode='replace'|'add'|'remove';
export interface MarqueeFace {wall:SpatialGroup['wall'];id:string;x:number;y:number;locked?:boolean;}
/** Pure selection over a single snapshot of projected face centres. */
export function marqueeSelection(faces:MarqueeFace[],start:{x:number;y:number},end:{x:number;y:number},mode:MarqueeMode,base:SpatialGroup|null,preferred?:SpatialGroup['wall']):SpatialGroup|null{
 if(![start.x,start.y,end.x,end.y].every(Number.isFinite))return base;
 const hits=faces.filter(f=>!f.locked&&f.x>=Math.min(start.x,end.x)&&f.x<=Math.max(start.x,end.x)&&f.y>=Math.min(start.y,end.y)&&f.y<=Math.max(start.y,end.y));
 const wall=mode!=='replace'&&base?base.wall:hits.find(f=>f.wall===preferred)?.wall??hits[0]?.wall;
 if(!wall)return mode==='replace'?null:base;
 const ids=new Set(mode==='replace'?[]:base?.wall===wall?base.ids:[]);
 for(const f of hits.filter(f=>f.wall===wall)){if(mode==='remove')ids.delete(f.id);else ids.add(f.id);}
 return ids.size?{wall,ids:[...ids]}:null;
}
