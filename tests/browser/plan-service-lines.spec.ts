import {test,expect} from '@playwright/test';
import {DEFAULT_CONFIG,EMPTY_WARDROBE} from '../../src/lib/design';
import {DEFAULT_ACCESS} from '../../src/lib/accessSettings';
import {defaultFitting} from '../../src/lib/cabinetFittings';
import {ClosetLayoutEngine} from '../../src/engine/ClosetLayoutEngine';
import {renderFloorPlan} from '../../src/renderer/FloorPlanRenderer';

test('movement line types remain distinct with a contained legend in every drawing finish',async({page})=>{
 const config=structuredClone(DEFAULT_CONFIG);config.closetType='walkin-single';config.roomDimensions={roomWidth:120,roomDepth:144};config.dimensions={width:120,height:108,depth:24};config.wardrobe={...EMPTY_WARDROBE};config.shoes={boots:0,heels:0,sneakers:0,flats:0};config.planning={access:{...DEFAULT_ACCESS}};
 config.zoneOverrides={freeform:{back:{version:1,width:120,height:108,elements:[{id:'lift',kind:'open',x:0,y:3,width:30,height:90,label:'Lift',fitting:defaultFitting('pull-down-rail')},{id:'drawer',kind:'drawer',x:36,y:3,width:24,height:8,label:'Drawer'}]}}};
 const layout=new ClosetLayoutEngine(config).calculateLayout();await page.setViewportSize({width:900,height:1200});
 for(const presentation of ['luxury','technical','blueprint'] as const){
  await page.setContent(renderFloorPlan(layout,{roomWidth:120,roomDepth:144,unitDepth:24,presentation}));const svg=page.locator('svg');
  const patterns=[];for(const selector of ['[data-fitting-sweep]','[data-drawer-sweep]','[data-door-sweep]']){await expect(svg.locator(selector).first()).toBeVisible();patterns.push(await svg.locator(selector).first().getAttribute('stroke-dasharray'));}
  expect(new Set(patterns).size).toBe(3);expect(patterns.every(Boolean)).toBe(true);
  const legend=svg.locator('[data-plan-service-legend]'),bounds=(await svg.boundingBox())!,box=(await legend.boundingBox())!,scale=(await svg.locator('[data-plan-graphic-scale]').boundingBox())!,note=(await svg.locator('[data-plan-projection-note]').boundingBox())!;
  await expect(legend).toContainText('Drawer opening + service space');await expect(legend).toContainText('Room door swing');
  expect(box.y).toBeGreaterThan(note.y+note.height);expect(box.y+box.height).toBeLessThan(scale.y);expect(box.x).toBeGreaterThan(bounds.x);expect(box.x+box.width).toBeLessThan(bounds.x+bounds.width);
  await svg.screenshot({path:`test-results/service-lines-${presentation}.png`});
 }
});
