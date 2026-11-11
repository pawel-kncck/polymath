import { TASKS, TOPICS, factorSyntax, parseFactors, parseSet, gradeAnswer, type Task, type TopicId } from './model';
import type { ResponseRecord } from './records';

export type SessionInfo = { id:string; topic:TopicId|'all'; mode:'practice'|'check'; ids:string[]; size:number; startedAt:string; completedAt:string|null; endedAt?:string; inferred?:boolean };
export type LearningEvent = { schemaVersion:2; id:string; sessionId:string; taskId:string|null; type:'session_started'|'task_shown'|'hint_opened'|'hint_closed'|'rules_opened'|'rules_closed'|'answer_submitted'|'session_completed'|'session_ended'|'paused'|'resumed'|'visibility_hidden'|'visibility_visible'; at:string; activeMs:number; session?:SessionInfo };
export type Session = SessionInfo & { index:number; taskStartedAt:string; activeMs:number; answer:string; working:string; hintUsed:boolean; paused:boolean };
export type Notebook = { records:ResponseRecord[]; synced:string[]; events:LearningEvent[]; eventsSynced:string[]; sessions:SessionInfo[]; session:Session|null };
export const EMPTY_BOOK:Notebook={records:[],synced:[],events:[],eventsSynced:[],sessions:[],session:null};
export const PRIORITY:TopicId[]=['div4','factors','multiples','divisors','gcd','lcm','primes','div3','div9','div5','div2','div10','div100'];

export function orderedResponses(records:ResponseRecord[],sessionId:string) {
  return records.filter(r=>r.sessionId===sessionId).sort((a,b)=>a.submittedAt.localeCompare(b.submittedAt));
}
export function deriveSessions(records:ResponseRecord[],known:SessionInfo[]=[]):SessionInfo[] {
  const result=new Map(known.map(s=>[s.id,{...s}]));
  for(const id of new Set(records.map(r=>r.sessionId))) {
    const rows=orderedResponses(records,id);
    const existing=result.get(id);
    if(existing) {
      if(rows.length>=existing.size) existing.completedAt=rows.at(-1)!.submittedAt;
    } else {
      // V1 sessions always had eight practice questions or thirteen check questions.
      const size=rows[0].sessionSize ?? (rows[0].mode==='practice'?8:13);
      const topics=new Set(rows.map(r=>r.topic));
      result.set(id,{id,topic:topics.size===1?rows[0].topic:'all',mode:rows[0].mode,ids:rows.map(r=>r.taskId),size,startedAt:rows[0].startedAt,completedAt:rows.length>=size?rows.at(-1)!.submittedAt:null,inferred:true});
    }
  }
  return [...result.values()].sort((a,b)=>a.startedAt.localeCompare(b.startedAt));
}
export function mergeNotebook(raw:unknown, diskRecords:ResponseRecord[]=[],diskEvents:LearningEvent[]=[]):Notebook {
  const b=(raw && typeof raw==='object'?raw:{}) as Partial<Notebook>;
  if(b.records!==undefined&&!Array.isArray(b.records)) throw new Error('Invalid notebook');
  const records=[...new Map([...(b.records??[]),...diskRecords].map(r=>[r.id,r])).values()].sort((a,b)=>a.submittedAt.localeCompare(b.submittedAt));
  const events=[...new Map([...(b.events??[]),...diskEvents].map(e=>[e.id,e])).values()].sort((a,b)=>a.at.localeCompare(b.at));
  const known=[...(b.sessions??[]),...events.flatMap(e=>e.session?[e.session]:[])];
  let current=b.session??null;
  if(current) {
    current={...current,size:current.size??current.ids.length,topic:current.topic??'all',taskStartedAt:current.taskStartedAt??current.startedAt,completedAt:current.completedAt??null};
    if(events.some(e=>e.sessionId===current?.id&&e.type==='session_ended') || !current.ids?.every(id=>TASKS.some(t=>t.id===id)) || orderedResponses(records,current.id).length>=current.size) current=null;
    else {delete (current as Session & {confidence?:string}).confidence; known.push(current);}
  }
  return {records,events,sessions:deriveSessions(records,known),session:current,synced:[...new Set([...(b.synced??[]),...diskRecords.map(r=>r.id)])],eventsSynced:[...new Set([...(b.eventsSynced??[]),...diskEvents.map(e=>e.id)])]};
}
export function topicProgress(topic:TopicId,records:ResponseRecord[],sessions:SessionInfo[]) {
  const rows=records.filter(r=>r.topic===topic);
  const series=sessions.filter(s=>s.topic===topic);
  const latest=series.at(-1);
  const latestRows=latest?orderedResponses(records,latest.id):[];
  const recent=rows.filter(isAssessed).slice(-8);
  const first=new Map<string,ResponseRecord>();
  for(const r of rows)if(isAssessed(r)&&!first.has(r.taskId))first.set(r.taskId,r);
  const unaided=[...first.values()].slice(-8).filter(r=>r.correct&&!r.hintUsed);
  const level=rows.length===0?'Jeszcze przed nami':recent.length<4?'Za mało prób':unaided.length>=7?'Dobrze na nowych zadaniach':unaided.length>=4?'Utrwalamy':'Warto powtórzyć';
  return {count:rows.length,level,latest,score:latestRows.reduce((s,r)=>s+r.points,0),answered:latestRows.length,completed:!!latest?.completedAt};
}
export function topicPriority(records:ResponseRecord[]):TopicId[] {
  return [...PRIORITY].sort((a,b)=>{
    const need=(id:TopicId)=>{const rows=records.filter(r=>r.topic===id&&isAssessed(r)).slice(-8);return rows.length===0?1:((rows.filter(r=>!r.correct||r.hintUsed).length/rows.length)*3+(rows.length<3?.7:0));};
    return need(b)-need(a)||PRIORITY.indexOf(a)-PRIORITY.indexOf(b);
  });
}
export function practiceTasks(topic:TopicId|'all',mode:'practice'|'check',records:ResponseRecord[]):Task[] {
  const forTopic=(id:TopicId)=>{
    const latest=new Map(records.filter(isAssessed).map(r=>[r.taskId,r]));
    const sorted=TASKS.filter(t=>t.topic===id).sort((a,b)=>{
      const rank=(t:Task)=>{const prev=latest.get(t.id);return !prev?1:!prev.correct||prev.hintUsed?0:3;};
      return rank(a)-rank(b)||a.difficulty-b.difficulty||a.id.localeCompare(b.id);
    });
    // At most two exact repeats of previous mistakes, then fresh transfer questions.
    const repeats=sorted.filter(t=>{const r=latest.get(t.id);return r&&(!r.correct||r.hintUsed);}).slice(0,2);
    const unseen=sorted.filter(t=>!latest.has(t.id));
    const remaining=sorted.filter(t=>!repeats.includes(t)&&latest.has(t.id));
    return [...repeats,...unseen,...remaining];
  };
  if(topic!=='all') return forTopic(topic).slice(0,mode==='check'?13:8);
  if(mode==='check') return PRIORITY.map(id=>forTopic(id)[0]);
  const priority=topicPriority(records);
  // A short mixed series goes deeper into the two most useful areas.
  const counts=[3,3,1,1];
  return priority.slice(0,4).flatMap((id,i)=>forTopic(id).slice(0,counts[i]));
}
export function displayPrompt(task:Task):string {
  return task.prompt.replace('wszystkie dodatnie dzielniki','wszystkie dzielniki').replace('cztery najmniejsze dodatnie wielokrotności','cztery najmniejsze wielokrotności większe od zera');
}
export function answerChoices(task:Task):string[] {
  if(task.kind!=='set' || !task.prompt.startsWith('Wybierz wszystkie liczby')) return [];
  return task.prompt.split(': ')[1]?.replace(/\.$/,'').split(', ')??[];
}
export function answerFeedback(task:Task,raw:string):{correct:boolean;title:string;detail:string;missing:number[];extra:number[];matched:number[]} {
  const grade=gradeAnswer(task,raw);
  const result={correct:grade.correct,title:grade.correct?'Poprawna odpowiedź':'Odpowiedź niepoprawna',detail:'',missing:[] as number[],extra:[] as number[],matched:[] as number[]};
  if(grade.correct) return {...result,detail:task.kind==='factors'?`Iloczyn daje ${task.prompt.match(/\d+/)?.[0]}. Wszystkie czynniki są pierwsze.`:'Tak jest.'};
  if(task.kind==='set') {
    const actual=parseSet(raw),expected=parseSet(task.answer)!;
    if(!actual)return {...result,title:'Sprawdź zapis odpowiedzi',detail:'Oddziel liczby przecinkami. Nie wpisuj tej samej liczby dwa razy.'};
    return {...result,missing:expected.filter(n=>!actual.includes(n)),extra:actual.filter(n=>!expected.includes(n)),matched:actual.filter(n=>expected.includes(n))};
  }
  if(task.kind==='factors') {
    const factors=parseFactors(raw);
    if(factors) return {...result,detail:`Twój iloczyn daje ${factors.reduce((a,b)=>a*b,1)}, a szukamy ${task.prompt.match(/\d+/)?.[0]}. Pomnóż czynniki, żeby sprawdzić wynik.`};
    return {...result,detail:'Każdy czynnik musi być liczbą pierwszą. Rozbij dalej liczby złożone i nie dopisuj 1.'};
  }
  const pair=task.prompt.match(/^Oblicz NW[WD]\((\d+), (\d+)\)/);
  if(pair&&/^\d+$/.test(raw.trim())) {
    const a=Number(pair[1]),b=Number(pair[2]),n=Number(raw);
    if(task.topic==='lcm')return {...result,detail:n===0?'Szukamy wspólnej wielokrotności większej od zera.':`${n} ${n%a===0?'dzieli':'nie dzieli'} się bez reszty przez ${a}; ${n} ${n%b===0?'dzieli':'nie dzieli'} się bez reszty przez ${b}. Wynik musi pasować do OBU liczb i być najmniejszy z dodatnich.`};
    if(task.topic==='gcd')return {...result,detail:n===0?'Nie dzielimy przez zero.':`${a} ${a%n===0?'dzieli':'nie dzieli'} się bez reszty przez ${n}; ${b} ${b%n===0?'dzieli':'nie dzieli'} się bez reszty przez ${n}. Szukamy największego wspólnego dzielnika.`};
  }
  return {...result,detail:task.explanation};
}
export function validateEvent(value:unknown):LearningEvent|null {
  if(!value||typeof value!=='object')return null;
  const e=value as LearningEvent;
  const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
  if(e.schemaVersion!==2||!uuid.test(e.id)||!uuid.test(e.sessionId)||!['session_started','task_shown','hint_opened','hint_closed','rules_opened','rules_closed','answer_submitted','session_completed','session_ended','paused','resumed','visibility_hidden','visibility_visible'].includes(e.type)||!Number.isFinite(Date.parse(e.at))||!Number.isFinite(e.activeMs)||e.activeMs<0||!(e.taskId===null||TASKS.some(t=>t.id===e.taskId)))return null;
  if(e.session) {
    const s=e.session;
    if(s.endedAt!==undefined&&!Number.isFinite(Date.parse(s.endedAt)))return null;
    if(s.id!==e.sessionId||!['practice','check'].includes(s.mode)||!(s.topic==='all'||TOPICS.some(t=>t.id===s.topic))||!Array.isArray(s.ids)||s.ids.length!==s.size||s.size<1||s.size>13||new Set(s.ids).size!==s.size||!s.ids.every(id=>TASKS.some(t=>t.id===id))||!Number.isFinite(Date.parse(s.startedAt))||!(s.completedAt===null||Number.isFinite(Date.parse(s.completedAt))))return null;
  }
  return {schemaVersion:2,id:e.id,sessionId:e.sessionId,taskId:e.taskId,type:e.type,at:e.at,activeMs:Math.round(e.activeMs),...(e.session?{session:{id:e.session.id,topic:e.session.topic,mode:e.session.mode,ids:e.session.ids,size:e.session.size,startedAt:e.session.startedAt,completedAt:e.session.completedAt,...(e.session.endedAt?{endedAt:e.session.endedAt}:{})}}:{})};
}

/** Skips and malformed legacy entries are not mathematical attempts. */
export function isAssessed(row:ResponseRecord):boolean {
  return !row.skipped&&(!row.errorTag?.endsWith(':format')||(row.topic==='factors'&&factorSyntax(row.answer)));
}
export function needsGuidance(topic:TopicId,records:ResponseRecord[]):boolean {
  const recent=records.filter(r=>r.topic===topic&&isAssessed(r)).slice(-2);
  return recent.length===2&&recent.every(r=>!r.correct);
}
export function inputError(task:Task,answer:string):string|null {
  if(task.kind==='number'&&(!/^\d+$/.test(answer.trim())||!Number.isSafeInteger(Number(answer))))return 'Wpisz jedną liczbę, bez liter i znaków.';
  if(task.kind==='set'&&!parseSet(answer))return 'Wpisz liczby po przecinku, bez powtórzeń.';
  if(task.kind==='factors'&&!factorSyntax(answer))return 'Zapisz iloczyn liczb. Użyj znaku × lub litery x.';
  // Composite factors are a mathematical mistake, not a typing error.
  return null;
}
export function attemptSummary(rows:ResponseRecord[],history:ResponseRecord[]) {
  const first=new Map<string,string>();
  for(const r of [...history].sort((a,b)=>a.submittedAt.localeCompare(b.submittedAt)))if(isAssessed(r)&&!first.has(r.taskId))first.set(r.taskId,r.id);
  const assessed=rows.filter(isAssessed);
  const fresh=assessed.filter(r=>first.get(r.taskId)===r.id);
  return {assessed:assessed.length,correct:assessed.filter(r=>r.correct).length,skipped:rows.filter(r=>r.skipped).length,invalid:rows.filter(r=>!r.skipped&&!isAssessed(r)).length,fresh:fresh.length,freshCorrect:fresh.filter(r=>r.correct).length,repeated:assessed.length-fresh.length};
}
