import { chromium } from '@playwright/test';
import { mkdirSync } from 'node:fs';

const base = process.env.BASE || 'http://localhost:3000';
const pages = [['/', 'home'], ['/configure', 'configure'], ['/gallery', 'gallery'], ['/about', 'about']];
const viewports = [['desktop', { width: 1440, height: 900 }], ['laptop', { width: 1280, height: 720 }], ['mobile', { width: 390, height: 844 }]];

mkdirSync('_shots', { recursive: true });

const browser = await chromium.launch();
for (const [vpName, viewport] of viewports) {
  const ctx = await browser.newContext({ viewport, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  for (const [path, name] of pages) {
    await page.goto(base + path, { waitUntil: 'networkidle', timeout: 60000 });
    // Freeze entrance animations and force any not-yet-revealed blocks visible,
    // so full-page captures show the real composition rather than blank sections.
    await page.addStyleTag({ content: '*{animation:none!important;transition:none!important} [style*="opacity:0"],[style*="opacity: 0"]{opacity:1!important;transform:none!important}' });
    await page.waitForTimeout(400);
    await page.screenshot({ path: `_shots/${vpName}-${name}-full.png`, fullPage: true });
    await page.screenshot({ path: `_shots/${vpName}-${name}-fold.png` });
    console.log('shot', vpName, name);
  }
  await ctx.close();
}
await browser.close();
