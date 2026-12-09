import type {SpatialGPUCanvas} from '../../src/renderer/spatialGPU';
import {test,expect,type Page} from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import {writeFile} from 'node:fs/promises';
import {DEFAULT_CONFIG,EMPTY_WARDROBE} from '../../src/lib/design';
import {ClosetLayoutEngine} from '../../src/engine/ClosetLayoutEngine';
import {prepareSpatialScene,projectSpatialPoint,spatialWallPoint} from '../../src/renderer/SpatialRenderer';
import type {ClosetConfiguration} from '../../src/types/closet';
function configuration(large=false):ClosetConfiguration{
 const config=structuredClone(DEFAULT_CONFIG);config.wardrobe={...EMPTY_WARDROBE};config.shoes={boots:0,heels:0,sneakers:0,flats:0};config.dimensions={width:large?336:96,height:108,depth:24};
 config.zoneOverrides={freeform:{back:{version:1,width:config.dimensions.width,height:108,elements:Array.from({length:large?100:1},(_,i)=>({id:`box-${i}`,kind:'shelves',x:large?(i%10)*33.6:12,y:3+Math.floor(i/10)*9.75,width:24,height:9.5,label:`Storage ${i}`,count:1}))}}};return config;
}
async function open(page:Page,config=configuration()){
 await page.addInitScript(c=>localStorage.setItem('alveo-draft',JSON.stringify({version:1,config:c})),config);await page.goto('/configure');await page.getByRole('button',{name:'Show 3D room view',exact:true}).click();await page.getByRole('button',{name:'Edit every element in 3D',exact:true}).click();const editor=page.getByRole('dialog',{name:'Individual 3D element editor'});await expect(editor.getByRole('button',{name:'Apply individual 3D edits',exact:true})).toBeEnabled();return editor;
}
test('100 individual compartments retain every solid while dragging with a responsive depth preview',async({page})=>{
 const config=configuration(true),editor=await open(page,config),stage=editor.getByRole('application',{name:'Individual 3D editing stage'}),canvas=stage.locator('canvas');
 await editor.getByLabel('Snap to edges, centres and ¼ in grid',{exact:true}).uncheck();await editor.getByRole('navigation',{name:'Editor workspace'}).getByRole('button',{name:'3D composition',exact:true}).click();
 const layout=new ClosetLayoutEngine(config).calculateLayout(),scene=prepareSpatialScene(layout,'modern',undefined,0,false),wall=layout.walls[0],world=projectSpatialPoint(spatialWallPoint(layout,wall,12,7.75),scene.center,-25,30);
 const start=await stage.locator('svg').evaluate((svg,p)=>{const s=svg as SVGSVGElement,v=s.createSVGPoint();v.x=p.x;v.y=p.y;const c=v.matrixTransform(s.getScreenCTM()!);return {x:c.x,y:c.y};},world);
 const worldEnd=projectSpatialPoint(spatialWallPoint(layout,wall,20,7.75),scene.center,-25,30),end=await stage.locator('svg').evaluate((svg,p)=>{const s=svg as SVGSVGElement,v=s.createSVGPoint();v.x=p.x;v.y=p.y;const c=v.matrixTransform(s.getScreenCTM()!);return {x:c.x,y:c.y};},worldEnd);
 const stageTop=(await stage.boundingBox())!.y;await canvas.evaluate(c=>(c as SpatialGPUCanvas).spatialPerformance!.reset());await page.mouse.move(start.x,start.y);await page.mouse.down();await page.mouse.move(start.x+(end.x-start.x)*.75,start.y+(end.y-start.y)*.75,{steps:4});await expect(canvas).toBeVisible();expect(Math.abs((await stage.boundingBox())!.y-stageTop)).toBeLessThan(.5);await expect(canvas).toHaveAttribute('data-gpu-parts',String(scene.parts.length));
 for(let i=0;i<30;i++){const fraction=.5+.5*(i%6)/5;await page.mouse.move(start.x+(end.x-start.x)*fraction,start.y+(end.y-start.y)*fraction,{steps:2});}
 await stage.screenshot({path:'test-results/large-editor-depth-preview.png'});const frames=await canvas.evaluate(c=>(c as SpatialGPUCanvas).spatialPerformance!.stats());await expect(canvas).toHaveAttribute('data-full-upload','false');await expect(canvas).toHaveAttribute('data-viewport-source','observed');expect(Number(await canvas.getAttribute('data-depth-bound-checks'))).toBeLessThan(scene.parts.length);await page.mouse.up();await expect(editor.getByRole('button',{name:'Apply individual 3D edits',exact:true})).toBeEnabled();await expect(canvas).toBeHidden();
 const report={parts:scene.parts.length,elements:100,...frames,scope:'Main-thread GPU mesh upload and draw submission, not GPU execution or display frame rate.'};await writeFile('test-results/spatial-editor-performance.json',JSON.stringify(report,null,2));expect(report.p95Ms).toBeLessThan(16);
 await expect(editor.getByLabel('Select individual element',{exact:true})).toHaveValue('back:box-0');await expect(editor.getByLabel('3D element x',{exact:true})).toHaveValue('8');await expect(editor.getByLabel('3D element width',{exact:true})).toHaveValue('24');await expect(editor.getByLabel('3D element y',{exact:true})).toHaveValue('3');
});
test('zoom, pan, search, duplication and selection-aware undo remain editable and recoverable',async({page})=>{
 const editor=await open(page),stage=editor.getByRole('application',{name:'Individual 3D editing stage'});await editor.getByLabel('Select individual element',{exact:true}).selectOption('back:box-0');
 await editor.getByRole('button',{name:'Duplicate selected element',exact:true}).click();const copy=await editor.getByLabel('Select individual element',{exact:true}).inputValue();expect(copy).toContain('copy');await expect(editor.getByRole('button',{name:'Apply individual 3D edits',exact:true})).toBeEnabled();
 await editor.getByRole('button',{name:'Remove selected element',exact:true}).click();await editor.getByRole('button',{name:'Undo element edit',exact:true}).click();await expect(editor.getByLabel('Select individual element',{exact:true})).toHaveValue(copy);await expect(editor.getByLabel('3D element label',{exact:true})).toHaveValue('Storage 0 copy');
 await editor.getByRole('button',{name:'Redo element edit',exact:true}).click();await expect(editor.getByLabel('Select individual element',{exact:true})).toHaveValue('');await editor.getByRole('button',{name:'Undo element edit',exact:true}).click();
 await editor.getByLabel('Find an element',{exact:true}).fill('copy');expect(await editor.getByLabel('Select individual element',{exact:true}).locator('option').count()).toBe(2);
 await editor.getByLabel('Editor zoom',{exact:true}).fill('150');await expect(stage.locator('[data-element-viewport]')).toHaveCSS('transform',/1.5/);await editor.getByLabel('Pan 3D view',{exact:true}).check();await stage.scrollIntoViewIfNeeded();const box=(await stage.boundingBox())!;
 await page.mouse.move(box.x+box.width/2,box.y+box.height/2);await page.mouse.down();await page.mouse.move(box.x+box.width/2+35,box.y+box.height/2+20,{steps:5});await page.mouse.up();await expect(stage.locator('[data-element-viewport]')).toHaveCSS('transform',/35, 20/);
 await page.mouse.move(box.x+box.width/2,box.y+box.height/2);await page.mouse.down();await page.mouse.move(box.x+box.width/2+10,box.y+box.height/2-10,{steps:4});await page.keyboard.press('Escape');await page.mouse.up();await expect(editor).toBeVisible();await expect(stage.locator('[data-element-viewport]')).toHaveCSS('transform',/35, 20/);
 await editor.getByRole('button',{name:'Reset edit view',exact:true}).click();await expect(editor.getByLabel('Editor zoom',{exact:true})).toHaveValue('100');await expect(editor.getByLabel('Pan 3D view',{exact:true})).not.toBeChecked();
 const position=await editor.getByLabel('3D element x',{exact:true}).inputValue();await editor.getByLabel('Pan 3D view',{exact:true}).check();await stage.focus();await stage.press('ArrowRight');await stage.press('Shift+ArrowDown');await expect(stage.locator('[data-element-viewport]')).toHaveCSS('transform',/10, 40/);await expect(editor.getByLabel('3D element x',{exact:true})).toHaveValue(position);await editor.getByRole('button',{name:'Reset edit view',exact:true}).click();
 await page.setViewportSize({width:320,height:800});await editor.getByRole('navigation',{name:'Editor workspace'}).getByRole('button',{name:'Element properties',exact:true}).click();await expect(editor.getByLabel('Select individual element',{exact:true})).toBeFocused();await editor.getByRole('navigation',{name:'Editor workspace'}).getByRole('button',{name:'Floor plan',exact:true}).click();await expect(editor.locator('summary').filter({hasText:'Live architectural floor plan'})).toBeFocused();
 expect(await editor.evaluate(e=>e.scrollWidth<=e.clientWidth+1)).toBe(true);expect((await new AxeBuilder({page}).include('dialog[open]').withTags(['wcag2a','wcag2aa','wcag21aa']).analyze()).violations).toEqual([]);
});
test('graphics context loss and restoration preserve the draft and detailed review',async({page})=>{
 const editor=await open(page),canvas=editor.locator('canvas');await editor.getByLabel('Select individual element',{exact:true}).selectOption('back:box-0');await editor.getByLabel('3D element label',{exact:true}).fill('Context-safe shelf');
 await canvas.evaluate(c=>{const gl=(c as HTMLCanvasElement).getContext('webgl')!;const extension=gl.getExtension('WEBGL_lose_context')!;(c as HTMLCanvasElement&{restoreTest:()=>void}).restoreTest=()=>extension.restoreContext();extension.loseContext();});await expect.poll(()=>canvas.evaluate(c=>(c as HTMLCanvasElement).getContext('webgl')!.isContextLost())).toBe(true);await expect(editor.getByRole('button',{name:'Apply individual 3D edits',exact:true})).toBeEnabled();
 await canvas.evaluate(c=>(c as HTMLCanvasElement&{restoreTest:()=>void}).restoreTest());await expect.poll(()=>canvas.evaluate(c=>(c as HTMLCanvasElement).getContext('webgl')!.isContextLost())).toBe(false);await expect(editor.getByLabel('3D element label',{exact:true})).toHaveValue('Context-safe shelf');
 await editor.getByRole('button',{name:'Apply individual 3D edits',exact:true}).click();await expect.poll(()=>page.evaluate(()=>JSON.parse(localStorage.getItem('alveo-draft')!).config.zoneOverrides.freeform.back.elements[0].label)).toBe('Context-safe shelf');
});

test('closing the editor releases its graphics context and reopening creates a working replacement',async({page})=>{
 const editor=await open(page);
 for(let i=0;i<3;i++){
  const context=await editor.locator('canvas').evaluateHandle(c=>(c as HTMLCanvasElement).getContext('webgl')!);
  expect(await context.evaluate(gl=>gl.isContextLost())).toBe(false);
  await editor.getByRole('button',{name:'Close individual 3D editor',exact:true}).click();
  await expect.poll(()=>context.evaluate(gl=>gl.isContextLost())).toBe(true);await context.dispose();
  await page.getByRole('button',{name:'Edit every element in 3D',exact:true}).click();
  await expect(editor.getByRole('button',{name:'Apply individual 3D edits',exact:true})).toBeEnabled();
 }
 await expect(editor.locator('canvas')).toHaveAttribute('data-spatial-gpu','true');
});
test('unsupported graphics and workers fall back to checked SVG editing',async({page})=>{
 await page.addInitScript(()=>{const original=HTMLCanvasElement.prototype.getContext;Object.defineProperty(HTMLCanvasElement.prototype,'getContext',{value:function(this:HTMLCanvasElement,type:string,options:unknown){return type==='webgl'||type==='webgl2'?null:Reflect.apply(original,this,[type,options]);}});Object.defineProperty(window,'Worker',{value:class{constructor(){throw new Error('Worker unavailable');}}});});
 const editor=await open(page);await expect(editor.getByText('Using compatible rendering checks.',{exact:false})).toBeVisible();await editor.getByLabel('Select individual element',{exact:true}).selectOption('back:box-0');await editor.getByLabel('3D element x',{exact:true}).fill('20');await expect(editor.getByRole('button',{name:'Apply individual 3D edits',exact:true})).toBeEnabled();await expect(editor.locator('svg [data-part]').first()).toBeVisible();
});
test('worker runtime failure recovers automatically and only the final edit can be applied',async({page})=>{
 await page.addInitScript(()=>{const Native=window.Worker;Object.defineProperty(window,'Worker',{value:class extends Native{constructor(url:string|URL,options?:WorkerOptions){super(url,options);setTimeout(()=>this.dispatchEvent(new ErrorEvent('error',{cancelable:true,message:'Simulated runtime failure'})),25);}}});});
 const editor=await open(page);await expect(editor.getByText('Using compatible rendering checks.',{exact:false})).toBeVisible();await editor.getByLabel('Select individual element',{exact:true}).selectOption('back:box-0');await editor.getByLabel('3D element x',{exact:true}).fill('20');await editor.getByLabel('3D element x',{exact:true}).fill('25');await editor.getByLabel('3D element x',{exact:true}).fill('30');await editor.getByRole('button',{name:'Apply individual 3D edits',exact:true}).click();await expect.poll(()=>page.evaluate(()=>JSON.parse(localStorage.getItem('alveo-draft')!).config.zoneOverrides.freeform.back.elements[0].x)).toBe(30);
});
test('camera drags retain static SVG paths and their face-local projection',async({page})=>{
 await page.goto('/configure');await page.getByRole('button',{name:'Show 3D room view',exact:true}).click();const view=page.getByRole('region',{name:'3D room preview'});await view.getByLabel('Drag to rotate',{exact:true}).check();const controls=view.getByRole('group',{name:'3D model controls'});await controls.scrollIntoViewIfNeeded();const box=(await controls.boundingBox())!;
 await page.mouse.move(box.x+box.width/2,box.y+box.height/2);await page.mouse.down();await page.mouse.move(box.x+box.width/2+10,box.y+box.height/2,{steps:3});const model=view.locator('[data-draft-model]');await expect(model).toBeVisible();await expect(model).not.toHaveAttribute('opacity','0');await model.evaluate(e=>e.setAttribute('data-reuse-probe','kept'));
 await page.mouse.move(box.x+box.width/2+15,box.y+box.height/2,{steps:3});await expect(model).toHaveAttribute('data-reuse-probe','kept');const determinant=await model.locator('path').first().evaluate(e=>{const m=(e as SVGGraphicsElement).getScreenCTM()!;return m.a*m.d-m.b*m.c;});expect(Math.abs(determinant)).toBeGreaterThan(.001);await page.mouse.up();await expect(view.locator('svg')).toHaveAttribute('data-render-detail','studio');
});


test('selection retains finished model nodes while lighting and geometry changes replace them',async({page})=>{
 const editor=await open(page,configuration(true)),host=editor.locator('[data-spatial-markup]'),model=host.locator('[data-studio-model]');
 await expect(model).toBeVisible();await expect(model).not.toHaveAttribute('opacity','0');const original=await model.elementHandle();expect(original).not.toBeNull();
 const face=await model.locator('[data-part]').first().elementHandle();
 await editor.getByLabel('Select individual element',{exact:true}).selectOption('back:box-0');
 expect(await original!.evaluate(n=>n.isConnected)).toBe(true);expect(await face!.evaluate(n=>n.isConnected)).toBe(true);
 await editor.getByLabel('Select individual element',{exact:true}).selectOption('back:box-1');
 expect(await original!.evaluate(n=>n.isConnected)).toBe(true);await expect.poll(()=>host.getAttribute('data-studio-reused')).not.toBeNull();
 await editor.getByRole('navigation',{name:'Editor workspace'}).getByRole('button',{name:'3D composition',exact:true}).click();
 const target=await host.locator('[data-spatial-compartment="back:1"]').boundingBox();expect(target).not.toBeNull();await page.mouse.move(target!.x+target!.width/2,target!.y+target!.height/2);await page.mouse.down();
 await expect(host).toHaveAttribute('data-studio-suspended','true');expect(await original!.evaluate(n=>n.isConnected)).toBe(true);await expect(model).toHaveAttribute('opacity','0');await expect(model).toHaveAttribute('aria-hidden','true');
 await page.mouse.up();await expect(host).toHaveAttribute('data-studio-suspended','false');expect(await original!.evaluate(n=>n.isConnected)).toBe(true);await expect(model).toBeVisible();await expect(model).not.toHaveAttribute('opacity','0');

 await editor.getByLabel('Editor studio lighting',{exact:true}).selectOption('gallery');
 await expect.poll(()=>original!.evaluate(n=>n.isConnected)).toBe(false);await expect(model).toBeVisible();await expect(model).not.toHaveAttribute('opacity','0');
 const relit=await model.elementHandle();await editor.getByLabel('3D element width',{exact:true}).fill('25');await editor.getByLabel('3D element width',{exact:true}).press('Enter');
 await expect(editor.locator('[data-spatial-markup] svg')).toHaveAttribute('data-render-detail','studio');expect(await relit!.evaluate(n=>n.isConnected)).toBe(false);
 await expect(editor.getByRole('button',{name:'Apply individual 3D edits',exact:true})).toBeEnabled();
});


test('repeated large editor sessions preserve focus, SVG definitions and cancel isolation',async({page,context})=>{
 test.setTimeout(120000);
 const editor=await open(page,configuration(true)),session=await context.newCDPSession(page),samples:Array<Record<string,unknown>>=[];
 try{
  for(let cycle=0;cycle<3;cycle++){
   if(cycle){await page.getByRole('button',{name:'Edit every element in 3D',exact:true}).click();await expect(editor.getByRole('button',{name:'Apply individual 3D edits',exact:true})).toBeEnabled();}
   await editor.getByLabel('Select individual element',{exact:true}).selectOption('back:box-0');
   await expect(editor.getByLabel('3D element width',{exact:true})).toHaveValue('24');
   await editor.getByRole('button',{name:'Resize elements',exact:true}).click();
   const stage=editor.getByRole('application',{name:'Individual 3D editing stage'});await stage.focus();
   const started=Date.now();for(let n=0;n<3;n++)await page.keyboard.press('ArrowRight');
   await expect(editor.getByLabel('3D element width',{exact:true})).toHaveValue('24.75');await expect(stage).toBeFocused();
   await expect(editor.getByRole('button',{name:'Apply individual 3D edits',exact:true})).toBeEnabled();
   await expect(stage.locator('[data-studio-model]')).toBeVisible();
   const svg=await stage.locator('svg').evaluate(node=>{const nodes=[node,...node.querySelectorAll('*')],ids=new Set(nodes.map(n=>n.id).filter(Boolean));return {foreign:nodes.filter(n=>n.namespaceURI!=='http://www.w3.org/2000/svg').length,missing:nodes.flatMap(n=>[...n.attributes].flatMap(a=>[...a.value.matchAll(/url\(#([^)]*)\)/g)].map(m=>m[1]))).filter(id=>!ids.has(id)),count:nodes.length};});
   samples.push({cycle,refinementMs:Date.now()-started,svg,heap:await session.send('Runtime.getHeapUsage')});
   expect(svg.foreign).toBe(0);expect(svg.missing).toEqual([]);expect(svg.count).toBeGreaterThan(1000);
   await page.keyboard.press('Control+z');await expect(editor.getByLabel('3D element width',{exact:true})).toHaveValue('24.5');await expect(stage).toBeFocused();
   await editor.getByRole('button',{name:'Cancel individual edits',exact:true}).click();await expect(editor).not.toBeVisible();
   samples.push({cycle,closedHeap:await session.send('Runtime.getHeapUsage')});
  }
 }finally{await writeFile('test-results/repeated-large-editor.json',JSON.stringify({samples,scope:'Desktop Chromium; unforced heap samples include garbage awaiting collection and do not establish a memory leak or physical-phone FPS.'},null,2));await session.detach();}
});
