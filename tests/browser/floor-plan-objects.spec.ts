import {test,expect} from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import {DEFAULT_CONFIG} from '../../src/lib/design';
import {readFileSync} from 'node:fs';

test('irregular architectural plans retain measured diagonal edges in the enlarged drawing',async({page})=>{
  const config={...structuredClone(DEFAULT_CONFIG),closetType:'walkin-u',roomDimensions:{roomWidth:120,roomDepth:120},planning:{roomOutline:[{x:0,y:0},{x:120,y:0},{x:120,y:60},{x:96,y:78},{x:96,y:120},{x:0,y:120}]}};
  await page.addInitScript(c=>localStorage.setItem('alveo-draft',JSON.stringify({version:1,config:c})),config);
  await page.goto('/configure');await page.getByRole('button',{name:'Show floor plan',exact:true}).click();
  const plan=page.getByRole('group',{name:'Closet floor plan'});
  await expect(plan.locator('[data-room-edge-entry]')).toHaveCount(6);
  await expect(plan.locator('[data-room-edge-entry="E03"]')).toContainText('30 in');
  await expect(plan.locator('[data-room-edge-entry="E03"]')).toContainText('(120, 60)');
  await expect(plan.locator('[data-room-boundary-metrics]')).toContainText('AREA 91.5 sq ft / PERIMETER 468 in');
  await expect(plan.locator('[data-room-boundary-metrics]')).toContainText('X right, Y down from (0, 0)');
  await page.getByRole('button',{name:'Enlarge drawing',exact:true}).first().click();
  const enlarged=page.getByRole('dialog',{name:'Enlarged closet drawing'});
  await expect(enlarged.locator('[data-room-edge-entry]')).toHaveCount(6);
  expect(await enlarged.locator('svg').evaluate(svg=>{
    const bounds=(svg as SVGSVGElement).viewBox.baseVal;
    return [...svg.querySelectorAll<SVGGraphicsElement>('[data-room-edge-entry],[data-room-boundary-metrics]')].every(entry=>{const b=entry.getBBox();return b.x>=0&&b.y>=0&&b.x+b.width<=bounds.width&&b.y+b.height<=bounds.height;});
  })).toBe(true);
  await expect(enlarged.locator('[data-plan-coordinate-axes]')).toContainText('MODEL AXES');
  expect(await enlarged.locator('[data-plan-coordinate-axes]').evaluate(node=>{const a=node.getBoundingClientRect(),s=node.closest('svg')!.getBoundingClientRect();return a.left>=s.left&&a.top>=s.top&&a.right<=s.right&&a.bottom<=s.bottom;})).toBe(true);
  await enlarged.getByRole('button',{name:'Fit to viewport',exact:true}).click();
  await enlarged.screenshot({path:'test-results/irregular-architectural-plan.png'});
});

test('floor plan opens object settings with mouse and keyboard, including the enlarged view',async({page})=>{
  const config={...structuredClone(DEFAULT_CONFIG),closetType:'walkin-u',roomDimensions:{roomWidth:180,roomDepth:160},planning:{
    windows:[{id:'window',label:'Garden',wall:'right',offset:20,width:24,sill:36,height:36}],
    obstacles:[{id:'bench',label:'Bench',x:60,y:90,width:18,depth:18,mobility:'movable'}],
    door:{wall:'front',offset:60,width:30,hinge:'left',swing:'in'},
  }};
  await page.addInitScript(c=>localStorage.setItem('alveo-draft',JSON.stringify({version:1,config:c})),config);
  await page.goto('/configure');await page.getByRole('button',{name:'Show floor plan',exact:true}).click();
  const plan=page.getByRole('group',{name:'Closet floor plan'});
  await expect(plan).toBeVisible();await expect(plan.locator('[data-opening="window"]')).toHaveAttribute('x','178');
  await plan.getByRole('button',{name:'Edit window Garden'}).click();await expect(page.getByLabel('Window 1 name',{exact:true})).toBeFocused();
  await page.getByLabel('Find room objects').fill('no-match');
  await plan.getByRole('button',{name:'Edit obstacle Bench'}).focus();await page.keyboard.press('Enter');
  await expect(page.getByLabel('Obstacle 1 label')).toBeFocused();await expect(page.getByLabel('Find room objects')).toHaveValue('');
  await plan.getByRole('button',{name:'Edit room door'}).focus();await page.keyboard.press('Space');await expect(page.getByLabel('Use measured door opening')).toBeFocused();
  await page.getByRole('button',{name:'Enlarge drawing',exact:true}).first().click();
  const enlarged=page.getByRole('dialog',{name:'Enlarged closet drawing'});
  await enlarged.getByRole('button',{name:'Edit obstacle Bench'}).click();await expect(enlarged).not.toBeVisible();await expect(page.getByLabel('Obstacle 1 label')).toBeFocused();
  expect((await new AxeBuilder({page}).include('svg[aria-label="Closet floor plan"]').withTags(['wcag2a','wcag2aa']).analyze()).violations).toEqual([]);
  await plan.screenshot({path:'test-results/floor-plan-objects-reviewed.png',style:'header:has(nav){visibility:hidden}'});
});

test('floor-plan drawing code is requested only when the plan is opened',async({page})=>{
  test.skip(!process.env.PLAYWRIGHT_BASE_URL&&!test.info().config.configFile?.includes('production'),'Requires the production build and its loadable manifest.');
  const buildDir=process.env.ALVEO_ISOLATED_BUILD==='1'?'.next-spatial-validation':'.next';
  const manifest=JSON.parse(readFileSync(buildDir+'/react-loadable-manifest.json','utf8')) as Record<string,{files:string[]}>;
  const dependencies=Object.entries(manifest).find(([key])=>key.endsWith('-> ./FloorPlanCanvas'))?.[1].files??[];
  // The manifest also lists shared geometry/report chunks used by the layout engine.
  // Assert deferral of the renderer itself, rather than all shared dependencies.
  const files=dependencies.filter(file=>readFileSync(buildDir+'/'+file,'utf8').includes('Generated storage walls, openings'));
  expect(files.length).toBeGreaterThan(0);
  const scripts:string[]=[];page.on('request',r=>{if(r.resourceType()==='script')scripts.push(r.url());});
  await page.goto('/configure?preset=4');await page.getByRole('button',{name:'Show floor plan',exact:true}).waitFor();
  for(const file of files)expect(scripts.some(url=>url.endsWith(`/_next/${file}`))).toBe(false);
  await page.getByRole('button',{name:'Show floor plan',exact:true}).click();
  await expect(page.getByRole('group',{name:'Closet floor plan'})).toBeVisible();
  for(const file of files)expect(scripts.some(url=>url.endsWith(`/_next/${file}`))).toBe(true);
  await page.getByRole('group',{name:'Closet floor plan'}).getByRole('button',{name:'Show RIGHT WALL elevation'}).click();
  await expect(page.getByRole('button',{name:/EL-C · RIGHT WALL/})).toHaveAttribute('aria-pressed','true');
});


test('enlarged paper is mounted on demand, centered when fitted, and restores its scroll view',async({page})=>{
 const config={...structuredClone(DEFAULT_CONFIG),closetType:'walkin-u',roomDimensions:{roomWidth:180,roomDepth:160}};await page.addInitScript(c=>localStorage.setItem('alveo-draft',JSON.stringify({version:1,config:c})),config);
 await page.goto('/configure');await page.getByRole('button',{name:'Show floor plan',exact:true}).click();
 const shell=page.locator('dialog[aria-label="Enlarged closet drawing"]');await expect(shell.locator('svg')).toHaveCount(0);
 await page.getByRole('button',{name:'Enlarge drawing',exact:true}).first().click();const dialog=page.getByRole('dialog',{name:'Enlarged closet drawing'});
 await expect(dialog.locator('svg')).toHaveCount(1);await dialog.getByRole('button',{name:'Fit to viewport',exact:true}).click();
 const region=dialog.getByRole('region',{name:'Drawing canvas. Use zoom controls and scroll to pan.'});
 expect(await region.evaluate(el=>{const p=el.firstElementChild!.getBoundingClientRect(),r=el.getBoundingClientRect();return Math.abs((p.left+p.right)/2-(r.left+r.right)/2)<2;})).toBe(true);
 for(let i=0;i<4;i++)await dialog.getByRole('button',{name:'Zoom in',exact:true}).click();
 await region.evaluate(el=>{el.scrollLeft=80;el.scrollTop=70;});const scroll=await region.evaluate(el=>({left:el.scrollLeft,top:el.scrollTop}));
 await dialog.getByRole('button',{name:'Close drawing',exact:true}).click();await expect(shell.locator('svg')).toHaveCount(0);
 await page.getByRole('button',{name:'Enlarge drawing',exact:true}).first().click();
 await expect.poll(()=>region.evaluate(el=>({left:el.scrollLeft,top:el.scrollTop}))).toEqual(scroll);
 await page.keyboard.press('Escape');await expect(shell.locator('svg')).toHaveCount(0);
 await page.getByRole('button',{name:'Enlarge drawing',exact:true}).first().click();
 await expect.poll(()=>region.evaluate(el=>({left:el.scrollLeft,top:el.scrollTop}))).toEqual(scroll);
 await page.keyboard.press('Escape');await expect(shell.locator('svg')).toHaveCount(0);
});


test('centered fitted sheets keep the measurement ruler aligned through zoom without replacing the drawing',async({page})=>{
 const config={...structuredClone(DEFAULT_CONFIG),closetType:'walkin-u',roomDimensions:{roomWidth:180,roomDepth:160}};await page.addInitScript(c=>localStorage.setItem('alveo-draft',JSON.stringify({version:1,config:c})),config);
 await page.goto('/configure');await page.getByRole('button',{name:'Show floor plan',exact:true}).click();
 const svg=page.getByRole('group',{name:'Closet floor plan'}),original=await svg.elementHandle();
 await page.getByRole('checkbox',{name:'Show measurement ruler',exact:true}).check();
 for(let i=0;i<2;i++){
  await page.getByRole('button',{name:'Zoom out',exact:true}).first().click();
  const ruler=page.getByRole('img',{name:'Drawing ruler in inches'});
  await expect.poll(async()=>{const label=(await ruler.locator('span').first().boundingBox())!;const origin=await svg.evaluate(node=>{const s=node as SVGSVGElement,p=s.createSVGPoint();p.x=Number(s.dataset.rulerOrigin);p.y=0;return p.matrixTransform(s.getScreenCTM()!).x;});return Math.abs(label.x-origin);}).toBeLessThan(3);
  expect(await original!.evaluate(n=>n.isConnected)).toBe(true);
 }
});
