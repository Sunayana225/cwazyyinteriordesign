'use client';
import {useEffect,useState} from 'react';
import type {ClosetConfiguration,ClosetLayout} from '@/types/closet';
import {DEFAULT_ACCESS,accessIssue,type AccessOptions} from '@/lib/accessSettings';
import {accessReport} from '@/lib/accessPlanning';
const labels:Record<Exclude<keyof AccessOptions,'ratingSource'>,string>={minimumReach:'Minimum personal reach (inches)',maximumReach:'Maximum personal reach (inches)',serviceClearance:'Space beyond open drawers (inches)',drawerExtension:'Drawer travel / depth ratio',maximumRatedSpan:'Supplier rated clear shelf span (inches)',shelfRatedKg:'Supplier load rating per shelf (kg)',plannedShelfKg:'Planned load per unmeasured shelf (kg)'};
export default function AccessPlanner({config,layout,onChange}:{config:Partial<ClosetConfiguration>;layout:ClosetLayout;onChange:(patch:Partial<ClosetConfiguration>)=>void}){
  const applied=config.planning?.access,[draft,setDraft]=useState<AccessOptions>(applied??DEFAULT_ACCESS),[error,setError]=useState('');
  useEffect(()=>setDraft(applied??DEFAULT_ACCESS),[applied]);
  const report=accessReport(layout);
  return <section aria-label="Access and load planning"><p className="text-sm my-2">Measured-item loads assume every planned shelf slot is filled. Set your own reach range, drawer travel, service space, and supplier shelf rating. Opening spaces are conservative rectangles; reach checks use shelf, rail, and handle heights. A rating applies only to its specified material, span, supports, and fixings. These checks do not certify structural safety or accessibility compliance.</p>
    <form onSubmit={event=>{event.preventDefault();const issue=accessIssue(draft);if(issue){setError(issue);return;}setError('');onChange({planning:{...config.planning,access:{...draft}}});}}>
      <div className="grid sm:grid-cols-2 gap-3">{Object.entries(labels).map(([key,label])=><label key={key}>{label}<input className="border rounded p-2 w-full" type="number" min={key==='drawerExtension'?.25:0} step={key==='drawerExtension'?.05:.125} value={draft[key as keyof typeof labels]} onChange={e=>setDraft({...draft,[key]:Number(e.target.value)})}/></label>)}</div>
      <label className="block my-3">Supplier / load rating reference<input className="border rounded p-2 w-full" maxLength={160} value={draft.ratingSource} onChange={e=>setDraft({...draft,ratingSource:e.target.value})}/></label>
      <button type="submit" className="border rounded p-2 mr-3">Apply access and load checks</button>{applied&&<button type="button" onClick={()=>onChange({planning:{...config.planning,access:undefined}})}>Remove access assumptions</button>}
    </form><p role="alert">{error}</p>
    {report.active&&<div className="my-3" role="status"><p>{report.sweeps.length} drawer opening envelopes checked. {report.conflicts.length} space conflicts; {report.reachWarnings.length} reach notices; {report.loadWarnings.length} load notices.</p>{report.ratingsMissing&&<p>Shelf capacity is unverified until a supplier rating and reference are entered.</p>}<ul className="list-disc pl-5">{[...report.conflicts,...report.reachWarnings,...report.loadWarnings].map(message=><li key={message}>{message}</li>)}</ul></div>}
  </section>;
}
