import {deepStrictEqual} from 'node:assert';
import {writeFileSync} from 'node:fs';
import {buildSurfaceTree} from '../src/renderer/spatialOcclusion';
import {buildSurfaceTree as baseline} from '../tests/fixtures/surface-tree-reference';
import {prepareSpatialScene} from '../src/renderer/SpatialRenderer';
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
const scene=prepareSpatialScene(new ClosetLayoutEngine(config).calculateLayout(),'modern',undefined,0,false);
deepStrictEqual(buildSurfaceTree(scene.faces),baseline(scene.faces));
const samples:{before:number[];after:number[]}={before:[],after:[]};
for(let i=0;i<6;i++)for(const kind of (i%2?['after','before']:['before','after']) as Array<keyof typeof samples>){
 const start=performance.now();(kind==='before'?baseline:buildSurfaceTree)(scene.faces);samples[kind].push(performance.now()-start);
}
const median=(values:number[])=>[...values].sort((a,b)=>a-b)[Math.floor(values.length/2)];
const report={parts:scene.parts.length,faces:scene.faces.length,identicalTree:true,samples,medianBeforeMs:median(samples.before),medianAfterMs:median(samples.after),scope:'Node CPU visibility-tree construction only; same geometry, planes, fragments and ordering. Alternating pre-optimization and current implementations; not browser or physical-device FPS.'};
writeFileSync(process.argv[2]??'docs/evaluation/surface-tree-allocation.json',JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report,null,2));
