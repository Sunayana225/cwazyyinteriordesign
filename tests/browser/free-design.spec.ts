import {expect,test} from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

test('independent compartments retain labels and positions through review, apply and reload',async({page})=>{
 await page.goto('/configure');await page.getByRole('button',{name:/^Open free design canvas/}).click();
 const dialog=page.getByRole('dialog',{name:'Design your cupboard'});
 await dialog.getByLabel('Editable starting composition',{exact:true}).selectOption('mixed');await expect(dialog.locator('[data-cupboard-element]')).toHaveCount(7);await dialog.getByRole('button',{name:'Start blank',exact:true}).click();
 await dialog.getByRole('button',{name:'Add Drawer',exact:true}).click();
 await dialog.getByLabel('Element label', {exact:true}).fill('Daily clothes');
 await dialog.getByRole('button',{name:'Review design',exact:true}).click();
 await expect(dialog.getByRole('button',{name:'Apply cupboard design'})).toBeEnabled();
 await dialog.getByRole('button',{name:'Apply cupboard design'}).click();
 await expect(dialog).not.toBeVisible();await expect(page.locator('svg').filter({hasText:'Daily clothes'}).first()).toBeVisible();
 await expect(page.getByRole('status').filter({hasText:'Draft saved on this device'})).toBeVisible();
 await page.reload();await page.getByRole('button',{name:/^Open free design canvas/}).click();
 await dialog.getByRole('button',{name:'Element 1: Daily clothes',exact:true}).click();
 await expect(dialog.getByLabel('Element label',{exact:true})).toHaveValue('Daily clothes');
 const left=dialog.getByLabel('Left position (inches)',{exact:true});const previous=await left.inputValue();
 await dialog.getByRole('button',{name:'Element 1: Daily clothes',exact:true}).press('ArrowRight');
 await expect(left).toHaveValue(String(Number(previous)+.25));
 await dialog.getByRole('button',{name:'Undo canvas',exact:true}).click();await expect(left).toHaveValue(previous);
 const face=dialog.getByRole('button',{name:'Element 1: Daily clothes',exact:true});await face.scrollIntoViewIfNeeded();const bounds=await face.boundingBox();
 await page.mouse.move(bounds!.x+bounds!.width/2,bounds!.y+bounds!.height/2);await page.mouse.down();await page.mouse.move(bounds!.x+bounds!.width/2+20,bounds!.y+bounds!.height/2,{steps:4});await page.mouse.up();
 await expect(left).not.toHaveValue(previous);await dialog.getByRole('button',{name:'Undo canvas',exact:true}).click();await expect(left).toHaveValue(previous);
 await dialog.getByLabel('Lock element position and size').check();
 await expect(dialog.getByRole('button',{name:'Delete element',exact:true})).toBeDisabled();
 const axe=await new AxeBuilder({page}).include('dialog[open]').withTags(['wcag2a','wcag2aa','wcag21aa']).analyze();expect(axe.violations).toEqual([]);
 await page.screenshot({path:'test-results/free-design-canvas.png'});
});

test('free design remains usable on a narrow screen',async({page})=>{
 await page.setViewportSize({width:390,height:844});await page.goto('/configure');await page.getByRole('button',{name:/^Open free design canvas/}).click();
 const dialog=page.getByRole('dialog',{name:'Design your cupboard'});
 await dialog.getByLabel('Editable starting composition',{exact:true}).selectOption('long-hang');
 await dialog.getByRole('button',{name:'Element 1: Long garments',exact:true}).click();await dialog.getByLabel('Element label',{exact:true}).fill('Long dresses');
 expect(await dialog.evaluate(el=>el.scrollWidth<=el.clientWidth+1)).toBe(true);
 await page.screenshot({path:'test-results/free-design-mobile.png'});
 await dialog.getByRole('button',{name:'Cancel canvas',exact:true}).click();await expect(dialog).not.toBeVisible();
});

test('rough divider sketch becomes independently editable compartments',async({page})=>{
 await page.goto('/configure');await page.getByRole('button',{name:/^Open free design canvas/}).click();
 const dialog=page.getByRole('dialog',{name:'Design your cupboard'});
 await dialog.getByRole('button',{name:'Rough sketch',exact:true}).click();
 const canvas=dialog.getByRole('group',{name:'Cupboard design canvas',exact:true});await canvas.scrollIntoViewIfNeeded();
 const box=await canvas.boundingBox();expect(box).not.toBeNull();
 await page.mouse.move(box!.x+box!.width/2,box!.y+box!.height*.03);await page.mouse.down();
 await page.mouse.move(box!.x+box!.width/2,box!.y+box!.height*.97,{steps:12});await page.mouse.up();
 await dialog.getByRole('button',{name:'Interpret sketch',exact:true}).click();
 await expect(dialog.getByText('2 compartments recognized.',{exact:false})).toBeVisible();
 await dialog.getByRole('button',{name:'Use sketch compartments',exact:true}).click();
 await expect(canvas.locator('[data-cupboard-element]')).toHaveCount(2);
 await expect(dialog.getByLabel('Element label',{exact:true})).toHaveValue('Compartment 1');
});

test('architectural line drawing and coordinated drawing set are downloadable',async({page})=>{
 await page.goto('/configure');await page.getByRole('button',{name:'Show 3D room view',exact:true}).click();
 const view=page.getByRole('region',{name:'3D room preview'});
 await view.getByRole('combobox',{name:'Drawing style',exact:true}).selectOption('architectural');
 await expect(view.locator('svg metadata')).toContainText('"drawingStyle":"architectural"');
 const download=page.waitForEvent('download');await view.getByRole('button',{name:'Download architectural drawing set',exact:true}).click();
 const file=await(await download).path(),{readFile}=await import('node:fs/promises');const html=await readFile(file!,'utf8');
 expect(html).toContain('Room plan');expect(html).toContain('Axonometric cabinet study');expect(html).toContain('Use written dimensions');expect(html).not.toContain('NaN');
 const {writeFile}=await import('node:fs/promises');await writeFile('test-results/closet-architectural-drawings.html',html);
 const sheet=await page.context().newPage();await sheet.setContent(html);await sheet.locator('.sheet').nth(1).screenshot({path:'test-results/architectural-axonometric.png'});await sheet.locator('.sheet').nth(2).screenshot({path:'test-results/architectural-elevation.png'});await sheet.close();
});



