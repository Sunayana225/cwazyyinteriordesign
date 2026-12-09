import {performance} from 'node:perf_hooks';
import {mkdirSync,writeFileSync} from 'node:fs';
import {ClosetLayoutEngine} from '../src/engine/ClosetLayoutEngine';
import {DEFAULT_CONFIG,TYPES} from '../src/lib/design';
import {prepareSpatialScene,renderSpatial} from '../src/renderer/SpatialRenderer';

const rows=[];
for(const type of TYPES){
 const config={...structuredClone(DEFAULT_CONFIG),closetType:type,roomDimensions:{roomWidth:336,roomDepth:288}};
 config.dimensions={width:336,height:108,depth:24};
 config.wardrobe.shirts=150;config.wardrobe.longDresses=40;config.wardrobe.tShirts=200;config.shoes.sneakers=80;
 const layout=new ClosetLayoutEngine(config).calculateLayout();
 const began=performance.now(),scene=prepareSpatialScene(layout,'luxury'),prepareMs=performance.now()-began;
 const samples:number[]=[],standalone:number[]=[];let bytes=0;
 for(let i=0;i<100;i++){
  const options={angle:i*3.6,elevation:33,detail:'draft' as const,style:'luxury' as const};
  const start=performance.now();const svg=renderSpatial(layout,options,scene);const elapsed=performance.now()-start;
  if(i>=10)samples.push(elapsed);bytes=Buffer.byteLength(svg);
  if(i<20){const start=performance.now();renderSpatial(layout,options);standalone.push(performance.now()-start);}
 }
 samples.sort((a,b)=>a-b);standalone.sort((a,b)=>a-b);
 rows.push({type,parts:scene.parts.length,prepareMs:+prepareMs.toFixed(2),medianMs:+samples[45].toFixed(2),p95Ms:+samples[Math.floor(samples.length*.95)].toFixed(2),standaloneMedianMs:+standalone[10].toFixed(2),svgBytes:bytes});
}
const report={generatedAt:new Date().toISOString(),scope:'CPU SVG generation only; excludes React commit, browser paint, GPU and device input latency. Synthetic large room fixtures, not a measured display frame rate.',budgetMs:16,rows,passed:rows.every(row=>row.p95Ms<16)};
mkdirSync('test-results',{recursive:true});writeFileSync('test-results/spatial-performance.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report,null,2));if(!report.passed)process.exitCode=1;
