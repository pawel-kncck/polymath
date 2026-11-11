// @vitest-environment node
import { mkdtemp,writeFile,mkdir,rm,readFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect,it,vi } from 'vitest';
import { saveEvent,loadHistory } from './history-store';
import { validateEvent } from './learning';
it('loads an empty history and preserves immutable events alongside legacy responses',async()=>{
 const root=await mkdtemp(join(tmpdir(),'number-history-'));
 const id='12345678-1234-4123-8123-123456789012';
 const e=validateEvent({schemaVersion:2,id,sessionId:id,taskId:'div4-001',type:'hint_opened',at:'2026-11-09T08:00:00Z',activeMs:1000})!;
 try{
 expect(await loadHistory(root)).toEqual({records:[],events:[],warnings:0});
 await saveEvent(e,root);await saveEvent({...e,activeMs:2000},root);
 expect(JSON.parse(await readFile(join(root,'events',id+'.json'),'utf8'))).toEqual(e);
 await mkdir(join(root,'responses'));
 const old={id,sessionId:id,prompt:'Historyczny tekst',answer:'2',expectedAnswer:'2',topic:'divisors',submittedAt:e.at,points:1};
 await writeFile(join(root,'responses',id+'.json'),JSON.stringify(old));
 await writeFile(join(root,'events','12345678-1234-4123-8123-123456789013.json'),'broken');
 expect(await loadHistory(root)).toEqual({records:[old],events:[e],warnings:1});
 }finally{await rm(root,{recursive:true,force:true});}
});
it('rejects nonlocal and malformed event/history requests',async()=>{
 const event=await import('@/app/api/dev/number-lab/events/route');
 const history=await import('@/app/api/dev/number-lab/history/route');
 const make=(body:string)=>new Request('http://localhost:3100/api/dev/number-lab/events',{method:'POST',headers:{origin:'http://localhost:3100','content-type':'application/json'},body});
 try{
 vi.stubEnv('NODE_ENV','production');expect((await event.POST(make('{}'))).status).toBe(404);expect((await history.POST(make('{}'))).status).toBe(404);
 vi.stubEnv('NODE_ENV','development');expect((await event.POST(make('{}'))).status).toBe(400);expect((await event.POST(make('x'.repeat(16001)))).status).toBe(413);
 }finally{vi.unstubAllEnvs();}
});
