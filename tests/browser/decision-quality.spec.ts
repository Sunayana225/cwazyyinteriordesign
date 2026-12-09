import {test,expect} from '@playwright/test';
import {DEFAULT_CONFIG} from '../../src/lib/design';
test('required collections persist and background search returns grounded evidence',async({page})=>{
 const config=structuredClone(DEFAULT_CONFIG);config.closetType='walkin-u';config.roomDimensions={roomWidth:144,roomDepth:144};config.planning={allocationMode:'adaptive',storageItems:Array.from({length:3},(_,i)=>({id:`collection-${i}`,name:`Collection ${i}`,quantity:20+i*20,width:8+i*3,depth:12,height:4+i*3,method:'shelf' as const,category:'accessories' as const,rotate:true,layers:1}))};
 await page.addInitScript(c=>{if(!localStorage.getItem('alveo-draft'))localStorage.setItem('alveo-draft',JSON.stringify({version:1,config:c}));},config);
 await page.goto('/configure');await page.locator('#studio-inventory-tools > summary').click();await page.locator('#studio-measured-tools > summary').click();await page.getByRole('button',{name:'Edit Collection 0',exact:true}).click();
 await page.getByLabel('Must fit: protect this collection before optimizing other storage',{exact:true}).check();await page.getByRole('button',{name:'Apply measured collection',exact:true}).click();
 await expect.poll(()=>page.evaluate(()=>JSON.parse(localStorage.getItem('alveo-draft')!).config.planning?.storageItems?.[0]?.mustFit)).toBe(true);
 await page.locator('#studio-fit-tools > summary').click();await expect(page.getByRole('region',{name:'Design decision evidence',exact:true})).toBeVisible();
 await page.getByRole('button',{name:'Compare more design candidates',exact:true}).click();
 await expect(page.getByRole('region',{name:'Background design search',exact:true})).toContainText('192 candidates checked');
 await expect(page.getByRole('region',{name:'Background design search',exact:true})).not.toContainText('unavailable');
 await page.reload();await page.locator('#studio-inventory-tools > summary').click();await page.locator('#studio-measured-tools > summary').click();await page.getByRole('button',{name:'Edit Collection 0',exact:true}).click();await expect(page.getByLabel('Must fit: protect this collection before optimizing other storage',{exact:true})).toBeChecked();
});
test('a tested depth remedy is previewed and applied without altering room measurements',async({page})=>{
 const config=structuredClone(DEFAULT_CONFIG);config.wardrobe={longDresses:0,shirts:0,shortJackets:0,pants:0,suits:0,tShirts:0,sweaters:0,jeans:0,underwear:0,bags:0,belts:0,ties:0,jewelry:false};config.shoes={boots:0,heels:0,sneakers:0,flats:0};config.planning={storageItems:[{id:'deep',name:'Deep boxes',quantity:2,width:8,depth:30,height:5,method:'drawer',category:'accessories',rotate:false,layers:1,mustFit:true}]};
 await page.addInitScript(c=>{if(!localStorage.getItem('alveo-draft'))localStorage.setItem('alveo-draft',JSON.stringify({version:1,config:c}));},config);
 await page.goto('/configure');await page.locator('#studio-fit-tools > summary').click();await page.getByRole('button',{name:'Investigate measured storage shortages',exact:true}).click();
 const remedies=page.getByRole('region',{name:'Tested design remedies',exact:true});await expect(remedies).toContainText('Required deficit 2 → 0');await expect(remedies).toContainText('8 × 30 × 5');await remedies.scrollIntoViewIfNeeded();await page.screenshot({path:test.info().outputPath('tested-remedy.png')});
 await page.getByRole('button',{name:'Apply tested cabinet change',exact:true}).click();await expect.poll(()=>page.evaluate(()=>JSON.parse(localStorage.getItem('alveo-draft')!).config.planning?.walls?.back?.depth)).toBe(36.5);
 await expect(page.getByRole('region',{name:'Design decision evidence',exact:true})).toContainText('Required collection deficit: 0 items');
 await page.getByRole('button',{name:'Undo tested cabinet change',exact:true}).click();await expect.poll(()=>page.evaluate(()=>JSON.parse(localStorage.getItem('alveo-draft')!).config.planning?.walls?.back?.depth)).toBeUndefined();
});
for(const action of ['stop','change-input'] as const)test(`queued worker replies cannot overwrite a design after ${action}`,async({page})=>{
 await page.addInitScript(config=>{
  localStorage.setItem('alveo-draft',JSON.stringify({version:1,config}));
  // Deliver a queued error even after termination to exercise the client guard.
  Object.defineProperty(window,'Worker',{value:class {
   onmessage:((event:{data:{revision:string;error:string}})=>void)|null=null;
   postMessage({revision}:{revision:string}){setTimeout(()=>{this.onmessage?.({data:{revision,error:'STALE WORKER REPLY'}});document.body.dataset.lateWorker='delivered';},1500);}
   terminate(){}
  }});
 },DEFAULT_CONFIG);
 await page.goto('/configure');await page.locator('#studio-fit-tools > summary').click();await page.getByRole('button',{name:'Compare more design candidates',exact:true}).click();
 await expect(page.getByRole('button',{name:'Stop design search',exact:true})).toBeVisible();
 if(action==='stop')await page.getByRole('button',{name:'Stop design search',exact:true}).click();else await page.getByLabel('User mode',{exact:true}).selectOption('designer');
 await page.waitForFunction(()=>document.body.dataset.lateWorker==='delivered');await expect(page.getByRole('region',{name:'Background design search',exact:true})).not.toContainText('STALE WORKER REPLY');
 if(action==='stop')await expect(page.getByRole('region',{name:'Background design search',exact:true})).toContainText('Search stopped. Your design was preserved.');
});
