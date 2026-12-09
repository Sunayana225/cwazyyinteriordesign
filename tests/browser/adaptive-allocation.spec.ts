import {test,expect} from '@playwright/test';
import {DEFAULT_CONFIG,EMPTY_WARDROBE} from '../../src/lib/design';

test('adaptive allocation and measured bag depth survive draft reloads',async({page})=>{
  const config=structuredClone(DEFAULT_CONFIG);config.closetType='walkin-u';config.roomDimensions={roomWidth:144,roomDepth:144};
  config.wardrobe={...EMPTY_WARDROBE,longDresses:30,shirts:20,tShirts:80,bags:5};
  await page.addInitScript(c=>{if(!localStorage.getItem('alveo-draft'))localStorage.setItem('alveo-draft',JSON.stringify({version:1,config:c}));},config);
  await page.goto('/configure');
  await page.locator('#studio-room-tools > summary').click();
  await page.getByLabel('Wall allocation',{exact:true}).selectOption('adaptive');
  await page.getByLabel('Bag depth including clearance',{exact:true}).fill('22');
  await page.getByLabel('Bag depth including clearance',{exact:true}).blur();
  await expect.poll(()=>page.evaluate(()=>JSON.parse(localStorage.getItem('alveo-draft')!).config.planning)).toMatchObject({allocationMode:'adaptive',bagDimensions:{depth:22}});
  await expect(page.locator('#closet-preview svg').first()).toBeVisible();
  await page.reload();await page.locator('#studio-room-tools > summary').click();
  await expect(page.getByLabel('Wall allocation',{exact:true})).toHaveValue('adaptive');
  await expect(page.getByLabel('Bag depth including clearance',{exact:true})).toHaveValue('22');
});
