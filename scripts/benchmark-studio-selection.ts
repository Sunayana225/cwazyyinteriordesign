import {deepStrictEqual} from 'node:assert';
import {writeFileSync} from 'node:fs';
import {renderSpatial,prepareSpatialScene} from '../src/renderer/SpatialRenderer';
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
const base={idPrefix:'retained-selection',compartments:true,elementEditing:true};renderSpatial(layout,base,scene);
const samples=[];
for(let i=0;i<8;i++){
 const options={...base,selectedCompartment:`back:${i}`,selectedDescription:`Selected compartment ${i}`},fresh=structuredClone(scene);
 let cold='',warm='',coldMs=0,warmMs=0;
 for(const mode of i%2?['warm','cold']:['cold','warm']){const start=performance.now();if(mode==='cold'){cold=renderSpatial(layout,options,fresh);coldMs=performance.now()-start;}else{warm=renderSpatial(layout,options,scene);warmMs=performance.now()-start;}}
 deepStrictEqual(warm,cold);samples.push({coldMs,warmMs,identicalMarkup:true});
}
const median=(a:number[])=>[...a].sort((x,y)=>x-y)[Math.floor(a.length/2)];
const report={parts:scene.parts.length,samples,medianColdMs:median(samples.map(s=>s.coldMs)),medianWarmMs:median(samples.map(s=>s.warmMs)),scope:'Node CPU SVG string generation for selection changes; cloning excluded; identical full markup; not browser paint or physical-device frame time.'};
writeFileSync('docs/evaluation/retained-studio-selection-2026-11-04.json',JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report,null,2));
