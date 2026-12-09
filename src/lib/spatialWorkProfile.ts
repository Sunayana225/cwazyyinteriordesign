/** Opt-in development diagnostics; no timing or retained data during normal use. */
export function profileSpatialWork<T>(stage:string,work:()=>T):T{
 const host=typeof window==='undefined'?undefined:window as typeof window&{spatialWorkSamples?:Array<{stage:string;durationMs:number}>};
 if(!host?.spatialWorkSamples)return work();
 const start=performance.now();
 try{return work();}finally{const samples=host.spatialWorkSamples;if(samples&&samples.length<500)samples.push({stage,durationMs:performance.now()-start});}
}
