'use client';
import {useEffect,useRef,useState} from 'react';
import {afterPreviewFrame} from '@/lib/frameScheduler';
import {LatestQueue} from '@/lib/latestQueue';
import {elementPreview,reviewElements,type ElementDesigns} from '@/lib/spatialElements';
import {prepareSpatialScene,type SpatialScene} from '@/renderer/SpatialRenderer';
import type {ClosetConfiguration,ClosetLayout} from '@/types/closet';
interface Input {config:ClosetConfiguration;base:ClosetLayout;designs:ElementDesigns;}
interface Result {source:Input;scene:SpatialScene;review:ReturnType<typeof reviewElements>;}
export function useSpatialEditorJob(config:ClosetConfiguration,base:ClosetLayout,designs:ElementDesigns,interacting:boolean){
 const [result,setResult]=useState<Result|null>(null),[error,setError]=useState(''),[compatible,setCompatible]=useState(false);
 const submitted=useRef<Input|null>(null),deferred=useRef<Result|null>(null);
 const queue=useRef<LatestQueue<Input>|null>(null),active=useRef(interacting);active.current=interacting;
 useEffect(()=>{
  submitted.current=null;
  let worker:Worker|null=null,closed=false,flight:{source:Input;id:number}|null=null,timer:ReturnType<typeof setTimeout>|undefined,watchdog:ReturnType<typeof setTimeout>|undefined,presentationFrame:number|undefined;
  const cancelPresentation=()=>{if(presentationFrame!==undefined)cancelAnimationFrame(presentationFrame);presentationFrame=undefined;};
  const deliver=(source:Input|null,data:{scene?:SpatialScene;review?:Result['review'];error?:string})=>{
   if(closed||!source)return;cancelPresentation();
   if(data.scene&&data.review){
    const next={source,scene:data.scene,review:data.review};
    const publish=()=>{presentationFrame=undefined;if(closed||submitted.current!==source)return;if(active.current)deferred.current=next;else setResult(next);};
    if(active.current)deferred.current=next;
    else if(document.hidden)publish();
    // A fast worker can finish before the browser paints the input's GPU preview.
    // Give that preview a paint before inserting the much larger finished SVG.
    // A superseding edit or unmount cannot publish this obsolete result.
    else presentationFrame=requestAnimationFrame(()=>{presentationFrame=requestAnimationFrame(publish);});
    setError('');
   }else setError(data.error??'Draft checks could not be completed. Undo or adjust the edit to retry.');
  };
  const fallback=(source:Input,id:number)=>{timer=setTimeout(()=>{if(closed)return;if(active.current){fallback(source,id);return;}if(!jobs.current(id)){jobs.complete(id);return;}try{const review=reviewElements(source.config,source.base,source.designs),scene=prepareSpatialScene(elementPreview(source.base,source.designs),source.config.userInfo.stylePreference);deliver(jobs.complete(id),{review,scene});}catch{deliver(jobs.complete(id),{});}},32);};
  const jobs=new LatestQueue<Input>((source,id)=>{
   flight={source,id};
   if(!worker){fallback(source,id);return;}
   const current=worker;watchdog=setTimeout(()=>{current.terminate();worker=null;setCompatible(true);fallback(source,id);},20000);
   try{current.postMessage({...source,revision:id});}catch{clearTimeout(watchdog);current.terminate();worker=null;setCompatible(true);fallback(source,id);}
  });queue.current=jobs;
  try{worker=new Worker(new URL('../../workers/spatialEditor.worker.ts',import.meta.url));worker.onmessage=event=>{if(closed)return;clearTimeout(watchdog);deliver(jobs.complete(event.data.revision),event.data);};worker.onerror=event=>{event.preventDefault();if(closed)return;clearTimeout(watchdog);worker?.terminate();worker=null;setCompatible(true);if(flight)fallback(flight.source,flight.id);};}catch{setCompatible(true);}
  return()=>{closed=true;cancelPresentation();jobs.dispose();queue.current=null;worker?.terminate();clearTimeout(timer);clearTimeout(watchdog);};
 },[]);
 useEffect(()=>{
  if(interacting)return;
  const held=deferred.current;deferred.current=null;
  if(held&&held.source.config===config&&held.source.base===base&&held.source.designs===designs)setResult(held);
  const previous=submitted.current;
  // Selection, orbit and cancelled/no-op gestures do not change checked geometry.
  if(previous?.config===config&&previous.base===base&&previous.designs===designs)return;
  if(!queue.current)return;
  setError('');
  const dispatch=()=>{if(!queue.current)return;submitted.current={config,base,designs};queue.current.submit(submitted.current);};
  if(document.hidden){dispatch();return;}
  // Effect cleanup cancels a superseded draft before it consumes worker time.
  // Record submitted only on dispatch so cancelled gestures can still retry.
  return afterPreviewFrame(dispatch);
 },[config,base,designs,interacting]);
 const ready=!!result&&result.source.config===config&&result.source.base===base&&result.source.designs===designs&&!error;
 return {result,ready,error,compatible};
}
