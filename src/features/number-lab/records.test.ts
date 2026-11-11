import { describe, expect, it } from 'vitest';
import { validateRecord, topicStats, type ResponseRecord } from './records';
import { TASKS } from './model';
const task=TASKS[0];
export const sample:ResponseRecord={schemaVersion:1,contentVersion:'2026-11-08',id:'12345678-1234-4123-8123-123456789012',sessionId:'12345678-1234-4123-8123-123456789013',taskId:task.id,topic:task.topic,mode:'practice',prompt:task.prompt,expectedAnswer:task.answer,answer:task.answer,working:'7 × 0',confidence:'sure',hintUsed:false,skipped:false,startedAt:'2026-11-08T20:00:00.000Z',submittedAt:'2026-11-08T20:00:10.000Z',activeMs:8000,elapsedMs:10000,correct:true,points:1,maxPoints:1,errorTag:null};
describe('local answer records',()=>{
 it('recomputes scores and snapshots instead of trusting clients',()=>{
   expect(validateRecord({...sample,points:999,prompt:'tampered',topic:'gcd'})).toEqual(sample);
   expect(validateRecord({...sample,answer:'Nie'})).toMatchObject({points:0,correct:false});
   expect(validateRecord({...sample,skipped:true})).toMatchObject({points:0,correct:false,errorTag:'skipped'});
 });
 it('rejects invalid identities, payloads and times',()=>{
   for(const invalid of [null,{}, {...sample,id:'../../oops'}, {...sample,taskId:'missing'}, {...sample,activeMs:-1}, {...sample,activeMs:20000}, {...sample,mode:'fake'}, {...sample,working:'x'.repeat(4001)}, {...sample,submittedAt:'yesterday'}, {...sample,confidence:null}, {...sample,hintUsed:1}]) expect(validateRecord(invalid)).toBeNull();
 });
 it('reports unaided accuracy separately and never invents unobserved mastery',()=>{
   expect(topicStats([],task.topic)).toEqual({count:0,correct:0,unaidedCorrect:0,unaidedCount:0,meanActiveSeconds:null});
   expect(topicStats([sample,{...sample,hintUsed:true},{...sample,correct:false}],task.topic)).toEqual({count:3,correct:2,unaidedCorrect:1,unaidedCount:2,meanActiveSeconds:8});
 });
});
it('accepts v2 without confidence and validates series position and selection metadata',()=>{
 const v2={...sample,schemaVersion:2,contentVersion:'2026-11-09',confidence:null,position:1,sessionSize:8,inputMode:'selection'};
 expect(validateRecord(v2)).toMatchObject({schemaVersion:2,confidence:null,position:1,sessionSize:8,inputMode:'selection',points:1});
 for(const patch of [{position:0},{position:9},{sessionSize:99},{inputMode:'fake'},{contentVersion:'2026-11-08'}])expect(validateRecord({...v2,...patch})).toBeNull();
});
it('accepts v3 while retaining historical versions',()=>{
 const v3={...sample,schemaVersion:2,contentVersion:'2026-11-11',confidence:null,position:1,sessionSize:8,inputMode:'selection'};
 expect(validateRecord(v3)?.contentVersion).toBe('2026-11-11');
 expect(validateRecord({...v3,contentVersion:'unknown'})).toBeNull();
});
