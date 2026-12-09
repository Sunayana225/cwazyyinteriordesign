import {expect,test} from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

test('preview controls wait for hydration and the restored model before accepting input',async({page})=>{
 let release!:()=>void;const gate=new Promise<void>(resolve=>{release=resolve;});
 await page.route(/\/_next\/static\/chunks\/.*\.js/,async route=>{await gate;await route.continue();});
 try{
  await page.goto('/configure',{waitUntil:'commit'});
  await expect(page.getByRole('button',{name:'Show 3D room view',exact:true})).toBeDisabled();
 }finally{release();}
 await expect(page.getByRole('button',{name:'Show 3D room view',exact:true})).toBeEnabled();
 await page.getByRole('button',{name:'Show 3D room view',exact:true}).click();await expect(page.getByRole('region',{name:'3D room preview'})).toBeVisible();
});

test('studio finish, lighting, elevation and export remain coordinated after reload',async({page})=>{
 await page.goto('/configure');await page.getByRole('button',{name:'Show 3D room view',exact:true}).click();
 const view=page.getByRole('region',{name:'3D room preview'}),svg=view.locator('svg');
 const box=await svg.getAttribute('viewBox');
 await view.getByRole('button',{name:'Finish: Dark Espresso',exact:true}).click();
 await expect(view.getByRole('button',{name:'Finish: Dark Espresso',exact:true})).toHaveAttribute('aria-pressed','true');
 await view.getByLabel('Studio lighting').selectOption('warm');
 await expect(svg.locator('metadata')).toContainText('"lighting":"warm"');
 await view.getByLabel('Camera elevation').fill('58');await expect(view.getByText(/58° elevation/)).toBeVisible();
 await expect(svg).toHaveAttribute('viewBox',box!);
 await expect.poll(()=>svg.evaluate(el=>{const bounds=el.getBoundingClientRect(),stage=el.parentElement!.parentElement!.getBoundingClientRect();return bounds.height<=stage.height+1;})).toBe(true);
 const download=page.waitForEvent('download');await view.getByRole('button',{name:'Download 3D SVG'}).click();
 const file=await(await download).path();const {readFile}=await import('node:fs/promises');const exported=await readFile(file!,'utf8');
 expect(exported).toContain('&quot;woodFinish&quot;:&quot;dark&quot;');expect(exported).toContain('&quot;lighting&quot;:&quot;warm&quot;');expect(exported).toContain('data-material-grain');
 await expect(page.getByRole('status').filter({hasText:'Draft saved on this device'})).toBeVisible();
 await page.reload();await page.getByRole('button',{name:'Show 3D room view',exact:true}).click();await expect(page.getByRole('button',{name:'Finish: Dark Espresso',exact:true})).toHaveAttribute('aria-pressed','true');
 const accessibility=await new AxeBuilder({page}).include('[aria-label="3D room preview"]').withTags(['wcag2a','wcag2aa','wcag21aa']).analyze();expect(accessibility.violations).toEqual([]);
});

test('animated presets settle, vertical drag tilts, and reset restores full detail',async({page})=>{
 await page.emulateMedia({reducedMotion:'no-preference'});await page.goto('/configure');await page.getByRole('button',{name:'Show 3D room view',exact:true}).click();
 const view=page.getByRole('region',{name:'3D room preview'}),svg=view.locator('svg');
 const box=await svg.getAttribute('viewBox');await view.getByLabel('Camera preset').selectOption('left');
 await expect(view.getByText(/90° rotation, 15° elevation/)).toBeVisible();await expect(svg).toHaveAttribute('data-render-detail','studio');
 await expect(svg).toHaveAttribute('viewBox',box!);
 await view.getByLabel('Drag to rotate').check();const controls=view.getByRole('group',{name:'3D model controls'});await controls.scrollIntoViewIfNeeded();const bounds=await controls.boundingBox();
 await page.mouse.move(bounds!.x+bounds!.width/2,bounds!.y+bounds!.height/2);await page.mouse.down();await page.mouse.move(bounds!.x+bounds!.width/2,bounds!.y+bounds!.height/2-80,{steps:12});
 await expect(svg).toHaveAttribute('data-render-detail','draft');await page.mouse.up();
 await expect(view.getByText(/90° rotation, 35° elevation/)).toBeVisible();await expect(svg).toHaveAttribute('data-render-detail','studio');
 await view.getByRole('button',{name:'Reset 3D view'}).click();await expect(view.getByText(/-25° rotation, 33° elevation/)).toBeVisible();
 await expect(view.getByLabel('Drag to rotate')).not.toBeChecked();
});

test('camera bookmarks survive reload and recover from malformed device preferences',async({page})=>{
 await page.addInitScript(()=>{if(!sessionStorage.getItem('seeded-view')){localStorage.setItem('alveo-spatial-view-v1','{"version":99}');sessionStorage.setItem('seeded-view','yes');}});
 await page.goto('/configure');await page.getByRole('button',{name:'Show 3D room view',exact:true}).click();let view=page.getByRole('region',{name:'3D room preview'});
 await view.getByText('Saved camera view',{exact:true}).click();await expect(view.getByRole('button',{name:'Restore camera view',exact:true})).toBeDisabled();
 await view.getByLabel('Camera preset').selectOption('right');await view.getByLabel('Studio lighting').selectOption('gallery');await view.getByRole('button',{name:'Save camera view',exact:true}).click();
 await expect(view.getByRole('status')).toHaveText('Camera view saved on this device.');
 await page.reload();await page.getByRole('button',{name:'Show 3D room view',exact:true}).click();view=page.getByRole('region',{name:'3D room preview'});
 await view.getByText('Saved camera view',{exact:true}).click();await view.getByRole('button',{name:'Restore camera view',exact:true}).click();
 await expect(view.getByText(/Camera: -90° rotation, 15° elevation/)).toBeVisible();await expect(view.getByLabel('Studio lighting')).toHaveValue('gallery');
 await view.getByRole('button',{name:'Remove saved view',exact:true}).click();await expect(view.getByRole('button',{name:'Restore camera view',exact:true})).toBeDisabled();
});

test('empty visibility is recoverable and the presentation is a self contained drawing',async({page,browserName})=>{
 await page.goto('/configure');await page.getByRole('button',{name:'Show 3D room view',exact:true}).click();const view=page.getByRole('region',{name:'3D room preview'});
 await view.getByText('Visible storage walls',{exact:true}).click();
 const visibility=view.getByRole('checkbox',{name:/Show .* in 3D/});expect(await visibility.count()).toBeGreaterThan(0);
 for(const checkbox of await visibility.all())await checkbox.uncheck();
 await expect(view.getByText('Your view is empty')).toBeVisible();await view.getByRole('button',{name:'Show all storage'}).click();await expect(view.getByText('Your view is empty')).not.toBeVisible();
 const event=page.waitForEvent('download');await view.getByRole('button',{name:'Download presentation sheet'}).click();const download=await event;expect(download.suggestedFilename()).toBe('closet-presentation.html');await download.saveAs('test-results/closet-presentation.html');
 const {readFile}=await import('node:fs/promises');const html=await readFile((await download.path())!,'utf8');await page.setContent(html);
 await expect(page.getByRole('heading',{name:'Closet design study',exact:true})).toBeVisible();await expect(page.getByRole('img',{name:'3D closet spatial view',exact:true})).toBeVisible();
 await page.emulateMedia({media:'print'});if(browserName==='chromium')await page.pdf({path:'test-results/luxury-presentation.pdf',preferCSSPageSize:true});await page.screenshot({path:'test-results/luxury-presentation.png',fullPage:true});
});

test('luxury studio fits desktop and mobile with usable materials and keyboard controls',async({page})=>{
 for(const viewport of [{width:1440,height:1100},{width:390,height:844}]){
  await page.setViewportSize(viewport);await page.goto('/configure');
  await page.screenshot({path:`test-results/luxury-studio-${viewport.width}.png`,fullPage:true});
  await page.getByRole('button',{name:'Show 3D room view',exact:true}).click();const view=page.getByRole('region',{name:'3D room preview'});
  await expect.poll(()=>page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
  await view.getByRole('button',{name:'Rotate right',exact:true}).focus();await page.keyboard.press('Enter');await expect(view.getByText(/Camera: 20° rotation/)).toBeVisible();
  await view.evaluate(el=>window.scrollTo(0,el.getBoundingClientRect().top+window.scrollY-90));
  await page.screenshot({path:`test-results/luxury-spatial-${viewport.width}.png`,fullPage:false});
  await view.screenshot({path:`test-results/luxury-spatial-panel-${viewport.width}.png`});if(viewport.width===1440)await view.locator('.spatial-stage').screenshot({path:'test-results/luxury-model.png'});
 }
 await page.setViewportSize({width:1440,height:1000});await page.goto('/gallery');await expect(page.getByRole('group',{name:'Drawing view'})).toBeVisible();
 const ids=await page.locator('.gallery-art [id]').evaluateAll(nodes=>nodes.map(n=>n.id));expect(new Set(ids).size).toBe(ids.length);
 const colors=await page.locator('.gallery-art linearGradient:first-child stop:first-child').evaluateAll(nodes=>nodes.map(n=>n.getAttribute('stop-color')));expect(new Set(colors).size).toBeGreaterThan(2);
 await page.screenshot({path:'test-results/luxury-gallery.png',fullPage:true});
 await page.goto('/');await expect(page.getByRole('heading',{level:1})).toBeVisible();await page.screenshot({path:'test-results/luxury-home.png',fullPage:false});
});


test('reduced motion presets retain finished detail and fixed framing without intermediate orbit frames',async({page})=>{
 await page.emulateMedia({reducedMotion:'reduce'});await page.goto('/configure');await page.getByRole('button',{name:'Show 3D room view',exact:true}).click();
 const view=page.getByRole('region',{name:'3D room preview'}),svg=view.locator('svg');await expect(svg).toHaveAttribute('data-render-detail','studio');const bounds=await svg.getAttribute('viewBox');
 await svg.evaluate(node=>{const history:Array<string|null>=[];(window as typeof window&{motionDetails?:Array<string|null>}).motionDetails=history;const observer=new MutationObserver(records=>{for(const record of records)history.push(record.oldValue);});observer.observe(node,{attributes:true,attributeFilter:['data-render-detail'],attributeOldValue:true});});
 for(const [preset,angle,elevation] of [['left',90,15],['overhead',0,90],['perspective',-25,33]] as const){
  await view.getByLabel('Camera preset').selectOption(preset);await expect(view.getByText(new RegExp(`${angle}° rotation, ${elevation}° elevation`))).toBeVisible();await expect(svg).toHaveAttribute('data-render-detail','studio');await expect(svg).toHaveAttribute('viewBox',bounds!);
 }
 expect(await page.evaluate(()=>(window as typeof window&{motionDetails?:Array<string|null>}).motionDetails)).not.toContain('draft');
});
