'use client';
import type { ClosetLayout, UserPreferences } from '@/types/closet';
import { renderFloorPlan } from '@/renderer/FloorPlanRenderer';
import { DrawingCanvas, type CanvasView, type RoomObjectKind } from './DrawingCanvas';
import {useId,useState} from 'react';

export default function FloorPlanCanvas({layout,woodFinish,views,onObjectClick}:{layout:ClosetLayout;woodFinish?:UserPreferences['woodFinish'];views:Map<string,CanvasView>;onObjectClick:(kind:RoomObjectKind,id:string)=>void}) {
  const [presentation,setPresentation]=useState<'luxury'|'technical'|'blueprint'>('luxury'),id=useId();
  return <div><div className="my-3 flex flex-wrap items-center justify-between gap-3"><div><p className="text-xs tracking-widest">ALVÉO / DRAWING A–01</p><h3 className="font-semibold">Architectural floor plan</h3></div><label>Plan presentation<select aria-label="Plan presentation" className="ml-2 rounded border p-2" value={presentation} onChange={e=>setPresentation(e.target.value as typeof presentation)}><option value="luxury">Luxury material study</option><option value="technical">Architectural ink</option><option value="blueprint">Blueprint ink</option></select></label></div><DrawingCanvas fitInitially viewKey="floor-plan" views={views} onObjectClick={onObjectClick} svg={renderFloorPlan(layout,{presentation,woodFinish,idPrefix:id,roomWidth:layout.roomDimensions?.roomWidth??layout.dimensions.width,roomDepth:layout.roomDimensions?.roomDepth??layout.dimensions.depth,unitDepth:layout.dimensions.depth,interactive:true})}/></div>;
}
