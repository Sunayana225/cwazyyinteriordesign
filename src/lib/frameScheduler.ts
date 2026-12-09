/** Collapse render requests into one presentation frame, using the latest state. */
export class FrameScheduler {
 private pending:number|null=null;
 private disposed=false;
 constructor(private draw:()=>void,private request:(callback:FrameRequestCallback)=>number=callback=>window.requestAnimationFrame(callback),private cancelRequest:(id:number)=>void=id=>window.cancelAnimationFrame(id)){}
 schedule(){if(this.disposed||this.pending!==null)return;this.pending=this.request(()=>{this.pending=null;if(!this.disposed)this.draw();});}
 cancel(){if(this.pending!==null)this.cancelRequest(this.pending);this.pending=null;}
 dispose(){this.disposed=true;this.cancel();}
}


/** Give a queued preview a rendering opportunity before starting expensive work. */
export function afterPreviewFrame(work:()=>void,request:(callback:FrameRequestCallback)=>number=callback=>window.requestAnimationFrame(callback),cancel:(id:number)=>void=id=>window.cancelAnimationFrame(id)){
 let stopped=false,pending:number|null=null;
 pending=request(()=>{if(stopped)return;pending=request(()=>{pending=null;if(!stopped)work();});});
 return ()=>{stopped=true;if(pending!==null)cancel(pending);pending=null;};
}
