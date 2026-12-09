export interface SpatialCamera { angle:number; elevation:number; }
export interface CameraClock { request:(callback:(time:number)=>void)=>number; cancel:(id:number)=>void; reducedMotion:()=>boolean; }
export const clampCamera=(camera:SpatialCamera):SpatialCamera=>({angle:Number.isFinite(camera.angle)?camera.angle: -25,elevation:Math.max(10,Math.min(90,Number.isFinite(camera.elevation)?camera.elevation:33))});
export const shortestOrbit=(from:number,to:number)=>to+Math.round((from-to)/360)*360;

/** One outstanding frame per controller; newer commands always replace older work. */
export function createSpatialCamera(initial:SpatialCamera,onChange:(value:SpatialCamera)=>void,clock:CameraClock,onActivity:(active:boolean)=>void=()=>{}) {
 let current=clampCamera(initial),frame:number|null=null,pending:SpatialCamera|null=null,destination:SpatialCamera|null=null,animating=false;
 const commit=(value:SpatialCamera)=>{current=clampCamera(value);onChange(current);};
 const stop=(flush=false)=>{if(frame!==null)clock.cancel(frame);frame=null;animating=false;destination=null;const latest=pending;pending=null;if(flush&&latest)commit(latest);onActivity(false);};
 return {
  get value(){return current;},
  get requestedValue(){return destination??pending??current;},
  move(value:SpatialCamera){stop();commit(value);},
  queue(value:SpatialCamera){if(animating)stop();pending=clampCamera(value);onActivity(true);if(frame===null)frame=clock.request(()=>{frame=null;const next=pending;pending=null;if(next)commit(next);});},
  transition(value:SpatialCamera){
   stop();const target=clampCamera(value);target.angle=shortestOrbit(current.angle,target.angle);
   if(clock.reducedMotion()){commit(target);return;}
   destination=target;const start={...current};let began:number|undefined;animating=true;onActivity(true);
   const step=(time:number)=>{began??=time;const progress=Math.min(1,Math.max(0,(time-began)/280));const eased=1-Math.pow(1-progress,3);commit(progress===1?target:{angle:start.angle+(target.angle-start.angle)*eased,elevation:start.elevation+(target.elevation-start.elevation)*eased});if(progress<1)frame=clock.request(step);else{frame=null;animating=false;destination=null;onActivity(false);}};
   frame=clock.request(step);
  },
  stop,
 };
}
