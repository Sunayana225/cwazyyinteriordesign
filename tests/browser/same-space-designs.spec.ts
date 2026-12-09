import {test,expect} from '@playwright/test';
import {DEFAULT_CONFIG} from '../../src/lib/design';
import AxeBuilder from '@axe-core/playwright';

test.beforeEach(async({page})=>{await page.addInitScript(c=>{if(!localStorage.getItem('alveo-draft'))localStorage.setItem('alveo-draft',JSON.stringify({version:1,config:c}));},DEFAULT_CONFIG);});
test('three spatial arrangements rotate independently, apply, persist and remain editable',async({page})=>{
 await page.goto('/configure');const comparison=page.getByRole('region',{name:'Same-space design options'});
 await comparison.getByRole('button',{name:'Compare designs for my space',exact:true}).click();await expect(comparison.locator('article')).toHaveCount(3);
 await expect(comparison.getByRole('img',{name:'Hanging in the centre 3D preview',exact:true}).locator('svg')).toBeVisible();
 const views=await comparison.locator('article').evaluateAll(cards=>cards.map(card=>card.querySelector('[role="img"]')!.innerHTML));expect(new Set(views).size).toBe(3);
 const right=comparison.getByRole('img',{name:'Hanging to the right 3D preview',exact:true});const unchanged=await right.innerHTML();
 await comparison.getByLabel('Rotate Hanging in the centre',{exact:true}).fill('65');expect(await right.innerHTML()).toBe(unchanged);
 const ids=await comparison.locator('svg [id]').evaluateAll(elements=>elements.map(e=>e.id));expect(new Set(ids).size).toBe(ids.length);
 await comparison.getByRole('button',{name:'Use Hanging to the right',exact:true}).click();await expect(comparison.locator('article')).toHaveCount(0);
 await expect.poll(()=>page.evaluate(()=>JSON.parse(localStorage.getItem('alveo-draft')!).config.zoneOverrides?.columns?.back?.[0]?.type)).toBe('shoe-shelves');
 const selected=await page.evaluate(()=>JSON.parse(localStorage.getItem('alveo-draft')!).config);
 expect(selected.dimensions).toEqual(DEFAULT_CONFIG.dimensions);expect(selected.wardrobe).toEqual(DEFAULT_CONFIG.wardrobe);expect(selected.shoes).toEqual(DEFAULT_CONFIG.shoes);expect(selected.userInfo).toEqual(DEFAULT_CONFIG.userInfo);
 await page.reload();await comparison.getByRole('button',{name:'Compare designs for my space',exact:true}).click();await expect(comparison.locator('article')).toHaveCount(3);
 await page.setViewportSize({width:390,height:844});expect(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth)).toBe(true);
 await comparison.screenshot({path:'test-results/same-space-3d-mobile.png'});
 await comparison.getByRole('button',{name:'Choose and edit Hanging in the centre',exact:true}).click();
 const editor=page.getByRole('dialog',{name:'Design your cupboard'});await expect(editor).toBeVisible();
 await editor.getByRole('button',{name:/Element 1:/}).click();await editor.getByLabel('Element label',{exact:true}).fill('My chosen layout');
 await editor.getByRole('button',{name:'Review design',exact:true}).click();await editor.getByRole('button',{name:'Apply cupboard design',exact:true}).click();
 await expect.poll(()=>page.evaluate(()=>JSON.parse(localStorage.getItem('alveo-draft')!).config.zoneOverrides?.freeform?.back?.elements.some((e:{label:string})=>e.label==='My chosen layout'))).toBe(true);
});
test('changed measurements invalidate comparison results',async({page})=>{
 await page.goto('/configure');const comparison=page.getByRole('region',{name:'Same-space design options'});
 await comparison.getByRole('button',{name:'Compare designs for my space',exact:true}).click();await expect(comparison.locator('article')).toHaveCount(3);
 await page.getByRole('button',{name:'Next',exact:true}).click();await page.getByRole('button',{name:'Switch to inches-only'}).click();await page.getByLabel('Wall Width',{exact:true}).fill('108');await page.getByLabel('Wall Width',{exact:true}).press('Tab');await expect(comparison.locator('article')).toHaveCount(0);
});

test('optimized options explain fit, support staged 3D dragging and retain the chosen arrangement',async({page})=>{
 await page.goto('/configure');const comparison=page.getByRole('region',{name:'Same-space design options'});
 await comparison.getByRole('button',{name:'Compare designs for my space',exact:true}).click();await expect(comparison.locator('article')).toHaveCount(3);
 await expect(comparison).toContainText('Best measured fit');await expect(comparison).toContainText('Still short:');await expect(comparison).toContainText('Not assessed in the fit score: Jewelry');
 const before=await page.evaluate(()=>localStorage.getItem('alveo-draft'));
 const option=comparison.locator('article').first();await option.getByLabel('Rearrange Hanging in the centre in 3D',{exact:true}).check();
 const source=option.locator('[data-spatial-compartment]').first(),destination=option.locator('[data-spatial-compartment]').last();
 const a=(await source.boundingBox())!,b=(await destination.boundingBox())!;
 await page.mouse.move(a.x+a.width/2,a.y+a.height/2);await page.mouse.down();await page.mouse.move(b.x+b.width/2,b.y+b.height/2,{steps:8});await page.mouse.up();
 await expect(option).toContainText('Custom arrangement edited in the 3D preview.');
 const accessibility=await new AxeBuilder({page}).include('[aria-label="Same-space design options"]').withTags(['wcag2a','wcag2aa','wcag21aa']).analyze();expect(accessibility.violations).toEqual([]);
 await comparison.screenshot({path:'test-results/smart-space-3d-comparison.png'});
 expect(await page.evaluate(()=>localStorage.getItem('alveo-draft'))).toBe(before);
 await option.getByRole('button',{name:'Use Hanging in the centre',exact:true}).click();
 await expect.poll(()=>page.evaluate(()=>JSON.parse(localStorage.getItem('alveo-draft')!).config.zoneOverrides?.columns?.back?.length??0)).toBeGreaterThan(1);
 await page.getByRole('button',{name:'Show 3D room view',exact:true}).click();const view=page.getByRole('region',{name:'3D room preview',exact:true});
 await view.getByLabel('Rearrange compartments in 3D',{exact:true}).check();
 const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('alveo-draft')!).config.zoneOverrides);
 await view.locator('[data-spatial-compartment]').first().focus();await page.keyboard.press('Enter');await view.locator('[data-spatial-compartment]').last().focus();await page.keyboard.press('Enter');
 await expect(view).toContainText('Storage bay moved.');
 await expect.poll(()=>page.evaluate(()=>JSON.stringify(JSON.parse(localStorage.getItem('alveo-draft')!).config.zoneOverrides))).not.toBe(JSON.stringify(saved));
 await page.getByRole('button',{name:'Undo 3D compartment move',exact:true}).click();
 await expect.poll(()=>page.evaluate(()=>JSON.parse(localStorage.getItem('alveo-draft')!).config.zoneOverrides)).toEqual(saved);
});

test('custom 3D compartments swap with labels intact and locked elements reject a drop',async({page})=>{
 await page.goto('/configure');
 const config=structuredClone(DEFAULT_CONFIG);config.zoneOverrides={freeform:{back:{version:1,width:96,height:96,elements:[{id:'left-shelf',kind:'shelves',x:0,y:3,width:40,height:60,label:'Travel collection',count:3},{id:'right-shelf',kind:'shelves',x:40,y:3,width:40,height:60,label:'Daily collection',count:3}]}}};
 await page.evaluate(c=>localStorage.setItem('alveo-draft',JSON.stringify({version:1,config:c})),config);await page.reload();
 await page.getByRole('button',{name:'Show 3D room view',exact:true}).click();const view=page.getByRole('region',{name:'3D room preview',exact:true});await view.getByLabel('Rearrange compartments in 3D',{exact:true}).check();
 await view.locator('[data-spatial-compartment="back:0"]').scrollIntoViewIfNeeded();await view.locator('[data-spatial-compartment="back:1"]').scrollIntoViewIfNeeded();
 const a=(await view.locator('[data-spatial-compartment="back:0"]').boundingBox())!,b=(await view.locator('[data-spatial-compartment="back:1"]').boundingBox())!;
 await page.mouse.move(a.x+a.width/2,a.y+a.height/2);await page.mouse.down();await page.mouse.move(b.x+b.width/2,b.y+b.height/2,{steps:6});await page.mouse.up();await expect(view).toContainText('Compartments swapped.');
 await expect.poll(()=>page.evaluate(()=>JSON.parse(localStorage.getItem('alveo-draft')!).config.zoneOverrides.freeform.back.elements[0].x)).toBe(40);
 await expect.poll(()=>page.evaluate(()=>JSON.parse(localStorage.getItem('alveo-draft')!).config.zoneOverrides.freeform.back.elements[0].label)).toBe('Travel collection');
 config.zoneOverrides.freeform!.back!.elements[0].locked=true;
 await page.evaluate(c=>localStorage.setItem('alveo-draft',JSON.stringify({version:1,config:c})),config);await page.reload();await page.getByRole('button',{name:'Show 3D room view',exact:true}).click();await view.getByLabel('Rearrange compartments in 3D',{exact:true}).check();
 await view.locator('[data-spatial-compartment="back:0"]').focus();await page.keyboard.press('Enter');await view.locator('[data-spatial-compartment="back:1"]').focus();await page.keyboard.press('Enter');await expect(view).toContainText('Locked compartments');
 expect(await page.evaluate(()=>JSON.parse(localStorage.getItem('alveo-draft')!).config.zoneOverrides.freeform.back.elements[0].x)).toBe(0);
});
