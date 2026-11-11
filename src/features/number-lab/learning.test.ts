import { expect,it } from 'vitest';
import { TASKS } from './model';
import { answerChoices, answerFeedback, deriveSessions, displayPrompt, mergeNotebook, orderedResponses, practiceTasks, topicPriority, topicProgress, validateEvent } from './learning';
import type { ResponseRecord } from './records';
const row=(taskId:string,i:number,sessionId='old'):ResponseRecord=>{const t=TASKS.find(t=>t.id===taskId)!;return {schemaVersion:1,contentVersion:'2026-11-08',id:String(i),sessionId,taskId,topic:t.topic,mode:'practice',prompt:t.prompt,expectedAnswer:t.answer,answer:t.answer,working:'',confidence:'unsure',hintUsed:false,skipped:false,startedAt:`2026-11-08T19:00:${String(i).padStart(2,'0')}Z`,submittedAt:`2026-11-08T19:01:${String(i).padStart(2,'0')}Z`,activeMs:1000,elapsedMs:60000,correct:true,points:1,maxPoints:1,errorTag:null};};
it('keeps eight-question series separate from one earlier mixed response',()=>{
 const rows=[row('multiples-001',0,'mixed'),...Array.from({length:8},(_,i)=>row(`multiples-${String(i+2).padStart(3,'0')}`,i+1))];
 const sessions=deriveSessions(rows);const p=topicProgress('multiples',rows,sessions);
 expect(p).toMatchObject({count:9,score:8,answered:8,completed:true});expect(p.latest?.size).toBe(8);
 expect(orderedResponses([...rows].reverse(),'old')[0].id).toBe('1');
 expect(topicProgress('gcd',rows,sessions).level).toBe('Jeszcze przed nami');
});
it('merges disk/browser idempotently and retires a completed legacy session',()=>{
 const rows=Array.from({length:8},(_,i)=>row('div2-'+String(i+1).padStart(3,'0'),i));
 const book=mergeNotebook({records:rows,synced:[],session:{id:'old',ids:rows.map(r=>r.taskId),index:7,mode:'practice',startedAt:rows[0].startedAt}},rows);
 expect(book.records).toHaveLength(8);expect(book.session).toBeNull();expect(book.sessions[0].completedAt).toBeTruthy();
 expect(mergeNotebook(null).records).toEqual([]);expect(()=>mergeNotebook({records:2})).toThrow();
});
it('returns to mistakes then selects new transfer tasks and diagnoses all topics',()=>{
 const rows=[{...row('div4-001',1),correct:false,points:0}];
 expect(topicPriority(rows)[0]).toBe('div4');
 expect(practiceTasks('all','practice',rows)).toHaveLength(8);
 expect(practiceTasks('div4','practice',rows)[0].id).toBe('div4-001');
 expect(new Set(practiceTasks('all','check',rows).map(t=>t.topic)).size).toBe(13);
});
it('pinpoints omitted and extra values and mismatched prime products',()=>{
 const t=TASKS.find(t=>t.id==='divisors-016')!;
 expect(answerFeedback(t,'1,2,9,3,18')).toMatchObject({missing:[6],extra:[],matched:[1,2,3,9,18]});
 expect(answerFeedback(t,'1,2,7')).toMatchObject({extra:[7]});
 expect(answerFeedback(t,'1,,2').title).toBe('Sprawdź zapis odpowiedzi');
 const f=TASKS.find(t=>t.id==='factors-002')!;
 expect(answerFeedback(f,'2x2x2').detail).toContain('daje 8');
 expect(answerFeedback(f,'2x2x3').correct).toBe(true);
 expect(answerFeedback(f,'4x3').detail).toContain('liczbą pierwszą');
 expect(displayPrompt(t)).not.toContain('dodatnie');
 expect(answerChoices(TASKS.find(t=>t.id==='div5-002')!)).toContain('105');
 expect(answerChoices(f)).toEqual([]);
});
it('validates bounded event snapshots and rejects invalid paths and sessions',()=>{
 const event={schemaVersion:2,id:'12345678-1234-4123-8123-123456789012',sessionId:'12345678-1234-4123-8123-123456789013',taskId:'div4-001',type:'hint_opened',at:'2026-11-09T08:00:00Z',activeMs:1000};
 expect(validateEvent(event)).toEqual(event);
 for(const patch of [{id:'../../file'},{type:'fake'},{at:'invalid'},{activeMs:-1},{taskId:'unknown'},{session:{id:event.sessionId,ids:[]}}]) expect(validateEvent({...event,...patch})).toBeNull();
 expect(validateEvent(null)).toBeNull();
});

it('limits repeated mistakes to two before new transfer questions',()=>{
 const rows=['factors-001','factors-002','factors-003'].map((id,i)=>({...row(id,i),points:0,correct:false}));
 const tasks=practiceTasks('factors','practice',rows);
 expect(tasks.slice(0,2).map(t=>t.id)).toEqual(['factors-001','factors-002']);
 expect(rows.some(r=>r.taskId===tasks[2].id)).toBe(false);
});

import { inputError, needsGuidance, attemptSummary } from './learning';
it('does not turn skips or malformed entries into a mathematical weakness',()=>{
 const skipped={...row('lcm-001',0),skipped:true,correct:false,points:0,errorTag:'skipped'};
 const invalid={...row('lcm-004',1),correct:false,points:0,errorTag:'lcm:format'};
 expect(topicPriority([skipped,invalid])).toEqual(topicPriority([]));
 expect(needsGuidance('lcm',[skipped,invalid])).toBe(false);
 expect(practiceTasks('lcm','practice',[skipped,invalid])).toEqual(practiceTasks('lcm','practice',[]));
});
it('requests instruction after two mathematical errors but not after recovery',()=>{
 const errors=[row('lcm-001',0),row('lcm-004',1)].map(r=>({...r,correct:false,points:0}));
 expect(needsGuidance('lcm',errors)).toBe(true);
 expect(needsGuidance('lcm',[...errors,row('lcm-007',2)])).toBe(false);
 expect(needsGuidance('gcd',errors)).toBe(false);
});
it('blocks nonnumeric input but still assesses mathematical factor mistakes',()=>{
 const number=TASKS.find(t=>t.id==='lcm-001')!;
 expect(inputError(number,'r')).toBeTruthy();expect(inputError(number,'24')).toBeNull();
 expect(inputError(TASKS.find(t=>t.id==='factors-001')!,'4x2')).toBeNull();
});
it('separates first exposure, repeats, skipped and invalid answers',()=>{
 const first=row('lcm-001',0),repeat=row('lcm-001',1);
 const skipped={...row('lcm-004',2),skipped:true};
 const invalid={...row('lcm-007',3),errorTag:'lcm:format'};
 expect(attemptSummary([repeat,skipped,invalid],[first,repeat,skipped,invalid])).toEqual({assessed:1,correct:1,skipped:1,invalid:1,fresh:0,freshCorrect:0,repeated:1});
 expect(topicProgress('lcm',Array.from({length:8},(_,i)=>row('lcm-001',i)),[]).level).not.toBe('Dobrze na nowych zadaniach');
});
it('restores an early-ended session from disk without fabricating answers',()=>{
 const id='12345678-1234-4123-8123-123456789013';
 const session={id,topic:'lcm' as const,mode:'practice' as const,ids:['lcm-001'],size:1,startedAt:'2026-11-11T18:00:00Z',completedAt:null,endedAt:'2026-11-11T18:01:00Z'};
 const e=validateEvent({schemaVersion:2,id:'12345678-1234-4123-8123-123456789012',sessionId:id,taskId:'lcm-001',type:'session_ended',at:session.endedAt,activeMs:0,session})!;
 expect(e.session?.endedAt).toBe(session.endedAt);
 const book=mergeNotebook({session:{...session,index:0}},[],[e]);
 expect(book.session).toBeNull();expect(book.records).toEqual([]);expect(book.sessions[0].completedAt).toBeNull();expect(book.sessions[0].endedAt).toBe(session.endedAt);
 expect(validateEvent({...e,session:{...session,endedAt:'bad'}})).toBeNull();
});
it('explains why a proposed common value fails and separates factor syntax from maths',()=>{
 expect(answerFeedback(TASKS.find(t=>t.id==='lcm-013')!,'60').detail).toContain('nie dzieli się bez reszty przez 18');
 expect(answerFeedback(TASKS.find(t=>t.id==='gcd-013')!,'9').detail).toContain('30 nie dzieli się bez reszty przez 9');
 expect(answerFeedback(TASKS.find(t=>t.id==='lcm-001')!,'0').detail).toContain('większej od zera');
 const factor=TASKS.find(t=>t.id==='factors-001')!;
 expect(inputError(factor,'r')).toBeTruthy();expect(inputError(factor,'4 × 2')).toBeNull();
 const errors=[0,1].map(i=>({...row('factors-001',i),answer:'4x2',correct:false,errorTag:'factors:format'}));
 expect(needsGuidance('factors',errors)).toBe(true);
});
