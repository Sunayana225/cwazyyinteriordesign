import type {Page} from '@playwright/test';

/** Optional diagnostics, separate from the renderer's CPU submission budget. */
export async function startInteractionProfile(page:Page,interaction:'touch resize'|'keyboard resize'='touch resize'){
 if(process.env.SPATIAL_FRAME_PROFILE!=='1')return;
 await page.evaluate(interaction=>{
  const host=window as typeof window&{stopSpatialInteractionProfile?:()=>unknown;spatialWorkSamples?:Array<{stage:string;durationMs:number}>};
  host.stopSpatialInteractionProfile?.();host.spatialWorkSamples=[];
  const start=performance.now(),frames:number[]=[],entries:Array<Record<string,string|number>>=[],observers:PerformanceObserver[]=[];
  let previous=start,frame=0,dropped=0;
  const collect=(items:PerformanceEntry[])=>{for(const entry of items){if(entry.startTime<start)continue;if(entries.length>=1000){dropped++;continue;}
   const event=entry as PerformanceEventTiming&{interactionId?:number};
   entries.push({type:entry.entryType,name:entry.name,startMs:entry.startTime-start,durationMs:entry.duration,...(entry.entryType==='event'?{inputDelayMs:event.processingStart-entry.startTime,processingMs:event.processingEnd-event.processingStart,...(event.interactionId===undefined?{}:{interactionId:event.interactionId})}: {})});
  }};
  const supported=typeof PerformanceObserver==='undefined'?[]:PerformanceObserver.supportedEntryTypes;
  for(const type of ['longtask','event'])if(supported.includes(type)){
   const observer=new PerformanceObserver(list=>collect(list.getEntries()));
   observer.observe({type,...(type==='event'?{durationThreshold:16}:{})});observers.push(observer);
  }
  const tick=(now:number)=>{if(frames.length<2000)frames.push(now-previous);else dropped++;previous=now;frame=requestAnimationFrame(tick);};
  frame=requestAnimationFrame(tick);
  host.stopSpatialInteractionProfile=()=>{
   cancelAnimationFrame(frame);for(const observer of observers){collect(observer.takeRecords());observer.disconnect();}
   delete host.stopSpatialInteractionProfile;const workSamples=host.spatialWorkSamples;delete host.spatialWorkSamples;
   return {interaction,workSamples,durationMs:performance.now()-start,supportedEntryTypes:supported.filter(t=>t==='longtask'||t==='event'),frameIntervalsMs:frames,entries,dropped,
    scope:'Desktop browser emulation; touch capture stops before screenshots, keyboard capture ends after checked refinement and two animation frames. RAF intervals include automation pacing; they are not physical-device FPS. Event durations use browser rounding and a 16 ms reporting threshold; continuous touchmove/pointermove are not reported. Empty entries do not establish zero latency.'};
  };
 },interaction);
}

export async function stopInteractionProfile(page:Page){
 if(process.env.SPATIAL_FRAME_PROFILE!=='1')return undefined;
 return page.evaluate(()=>(window as typeof window&{stopSpatialInteractionProfile?:()=>unknown;spatialWorkSamples?:Array<{stage:string;durationMs:number}>}).stopSpatialInteractionProfile?.());
}
