'use client';
import {useEffect,useState} from 'react';
import type {ClosetConfiguration} from '@/types/closet';
import {outlineIssue,type RoomPoint} from '@/lib/roomOutline';
const encode=(points?:RoomPoint[])=>points?.map(point=>`${point.x}, ${point.y}`).join('\n')??'';
export default function RoomOutlineEditor({config,onChange}:{config:Partial<ClosetConfiguration>;onChange:(patch:Partial<ClosetConfiguration>)=>void}){
  const outline=config.planning?.roomOutline,[text,setText]=useState(encode(outline)),[error,setError]=useState('');
  useEffect(()=>setText(encode(outline)),[outline]);
  const width=config.roomDimensions?.roomWidth??config.dimensions?.width??96,depth=config.roomDimensions?.roomDepth??Math.max(width*.75,60);
  return <section className="settings-card"><h3>Measured room boundary</h3><p className="text-sm my-2">For irregular and concave rooms, enter perimeter vertices in order as x, y inches, one per line. Origin is the back-left room corner; x goes right and y goes toward the front. Omit a repeated closing point. The polygon excludes cabinetry outside the room. Use Measured fitted walls to place diagonal or interior cabinet runs. Aisle dimensions still refer to the bounding room; inspect pinch points and drawer spaces separately.</p>
    <label className="block">Room perimeter vertices<textarea className="border rounded p-2 w-full font-mono" rows={7} value={text} onChange={e=>setText(e.target.value)}/></label>
    <div className="flex gap-3 my-2"><button type="button" onClick={()=>setText(`0, 0\n${width}, 0\n${width}, ${depth}\n0, ${depth}`)}>Start with room rectangle</button><button type="button" className="border rounded p-2" onClick={()=>{const points=text.split(/\n/).filter(line=>line.trim()).map(line=>{const values=line.trim().split(/[ ,]+/).map(Number);return {x:values.length===2?values[0]:NaN,y:values[1]};});const issue=outlineIssue(points);if(issue){setError(issue);return;}if(points.some(point=>point.x>width||point.y>depth)){setError('Increase the bounding room dimensions before applying vertices outside them.');return;}setError('');onChange({planning:{...config.planning,roomOutline:points}});}}>Apply room boundary</button>{outline&&<button type="button" onClick={()=>{setError('');onChange({planning:{...config.planning,roomOutline:undefined}});}}>Use rectangular room</button>}</div><p role="alert">{error}</p>
  </section>;
}
