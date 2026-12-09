import {strict as assert} from 'node:assert';
import {DEFAULT_CONFIG,EMPTY_WARDROBE} from '../src/lib/design';
import {ClosetLayoutEngine} from '../src/engine/ClosetLayoutEngine';
import {prepareSpatialScene} from '../src/renderer/SpatialRenderer';
import {INSTANCE_FLOATS,partitionSpatialInstances,SpatialInstanceScratch} from '../src/renderer/spatialInstances';
import {defaultFitting,defaultFront} from '../src/lib/cabinetFittings';

const config=structuredClone(DEFAULT_CONFIG);
config.dimensions={width:336,height:108,depth:24};
config.wardrobe={...EMPTY_WARDROBE};config.shoes={boots:0,heels:0,sneakers:0,flats:0};
config.zoneOverrides={freeform:{back:{version:1,width:336,height:108,elements:[
 {id:'carousel',label:'Corner display',kind:'open',x:0,y:3,width:30,height:90,fitting:defaultFitting('corner-carousel')},
 {id:'lift',label:'Glass lift',kind:'open',x:36,y:3,width:30,height:90,fitting:defaultFitting('pull-down-rail'),front:{...defaultFront(),finish:'glass'}},
 ...Array.from({length:80},(_,i)=>({id:`s${i}`,label:`Collection ${i}`,kind:'shelves' as const,x:72+(i%8)*32,y:3+Math.floor(i/8)*9.75,width:24,height:9.5,count:1}))
]}}};
const scene=prepareSpatialScene(new ClosetLayoutEngine(config).calculateLayout(),'modern',undefined,0,false);
assert.ok(scene.parts.length>=512,'Benchmark must exercise the dense instance path');
const general={...scene,faces:[...scene.faces].reverse()},orderedData=new Float32Array((scene.parts.length+1)*INSTANCE_FLOATS),generalData=new Float32Array(orderedData.length);
const orderedScratch=new SpatialInstanceScratch(),generalScratch=new SpatialInstanceScratch(),ordered:number[]=[],fallback:number[]=[];
for(let i=0;i<120;i++){
 for(const mode of i%2?['general','ordered']:['ordered','general']){
  const start=performance.now();const result=partitionSpatialInstances(mode==='ordered'?scene:general,{},mode==='ordered'?orderedData:generalData,mode==='ordered'?orderedScratch:generalScratch);
  const elapsed=performance.now()-start;assert.ok(result&&result.parts>400,'Expected a populated instance batch');if(i>=20)(mode==='ordered'?ordered:fallback).push(elapsed);
 }
 assert.deepEqual(orderedData,generalData);
}
const stats=(samples:number[])=>{const sorted=[...samples].sort((a,b)=>a-b);return {samples:samples.length,medianMs:sorted[Math.floor(sorted.length/2)],p95Ms:sorted[Math.ceil(sorted.length*.95)-1],maxMs:sorted.at(-1)};};
console.log(JSON.stringify({parts:scene.parts.length,faces:scene.faces.length,ordered:stats(ordered),general:stats(fallback),scope:'Node geometry-packing CPU only; alternating warmed calls with exact packed-data equality. Excludes scene generation, browser rendering, GPU submission and physical-phone performance.'},null,2));
