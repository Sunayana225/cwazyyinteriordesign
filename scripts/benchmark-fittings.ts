import {performance} from 'node:perf_hooks';
import {mkdirSync,writeFileSync} from 'node:fs';
import {ClosetLayoutEngine} from '../src/engine/ClosetLayoutEngine';
import {DEFAULT_CONFIG} from '../src/lib/design';
import {FITTINGS,defaultFitting} from '../src/lib/cabinetFittings';
import {prepareSpatialScene,renderSpatial} from '../src/renderer/SpatialRenderer';
const rows=FITTINGS.map(kind=>{
 const times:number[]=[],renderTimes:number[]=[];let parts=0;
 for(let pass=0;pass<4;pass++)for(const position of [0,13,33,65,100]){
  const config={...structuredClone(DEFAULT_CONFIG),zoneOverrides:{freeform:{back:{version:1 as const,width:96,height:96,elements:[{id:'benchmark',kind:'open' as const,x:0,y:3,width:30,height:90,label:kind,fitting:{...defaultFitting(kind),position}}]}}}};
  const layout=new ClosetLayoutEngine(config).calculateLayout(),start=performance.now(),scene=prepareSpatialScene(layout),project=performance.now();parts=scene.parts.length;
  const svg=renderSpatial(layout,{detail:'draft'},scene);if(!svg||/NaN|Infinity/.test(svg))throw new Error('Invalid fitting projection');
  if(pass){times.push(performance.now()-start);renderTimes.push(performance.now()-project);}
 }
 times.sort((a,b)=>a-b);renderTimes.sort((a,b)=>a-b);
 return {kind,parts,medianRebuildMs:+times[Math.floor(times.length/2)].toFixed(2),p95RebuildMs:+times[Math.ceil(times.length*.95)-1].toFixed(2),medianProjectionMs:+renderTimes[Math.floor(renderTimes.length/2)].toFixed(2)};
});
const report={generatedAt:new Date().toISOString(),scope:'Single fitting CPU mesh rebuild, BSP preparation and draft SVG projection at varied deployment positions. Excludes engine allocation, React commit, browser paint and input latency. Not measured screen frame rate.',medianBudgetMs:33,p95BudgetMs:50,rows,passed:rows.every(r=>r.medianRebuildMs<=33&&r.p95RebuildMs<=50)};
mkdirSync('test-results',{recursive:true});writeFileSync('test-results/fitting-benchmark.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report,null,2));if(!report.passed)process.exitCode=1;
