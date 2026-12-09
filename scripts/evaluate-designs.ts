import {existsSync,mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {ClosetLayoutEngine} from '../src/engine/ClosetLayoutEngine';
import {constraintReport} from '../src/lib/constraintReport';
import {evaluationFixtures,FIXTURE_VERSION} from '../src/evaluation/fixtures';
import {evaluationDeficit} from '../src/evaluation/qualityMetrics';
const hash=(value:unknown)=>createHash('sha256').update(JSON.stringify(value)).digest('hex');
const rows=evaluationFixtures().map(({id,config})=>{const start=performance.now(),layout=new ClosetLayoutEngine(process.argv.includes('--refined')?{...config,planning:{...config.planning,searchBudget:192}}:config).calculateLayout();return {id,inputHash:hash(config),geometryHash:hash(layout.walls),deficit:evaluationDeficit(layout),elapsedMs:performance.now()-start,capacity:layout.capacity,validation:constraintReport(layout).errors.map(result=>({id:result.id,rule:result.rule}))};});
const baselinePath='docs/evaluation/baseline-v1.json';
if(process.argv.includes('--capture-baseline')){if(existsSync(baselinePath))throw new Error('Frozen baseline exists. Create a new version rather than overwriting it.');mkdirSync('docs/evaluation',{recursive:true});writeFileSync(baselinePath,JSON.stringify({fixtureVersion:FIXTURE_VERSION,engine:'pre-intelligence-roadmap-v1',rows:rows.map(({elapsedMs:_elapsed,...row})=>row)},null,2));}
else{
 const baseline=JSON.parse(readFileSync(baselinePath,'utf8')) as {fixtureVersion:number;rows:typeof rows};
 if(baseline.fixtureVersion!==FIXTURE_VERSION)throw new Error('Fixture version differs from baseline.');
 const comparisons=rows.map(row=>{const old=baseline.rows.find(v=>v.id===row.id);if(!old||old.inputHash!==row.inputHash)throw new Error('Baseline input mismatch: '+row.id);return {id:row.id,before:old.deficit,after:row.deficit,delta:row.deficit-old.deficit,elapsedMs:row.elapsedMs,validation:row.validation};});
 const permutationStable=rows.find(row=>row.id==='order-large-small')?.geometryHash===rows.find(row=>row.id==='order-small-large')?.geometryHash;
 const report={permutationStable,searchBudget:process.argv.includes('--refined')?192:64,fixtureVersion:FIXTURE_VERSION,cases:rows.length,improved:comparisons.filter(row=>row.delta< -1e-9).length,regressed:comparisons.filter(row=>row.delta>1e-9).length,checkedConflicts:rows.reduce((sum,row)=>sum+row.validation.length,0),unchanged:comparisons.filter(row=>Math.abs(row.delta)<=1e-9).length,comparisons};
 mkdirSync('test-results',{recursive:true});writeFileSync(process.argv.includes('--refined')?'test-results/design-quality-refined.json':'test-results/design-quality.json',JSON.stringify(report,null,2));console.log(JSON.stringify({...report,comparisons:undefined},null,2));if(!permutationStable||report.regressed||report.checkedConflicts)process.exitCode=1;
}
