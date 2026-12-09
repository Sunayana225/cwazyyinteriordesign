import {test,expect} from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import {DEFAULT_CONFIG} from '../../src/lib/design';
import {ClosetLayoutEngine} from '../../src/engine/ClosetLayoutEngine';
import {prepareSpatialScene,projectSpatialPoint,spatialWallPoint} from '../../src/renderer/SpatialRenderer';
import type {ClosetConfiguration} from '../../src/types/closet';
const config=()=>({...structuredClone(DEFAULT_CONFIG),zoneOverrides:{freeform:{back:{version:1 as const,width:96,height:96,elements:[{id:'atelier',kind:'shelves' as const,x:12,y:3,width:24,height:24,label:'Atelier shelf',count:1}]}}}});
async function openEditor(page:import('@playwright/test').Page,configuration:ClosetConfiguration=config()){
 await page.addInitScript(c=>{localStorage.setItem('alveo-draft',JSON.stringify({version:1,config:c}));},configuration);await page.goto('/configure');await page.getByRole('button',{name:'Show 3D room view',exact:true}).click();await page.getByRole('button',{name:'Edit every element in 3D',exact:true}).click();return page.getByRole('dialog',{name:'Individual 3D element editor'});
}
test('keyboard edits retain focus, undo and redo; alignment and locking preserve the model',async({page})=>{
 const editor=await openEditor(page),stage=editor.getByRole('application',{name:'Individual 3D editing stage'});
 const face=stage.getByRole('button',{name:'Move Atelier shelf on BACK WALL',exact:true});await face.focus();await face.press('Enter');
 await face.press('ArrowRight');await expect(face).toBeFocused();await face.press('ArrowRight');await expect(editor.getByLabel('3D element x',{exact:true})).toHaveValue('12.5');
 await face.press('Control+z');await expect(editor.getByLabel('3D element x',{exact:true})).toHaveValue('12.25');await expect(face).toBeFocused();await face.press('Control+Shift+z');await expect(editor.getByLabel('3D element x',{exact:true})).toHaveValue('12.5');
 await editor.getByRole('group',{name:'Align selected element',exact:true}).getByRole('button',{name:'centre',exact:true}).click();await expect(editor.getByLabel('3D element x',{exact:true})).toHaveValue('36');
 await editor.getByRole('button',{name:'Lock selected element',exact:true}).click();await expect(editor.getByLabel('3D element width',{exact:true})).toBeDisabled();await face.focus();await face.press('ArrowRight');await expect(editor.getByLabel('3D element x',{exact:true})).toHaveValue('36');
 await editor.getByRole('button',{name:'Unlock selected element',exact:true}).click();await expect(editor.getByLabel('3D element width',{exact:true})).toBeEnabled();
 await editor.getByRole('button',{name:'Apply individual 3D edits',exact:true}).click();await expect(page.getByRole('button',{name:'Edit every element in 3D',exact:true})).toBeFocused();
 await expect.poll(()=>page.evaluate(()=>JSON.parse(localStorage.getItem('alveo-draft')!).config.zoneOverrides.freeform.back.elements[0].x)).toBe(36);
});
test('independent mirror fronts are selectable and editable without moving their storage',async({page})=>{
 const c:ClosetConfiguration=config();c.zoneOverrides!.freeform!.back!.elements.push({id:'mirror',kind:'open',frontOnly:true,x:12,y:3,width:24,height:24,label:'Atelier mirror',front:{kind:'hinged',finish:'mirror',hinge:'left',opening:0}});
 const editor=await openEditor(page,c),stage=editor.getByRole('application',{name:'Individual 3D editing stage'}),front=stage.getByRole('button',{name:'Move Atelier mirror on BACK WALL',exact:true});
 await front.focus();await front.press('ArrowRight');await expect(front).toBeFocused();await expect(editor.getByLabel('3D element x',{exact:true})).toHaveValue('12.25');await expect(stage.locator('[data-element-layer="front"]')).toHaveCount(1);
 await editor.getByRole('button',{name:'Apply individual 3D edits',exact:true}).click();
 await expect.poll(()=>page.evaluate(()=>{const e=JSON.parse(localStorage.getItem('alveo-draft')!).config.zoneOverrides.freeform.back.elements;return [e.find((v:{id:string})=>v.id==='atelier').x,e.find((v:{id:string})=>v.id==='mirror').x];})).toEqual([12,12.25]);
});
test('component separation is reversible, exportable and independent of model geometry',async({page})=>{
 await page.goto('/configure');await page.getByRole('button',{name:'Show 3D room view',exact:true}).click();const view=page.getByRole('region',{name:'3D room preview'}),svg=view.locator('svg');
 await expect(page.getByRole('status').filter({hasText:'Draft saved on this device'})).toBeVisible();const before=await page.evaluate(()=>localStorage.getItem('alveo-draft'));
 await view.getByText('Component separation',{exact:true}).click();await view.getByLabel('Component separation (in)',{exact:true}).fill('6');await expect(svg.locator('metadata')).toContainText('"separation":6');await expect(svg.locator('[data-spatial-drawer]')).toHaveCount(0);await svg.screenshot({path:'test-results/atelier-separated-components.png'});
 const download=page.waitForEvent('download');await view.getByRole('button',{name:'Download presentation sheet',exact:true}).click();const {readFile}=await import('node:fs/promises');const html=await readFile((await(await download).path())!,'utf8');expect(html).toContain('&quot;separation&quot;:6');expect(html).toContain('not an assembly sequence');
 expect(await page.evaluate(()=>localStorage.getItem('alveo-draft'))).toBe(before);await view.getByRole('button',{name:'Reassemble cabinet view',exact:true}).click();await expect(svg.locator('metadata')).toContainText('"separation":0');await expect(view.getByLabel('Component separation (in)',{exact:true})).toHaveValue('0');
});
test('Escape rolls back an active drag and lost capture also restores the draft',async({page})=>{
 const editor=await openEditor(page),stage=editor.getByRole('application',{name:'Individual 3D editing stage'});await stage.scrollIntoViewIfNeeded();
 const layout=new ClosetLayoutEngine(config()).calculateLayout(),scene=prepareSpatialScene(layout),wall=layout.walls[0];
 const client=async(u:number,z:number)=>stage.locator('svg').evaluate((svg,p)=>{const s=svg as SVGSVGElement,v=s.createSVGPoint();v.x=p.x;v.y=p.y;const c=v.matrixTransform(s.getScreenCTM()!);return {x:c.x,y:c.y};},projectSpatialPoint(spatialWallPoint(layout,wall,u,z),scene.center,-25,30));
 const from=await client(24,15),to=await client(36,15);
 await page.mouse.move(from.x,from.y);await page.mouse.down();await page.mouse.move(to.x,to.y,{steps:4});await expect(editor.getByLabel('3D element x',{exact:true})).not.toHaveValue('12');await expect.poll(async()=>await stage.locator('[data-draft-face]').count()||await stage.locator('canvas').evaluate(c=>getComputedStyle(c).visibility==='visible'?Number((c as HTMLCanvasElement).dataset.gpuParts??0):0)).toBeGreaterThan(0);await stage.screenshot({path:'test-results/atelier-interactive-draft.png'});await page.keyboard.press('Escape');await page.mouse.up();await expect(editor).toBeVisible();await expect(editor.getByLabel('3D element x',{exact:true})).toHaveValue('12');await expect(editor.getByRole('button',{name:'Undo element edit',exact:true})).toBeDisabled();
 await page.mouse.move(from.x,from.y);await page.mouse.down();await page.mouse.move(to.x,to.y,{steps:4});await stage.evaluate(node=>{const e=node as HTMLElement;for(let i=1;i<10;i++)if(e.hasPointerCapture(i))e.releasePointerCapture(i);});await page.mouse.up();await expect(editor.getByLabel('3D element x',{exact:true})).toHaveValue('12');
});
test('composition controls reflow at 320 CSS pixels with usable targets and accessible contrast',async({page})=>{
 await page.setViewportSize({width:320,height:800});const editor=await openEditor(page);await editor.getByLabel('Select individual element',{exact:true}).selectOption('back:atelier');
 expect(await editor.evaluate(el=>el.scrollWidth<=el.clientWidth+1)).toBe(true);
 for(const control of [editor.getByRole('button',{name:'Close individual 3D editor',exact:true}),editor.getByRole('button',{name:'Lock selected element',exact:true}),editor.getByRole('button',{name:'Apply individual 3D edits',exact:true})]){const size=await control.boundingBox();expect(size!.height).toBeGreaterThanOrEqual(44);}
 const stage=editor.getByRole('application',{name:'Individual 3D editing stage'});await stage.scrollIntoViewIfNeeded();const handle=stage.locator('[data-spatial-resize]');
 expect(await handle.evaluate(e=>{const b=e.getBoundingClientRect(),hit=document.elementFromPoint(b.x+b.width/2+9,b.y+b.height/2);return hit?.closest('[data-spatial-resize]')===e;})).toBe(true);
 const axe=await new AxeBuilder({page}).include('dialog[open]').withTags(['wcag2a','wcag2aa','wcag21aa']).analyze();expect(axe.violations).toEqual([]);await editor.screenshot({path:'test-results/atelier-editor-320.png'});await editor.getByRole('button',{name:'Cancel individual edits',exact:true}).click();await expect(page.getByRole('button',{name:'Edit every element in 3D',exact:true})).toBeFocused();
});
test('section inspection exports the measured cut without changing the saved design',async({page})=>{
 await page.goto('/configure');await page.getByRole('button',{name:'Show 3D room view',exact:true}).click();const view=page.getByRole('region',{name:'3D room preview'}),svg=view.locator('svg'),bounds=await svg.getAttribute('viewBox');
 await expect(page.getByRole('status').filter({hasText:'Draft saved on this device'})).toBeVisible();const before=await page.evaluate(()=>localStorage.getItem('alveo-draft'));
 await view.getByText('Section inspection',{exact:true}).click();await view.getByLabel('Enable horizontal cutaway',{exact:true}).check();await view.getByLabel('Section height (in)',{exact:true}).fill('36');await expect(svg.locator('metadata')).toContainText('"sectionHeight":36');await expect.poll(()=>svg.locator('[data-section-cap]').count()).toBeGreaterThan(0);await expect(svg).toHaveAttribute('viewBox',bounds!);
 const download=page.waitForEvent('download');await view.getByRole('button',{name:'Download 3D SVG',exact:true}).click();const {readFile}=await import('node:fs/promises');const exported=await readFile((await(await download).path())!,'utf8');expect(exported).toContain('&quot;sectionHeight&quot;:36');expect(exported).toContain('data-section-cap');
 expect(await page.evaluate(()=>localStorage.getItem('alveo-draft'))).toBe(before);await svg.screenshot({path:'test-results/atelier-section-36.png'});
 const axe=await new AxeBuilder({page}).include('[aria-label="3D room preview"]').withTags(['wcag2a','wcag2aa','wcag21aa']).analyze();expect(axe.violations).toEqual([]);
 await view.getByRole('button',{name:'Reset 3D view',exact:true}).click();await expect(view.getByLabel('Enable horizontal cutaway',{exact:true})).not.toBeChecked();await expect(svg.locator('[data-section-cap]')).toHaveCount(0);
});
