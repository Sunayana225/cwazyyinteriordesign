import {test,expect} from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import {DEFAULT_CONFIG} from '../../src/lib/design';
import {ClosetLayoutEngine} from '../../src/engine/ClosetLayoutEngine';
import {prepareSpatialScene,projectSpatialPoint,spatialWallPoint} from '../../src/renderer/SpatialRenderer';

test('individual drawers resize and move without changing their neighbours, with persistence and fit checks',async({page})=>{
 await page.goto('/configure');await page.getByRole('button',{name:'Show 3D room view',exact:true}).click();await page.getByRole('button',{name:'Edit every element in 3D',exact:true}).click();
 const editor=page.getByRole('dialog',{name:'Individual 3D element editor'});await expect(editor).toBeVisible();
 const selector=editor.getByLabel('Select individual element',{exact:true});const drawer=await selector.locator('option').evaluateAll(options=>options.find(o=>/underwear|t-shirt|jewelry|folded|jeans/i.test(o.textContent??''))?.getAttribute('value'));expect(drawer).toBeTruthy();await selector.selectOption(drawer!);
 const width=editor.getByLabel('3D element width',{exact:true});const original=Number(await width.inputValue());await width.fill(String(original-1));await editor.getByLabel('3D element label',{exact:true}).fill('My independent drawer');
 await expect(editor.getByRole('region',{name:'Live element fit'})).toContainText('measured categories fit');
 await editor.getByLabel('3D element x',{exact:true}).fill('900');await expect(editor.getByRole('button',{name:'Apply individual 3D edits',exact:true})).toBeDisabled();await editor.getByRole('button',{name:'Undo element edit',exact:true}).click();
 await expect(editor.getByRole('button',{name:'Apply individual 3D edits',exact:true})).toBeEnabled();
 const axe=await new AxeBuilder({page}).include('dialog[open]').withTags(['wcag2a','wcag2aa','wcag21aa']).analyze();expect(axe.violations).toEqual([]);
 await editor.screenshot({path:'test-results/individual-3d-editor.png'});await editor.getByRole('button',{name:'Apply individual 3D edits',exact:true}).click();
 await expect.poll(()=>page.evaluate(()=>JSON.parse(localStorage.getItem('alveo-draft')!).config.zoneOverrides?.freeform?.back?.elements.find((e:{label:string})=>e.label==='My independent drawer')?.width)).toBe(original-1);
 await page.reload();await page.getByRole('button',{name:'Show 3D room view',exact:true}).click();await page.getByRole('button',{name:'Edit every element in 3D',exact:true}).click();await expect(editor.getByLabel('Select individual element').locator('option').filter({hasText:'My independent drawer'})).toHaveCount(1);
});

test('individual elements transfer between walls and the luxury architectural plan retains interactive objects',async({page})=>{
 const config=structuredClone(DEFAULT_CONFIG);config.closetType='walkin-l';config.roomDimensions={roomWidth:200,roomDepth:180};config.zoneOverrides={freeform:{back:{version:1,width:200,height:96,elements:[{id:'travel',kind:'shelves',x:0,y:3,width:30,height:24,label:'Travel',count:1}]},left:{version:1,width:156,height:96,elements:[{id:'daily',kind:'shelves',x:60,y:3,width:30,height:24,label:'Daily',count:1}]}}};
 await page.addInitScript(c=>{if(!localStorage.getItem('alveo-draft'))localStorage.setItem('alveo-draft',JSON.stringify({version:1,config:c}));},config);await page.goto('/configure');await page.getByRole('button',{name:'Show 3D room view',exact:true}).click();await page.getByRole('button',{name:'Edit every element in 3D',exact:true}).click();const editor=page.getByRole('dialog',{name:'Individual 3D element editor'});
 await editor.getByLabel('Select individual element',{exact:true}).selectOption('back:travel');await expect(editor.getByRole('button',{name:'Apply individual 3D edits',exact:true})).toBeEnabled();await editor.getByRole('navigation',{name:'Editor workspace'}).getByRole('button',{name:'3D composition',exact:true}).click();
 const handle=(await editor.locator('[data-spatial-resize="back:0"]').boundingBox())!;await page.mouse.move(handle.x+handle.width/2,handle.y+handle.height/2);await page.mouse.down();await page.mouse.move(handle.x+handle.width/2+14,handle.y+handle.height/2-8,{steps:6});await page.mouse.up();await expect.poll(async()=>Number(await editor.getByLabel('3D element width',{exact:true}).inputValue())).toBeGreaterThan(30);
 await editor.getByLabel('Element editor orbit',{exact:true}).fill('35');
 await editor.getByLabel('Select individual element',{exact:true}).selectOption('');await editor.getByRole('navigation',{name:'Editor workspace'}).getByRole('button',{name:'3D composition',exact:true}).click();
 const base=new ClosetLayoutEngine(config).calculateLayout(),framing=prepareSpatialScene(base),left=base.walls.find(w=>w.wallId==='left')!,projected=projectSpatialPoint(spatialWallPoint(base,left,120,60),framing.center,35,30);
 const destination=await editor.getByRole('application',{name:'Individual 3D editing stage'}).locator('svg').evaluate((svg,p)=>{const element=svg as SVGSVGElement,point=element.createSVGPoint();point.x=p.x;point.y=p.y;const client=point.matrixTransform(element.getScreenCTM()!);return {x:client.x,y:client.y};},projected),face=(await editor.locator('[data-spatial-compartment="back:0"]').boundingBox())!;
 await page.mouse.move(face.x+face.width/2,face.y+face.height/2);await page.mouse.down();await page.mouse.move(destination.x,destination.y,{steps:8});await page.mouse.up();
 await expect(editor.getByLabel('3D element wall',{exact:true})).toHaveValue('left');await editor.getByRole('button',{name:'Undo element edit',exact:true}).click();await expect(editor.getByLabel('3D element wall',{exact:true})).toHaveValue('back');await editor.getByRole('button',{name:'Redo element edit',exact:true}).click();await expect(editor.getByLabel('3D element wall',{exact:true})).toHaveValue('left');await editor.getByLabel('3D element width',{exact:true}).fill('32');await editor.getByRole('button',{name:'Apply individual 3D edits',exact:true}).click();
 await expect.poll(()=>page.evaluate(()=>JSON.parse(localStorage.getItem('alveo-draft')!).config.zoneOverrides?.freeform?.left?.elements.find((e:{id:string})=>e.id==='travel')?.width)).toBe(32);
 await page.getByRole('button',{name:'Show floor plan',exact:true}).click();const plan=page.getByRole('group',{name:'Closet floor plan',exact:true});await expect(plan).toHaveAttribute('data-plan-presentation','luxury');await expect(plan.locator('[data-plan-title-block]')).toHaveCount(1);await expect(plan.locator('[data-plan-dimension]')).toHaveCount(2);
 await page.getByLabel('Plan presentation',{exact:true}).selectOption('blueprint');await expect(plan).toHaveAttribute('data-plan-presentation','blueprint');await page.getByLabel('Plan presentation',{exact:true}).selectOption('luxury');await plan.screenshot({path:'test-results/luxury-architectural-plan.png'});
});

test('architectural floor plan fits its complete sheet and mobile individual editing stays within the dialog',async({page})=>{
 const config={...structuredClone(DEFAULT_CONFIG),closetType:'walkin-u',roomDimensions:{roomWidth:180,roomDepth:160}};await page.addInitScript(c=>{if(!localStorage.getItem('alveo-draft'))localStorage.setItem('alveo-draft',JSON.stringify({version:1,config:c}));},config);await page.goto('/configure');await page.getByRole('button',{name:'Show floor plan',exact:true}).click();const plan=page.getByRole('group',{name:'Closet floor plan',exact:true});
 await expect.poll(()=>plan.evaluate(svg=>{const viewport=svg.closest('[role="region"]')!;return svg.getBoundingClientRect().height<=viewport.clientHeight+3;})).toBe(true);await plan.screenshot({path:'test-results/architectural-plan-full-sheet.png'});
 await page.getByRole('button',{name:'Show 3D room view',exact:true}).click();await page.setViewportSize({width:390,height:844});await page.getByRole('button',{name:'Edit every element in 3D',exact:true}).click();const editor=page.getByRole('dialog',{name:'Individual 3D element editor'});expect(await editor.evaluate(e=>e.scrollWidth<=e.clientWidth+1)).toBe(true);await editor.getByRole('button',{name:'Cancel individual edits',exact:true}).click();
});

for(const compatible of [false,true])test(`drag snapping shows guides and live floor plans, collisions warn immediately and validated fixes resolve them${compatible?' without workers':''}`,async({page})=>{
 if(compatible)await page.addInitScript(()=>Object.defineProperty(window,'Worker',{value:undefined,configurable:true}));
 const config=structuredClone(DEFAULT_CONFIG);config.zoneOverrides={freeform:{back:{version:1,width:96,height:96,elements:[{id:'snap-source',kind:'shelves',x:0,y:3,width:24,height:24,label:'Snap source',count:1},{id:'snap-neighbour',kind:'shelves',x:50,y:3,width:24,height:24,label:'Snap neighbour',count:1}]}}};
 await page.addInitScript(c=>{if(!localStorage.getItem('alveo-draft'))localStorage.setItem('alveo-draft',JSON.stringify({version:1,config:c}));},config);await page.goto('/configure');await page.getByRole('button',{name:'Show 3D room view',exact:true}).click();await page.getByRole('button',{name:'Edit every element in 3D',exact:true}).click();const editor=page.getByRole('dialog',{name:'Individual 3D element editor'}),stage=editor.getByRole('application',{name:'Individual 3D editing stage'}),floor=editor.locator('[aria-label="Live editor floor plan"]');
 const initialPlan=await floor.innerHTML(),base=new ClosetLayoutEngine(config).calculateLayout(),scene=prepareSpatialScene(base),wall=base.walls[0];
 const client=async(u:number,z:number)=>{const p=projectSpatialPoint(spatialWallPoint(base,wall,u,z),scene.center,-25,30);return stage.locator('svg').evaluate((svg,p)=>{const element=svg as SVGSVGElement,point=element.createSVGPoint();point.x=p.x;point.y=p.y;const screen=point.matrixTransform(element.getScreenCTM()!);return {x:screen.x,y:screen.y};},p);};
 await expect(editor.getByRole('button',{name:'Apply individual 3D edits',exact:true})).toBeEnabled();await editor.getByRole('navigation',{name:'Editor workspace'}).getByRole('button',{name:'3D composition',exact:true}).click();const start=await client(12,15),aligned=await client(37.3,15.4);await page.mouse.move(start.x,start.y);await page.mouse.down();await page.mouse.move(aligned.x,aligned.y,{steps:5});
 await expect.poll(()=>stage.locator('[data-alignment-guide]').count()).toBeGreaterThan(0);await expect(editor.getByLabel('3D element x',{exact:true})).toHaveValue('26');expect(await floor.innerHTML()).not.toBe(initialPlan);
 const collide=await client(62,15);await page.mouse.move(collide.x,collide.y,{steps:5});await expect.poll(()=>stage.locator('[data-collision="true"]').count()).toBeGreaterThan(0);await expect(editor.locator('[aria-label="Live drag feedback"]')).toContainText('overlaps');await page.mouse.up();
 await expect(editor.getByRole('button',{name:'Apply placement fix 1',exact:true})).toBeVisible();await editor.getByRole('button',{name:'Apply placement fix 1',exact:true}).click();await expect(stage.locator('[data-collision="true"]')).toHaveCount(0);await expect(editor.getByRole('button',{name:'Apply individual 3D edits',exact:true})).toBeEnabled();
 await editor.getByLabel('Snap to edges, centres and ¼ in grid',{exact:true}).uncheck();await expect(stage.locator('[data-alignment-guide]')).toHaveCount(0);
 const axe=await new AxeBuilder({page}).include('dialog[open]').withTags(['wcag2a','wcag2aa','wcag21aa']).analyze();expect(axe.violations).toEqual([]);await editor.screenshot({path:'test-results/snapping-live-floor-plan.png'});
});


test('finished drawings do not wait for placement search and stale search results cannot replace a newer selection',async({page})=>{
 await page.addInitScript(()=>{
  const NativeWorker=window.Worker;
  const requests:Array<{selection:{wall:string;id:string};terminated:boolean;emit:(title:string)=>void}>=[];
  Object.assign(window,{placementRequests:requests,sceneRequests:0});
  window.Worker=class extends NativeWorker {
   private placement:typeof requests[number]|undefined;
   postMessage(message:unknown,options?:Transferable[]|StructuredSerializeOptions){
    if(Array.isArray(message)&&message.length>=4){
     const [,,designs,selection]=message;
     const request={selection,terminated:false,emit:(title:string)=>this.onmessage?.call(this,{data:{suggestions:[{title,designs,score:0,wall:selection.wall}]}} as MessageEvent)};
     this.placement=request;requests.push(request);return;
    }
    if(message&&typeof message==='object'&&'revision' in message){const state=window as unknown as {sceneRequests:number};state.sceneRequests++;}
    if(Array.isArray(options))super.postMessage(message,options);else super.postMessage(message,options);
   }
   terminate(){if(this.placement)this.placement.terminated=true;super.terminate();}
  };
 });
 const config=structuredClone(DEFAULT_CONFIG);config.zoneOverrides={freeform:{back:{version:1,width:96,height:96,elements:[{id:'a',kind:'shelves',x:0,y:3,width:24,height:24,label:'First shelf',count:1},{id:'b',kind:'shelves',x:48,y:3,width:24,height:24,label:'Second shelf',count:1}]}}};
 await page.addInitScript(c=>localStorage.setItem('alveo-draft',JSON.stringify({version:1,config:c})),config);
 await page.goto('/configure');await page.getByRole('button',{name:'Show 3D room view',exact:true}).click();await page.getByRole('button',{name:'Edit every element in 3D',exact:true}).click();
 const editor=page.getByRole('dialog',{name:'Individual 3D element editor'}),svg=editor.locator('[data-spatial-markup] svg');
 await expect(svg).toHaveAttribute('data-render-detail','studio');
 await editor.getByLabel('Select individual element',{exact:true}).selectOption('back:a');
 await editor.getByLabel('3D element x',{exact:true}).fill('36');await editor.getByLabel('3D element x',{exact:true}).press('Enter');
 await expect(editor.getByRole('status').filter({hasText:'Checking nearby placements'})).toBeVisible();
 await expect(svg).toHaveAttribute('data-render-detail','studio');
 const count=await page.evaluate(()=>(window as unknown as {sceneRequests:number}).sceneRequests);
 await editor.getByLabel('Select individual element',{exact:true}).selectOption('back:b');
 await expect.poll(()=>page.evaluate(()=>(window as unknown as {placementRequests:unknown[]}).placementRequests.length)).toBe(2);
 expect(await page.evaluate(()=>(window as unknown as {sceneRequests:number}).sceneRequests)).toBe(count);
 await page.evaluate(()=>{const r=(window as unknown as {placementRequests:Array<{terminated:boolean;emit:(title:string)=>void}>}).placementRequests;if(!r[0].terminated)throw Error('Obsolete search still running');r[0].emit('STALE PLACEMENT');});
 await expect(editor.getByText('STALE PLACEMENT',{exact:false})).toHaveCount(0);
 await expect(editor.getByRole('status').filter({hasText:'Checking nearby placements'})).toBeVisible();
 await page.evaluate(()=>(window as unknown as {placementRequests:Array<{emit:(title:string)=>void}>}).placementRequests[1].emit('CURRENT PLACEMENT'));
 await expect(editor.getByText('CURRENT PLACEMENT',{exact:false})).toBeVisible();
 await editor.getByRole('navigation',{name:'Editor workspace'}).getByRole('button',{name:'3D composition',exact:true}).click();
 const base=new ClosetLayoutEngine(config).calculateLayout(),framing=prepareSpatialScene(base),point=projectSpatialPoint(spatialWallPoint(base,base.walls[0],66,15),framing.center,-25,30);
 const screen=await svg.evaluate((node,p)=>{const svg=node as SVGSVGElement,q=svg.createSVGPoint();q.x=p.x;q.y=p.y;const result=q.matrixTransform(svg.getScreenCTM()!);return {x:result.x,y:result.y};},point);
 await page.mouse.click(screen.x,screen.y);await expect(editor.getByLabel('Select individual element',{exact:true})).toHaveValue('back:b');
 await page.evaluate(()=>new Promise<void>(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))));
 expect(await page.evaluate(()=>(window as unknown as {sceneRequests:number}).sceneRequests)).toBe(count);
 expect(await page.evaluate(()=>(window as unknown as {placementRequests:unknown[]}).placementRequests.length)).toBe(2);
});
