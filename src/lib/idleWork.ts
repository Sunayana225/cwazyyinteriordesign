type Deadline=Pick<IdleDeadline,'timeRemaining'>;
/** Optional preparation yields to interaction and ignores cancelled callbacks. */
export class IdleWork {
 private pending:number|null=null;
 private generation=0;
 private disposed=false;
 constructor(private work:()=>void,
  private request:(callback:(deadline:Deadline)=>void)=>number=callback=>typeof window.requestIdleCallback==='function'?window.requestIdleCallback(callback):window.setTimeout(()=>callback({timeRemaining:()=>16}),150),
  private cancelRequest:(id:number)=>void=id=>typeof window.cancelIdleCallback==='function'?window.cancelIdleCallback(id):window.clearTimeout(id)){}
 schedule(){if(this.disposed||this.pending!==null)return;const generation=this.generation;this.pending=this.request(deadline=>{if(this.disposed||generation!==this.generation)return;this.pending=null;if(deadline.timeRemaining()<8){this.schedule();return;}this.work();});}
 cancel(){this.generation++;if(this.pending!==null)this.cancelRequest(this.pending);this.pending=null;}
 dispose(){this.disposed=true;this.cancel();}
}
