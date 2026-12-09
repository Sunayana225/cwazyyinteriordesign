import {readFileSync,existsSync} from 'node:fs';
import {resolve} from 'node:path';
import {expect,it} from 'vitest';
const root=process.cwd();
const read=(path:string)=>readFileSync(resolve(root,path),'utf8');
interface Task {id:string;capability:string;gate:string;status:string;depends_on:string;evidence:string;scope:string;}
const tasks:Task[]=JSON.parse(read('docs/improvements/backlog.json'));
it('keeps exactly 1000 ordered tasks and five prerequisite gates for each of 200 capabilities',()=>{
 expect(tasks).toHaveLength(1000);expect(new Set(tasks.map(t=>t.id)).size).toBe(1000);
 expect(new Set(tasks.map(t=>t.capability)).size).toBe(200);
 const gates=['behavior','implementation','integration','resilience','verification'];
 for(const [i,task] of tasks.entries()){
  expect(task.id).toBe(`IMP-${String(i+1).padStart(4,'0')}`);expect(task.gate).toBe(gates[i%5]);
  expect(task.depends_on).toBe(i%5===0?'':tasks[i-1].id);
  expect(['planned','in-progress','complete']).toContain(task.status);
  if(task.status!=='planned'&&task.depends_on)expect(tasks[i-1].status).toBe('complete');
 }
});
it('honors individually reviewed delivery gates without declaring the whole capability finished',()=>{
 const progress:Record<string,{status:string;gates?:Record<string,string>}>=JSON.parse(read('docs/improvements/progress.json'));
 for(const [capability,record] of Object.entries(progress))for(const [gate,status] of Object.entries(record.gates??{})){expect(tasks.find(t=>t.capability===capability&&t.gate===gate)?.status).toBe(status);if(status!=='complete')expect(record.status).not.toBe('complete');}
});
it('keeps progress evidence resolvable and the published totals aligned with the actual plan',()=>{
 const progress:Record<string,{scope:string;evidence:string[]}>=JSON.parse(read('docs/improvements/progress.json'));
 for(const [capability,record] of Object.entries(progress)){
  expect(tasks.some(t=>t.capability===capability)).toBe(true);expect(record.scope.length).toBeGreaterThan(20);
  expect(record.evidence.length).toBeGreaterThan(0);
  for(const path of record.evidence)expect(existsSync(resolve(root,path)),path).toBe(true);
  for(const task of tasks.filter(t=>t.capability===capability)){expect(task.scope).toBe(record.scope);expect(task.evidence).toBe(record.evidence.join('; '));}
 }
 const count=(status:string)=>tasks.filter(t=>t.status===status).length;
 expect(read('docs/improvements/README.md')).toContain(`${count('complete')} work items complete; ${count('in-progress')} in progress; ${count('planned')} planned.`);
});
