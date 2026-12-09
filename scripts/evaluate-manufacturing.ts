import {mkdirSync,writeFileSync} from 'node:fs';
import {ClosetLayoutEngine} from '../src/engine/ClosetLayoutEngine';
import {DEFAULT_CONFIG} from '../src/lib/design';
import {DEFAULT_FABRICATION} from '../src/lib/fabricationSettings';
import {DEFAULT_TOLERANCES,type ToleranceOptions} from '../src/lib/hardwareSettings';
import {fixtureHardware} from '../src/evaluation/hardwareFixtures';
import {constraintReport} from '../src/lib/constraintReport';
import {hardwareReport} from '../src/lib/hardwareReport';
import type {ClosetType,ClosetConfiguration} from '../src/types/closet';
const families:ClosetType[]=['reach-in','wardrobe-wall','walkin-single','walkin-l','walkin-u','corridor','island'];
const scenarios:Array<{name:string;hardware?:boolean;tol?:ToleranceOptions;stock?:number;load?:number}>=[
 {name:'nominal'},{name:'runner-assemblies',hardware:true},
 {name:'site-clearances',tol:{...DEFAULT_TOLERANCES,siteError:.125,installationGap:.125}},
 {name:'bounded-manufacturing',hardware:true,tol:{...DEFAULT_TOLERANCES,siteError:.125,installationGap:.125,cutError:.01,materialError:.005,itemError:.125}},
 {name:'limited-stock',hardware:true,stock:2},{name:'overload-rejected',hardware:true,load:100},
];
const rows=[],durations:number[]=[];let unstable=0,unexpectedPhysicalFindings=0,stockOverruns=0,overloadedDrawers=0;
for(const type of families)for(const depth of [12,18,24,36])for(const scenario of scenarios){
 const c:ClosetConfiguration={...structuredClone(DEFAULT_CONFIG),closetType:type,dimensions:{width:144,height:96,depth},roomDimensions:{roomWidth:200,roomDepth:200},planning:{allocationMode:'adaptive',fabrication:{...DEFAULT_FABRICATION,drawerSideThickness:.5,stockLength:144,stockWidth:144},storageItems:[{id:'measured',name:'Synthetic boxes',quantity:12,width:8,depth:10,height:6,method:'shelf',category:'accessories',rotate:true,layers:1}],...(scenario.hardware?{hardware:fixtureHardware()}:{}),...(scenario.tol?{tolerances:scenario.tol}:{})}};
 if(c.planning!.hardware){if(scenario.stock!==undefined){c.planning!.hardware.runners[0].stock=scenario.stock;c.planning!.hardware.components[0].stock=2*scenario.stock;}if(scenario.load!==undefined)c.planning!.hardware.grossDrawerKg=scenario.load;}
 const started=performance.now(),engine=new ClosetLayoutEngine(c),layout=engine.calculateLayout();durations.push(performance.now()-started);if(JSON.stringify(layout)!==JSON.stringify(engine.calculateLayout()))unstable++;
 // Empty requested drawer banks are explicit infeasibility evidence, not fitted
 // hardware. All findings involving actual fitted geometry remain hard failures.
 const omitted=new Set(layout.walls.flatMap(w=>w.zones.flatMap((z,i)=>z.type==='drawers'&&!z.drawers?.length?[`${w.wallId}:${i}`]:[]))),errors=constraintReport(layout).errors.filter(e=>!(e.rule==='hardware-compatibility'&&omitted.has(e.entities[0]))),hardware=hardwareReport(layout),drawers=layout.walls.flatMap(w=>w.zones.flatMap(z=>z.drawers??[]));
 unexpectedPhysicalFindings+=errors.length;stockOverruns+=hardware.issues.filter(i=>i.kind==='stock').length;
 if(scenario.load===100)overloadedDrawers+=drawers.length;
 rows.push({type,depth,scenario:scenario.name,drawers:drawers.length,omittedBanks:omitted.size,status:layout.decision?.status,objective:layout.decision?.objective,errors});
}
durations.sort((a,b)=>a-b);const latency={medianMs:Number(durations[Math.floor(durations.length*.5)].toFixed(2)),p95Ms:Number(durations[Math.floor(durations.length*.95)].toFixed(2)),scope:'Observed single layout generation across synthetic cases; diagnostic only, not a browser paint or cold-network measurement.'};
const summary={latency,version:1,synthetic:true,cases:rows.length,unstable,unexpectedPhysicalFindings,stockOverruns,overloadedDrawers,passed:!unstable&&!unexpectedPhysicalFindings&&!stockOverruns&&!overloadedDrawers,scope:'Synthetic geometry, stock reservation, overload rejection and deterministic regeneration across all seven room families. Not expert holdout validation or product/structural certification.'};
mkdirSync('test-results',{recursive:true});writeFileSync('test-results/manufacturing-quality.json',JSON.stringify({generatedAt:new Date().toISOString(),summary,rows},null,2));console.log(JSON.stringify(summary,null,2));if(!summary.passed)process.exitCode=1;
