// @vitest-environment node
import { mkdtemp,readFile,rm,readdir } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect,it,vi } from 'vitest';
import { isLocalRequest,saveLocalRecord } from './local-store';
import { validateRecord } from './records';
import { TASKS } from './model';
it('limits disk writes to same-origin local development JSON requests',()=>{
 const request=(url:string,origin=url)=>new Request(url+'/api/dev/number-lab',{method:'POST',headers:{origin,'content-type':'application/json'}});
 expect(isLocalRequest(request('http://127.0.0.1:3100'),'development')).toBe(true);
 expect(isLocalRequest(request('http://127.0.0.1:3100'),'production')).toBe(false);
 expect(isLocalRequest(request('http://127.0.0.1:3100','https://evil.example'),'development')).toBe(false);
 expect(isLocalRequest(request('https://example.com'),'development')).toBe(false);
 expect(isLocalRequest(new Request('http://localhost/api'),'development')).toBe(false);
});
it('stores immutable, idempotent JSON responses',async()=>{
 const root=await mkdtemp(join(tmpdir(),'number-lab-test-'));
 const task=TASKS[0];
 const record=validateRecord({schemaVersion:1,contentVersion:'2026-11-08',id:'12345678-1234-4123-8123-123456789012',sessionId:'12345678-1234-4123-8123-123456789013',taskId:task.id,mode:'check',answer:task.answer,working:'',confidence:'sure',hintUsed:false,skipped:false,startedAt:'2026-11-08T20:00:00Z',submittedAt:'2026-11-08T20:00:01Z',activeMs:500,elapsedMs:1000})!;
 try {
  await saveLocalRecord(record,root);await saveLocalRecord({...record,answer:'changed'},root);
  expect(await readdir(root)).toHaveLength(1);
  expect(JSON.parse(await readFile(join(root,record.id+'.json'),'utf8'))).toEqual(record);
  await expect(saveLocalRecord(record,join(root,record.id+'.json'))).rejects.toThrow();
 }finally {await rm(root,{recursive:true,force:true});}
});
it('route validates and saves only permitted records',async()=>{
 const {POST}=await import('@/app/api/dev/number-lab/route');
 const make=(body:string)=>new Request('http://localhost:3100/api/dev/number-lab',{method:'POST',headers:{origin:'http://localhost:3100','content-type':'application/json'},body});
 vi.stubEnv('NODE_ENV','production');expect((await POST(make('{}'))).status).toBe(404);
 vi.stubEnv('NODE_ENV','development');expect((await POST(make('{}'))).status).toBe(400);
 expect((await POST(make('x'.repeat(16001)))).status).toBe(413);
 expect((await POST(make('invalid'))).status).toBe(500);
 vi.unstubAllEnvs();
});
