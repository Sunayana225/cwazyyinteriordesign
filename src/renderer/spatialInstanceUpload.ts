import {INSTANCE_FLOATS} from './spatialInstances';
/** Exact Float32 snapshot, with bounded driver calls for spatially separated edits. */
export class SpatialInstanceUpload {
 private previous=new Float32Array(0);
 prepare(data:Float32Array){
  const whole=()=>({full:true,ranges:[{offset:0,data}]});
  if(this.previous.length!==data.length){this.previous=data.slice();return whole();}
  const spans:Array<{first:number;end:number}>=[];let changed=0;
  for(let i=0;i<data.length;i++){
   if(data[i]===this.previous[i])continue;
   const last=spans.at(-1);
   if(last&&i-last.end<=INSTANCE_FLOATS){changed+=i+1-last.end;last.end=i+1;}
   else{spans.push({first:i,end:i+1});changed++;}
   if(spans.length>8||changed>data.length/2){this.previous.set(data);return whole();}
  }
  if(!spans.length)return null;
  const ranges=spans.map(({first,end})=>{const values=data.subarray(first,end);this.previous.set(values,first);return {offset:first*4,data:values};});
  return {full:false,ranges};
 }
}
