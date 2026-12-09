import {spawnSync} from 'node:child_process';
import {createRequire} from 'node:module';
import {resolve,join} from 'node:path';
import {fileURLToPath} from 'node:url';
const cli=createRequire(import.meta.url).resolve('@playwright/test/cli');

/** Keep dense-scene benchmarks sequential, while bounding each suite shard separately. */
export function productionRuns(args=[]){
 const full=args.length===0||args.every(arg=>arg.startsWith('--reporter='));
 return full?[1,2].map(shard=>({args:['test','--config=playwright.production.config.ts',...args,`--shard=${shard}/2`,`--output=test-results-production/shard-${shard}`],report:`shard-${shard}`})):[{args:['test','--config=playwright.production.config.ts',...args]}];
}
export function executeProductionTests(args=[],run=spawnSync,environment=process.env){
 for(const plan of productionRuns(args)){
  const env={...environment};
  if(plan.report){env.PLAYWRIGHT_HTML_OUTPUT_DIR=join(environment.PLAYWRIGHT_HTML_OUTPUT_DIR??'playwright-report',plan.report);env.PLAYWRIGHT_HTML_OPEN='never';}
  const result=run(process.execPath,[cli,...plan.args],{stdio:'inherit',env});
  if(result.error||result.signal)return 1;
  if(result.status!==0)return result.status??1;
 }
 return 0;
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url))process.exitCode=executeProductionTests(process.argv.slice(2));
