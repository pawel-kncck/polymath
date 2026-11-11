import { test,expect,type Page } from '@playwright/test';
import { TASKS } from '../src/features/number-lab/model';
import { answerChoices } from '../src/features/number-lab/learning';
import { STORAGE_KEY } from '../src/features/number-lab/records';
import { readFile,unlink } from 'node:fs/promises';
import { join } from 'node:path';
import { loadHistory } from '../src/features/number-lab/history-store';
const created=new WeakMap<Page,Set<string>>();
test.beforeEach(async({page})=>{
 // Never import the child's real history into a test browser. Cleanup is limited
 // to UUIDs observed in this isolated browser's outgoing writes, never read IDs.
 created.set(page,new Set());
 await page.route('**/api/dev/number-lab/history',route=>route.fulfill({json:{records:[],events:[],warnings:0}}));
 page.on('request',request=>{if(request.method()==='POST'&&/\/api\/dev\/number-lab(?:\/events)?$/.test(request.url())){const r=request.postDataJSON();if(/^[a-f0-9-]{36}$/i.test(r?.id))created.get(page)!.add((request.url().endsWith('/events')?'events/':'responses/')+r.id+'.json');}});
 await page.goto('/dev/matematyka');await expect(page.getByText('Po kolei. Dasz radę.')).toBeVisible();
});
test.afterEach(async({page})=>{
 await expect(page.locator('.nl-sync')).not.toContainText('Zapisuję zmiany…',{timeout:15000}).catch(()=>{});
 for(const file of created.get(page)??[])await unlink(join(process.cwd(),'.local/number-lab',file)).catch(()=>{});
});
async function topic(page:Page,name:string){await page.locator('.nl-topic-card').filter({has:page.getByRole('heading',{name,exact:true})}).getByRole('button').click();}
async function book(page:Page){return page.evaluate(key=>JSON.parse(localStorage.getItem(key)!),STORAGE_KEY);}
async function answer(page:Page,id:string){const t=TASKS.find(t=>t.id===id)!;if(t.kind==='choice')await page.getByRole('radio',{name:t.answer,exact:true}).check();else if(answerChoices(t).length){for(const n of t.answer.split(',').map(x=>x.trim()))await page.getByRole('checkbox',{name:n,exact:true}).check();}else await page.getByLabel('Twoja odpowiedź',{exact:true}).fill(t.answer);}
test('help events persist before an answer; draft, feedback, timing and export survive reload',async({page})=>{
 await topic(page,'Czynniki pierwsze');
 await expect(page.locator('#answer')).toHaveAttribute('placeholder','Wpisz iloczyn');
 await page.locator('#answer').fill('2 * 2 * 2');
 await page.getByRole('button',{name:'Podpowiedź',exact:true}).click();
 await expect.poll(async()=>{const b=await book(page);return b.eventsSynced.length===b.events.length;}).toBe(true);
 const e=(await book(page)).events.find((e:{type:string})=>e.type==='hint_opened');
 expect(JSON.parse(await readFile(join(process.cwd(),'.local/number-lab/events',e.id+'.json'),'utf8')).type).toBe('hint_opened');
 await page.getByRole('button',{name:'Pokaż przykład krok po kroku'}).click();
 await page.keyboard.press('Escape');await expect(page.getByRole('dialog')).toHaveCount(0);
 await page.getByText('Brudnopis',{exact:true}).click();await page.getByLabel('Moje obliczenia').fill('8 : 2 = 4');
 await page.reload();await expect(page.locator('#answer')).toHaveValue('2 * 2 * 2');
 await page.getByRole('button',{name:/Sprawdź odpowiedź/}).click();
 await expect(page.locator('.nl-feedback')).toContainText('Poprawna odpowiedź');
 await expect(page.locator('.nl-sync')).toContainText('Odpowiedzi zapisane na laptopie');
 const r=(await book(page)).records[0];expect(r).toMatchObject({points:1,hintUsed:true,confidence:null,position:1,sessionSize:8});expect(r.activeMs).toBeGreaterThan(0);
 expect(JSON.parse(await readFile(join(process.cwd(),'.local/number-lab/responses',r.id+'.json'),'utf8'))).toEqual(r);
 await page.reload();await expect(page.locator('.nl-feedback')).toContainText('Poprawna odpowiedź');
 await page.getByRole('button',{name:/Następne zadanie/}).click();await expect(page.locator('#answer')).toHaveValue('');
 const download=page.waitForEvent('download');await page.getByRole('button',{name:/Eksport do analizy/}).click();const file=await download;
 const exported=JSON.parse(await readFile((await file.path())!,'utf8'));expect(exported.records).toHaveLength(1);expect(exported.events.length).toBeGreaterThan(4);
});
test('diagnosis completes 13 topics automatically with chronological answers and no help',async({page})=>{
 await page.getByRole('button',{name:'Diagnoza · 13 zadań'}).click();
 await expect(page.getByRole('button',{name:/Przypomnij zasady/})).toBeDisabled();
 const ids=(await book(page)).session.ids;expect(ids).toHaveLength(13);
 for(const [index,id] of ids.entries()){
 if(index===0)await page.getByRole('button',{name:'Jeszcze nie wiem'}).click();
 else{await answer(page,id);await page.getByRole('button',{name:/Zapisz odpowiedź/}).click();}
 if(index<12){await expect(page.locator('.nl-feedback')).toContainText('Odpowiedź zapisana');await page.getByRole('button',{name:/Następne zadanie/}).click();}
 }
 await expect(page.getByRole('heading',{name:'Seria ukończona!'})).toBeVisible();
 await expect(page.locator('.nl-result-score')).toContainText('12 / 13');await expect(page.locator('.nl-review')).toHaveCount(13);
 expect((await book(page)).session).toBeNull();
 await page.reload();await expect(page.getByText('Po kolei. Dasz radę.')).toBeVisible();
 expect((await book(page)).records).toHaveLength(13);
});
test('selection chips avoid copying errors, mark completion and start the next topic directly',async({page})=>{
 await topic(page,'Podzielność przez 5');
 const ids=(await book(page)).session.ids;
 for(let i=0;i<ids.length;i++){await answer(page,ids[i]);await page.getByRole('button',{name:/Sprawdź odpowiedź/}).click();if(i<7)await page.getByRole('button',{name:/Następne zadanie/}).click();}
 await expect(page.locator('.nl-result-score')).toContainText('8 / 8');
 await page.getByRole('button',{name:'Wróć do planu'}).click();const card=page.locator('.nl-topic-card').filter({has:page.getByRole('heading',{name:'Podzielność przez 5',exact:true})});
 await expect(card.getByLabel('Ukończona seria')).toBeVisible();await expect(card).toContainText('8/8');
 await page.getByRole('button',{name:/Wyniki i odpowiedzi/}).click();await page.getByRole('button',{name:/Dalej:/}).click();await expect(page.locator('.nl-question')).toBeVisible();
});
test('pause excludes active time and failed saves retry without duplicates',async({page})=>{
 await page.route('**/api/dev/number-lab',route=>route.fulfill({status:503,body:'offline'}));
 await topic(page,'NWD');await page.getByRole('button',{name:'Przerwa',exact:true}).click();const before=(await book(page)).session.activeMs;
 await page.waitForTimeout(600);expect((await book(page)).session.activeMs).toBe(before);
 await page.getByRole('button',{name:/Wracam do zadania/}).click();await page.getByRole('button',{name:'Jeszcze nie wiem'}).click();
 await expect(page.getByRole('button',{name:'Ponów zapis'})).toBeVisible();await page.unroute('**/api/dev/number-lab');await page.getByRole('button',{name:'Ponów zapis'}).click();
 await expect(page.locator('.nl-sync')).toContainText('Odpowiedzi zapisane na laptopie');expect((await book(page)).records).toHaveLength(1);
});
test('task and next buttons remain on screen on desktop and phone; help traps focus',async({page})=>{
 await topic(page,'Dzielniki');
 for(const width of [1440,390]){
 await page.setViewportSize({width,height:844});expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 const button=page.getByRole('button',{name:/Sprawdź odpowiedź/});const box=await button.boundingBox();expect(box!.y+box!.height).toBeLessThanOrEqual(844);
 await page.screenshot({path:`test-results/number-lab-v2-${width}.png`,fullPage:true});
 }
 await page.getByRole('button',{name:'Jeszcze nie wiem'}).click();const next=await page.getByRole('button',{name:/Następne zadanie/}).boundingBox();expect(next!.y+next!.height).toBeLessThanOrEqual(844);
 await page.getByRole('button',{name:'Podpowiedź',exact:true}).click();const back=page.getByRole('button',{name:/Wróć do zadania/});await expect(back).toBeFocused();await page.keyboard.press('Shift+Tab');await expect(page.getByRole('button',{name:'Pokaż przykład krok po kroku'})).toBeFocused();await page.keyboard.press('Tab');await expect(back).toBeFocused();await page.keyboard.press('Escape');await expect(page.getByRole('dialog')).toHaveCount(0);
});

test('restores the preserved learner history from the real local endpoint without creating responses',async({page})=>{
 const baseline=await loadHistory();
 await page.unroute('**/api/dev/number-lab/history');await page.reload();
 await expect(page.getByText('Po kolei. Dasz radę.')).toBeVisible();
 await expect(page.locator('.nl-warning')).toHaveCount(0);
 const b=await book(page);expect(b.records.map((r:{id:string})=>r.id)).toEqual(expect.arrayContaining(baseline.records.filter(r=>r.schemaVersion===1).map(r=>r.id)));expect(b.session).toBeNull();
 await page.setViewportSize({width:1440,height:900});await page.screenshot({path:'test-results/number-lab-v2-plan.png',fullPage:true});
});

test('v3 validates input and finishes early without inventing skipped answers',async({page})=>{
 await topic(page,'NWW');
 await page.getByLabel('Twoja odpowiedź',{exact:true}).fill('r');
 await page.getByRole('button',{name:/Sprawdź odpowiedź/}).click();
 await expect(page.locator('.nl-warning')).toContainText('Wpisz jedną liczbę');
 expect((await book(page)).records).toHaveLength(0);
 await page.getByLabel('Twoja odpowiedź',{exact:true}).fill('24');
 await page.getByRole('button',{name:/Sprawdź odpowiedź/}).click();
 await page.getByRole('button',{name:'Na dziś koniec'}).click();
 await expect(page.getByRole('heading',{name:'Na dziś wystarczy.'})).toBeVisible();
 await expect(page.getByText(/Rozwiązane: 1/)).toContainText('bez próby: 7');
 await expect(page.locator('.nl-sync')).toContainText('Odpowiedzi zapisane');
 const b=await book(page);expect(b.records).toHaveLength(1);expect(b.session).toBeNull();
 const event=b.events.find((e:{type:string})=>e.type==='session_ended');
 expect(JSON.parse(await readFile(join(process.cwd(),'.local/number-lab/events',event.id+'.json'),'utf8')).session.endedAt).toBeTruthy();
 await page.reload();await page.getByRole('button',{name:/Wyniki i odpowiedzi/}).click();
 await expect(page.getByRole('heading',{name:'Na dziś wystarczy.'})).toBeVisible();
});
test('v3 interrupts repeated mistakes with a worked example and logs help',async({page})=>{
 await topic(page,'NWW');
 for(let i=0;i<2;i++){
  await page.getByLabel('Twoja odpowiedź',{exact:true}).fill('1');
  await page.getByRole('button',{name:/Sprawdź odpowiedź/}).click();
  await page.getByRole('button',{name:/Następne zadanie/}).click();
 }
 await expect(page.getByRole('dialog')).toContainText('18 : 6 = 3 i 18 : 9 = 2');
 expect((await book(page)).session.hintUsed).toBe(true);
 expect((await book(page)).events.some((e:{type:string})=>e.type==='rules_opened')).toBe(true);
 await page.getByRole('button',{name:'Wróć do zadania →'}).click();
 await page.getByRole('button',{name:'Na dziś koniec'}).click();
 expect((await book(page)).records).toHaveLength(2);
});
