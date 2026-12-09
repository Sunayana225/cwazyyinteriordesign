/** Bounded, local-only CPU frame diagnostics. No display-FPS inference. */
export class FrameMetrics{
 private values:Float64Array;private count=0;private total=0;private first:number|null=null;
 constructor(capacity=120){this.values=new Float64Array(Math.max(1,Math.min(1000,Math.floor(Number.isFinite(capacity)?capacity:120))));}
 record(ms:number){if(!Number.isFinite(ms)||ms<0)return;if(this.total===0)this.first=ms;this.values[this.total%this.values.length]=ms;this.total++;this.count=Math.min(this.total,this.values.length);}
 reset(){this.count=0;this.total=0;this.first=null;}
 firstSample(){return this.first;}
 stats(){const sorted=Array.from(this.values.subarray(0,this.count)).sort((a,b)=>a-b);return {frames:this.total,samples:this.count,medianMs:sorted[Math.floor(sorted.length/2)]??0,p95Ms:sorted[Math.min(sorted.length-1,Math.floor(sorted.length*.95))]??0,maxMs:sorted.at(-1)??0};}
}
