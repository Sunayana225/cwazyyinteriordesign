import {deepStrictEqual} from 'node:assert/strict';
import {writeFileSync} from 'node:fs';
import {DEFAULT_CONFIG} from '../src/lib/design';
import {ClosetLayoutEngine} from '../src/engine/ClosetLayoutEngine';
import {prepareSpatialScene} from '../src/renderer/SpatialRenderer';
const config=structuredClone(DEFAULT_CONFIG);config.dimensions={width:336,height:108,depth:24};config.zoneOverrides={freeform:{back:{version:1,width:336,height:108,elements:Array.from({length:80},(_,i)=>({id:`s${i}`,kind:'shelves' as const,x:(i%8)*40,y:3+Math.floor(i/8)*10,width:30,height:9,count:1,label:'Shelf'}))}}};
const previous=prepareSpatialScene(new ClosetLayoutEngine(config).calculateLayout(),'modern',undefined,0,false);config.zoneOverrides.freeform!.back!.elements[0].width+=1;const layout=new ClosetLayoutEngine(config).calculateLayout();
const fresh=()=>prepareSpatialScene(layout,'modern',undefined,0,false),reuse=()=>prepareSpatialScene(layout,'modern',undefined,0,false,previous);deepStrictEqual(reuse(),fresh());if(previous.parts.length<300)throw Error('Expected a dense populated scene');
const samples={fresh:[] as number[],reuse:[] as number[]};for(let i=0;i<140;i++)for(const key of (i%2?['fresh','reuse']:['reuse','fresh']) as Array<keyof typeof samples>){const started=performance.now();(key==='fresh'?fresh:reuse)();if(i>=20)samples[key].push(performance.now()-started);}
const summary=Object.fromEntries(Object.entries(samples).map(([key,values])=>{const ordered=[...values].sort((a,b)=>a-b);return [key,{medianMs:ordered[Math.floor(ordered.length/2)],p95Ms:ordered[Math.floor(ordered.length*.95)],maxMs:ordered.at(-1)}];}));
const result={parts:previous.parts.length,faces:previous.faces.length,summary,samples,scope:'Alternating warmed Node CPU calls with exact scene parity, not browser input latency or physical-device FPS.'};writeFileSync('docs/evaluation/scene-reuse-2026-11-12.json',JSON.stringify(result,null,2));console.log(JSON.stringify({...result,samples:undefined},null,2));
