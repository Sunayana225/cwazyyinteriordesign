import {expect,test} from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
test('a full-height front covers a drawer bank and hanging bay as an independent layer',async({page})=>{
 await page.goto('/configure');await page.getByRole('button',{name:/^Open free design canvas/}).click();const dialog=page.getByRole('dialog',{name:'Design your cupboard'});
 await dialog.getByLabel('Editable starting composition',{exact:true}).selectOption('split');await dialog.getByRole('button',{name:'Add Full-height door',exact:true}).click();
 await expect(dialog.getByText(/Independent front layer:/)).toBeVisible();await dialog.getByLabel('Front surface',{exact:true}).selectOption('mirror');
 await expect(dialog.getByRole('button',{name:/Element \d+: Full-height door/})).toHaveAttribute('fill','transparent');
 await dialog.getByLabel('Show independent fronts',{exact:true}).uncheck();await expect(dialog.locator('[data-cabinet-front]')).toHaveCount(0);await dialog.getByLabel('Show independent fronts',{exact:true}).check();
 await dialog.getByRole('button',{name:'Review design',exact:true}).click();await expect(dialog.getByRole('button',{name:'Apply cupboard design',exact:true})).toBeEnabled();await dialog.getByRole('button',{name:'Apply cupboard design',exact:true}).click();
 await page.getByRole('button',{name:'Show 3D room view',exact:true}).click();const view=page.getByRole('region',{name:'3D room preview'});await view.getByText('Doors and moving hardware (1)',{exact:true}).click();const before=await view.locator('[data-spatial-drawer]').count();
 await view.getByLabel('Door opening: Full-height door',{exact:true}).fill('100');await expect.poll(()=>view.locator('[data-spatial-drawer]').count()).toBeGreaterThan(before);await view.locator('.spatial-stage').screenshot({path:'test-results/full-height-mirrored-door.png'});
 const axe=await new AxeBuilder({page}).include('[aria-label="3D room preview"]').withTags(['wcag2a','wcag2aa','wcag21aa']).analyze();expect(axe.violations).toEqual([]);
});
test('carousels and every pull-out fitting can be applied and operated in the 3D studio',async({page})=>{
 await page.goto('/configure');
 for(const [name,part] of [['Corner carousel','carousel-tier'],['Pull-out turning mirror','mirror-panel'],['Trouser rack','trouser-rail'],['Pull-out tray','pull-out-tray'],['Pull-out basket','basket-base'],['Pull-out ironing board','ironing-board']] as const){
  await page.getByRole('button',{name:/^Open free design canvas/}).click();const dialog=page.getByRole('dialog',{name:'Design your cupboard'});await dialog.getByRole('button',{name:'Start blank',exact:true}).click();await dialog.getByRole('button',{name:'Add '+name,exact:true}).click();await dialog.getByRole('button',{name:'Review design',exact:true}).click();await expect(dialog.getByRole('button',{name:'Apply cupboard design',exact:true})).toBeEnabled();await dialog.getByRole('button',{name:'Apply cupboard design',exact:true}).click();
  await page.getByRole('button',{name:'Show 3D room view',exact:true}).click();const view=page.getByRole('region',{name:'3D room preview'});await view.getByText('Doors and moving hardware (1)',{exact:true}).click();await expect(view.locator('[data-part="'+part+'"]').first()).toBeAttached();
  const pose=name==='Pull-out turning mirror'?'100':'13';const metadata=await view.locator('svg').getAttribute('viewBox');await view.getByLabel('Hardware position: '+name,{exact:true}).fill(pose);await expect(view.getByLabel('Hardware position: '+name,{exact:true})).toHaveValue(pose);await expect(view.locator('svg')).toHaveAttribute('viewBox',metadata!);
  await view.locator('.spatial-stage').screenshot({path:'test-results/hardware-'+part+'.png'});
  await page.getByRole('button',{name:'Elevation',exact:true}).click();
 }
});
test('mirrored lift moves in 3D, coordinates its door and retains saved state',async({page})=>{
 await page.goto('/configure');await page.getByRole('button',{name:/^Open free design canvas/}).click();
 const dialog=page.getByRole('dialog',{name:'Design your cupboard'});await dialog.getByRole('button',{name:'Start blank',exact:true}).click();
 await dialog.getByRole('button',{name:'Add Pull-down rail',exact:true}).click();
 await dialog.getByLabel('Element label',{exact:true}).fill('High hanging');
 await dialog.getByLabel('Cabinet front',{exact:true}).selectOption('hinged');await dialog.getByLabel('Front surface',{exact:true}).selectOption('mirror');
 await dialog.getByRole('button',{name:'Review design',exact:true}).click();await expect(dialog.getByRole('button',{name:'Apply cupboard design',exact:true})).toBeEnabled();await dialog.getByRole('button',{name:'Apply cupboard design',exact:true}).click();
 await page.getByRole('button',{name:'Show 3D room view',exact:true}).click();const view=page.getByRole('region',{name:'3D room preview'});await view.getByText('Doors and moving hardware (1)',{exact:true}).click();
 await expect(view.locator('[data-part="mirror-panel"]').first()).toBeAttached();await expect(view.locator('[data-part="lift-rail"]').first()).toBeAttached();
 await view.getByLabel('Camera elevation').fill('48');await view.getByLabel('Hardware position: High hanging',{exact:true}).fill('60');
 await expect(view.getByLabel('Door opening: High hanging',{exact:true})).toHaveValue('100');await expect(view.locator('svg metadata')).toContainText('"elevation":48');
 await view.getByLabel('Door opening: High hanging',{exact:true}).fill('30');await expect(view.getByLabel('Hardware position: High hanging',{exact:true})).toHaveValue('0');
 await view.getByLabel('Hardware position: High hanging',{exact:true}).fill('75');await page.screenshot({path:'test-results/hardware-studio.png'});
 await view.locator('.spatial-stage').screenshot({path:'test-results/hardware-lift-model.png'});
 const axe=await new AxeBuilder({page}).include('[aria-label="3D room preview"]').withTags(['wcag2a','wcag2aa','wcag21aa']).analyze();expect(axe.violations).toEqual([]);
 await expect(page.getByRole('status').filter({hasText:'Draft saved on this device'})).toBeVisible();await page.reload();await page.getByRole('button',{name:'Show 3D room view',exact:true}).click();await view.getByText('Doors and moving hardware (1)',{exact:true}).click();await expect(view.getByLabel('Hardware position: High hanging',{exact:true})).toHaveValue('75');
});
test('canvas changes front families and rejects a load above the supplier rating',async({page})=>{
 await page.goto('/configure');await page.getByRole('button',{name:/^Open free design canvas/}).click();const dialog=page.getByRole('dialog',{name:'Design your cupboard'});await dialog.getByRole('button',{name:'Start blank',exact:true}).click();
 await dialog.getByRole('button',{name:'Add Mirror panel',exact:true}).click();await expect(dialog.getByLabel('Front surface',{exact:true})).toHaveValue('mirror');
 await dialog.getByLabel('Cabinet front',{exact:true}).selectOption('double');await dialog.getByLabel('Front opening',{exact:true}).fill('70');await expect(dialog.locator('[data-cabinet-front="double"]')).toHaveCount(2);
 await dialog.getByLabel('Cabinet front',{exact:true}).selectOption('bifold');await dialog.getByLabel('Front opening',{exact:true}).fill('55');
 await dialog.getByLabel('Cabinet front',{exact:true}).selectOption('sliding');await expect(dialog.locator('[data-cabinet-front="sliding"]')).toHaveCount(2);
 await dialog.getByLabel('Cabinet front',{exact:true}).selectOption('none');await dialog.getByLabel('Moving fitting',{exact:true}).selectOption('basket');
 await dialog.getByLabel('Planned fitting load (kg)',{exact:true}).fill('15');await dialog.getByLabel('Supplier rated load (kg)',{exact:true}).fill('10');await dialog.getByLabel('Fitting SKU / rating source',{exact:true}).fill('Supplier drawing A');
 await dialog.getByRole('button',{name:'Review design',exact:true}).click();await expect(dialog.getByRole('button',{name:'Apply cupboard design',exact:true})).toBeDisabled();await expect(dialog.getByRole('status').filter({hasText:'Planned load exceeds'})).toBeVisible();
});

