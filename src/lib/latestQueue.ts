/** At most one running job and one replaceable pending request. */
export class LatestQueue<T>{
 private serial=0;private active:{id:number;value:T}|null=null;private pending:{id:number;value:T}|null=null;private closed=false;
 constructor(private run:(value:T,id:number)=>void){}
 submit(value:T){if(this.closed)return;const job={id:++this.serial,value};if(this.active)this.pending=job;else this.start(job);}
 private start(job:{id:number;value:T}){this.active=job;this.run(job.value,job.id);}
 current(id:number){return !this.closed&&id===this.serial;}
 complete(id:number):T|null{if(this.closed||this.active?.id!==id)return null;const completed=this.current(id)?this.active.value:null;this.active=null;const next=this.pending;this.pending=null;if(next)this.start(next);return completed;}
 dispose(){this.closed=true;this.active=null;this.pending=null;}
}
