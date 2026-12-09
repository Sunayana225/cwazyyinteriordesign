import {test,expect} from '@playwright/test';
test('rejected locks never write without serialization and retry merges another tab without duplicating pending edits',async({page,context})=>{
 await page.goto('/configure');await expect(page.getByText('Draft saved on this device',{exact:true})).toBeVisible();
 const other=await context.newPage();await other.goto('/configure');await expect(other.getByText('Draft saved on this device',{exact:true})).toBeVisible();
 await page.evaluate(()=>{const original=navigator.locks.request.bind(navigator.locks);Object.defineProperty(window,'restoreDesignLock',{value:()=>Object.defineProperty(navigator.locks,'request',{value:original,configurable:true})});Object.defineProperty(navigator.locks,'request',{value:()=>Promise.reject(new Error('lock unavailable')),configurable:true});});
 await page.getByRole('button',{name:'Save',exact:true}).click();
 const retry=page.getByRole('button',{name:'Retry pending saves (1)',exact:true});await expect(retry).toBeVisible();
 expect(await page.evaluate(()=>localStorage.getItem('alveo-saved-designs'))).toBeNull();
 await other.getByRole('button',{name:'Save',exact:true}).click();await expect(other.getByRole('button',{name:'Manage saved designs (1)',exact:true})).toBeVisible();
 await expect(page.getByRole('button',{name:'Manage saved designs (2)',exact:true})).toBeVisible();
 await retry.click();await expect(page.getByText(/Storage lock failed/)).toBeVisible();await expect(retry).toBeVisible();
 expect(await page.evaluate(()=>JSON.parse(localStorage.getItem('alveo-saved-designs')!).designs.length)).toBe(1);
 await page.evaluate(()=>Reflect.get(window,'restoreDesignLock')());await retry.click();await expect(retry).toHaveCount(0);
 const ids=await page.evaluate(()=>JSON.parse(localStorage.getItem('alveo-saved-designs')!).designs.map((d:{id:string})=>d.id));expect(ids).toHaveLength(2);expect(new Set(ids).size).toBe(2);
 await page.reload();await expect(page.getByRole('button',{name:'Manage saved designs (2)',exact:true})).toBeVisible();
});
