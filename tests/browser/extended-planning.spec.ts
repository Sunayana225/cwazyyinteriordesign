import {test,expect} from '@playwright/test';
import {DEFAULT_CONFIG} from '../../src/lib/design';
test.beforeEach(async({page})=>{
 const config=structuredClone(DEFAULT_CONFIG);config.closetType='walkin-u';config.dimensions.width=144;config.roomDimensions={roomWidth:144,roomDepth:144};
 await page.addInitScript(c=>{if(!localStorage.getItem('alveo-draft'))localStorage.setItem('alveo-draft',JSON.stringify({version:1,config:c}));},config);
 await page.goto('/configure');
});
test('measured jewelry collection is editable, counted, and restored',async({page})=>{
 await page.locator('#studio-inventory-tools > summary').click();await page.locator('#studio-measured-tools > summary').click();
 await page.getByRole('button',{name:'Add jewelry',exact:true}).click();
 await page.getByLabel('Collection name',{exact:true}).fill('Watch boxes');await page.getByLabel('Collection quantity',{exact:true}).fill('12');await page.getByLabel('Measured weight per item (kg, optional)').fill('0.4');
 await page.getByRole('button',{name:'Apply measured collection',exact:true}).click();
 await expect(page.getByRole('button',{name:'Edit Watch boxes'})).toBeVisible();
 await expect.poll(()=>page.evaluate(()=>JSON.parse(localStorage.getItem('alveo-draft')!).config.planning?.storageItems)).toMatchObject([{name:'Watch boxes',quantity:12,weightKg:.4}]);
 await page.reload();await page.locator('#studio-inventory-tools > summary').click();await page.locator('#studio-measured-tools > summary').click();await expect(page.getByRole('button',{name:'Edit Watch boxes'})).toBeVisible();
 await page.getByRole('button',{name:'Remove Watch boxes'}).click();await page.getByRole('button',{name:'Undo collection removal'}).click();await expect(page.getByRole('button',{name:'Edit Watch boxes'})).toBeVisible();
});
test('construction worksheet applies dimensions and downloads a real cut list',async({page})=>{
 await page.locator('#studio-room-tools > summary').click();await page.locator('#studio-construction-tools > summary').click();
 await page.getByLabel('Back Thickness',{exact:true}).fill('0.5');await page.getByRole('button',{name:'Apply construction and rates'}).click();
 await expect(page.getByText('Current applied worksheet: incomplete nesting',{exact:true})).toBeVisible();
 await page.getByText('Stock and cutting',{exact:true}).click();await page.getByLabel('Stock Length',{exact:true}).fill('144');await page.getByLabel('Stock Width',{exact:true}).fill('144');await page.getByRole('button',{name:'Apply construction and rates'}).click();await expect(page.getByText('Current applied worksheet: missing prices',{exact:true})).toBeVisible();
 await expect.poll(()=>page.evaluate(()=>JSON.parse(localStorage.getItem('alveo-draft')!).config.planning?.fabrication?.backThickness)).toBe(.5);
 const [download]=await Promise.all([page.waitForEvent('download'),page.getByRole('button',{name:'Download cabinet cut list CSV'}).click()]);expect(download.suggestedFilename()).toBe('alveo-cabinet-cut-list.csv');
 await expect(page.getByRole('img',{name:'Stock cutting placement'})).toBeVisible();
 await page.getByRole('region',{name:'Quote line items',exact:true}).scrollIntoViewIfNeeded();await page.screenshot({path:test.info().outputPath('construction-desktop.png')});
});
test('personal reach and load assumptions persist with explicit unverified status',async({page})=>{
 await page.locator('#studio-room-tools > summary').click();await page.locator('#studio-access-tools > summary').click();
 await page.getByLabel('Maximum personal reach (inches)',{exact:true}).fill('50');await page.getByLabel('Planned load per unmeasured shelf (kg)',{exact:true}).fill('20');await page.getByRole('button',{name:'Apply access and load checks'}).click();
 await expect(page.getByText('Shelf capacity is unverified until a supplier rating and reference are entered.',{exact:true})).toBeVisible();
 await expect.poll(()=>page.evaluate(()=>JSON.parse(localStorage.getItem('alveo-draft')!).config.planning?.access?.maximumReach)).toBe(50);
 await page.reload();await page.locator('#studio-room-tools > summary').click();await page.locator('#studio-access-tools > summary').click();await expect(page.getByLabel('Maximum personal reach (inches)',{exact:true})).toHaveValue('50');
 await page.setViewportSize({width:390,height:844});await page.getByRole('button',{name:'Apply access and load checks',exact:true}).scrollIntoViewIfNeeded();await page.screenshot({path:test.info().outputPath('access-mobile.png')});
});
test('concave room boundary validates, persists, and renders in the floor plan',async({page})=>{
 await page.locator('#studio-room-tools > summary').click();
 await page.getByLabel('Room perimeter vertices').fill('0, 0\n144, 144\n0, 144\n144, 0');await page.getByRole('button',{name:'Apply room boundary'}).click();await expect(page.getByText('planning.roomOutline: edges cannot cross or touch',{exact:true})).toBeVisible();
 await page.getByLabel('Room perimeter vertices').fill('0, 0\n48, 0\n48, 36\n72, 36\n72, 0\n144, 0\n144, 144\n0, 144');await page.getByRole('button',{name:'Apply room boundary'}).click();
 await expect.poll(()=>page.evaluate(()=>JSON.parse(localStorage.getItem('alveo-draft')!).config.planning?.roomOutline?.length)).toBe(8);
 await page.reload();await page.locator('#studio-room-tools > summary').click();await expect(page.getByLabel('Room perimeter vertices')).toHaveValue(/48, 36/);
});

test('ceiling profiles and window-fit mode survive a draft round trip',async({page})=>{
 await page.locator('#studio-room-tools > summary').click();await page.getByLabel('Window storage strategy',{exact:true}).selectOption('fit-around');
 const profile=page.locator('details').filter({has:page.locator('summary').filter({hasText:/^BACK WALL slopes and ceiling profile$/})}).last();
 await profile.locator('summary').click();await profile.getByRole('textbox').fill('0, 40\n144, 96');await profile.getByRole('button',{name:'Apply ceiling profile',exact:true}).click();
 await expect.poll(()=>page.evaluate(()=>JSON.parse(localStorage.getItem('alveo-draft')!).config.planning?.walls?.back?.ceilingProfile)).toEqual([{offset:0,height:40},{offset:144,height:96}]);
 await expect(page.locator('#closet-preview [data-ceiling-profile]').first()).toBeVisible();await page.reload();await page.locator('#studio-room-tools > summary').click();await expect(page.getByLabel('Window storage strategy',{exact:true})).toHaveValue('fit-around');
});

test('guide navigation opens deferred tools and multiple entries survive reload',async({page})=>{
 await page.locator('.studio-tool-directory > summary').click();
 await page.getByRole('button',{name:/Check reach and opening space/}).click();await expect(page.getByRole('button',{name:'Apply access and load checks',exact:true})).toBeVisible();
 await page.getByRole('button',{name:/Plan construction and pricing/}).click();await expect(page.getByRole('button',{name:'Apply construction and rates',exact:true})).toBeVisible();
 await page.getByRole('button',{name:'Add another measured door',exact:true}).click();await page.getByLabel('Additional door name',{exact:true}).fill('Bathroom entry');await page.getByLabel('Additional door wall',{exact:true}).selectOption('back');await page.getByRole('button',{name:'Apply additional door',exact:true}).click();
 await expect.poll(()=>page.evaluate(()=>JSON.parse(localStorage.getItem('alveo-draft')!).config.planning?.doors)).toMatchObject([{label:'Bathroom entry',wall:'back'}]);
 await page.reload();await page.locator('#studio-room-tools > summary').click();await expect(page.getByRole('button',{name:'Edit Bathroom entry',exact:true})).toBeVisible();
});
