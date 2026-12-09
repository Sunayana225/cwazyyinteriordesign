'use client';
import {useEffect,useRef,useState} from 'react';
import type {ClosetConfiguration} from '@/types/closet';
import type {sameSpaceDesigns} from '@/lib/sameSpaceDesigns';
import {ClosetSVGRenderer} from '@/renderer/ClosetSVGRenderer';
import {wallElevation} from '@/lib/wallElevation';
import dynamic from 'next/dynamic';
import {decisionObjective,shortfallScore} from '@/lib/capacityScore';
import {storageFit} from '@/lib/storageFit';
const OptionSpatialPreview=dynamic(()=>import('./OptionSpatialPreview'),{loading:()=> <p role="status">Preparing 3D option…</p>});
const SpatialElementEditor=dynamic(()=>import('./SpatialElementEditor'));

type Result=ReturnType<typeof sameSpaceDesigns>;
export default function SameSpaceDesigns({config,onChange,onEdit}:{config:Partial<ClosetConfiguration>;onChange?:(patch:Partial<ClosetConfiguration>)=>void;onEdit?:(wall:string)=>void}){
 const revision=JSON.stringify(config),latest=useRef(revision);latest.current=revision;
 const worker=useRef<Worker|null>(null);
 const [reviewed,setReviewed]=useState<string[]>([]);
 const [result,setResult]=useState<Result|null>(null),[busy,setBusy]=useState(false),[message,setMessage]=useState('');
 const [editing,setEditing]=useState<Result['options'][number]|null>(null);
 async function moveOption(option:Result['options'][number],wall:string,from:number,to:number){
  const source=revision;
  const [{rearrangeSpatial},{explainSpaceOptions}]=await Promise.all([import('@/lib/spatialRearrange'),import('@/lib/sameSpaceDesigns')]);
  if(latest.current!==source)return 'Your brief changed. Generate new options.';
  const moved=rearrangeSpatial({...config,...option.patch} as ClosetConfiguration,option.layout,wall,from,to);
  if(moved.error||!moved.patch||!moved.layout)return moved.error??'Move unavailable.';
  const patch={...option.patch,...moved.patch},layout=moved.layout;
  setResult(previous=>previous?{...previous,message:'Preview arrangement updated. Fit recommendations have been recalculated; choose an option to apply it.',options:explainSpaceOptions(previous.options.map(o=>o.id===option.id?{...o,patch,layout,description:'Custom arrangement edited in the 3D preview.',score:shortfallScore(layout,config.userInfo?.priorityItems??[]),objective:decisionObjective(layout,config.userInfo?.priorityItems??[]),fit:storageFit(layout.capacity)}:o))}:previous);
  return `${moved.message} Only this preview changed; choose the option to apply it.`;
 }
 useEffect(()=>{worker.current?.terminate();worker.current=null;setResult(null);setBusy(false);return()=>worker.current?.terminate();},[revision]);
 function generate(){
  setBusy(true);setMessage('');setResult(null);setReviewed([]);
  try{
   const task=new Worker(new URL('../../workers/designSearch.worker.ts',import.meta.url));worker.current=task;
   task.onmessage=event=>{if(worker.current!==task||latest.current!==revision||event.data.revision!==revision)return;setBusy(false);setResult(event.data.sameSpace??null);setMessage(event.data.error??'');task.terminate();worker.current=null;};
   task.onerror=()=>{if(worker.current!==task)return;setBusy(false);setMessage('Comparison is unavailable. Please try again.');task.terminate();worker.current=null;};
   task.postMessage({mode:'same-space',config,revision});
  }catch{setBusy(false);setMessage('Comparison is unavailable in this browser.');}
 }
 return <section aria-label="Same-space design options" className="my-4 rounded-2xl border border-amber-200 bg-stone-50 p-4">
  <h3 className="text-lg font-semibold">One space. Three possibilities.</h3>
  <p className="my-2 text-sm">Compare up to three distinct storage layouts using your current measurements and belongings. Your design changes only when you choose an option.</p>
  <button type="button" className="rounded-lg bg-stone-900 px-4 py-2 text-white disabled:opacity-50" disabled={busy||!onChange} onClick={generate}>Compare designs for my space</button>
  {busy&&<button type="button" className="ml-3 underline" onClick={()=>{worker.current?.terminate();worker.current=null;setBusy(false);setMessage('Comparison stopped.');}}>Stop comparison</button>}
  <p role="status" className="my-2 text-sm">{busy?'Creating and checking your alternatives…':message||result?.message}</p>
  {result?.unassessed&&<p className="my-2 text-sm text-amber-900">{result.unassessed}</p>}
  {editing&&<SpatialElementEditor config={{...config,...editing.patch} as ClosetConfiguration} layout={editing.layout} onClose={()=>setEditing(null)} onApply={async(patch,layout)=>{const {explainSpaceOptions}=await import('@/lib/sameSpaceDesigns');if(latest.current!==revision)return;setResult(previous=>previous?{...previous,message:'Individual edits updated this preview and its fit recommendation. Choose the option to apply it.',options:explainSpaceOptions(previous.options.map(o=>o.id===editing.id?{...o,patch:{...editing.patch,...patch},layout,description:'Custom arrangement with individually edited compartments.',score:shortfallScore(layout,config.userInfo?.priorityItems??[]),objective:decisionObjective(layout,config.userInfo?.priorityItems??[]),fit:storageFit(layout.capacity),organizerChanges:[]}:o))}:previous);}}/>}
  {result&&<div className="grid gap-4 lg:grid-cols-3">{result.options.map((option,index)=><article key={option.id} className="min-w-0 rounded-xl border bg-white p-3">
   <h4 className="font-semibold">{index+1}. {option.title}</h4><p className="text-sm">{option.description}</p>
   {option.recommended&&<p className="my-2 rounded bg-emerald-100 p-2 font-semibold text-emerald-950">Best measured fit{result.options.filter(o=>o.recommended).length>1?' — tied':''}</p>}
   <p className="my-2 text-sm">{option.reason}</p>
   <p className="text-xs">{option.examined} allocations checked for this arrangement.</p>
   <OptionSpatialPreview layout={option.layout} preferences={config.userInfo} id={option.id} title={option.title} onRearrange={(wall,from,to)=>moveOption(option,wall,from,to)}/>
   <button type="button" className="my-2 underline" onClick={()=>setEditing(option)}>Edit individual elements in {option.title}</button>
   <details><summary className="cursor-pointer text-sm underline">Measured elevations</summary>
   {option.layout.walls.map(wall=><div key={wall.wallId} className="[&>svg]:w-full [&>svg]:h-auto" role="img" aria-label={`${option.title}, ${wall.wallId} elevation`} dangerouslySetInnerHTML={{__html:new ClosetSVGRenderer(wallElevation(option.layout,wall),{showDimensions:true,showLabels:true,style:'modern',woodFinish:config.userInfo?.woodFinish??'medium',idPrefix:`choice-${option.id}-${wall.wallId}`}).renderElevation()}}/>)}
   </details>
   <p className="my-2 text-sm">Weighted storage shortage: {(option.score*100).toFixed(1)}%</p>
   <p className="my-2 text-sm">{option.layout.totalStorage.drawerCount} drawers · {option.layout.totalStorage.hangingRods.toFixed(1)} ft of hanging rod</p>
   <ul className="my-2 text-sm">{option.layout.capacity?.filter(row=>row.required>0).map(row=><li key={row.label}>{row.label}: {Math.round(row.available*10)/10} / {Math.round(row.required*10)/10} {row.unit}</li>)}</ul>
   {option.organizerChanges.length>0&&<div className="my-2 text-sm"><p>Organizer changes to review:</p><ul>{option.organizerChanges.map(change=><li key={change.id}>{change.name||'Unnamed organizer'}: {change.kind==='unassigned'?'retained for reassignment':`${change.before.width} × ${change.before.depth} × ${change.before.height} → ${change.after!.width} × ${change.after!.depth} × ${change.after!.height} in; check fit`}</li>)}</ul><label><input type="checkbox" checked={reviewed.includes(option.id)} onChange={e=>setReviewed(previous=>e.target.checked?[...previous,option.id]:previous.filter(id=>id!==option.id))}/> I reviewed organizer changes for {option.title}</label></div>}
   <button type="button" disabled={option.organizerChanges.length>0&&!reviewed.includes(option.id)} className="rounded-lg border border-stone-800 px-3 py-2 disabled:opacity-50" onClick={()=>{if(latest.current===revision&&(!option.organizerChanges.length||reviewed.includes(option.id))){onChange?.(option.patch);setMessage(`${option.title} selected. Continue editing or save your design.`);setResult(null);}}}>Use {option.title}</button>
   {onEdit&&<button type="button" disabled={option.organizerChanges.length>0&&!reviewed.includes(option.id)} className="mt-2 block underline disabled:opacity-50" onClick={()=>{if(latest.current!==revision||(option.organizerChanges.length&&!reviewed.includes(option.id)))return;onChange?.(option.patch);setResult(null);onEdit(option.layout.walls[0].wallId);}}>Choose and edit {option.title}</button>}
  </article>)}</div>}
 </section>;
}


