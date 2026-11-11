import { test,expect,type Page } from '@playwright/test';
import { readFile,writeFile,unlink } from 'node:fs/promises';
import { join } from 'node:path';
import { FEEDBACK_QUEUE_KEY } from '../src/features/feedback/model';
import { STORAGE_KEY } from '../src/features/number-lab/records';
const files=new WeakMap<Page,Set<string>>();
test.beforeEach(async({page})=>{
 files.set(page,new Set());
 await page.route('**/api/dev/number-lab/history',r=>r.fulfill({json:{records:[],events:[],warnings:0}}));
 await page.route('**/api/dev/feedback',r=>r.request().postDataJSON()?.action==='list'?r.fulfill({json:{records:[]}}):r.continue());
 page.on('request',r=>{if(r.method()!=='POST')return;const url=new URL(r.url()).pathname;if(!['/api/dev/feedback','/api/dev/number-lab','/api/dev/number-lab/events'].includes(url))return;const d=r.postDataJSON();if(/^[a-f0-9-]{36}$/i.test(d?.id))files.get(page)!.add(join('.local',url.endsWith('/feedback')?'feedback':url.endsWith('/events')?'number-lab/events':'number-lab/responses',d.id+'.json'));});
 await page.setViewportSize({width:1440,height:1000});await page.goto('/dev/matematyka',{waitUntil:'domcontentloaded'});await expect(page.getByText('Po kolei. Dasz radę.')).toBeVisible();
});
test.afterEach(async({page})=>{await expect(page.locator('.nl-sync')).not.toContainText('Zapisuję',{timeout:10000}).catch(()=>{});for(const file of files.get(page)??[])await unlink(join(process.cwd(),file)).catch(()=>{});});
async function choose(page:Page,name:string){await page.getByRole('button',{name:/Leave feedback/}).click();await page.getByRole('button',{name:new RegExp(name)}).click();}
async function save(page:Page,comment:string){await page.getByLabel('Your comment',{exact:true}).fill(comment);await expect(page.getByRole('button',{name:'Save feedback',exact:true})).toBeEnabled({timeout:15000});await expect(page.getByText('View marked screenshot')).toBeVisible();await page.getByRole('button',{name:'Save feedback',exact:true}).click();await expect(page.getByText('Feedback saved on this laptop.')).toBeVisible();const download=page.waitForEvent('download');await page.getByRole('button',{name:'Export JSON'}).click();const file=await download;return JSON.parse(await readFile((await file.path())!,'utf8')).records[0];}
test('selects a button without activating it, saves screenshot and exports a reviewable record',async({page})=>{
 await choose(page,'Select an element');await page.getByRole('button',{name:'Zacznij powtórkę →'}).click();await expect(page.getByRole('dialog')).toBeVisible();await expect(page.locator('.nl-question')).toHaveCount(0);
 const record=await save(page,'The start button needs more breathing room.');expect(record.target).toMatchObject({kind:'element',anchor:{tag:'button',text:'Zacznij powtórkę →'}});expect(record.context.view).toBe('home');expect(record.screenshot).toMatch(/^data:image\/png;base64,/);
 expect(JSON.parse(await readFile(join(process.cwd(),'.local/feedback',record.id+'.json'),'utf8'))).toEqual(record);
 await writeFile('test-results/feedback-element-capture.png',Buffer.from(record.screenshot.split(',')[1],'base64'));
 await page.screenshot({path:'test-results/feedback-review.png'});
 await page.getByLabel('Close feedback').click();await expect(page.getByRole('button',{name:/Leave feedback/})).toBeVisible();
});
test('records the exact highlighted phrase and surrounding text',async({page})=>{
 await choose(page,'Select text');
 const rect=await page.getByRole('heading',{name:'Po kolei. Dasz radę.'}).evaluate(el=>{const text=el.firstChild!;const range=document.createRange();range.setStart(text,10);range.setEnd(text,text.textContent!.length);const b=range.getBoundingClientRect();return {x:b.x,y:b.y,width:b.width,height:b.height};});
 await page.mouse.move(rect.x+1,rect.y+rect.height/2);await page.mouse.down();await page.mouse.move(rect.x+rect.width,rect.y+rect.height/2,{steps:20});await page.mouse.up();
 await expect(page.getByLabel('Your comment',{exact:true})).toBeVisible();const record=await save(page,'Use a more neutral heading.');expect(record.target.kind).toBe('text');expect(record.target.quote).toContain('Dasz radę');expect(record.target.prefix).toContain('Po kolei.');expect(record.target.rects.length).toBeGreaterThan(0);
});
test('draws an area, pauses the question timer and keeps a failed save for retry',async({page})=>{
 await page.locator('.nl-topic-card').filter({has:page.getByRole('heading',{name:'NWD',exact:true})}).getByRole('button').click();
 await choose(page,'Select an area');const before=await page.evaluate(k=>JSON.parse(localStorage.getItem(k)!).session.activeMs,STORAGE_KEY);
 await page.mouse.move(410,260);await page.mouse.down();await page.mouse.move(950,500,{steps:10});await page.mouse.up();await page.getByLabel('Your comment',{exact:true}).fill('Too much space below the question.');
 await expect(page.getByRole('button',{name:'Save feedback',exact:true})).toBeEnabled({timeout:15000});expect(await page.evaluate(k=>JSON.parse(localStorage.getItem(k)!).session.activeMs,STORAGE_KEY)).toBe(before);
 await page.route('**/api/dev/feedback',r=>r.fulfill({status:503,body:'offline'}));await page.getByRole('button',{name:'Save feedback',exact:true}).click();await expect(page.locator('.pf-error')).toContainText('Not saved to disk');const queued=await page.evaluate(k=>JSON.parse(localStorage.getItem(k)!),FEEDBACK_QUEUE_KEY);expect(queued).toHaveLength(1);expect(queued[0].target.rect).toEqual({x:410,y:260,width:540,height:240});expect(queued[0].context.taskId).toBeTruthy();
 await page.reload();await page.unroute('**/api/dev/feedback');await page.route('**/api/dev/feedback',r=>r.request().postDataJSON()?.action==='list'?r.fulfill({json:{records:[]}}):r.continue());await page.getByRole('button',{name:/Leave feedback/}).click();await page.getByRole('button',{name:/View saved feedback/}).click();await page.getByRole('button',{name:'Retry 1 pending'}).click();await expect(page.getByText('All feedback saved on this laptop.')).toBeVisible();
 const saved=JSON.parse(await readFile(join(process.cwd(),'.local/feedback',queued[0].id+'.json'),'utf8'));expect(saved).toEqual(queued[0]);
 await page.getByLabel('Close feedback').click();const resumed=await page.evaluate(k=>JSON.parse(localStorage.getItem(k)!).session.activeMs,STORAGE_KEY);await expect.poll(async()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)!).session.activeMs,STORAGE_KEY)).toBeGreaterThan(resumed);
});
test('fits a phone screen, cancels picking, and traps keyboard focus in the editor',async({page})=>{
 await page.setViewportSize({width:390,height:844});await choose(page,'Select an element');await page.keyboard.press('Escape');await expect(page.getByRole('dialog')).toBeVisible();await page.getByLabel('Close feedback').click();await choose(page,'Select an area');await page.mouse.move(20,300);await page.mouse.down();await page.mouse.move(350,500,{steps:10});await page.mouse.up();await expect(page.getByLabel('Your comment',{exact:true})).toBeFocused();expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);await page.getByLabel('Your comment',{exact:true}).fill('Phone layout note.');await expect(page.getByRole('button',{name:'Save feedback',exact:true})).toBeEnabled({timeout:15000});await page.getByRole('button',{name:'Save feedback',exact:true}).focus();await page.keyboard.press('Tab');await expect(page.getByLabel('Close feedback')).toBeFocused();await page.screenshot({path:'test-results/feedback-mobile.png'});await page.keyboard.press('Escape');await expect(page.getByRole('dialog')).toHaveCount(0);
});

test('captures the visible scrolled area with matching coordinates',async({page})=>{
 await page.mouse.wheel(0,700);await expect.poll(()=>page.evaluate(()=>scrollY)).toBeGreaterThan(500);
 await choose(page,'Select an area');await page.mouse.move(420,220);await page.mouse.down();await page.mouse.move(1100,600,{steps:10});await page.mouse.up();const record=await save(page,'Review the spacing between topic cards.');expect(record.viewport.scrollY).toBeGreaterThan(500);expect(record.target.elements.length).toBeGreaterThan(0);
 const colors=await page.evaluate(async(data:string)=>{const image=new Image();image.src=data;await image.decode();const canvas=document.createElement('canvas');canvas.width=image.width;canvas.height=image.height;const ctx=canvas.getContext('2d')!;ctx.drawImage(image,0,0);const pixels=ctx.getImageData(0,0,image.width,image.height).data;const colors=new Set<string>();for(let i=0;i<pixels.length;i+=28)if(pixels[i+3]>0)colors.add(`${pixels[i]},${pixels[i+1]},${pixels[i+2]}`);return colors.size;},record.screenshot);expect(colors).toBeGreaterThan(30);
 await writeFile('test-results/feedback-scrolled-capture.png',Buffer.from(record.screenshot.split(',')[1],'base64'));
});
