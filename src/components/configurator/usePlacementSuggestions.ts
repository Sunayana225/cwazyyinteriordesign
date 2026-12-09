'use client';
import {useEffect,useState} from 'react';
import {placementSearchSteps,type suggestElementPlacements} from '@/lib/spatialEditing';
type Input=Parameters<typeof suggestElementPlacements>;
type Suggestions=ReturnType<typeof suggestElementPlacements>;
/** Suggestions never block the finished drawing; obsolete searches are cancelled. */
export function usePlacementSuggestions(config:Input[0],base:Input[1],designs:Input[2],selection:Input[3]|null,enabled:boolean){
 const [result,setResult]=useState<{config:Input[0];base:Input[1];designs:Input[2];wall:string;id:string;suggestions:Suggestions;failed:boolean}|null>(null);
 const wall=selection?.wall,id=selection?.id;
 useEffect(()=>{
  if(!enabled||!wall||!id)return;
  if(result?.config===config&&result.base===base&&result.designs===designs&&result.wall===wall&&result.id===id)return;
  let closed=false,worker:Worker|null=null,timer:ReturnType<typeof setTimeout>|undefined,watchdog:ReturnType<typeof setTimeout>|undefined;
  const input:Input=[config,base,designs,{wall,id}];
  const deliver=(suggestions:Suggestions,failed=false)=>{if(!closed)setResult({config,base,designs,wall,id,suggestions,failed});};
  const fallback=()=>{
   worker?.terminate();worker=null;clearTimeout(watchdog);
   const search=placementSearchSteps(...input);
   const advance=()=>{if(closed)return;try{const step=search.next();if(step.done)deliver(step.value);else timer=setTimeout(advance,0);}catch{deliver([],true);}};
   timer=setTimeout(advance,32);
  };
  try{
   worker=new Worker(new URL('../../workers/placementSearch.worker.ts',import.meta.url));
   worker.onmessage=event=>{if(closed)return;clearTimeout(watchdog);if(event.data.error)fallback();else{deliver(event.data.suggestions);worker?.terminate();worker=null;}};
   worker.onerror=event=>{event.preventDefault();if(!closed)fallback();};
   watchdog=setTimeout(fallback,20000);worker.postMessage(input);
  }catch{fallback();}
  return()=>{closed=true;worker?.terminate();clearTimeout(timer);clearTimeout(watchdog);};
 },[config,base,designs,wall,id,enabled,result]);
 const current=enabled&&result?.config===config&&result.base===base&&result.designs===designs&&result.wall===wall&&result.id===id;
 return {suggestions:current?result.suggestions:[],pending:enabled&&!!selection&&!current,failed:!!current&&result.failed};
}
