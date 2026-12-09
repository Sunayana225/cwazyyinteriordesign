'use client';
import {useState} from 'react';
import type {ClosetConfiguration,ClosetLayout} from '@/types/closet';
import {additionalDoorsIssue,type MeasuredDoor} from '@/lib/doorSettings';
import {doorAssessment} from '@/lib/roomGeometry';
export default function AdditionalDoors({config,layout,onChange}:{config:Partial<ClosetConfiguration>;layout:ClosetLayout;onChange:(patch:Partial<ClosetConfiguration>)=>void}){
 const doors=config.planning?.doors??[],[draft,setDraft]=useState<MeasuredDoor|null>(null),[error,setError]=useState(''),[removed,setRemoved]=useState<MeasuredDoor|null>(null);
 const update=(doors:MeasuredDoor[])=>onChange({planning:{...config.planning,doors}}),report=doorAssessment(layout);
 return <section className="border rounded p-3 my-3" aria-label="Additional room doors"><h4>Additional measured doors</h4><p className="text-sm">Record every room entry. Offsets follow the same clockwise wall origins as the primary door. Checks include all doors, storage, obstacles, and conservative overlap between door swing envelopes.</p>
  {doors.map(door=><div data-room-door={door.id} key={door.id} className="border rounded p-2 my-2"><strong>{door.label}</strong><p>{door.wall} wall · offset {door.offset} in · {door.width} in wide · {door.hinge} hinge · swings {door.swing}</p><button type="button" className="mr-3" onClick={()=>setDraft({...door})}>Edit {door.label}</button><button type="button" onClick={()=>{setRemoved(door);update(doors.filter(value=>value.id!==door.id));}}>Remove {door.label}</button></div>)}
  {doors.length<12&&<button type="button" onClick={()=>{setError('');setDraft({id:crypto.randomUUID(),label:`Entry ${doors.length+2}`,wall:'front',offset:0,width:30,hinge:'left',swing:'in',check:'sector'});}}>Add another measured door</button>}
  {removed&&<button type="button" className="ml-3" onClick={()=>{const next=[...doors,removed],issue=additionalDoorsIssue(next);if(issue){setError(issue);return;}update(next);setRemoved(null);}}>Undo additional door removal</button>}
  {draft&&<form className="my-3 grid sm:grid-cols-2 gap-3" aria-label="Additional door editor" onSubmit={event=>{event.preventDefault();const next=doors.some(door=>door.id===draft.id)?doors.map(door=>door.id===draft.id?draft:door):[...doors,draft],issue=additionalDoorsIssue(next);if(issue){setError(issue);return;}update(next);setDraft(null);setError('');}}>
   <label>Additional door name<input className="border rounded p-2 w-full" value={draft.label} maxLength={80} onChange={e=>setDraft({...draft,label:e.target.value})}/></label>
   <label>Additional door wall<select aria-label="Additional door wall" className="border rounded p-2 w-full" value={draft.wall} onChange={e=>setDraft({...draft,wall:e.target.value as MeasuredDoor['wall']})}>{['front','back','left','right'].map(wall=><option key={wall}>{wall}</option>)}</select></label>
   {(['width','offset'] as const).map(key=><label key={key}>Additional door {key} (inches)<input className="border rounded p-2 w-full" type="number" min={key==='width'?18:0} max={key==='width'?72:1200} step={.125} value={draft[key]} onChange={e=>setDraft({...draft,[key]:Number(e.target.value)})}/></label>)}
   <label>Additional door hinge<select aria-label="Additional door hinge" className="border rounded p-2 w-full" value={draft.hinge} onChange={e=>setDraft({...draft,hinge:e.target.value as 'left'})}><option>left</option><option>right</option></select></label>
   <label>Additional door swing<select aria-label="Additional door swing" className="border rounded p-2 w-full" value={draft.swing} onChange={e=>setDraft({...draft,swing:e.target.value as 'in'})}><option>in</option><option>out</option></select></label>
   <label>Additional door clearance model<select aria-label="Additional door clearance model" className="border rounded p-2 w-full" value={draft.check??'envelope'} onChange={e=>setDraft({...draft,check:e.target.value as 'sector'})}><option value="sector">Swept quarter-circle sector</option><option value="envelope">Conservative square envelope</option></select></label>
   <div><button type="submit" className="border rounded p-2 mr-3">Apply additional door</button><button type="button" onClick={()=>setDraft(null)}>Cancel additional door edit</button></div>
  </form>}<p role="alert">{error}</p>{doors.length>0&&<p role="status">{report.conflicts.length?`Door conflicts: ${report.conflicts.join('; ')}`:'No door/storage or obstacle conflicts detected.'} {report.outside?'A door opening extends beyond its wall.':''}</p>}
 </section>;
}
