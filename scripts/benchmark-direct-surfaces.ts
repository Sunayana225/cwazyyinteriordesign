import {deepStrictEqual} from 'node:assert';
import {writeFileSync} from 'node:fs';
import {renderSpatial,prepareSpatialScene} from '../src/renderer/SpatialRenderer';
import {renderSpatial as beforeRender} from '../tests/fixtures/studio-renderer-reference';
import {ClosetLayoutEngine} from '../src/engine/ClosetLayoutEngine';
import {DEFAULT_CONFIG,EMPTY_WARDROBE} from '../src/lib/design';
import {defaultFitting,defaultFront} from '../src/lib/cabinetFittings';
const config=structuredClone(DEFAULT_CONFIG);
config.dimensions={width:336,height:108,depth:24};config.wardrobe={...EMPTY_WARDROBE};config.shoes={boots:0,heels:0,sneakers:0,flats:0};
config.zoneOverrides={freeform:{back:{version:1,width:336,height:108,elements:[
 {id:'carousel',kind:'open',label:'Corner display',x:0,y:3,width:30,height:90,fitting:defaultFitting('corner-carousel')},
 {id:'lift',kind:'open',label:'Glass lift',x:36,y:3,width:30,height:90,fitting:defaultFitting('pull-down-rail'),front:{...defaultFront(),finish:'glass'}},
 ...Array.from({length:80},(_,i)=>({id:`s${i}`,kind:'shelves' as const,label:`Collection ${i}`,x:72+(i%8)*32,y:3+Math.floor(i/8)*9.75,width:24,height:9.5,count:1,front:{...defaultFront(),finish:'glass' as const}})),
]}}};

const layout=new ClosetLayoutEngine(config).calculateLayout(),scene=prepareSpatialScene(layout);
function paints(svg:string){
 const definitions=new Map([...svg.matchAll(/<g id="([^"]+)">([\s\S]*?)<\/g>/g)].map(m=>[m[1],m[2]]));
 const clips=new Map([...svg.matchAll(/<clipPath id="([^"]+)">([\s\S]*?)<\/clipPath>/g)].map(m=>[m[1],m[2]]));
 return [...svg.matchAll(/<use ([^>]+)\/>|<g([^>]*data-surface-key="[^>]+)>([\s\S]*?)<\/g>/g)].map(m=>{
  const attrs=m[1]??m[2],attr=(key:string)=>new RegExp(key+'="([^"]+)"').exec(attrs)?.[1];
  return {wall:attr('data-spatial-wall'),kind:attr('data-part'),light:attr('data-light-level'),section:attr('data-section-cap'),style:attr('style'),paint:m[1]?definitions.get(attr('href')!.slice(1)):m[3],clip:attr('clip-path')?clips.get(attr('clip-path')!.slice(5,-1)):undefined};
 });
}
const samples=[];
for(const drawingStyle of ['material','architectural','blueprint'] as const)for(const angle of [-25,40,155]){
 const opts={drawingStyle,angle};let start=performance.now();const before=beforeRender(layout,opts,scene),beforeMs=performance.now()-start;start=performance.now();const after=renderSpatial(layout,opts,scene),afterMs=performance.now()-start;
 deepStrictEqual(paints(after),paints(before));
 samples.push({drawingStyle,angle,beforeMs,afterMs,beforeBytes:Buffer.byteLength(before),afterBytes:Buffer.byteLength(after),beforeUses:(before.match(/<use /g)??[]).length,afterUses:(after.match(/<use /g)??[]).length,identicalOrderedPaint:true});
}
writeFileSync('docs/evaluation/direct-surfaces-2026-11-03.json',JSON.stringify({parts:scene.parts.length,samples,scope:'Identical ordered surface paint, clips and attributes against prior renderer; CPU string generation timings only.'},null,2));console.log(JSON.stringify(samples));
