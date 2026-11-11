'use client';
import { useEffect, useRef, useState } from 'react';
import { TOPICS, TASKS, gradeAnswer, type TopicId, type Task } from './model';
import { STORAGE_KEY, type ResponseRecord } from './records';
import { LESSONS } from './lessons';
import { inputError, needsGuidance, attemptSummary, EMPTY_BOOK, mergeNotebook, deriveSessions, orderedResponses, topicProgress, topicPriority, practiceTasks, displayPrompt, answerChoices, answerFeedback, type Notebook, type Session, type LearningEvent } from './learning';
import './number-lab.css';
import { FeedbackWidget } from '@/features/feedback/FeedbackWidget';

function eventFor(type:LearningEvent['type'],s:Session,includeSession=false):LearningEvent {
  return {schemaVersion:2,id:crypto.randomUUID(),sessionId:s.id,taskId:s.ids[s.index]??null,type,at:new Date().toISOString(),activeMs:Math.round(s.activeMs),...(includeSession?{session:{id:s.id,topic:s.topic,mode:s.mode,ids:s.ids,size:s.size,startedAt:s.startedAt,completedAt:s.completedAt,...(s.endedAt?{endedAt:s.endedAt}:{})}}:{})};
}
function Lesson({topic}:{topic:TopicId}) {
  const lesson=LESSONS[topic];
  return <article className="nl-lesson"><h2>{lesson.title}</h2><p className="nl-rule">{lesson.rule}</p><h3>Przykład krok po kroku</h3><ol>{lesson.steps.map(step=><li key={step}>{step}</li>)}</ol><div className="nl-example">{lesson.example}</div><p className="nl-pitfall">{lesson.pitfall}</p></article>;
}
function Feedback({task,row}:{task:Task;row:ResponseRecord}) {
  const f=answerFeedback(task,row.answer);
  return <div className={`nl-feedback ${row.correct?'correct':'incorrect'}`} role="status">
    <h2>{row.skipped?'Pominięte — zobacz rozwiązanie':f.title} <span>{row.points}/1</span></h2>
    {!row.correct&&task.kind==='set'&&(f.missing.length>0||f.extra.length>0)&&<div className="nl-diff">
      {f.missing.length>0&&<p><strong>Brakuje:</strong> {f.missing.map(n=><b className="nl-missing" key={n}>{n}</b>)}</p>}
      {f.extra.length>0&&<p><strong>Nie pasuje:</strong> {f.extra.map(n=><b className="nl-extra" key={n}>{n}</b>)}</p>}
      {f.matched.length>0&&<p className="nl-matched">Dobrze wybrane: {f.matched.join(', ')}</p>}
    </div>}
    {f.detail&&<p>{f.detail}</p>}
    {!row.correct&&<p className="nl-correct-answer">Poprawna odpowiedź: <strong>{task.answer}</strong></p>}
    {!row.correct&&task.kind==='factors'&&<details><summary>Jak dojść do wyniku?</summary><p>{task.explanation}</p></details>}
  </div>;
}
export function NumberLab() {
  const [book,setBook]=useState<Notebook>(EMPTY_BOOK);
  const bookRef=useRef(book);bookRef.current=book;
  const [ready,setReady]=useState(false);
  const [feedbackActive,setFeedbackActive]=useState(false);
  const [view,setView]=useState<'home'|'work'|'results'|'rules'>('home');
  const [selectedSession,setSelectedSession]=useState('');
  const [lessonTopic,setLessonTopic]=useState<TopicId>('div4');
  const [help,setHelp]=useState<'hint'|'rules'|null>(null);
  const [validation,setValidation]=useState('');
  const [saveError,setSaveError]=useState('');
  const [diskError,setDiskError]=useState(false);
  const [retry,setRetry]=useState(0);
  const lastTick=useRef(0);
  const inputRef=useRef<HTMLInputElement>(null);
  const headingRef=useRef<HTMLHeadingElement>(null);
  const alive=useRef(true);
  const helpRef=useRef<HTMLElement>(null);
  useEffect(()=>{if(help)helpRef.current?.querySelector<HTMLButtonElement>('button')?.focus();},[help]);

  useEffect(()=>{
    alive.current=true;
    (async()=>{
      let cached:unknown=null;
      try {cached=JSON.parse(localStorage.getItem(STORAGE_KEY)||'null');}catch {setSaveError('Nie udało się odczytać pamięci przeglądarki. Sprawdzam kopię na dysku.');}
      let records:ResponseRecord[]=[],events:LearningEvent[]=[];
      try {
        const response=await fetch('/api/dev/number-lab/history',{method:'POST',headers:{'Content-Type':'application/json'},body:'{}'});
        if(!response.ok)throw new Error('history');
        const history=await response.json();records=history.records;events=history.events;
        if(history.warnings)setSaveError('Część plików historii jest nieczytelna. Zachowano je na dysku do sprawdzenia.');
      }catch {setSaveError('Historia z dysku jest chwilowo niedostępna. Dostępne są wyniki tej przeglądarki.');}
      if(!alive.current)return;
      try {
        const loaded=mergeNotebook(cached,records,events);
        setBook(loaded);setSelectedSession(loaded.sessions.at(-1)?.id??'');
        if(loaded.session)setView('work');
      }catch {setBook(mergeNotebook(null,records,events));setSaveError('Odtworzono historię z plików. Nie udało się wznowić szkicu odpowiedzi.');}
      lastTick.current=performance.now();setReady(true);
    })();
    return ()=>{alive.current=false;};
  },[]);
  useEffect(()=>{
    if(!ready)return;
    try {localStorage.setItem(STORAGE_KEY,JSON.stringify(book));}catch {setSaveError('Brak miejsca w pamięci przeglądarki. Pobierz eksport i sprawdź stan zapisu na dysku.');}
  },[book,ready]);
  useEffect(()=>{
    if(!ready)return;
    const flush=()=>{try{localStorage.setItem(STORAGE_KEY,JSON.stringify(bookRef.current));}catch{/* the visible save warning is handled by the persistence effect */}};
    window.addEventListener('pagehide',flush);return ()=>window.removeEventListener('pagehide',flush);
  },[ready]);
  const s=book.session;
  const task=s?TASKS.find(t=>t.id===s.ids[s.index]):undefined;
  const response=s&&task?book.records.find(r=>r.sessionId===s.id&&r.taskId===task.id):undefined;
  const sessionRows=s?orderedResponses(book.records,s.id):[];
  const sessions=deriveSessions(book.records,book.sessions);
  const pendingRecords=book.records.filter(r=>!book.synced.includes(r.id));
  const pendingEvents=book.events.filter(e=>!book.eventsSynced.includes(e.id));
  const pendingKey=[...pendingRecords.map(r=>r.id),...pendingEvents.map(e=>e.id)].join(',');
  useEffect(()=>{
    if(!ready||!pendingKey)return;
    let cancelled=false;
    (async()=>{
      const current=bookRef.current;
      const queue=[...current.records.filter(r=>!current.synced.includes(r.id)).map(data=>({data,event:false})),...current.events.filter(e=>!current.eventsSynced.includes(e.id)).map(data=>({data,event:true}))];
      for(const item of queue) {
        try {
          const result=await fetch('/api/dev/number-lab'+(item.event?'/events':''),{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(item.data)});
          if(!result.ok)throw new Error('save');if(cancelled)return;
          setBook(b=>item.event?{...b,eventsSynced:[...new Set([...b.eventsSynced,item.data.id])]}:{...b,synced:[...new Set([...b.synced,item.data.id])]});setDiskError(false);
        }catch {if(!cancelled)setDiskError(true);return;}
      }
    })();return ()=>{cancelled=true;};
  },[pendingKey,ready,retry]);
  useEffect(()=>{
    if(!ready)return;
    lastTick.current=performance.now();
    const timer=setInterval(()=>{
      const now=performance.now(),delta=Math.max(0,Math.min(now-lastTick.current,2000));lastTick.current=now;
      if(document.hidden||view!=='work'||help||feedbackActive)return;
      setBook(b=>{const current=b.session;if(!current||current.paused||current.completedAt||b.records.some(r=>r.sessionId===current.id&&r.taskId===current.ids[current.index]))return b;return {...b,session:{...current,activeMs:current.activeMs+delta}};});
    },250);
    const visibility=()=>{
      lastTick.current=performance.now();const current=bookRef.current.session;
      if(current&&!current.completedAt){const e=eventFor(document.hidden?'visibility_hidden':'visibility_visible',current);setBook(b=>({...b,events:[...b.events,e]}));}
    };
    document.addEventListener('visibilitychange',visibility);
    return ()=>{clearInterval(timer);document.removeEventListener('visibilitychange',visibility);};
  },[ready,view,help,feedbackActive]);
  useEffect(()=>{
    if(view==='work'&&!help){headingRef.current?.focus({preventScroll:true});inputRef.current?.focus({preventScroll:true});}
  },[s?.index,s?.id,view,help]);
  function update(changes:Partial<Session>) {setValidation('');setBook(b=>b.session?{...b,session:{...b.session,...changes}}:b);}
  function start(mode:'practice'|'check',topic:TopicId|'all'='all') {
    if(s&&!s.completedAt)finish(false);
    setValidation('');
    const chosen=practiceTasks(topic,mode,book.records);
    const now=new Date().toISOString();
    const nextSession:Session={id:crypto.randomUUID(),topic,mode,ids:chosen.map(t=>t.id),size:chosen.length,startedAt:now,completedAt:null,index:0,taskStartedAt:now,activeMs:0,answer:'',working:'',hintUsed:false,paused:false};
    const guided=mode==='practice'&&needsGuidance(chosen[0].topic,book.records);
    if(guided)nextSession.hintUsed=true;
    const startEvent=eventFor('session_started',nextSession,true),shown=eventFor('task_shown',nextSession);
    setBook(b=>({...b,session:nextSession,sessions:[...deriveSessions(b.records,b.sessions),nextSession],events:[...b.events,startEvent,shown,...(guided?[eventFor('rules_opened',nextSession)]:[])]}));
    setSelectedSession(nextSession.id);setLessonTopic(chosen[0].topic);setHelp(guided?'rules':null);lastTick.current=performance.now();setView('work');window.scrollTo({top:0});
  }
  function openHelp(kind:'hint'|'rules') {
    if(!s||!task||s.mode==='check')return;
    const e=eventFor(kind==='hint'?'hint_opened':'rules_opened',s);
    setBook(b=>({...b,session:b.session?{...b.session,hintUsed:response?b.session.hintUsed:true}:null,events:[...b.events,e]}));
    setLessonTopic(task.topic);setHelp(kind);
  }
  function closeHelp() {
    if(s){const e=eventFor(help==='hint'?'hint_closed':'rules_closed',s);setBook(b=>({...b,events:[...b.events,e]}));}
    setHelp(null);lastTick.current=performance.now();
  }
  function pause() {
    if(!s)return;const e=eventFor(s.paused?'resumed':'paused',s);
    setBook(b=>({...b,session:b.session?{...b.session,paused:!b.session.paused}:null,events:[...b.events,e]}));lastTick.current=performance.now();
  }
  function finish(showResults=true) {
    if(!s)return;
    const ended={...s,endedAt:new Date().toISOString()};
    const event=eventFor('session_ended',ended,true);
    setBook(b=>({...b,session:null,sessions:b.sessions.map(x=>x.id===s.id?ended:x),events:[...b.events,event]}));
    setSelectedSession(s.id);setHelp(null);setValidation('');if(showResults)setView('results');
  }
  function submit(skipped=false) {
    if(!s||!task||response||s.paused)return;
    const error=skipped?null:inputError(task,s.answer);
    if(error){setValidation(error);inputRef.current?.focus();return;}
    const now=new Date();const grade=gradeAnswer(task,skipped?'':s.answer);
    const elapsedMs=Math.max(0,now.getTime()-Date.parse(s.taskStartedAt));
    const activeMs=Math.min(elapsedMs,Math.round(s.activeMs+(document.hidden?0:Math.max(0,Math.min(performance.now()-lastTick.current,2000)))));
    const row:ResponseRecord={schemaVersion:2,contentVersion:'2026-11-11',id:crypto.randomUUID(),sessionId:s.id,taskId:task.id,topic:task.topic,mode:s.mode,prompt:displayPrompt(task),expectedAnswer:task.answer,answer:s.answer,working:s.working,confidence:null,hintUsed:s.hintUsed,skipped,startedAt:s.taskStartedAt,submittedAt:now.toISOString(),activeMs,elapsedMs,correct:!skipped&&grade.correct,points:skipped?0:grade.points,maxPoints:grade.maxPoints,errorTag:skipped?'skipped':grade.errorTag,position:s.index+1,sessionSize:s.size,inputMode:task.kind==='choice'||answerChoices(task).length?'selection':'text'};
    const completed=s.index===s.ids.length-1;
    const updated={...s,activeMs,completedAt:completed?now.toISOString():null};
    const events=[eventFor('answer_submitted',updated),...(completed?[eventFor('session_completed',updated,true)]:[])];
    setBook(b=>b.records.some(r=>r.sessionId===s.id&&r.taskId===task.id)?b:{...b,session:completed?null:updated,records:[...b.records,row],sessions:b.sessions.map(x=>x.id===s.id?updated:x),events:[...b.events,...events]});
    if(completed){setSelectedSession(s.id);setView('results');window.scrollTo({top:0});}
  }
  function next() {
    if(!s||!response)return;
    const nextSession={...s,index:s.index+1,taskStartedAt:new Date().toISOString(),activeMs:0,answer:'',working:'',hintUsed:false,paused:false};
    const nextTask=TASKS.find(t=>t.id===nextSession.ids[nextSession.index])!;
    const guided=s.mode==='practice'&&needsGuidance(nextTask.topic,book.records);
    if(guided)nextSession.hintUsed=true;
    const event=eventFor('task_shown',nextSession);
    setBook(b=>({...b,session:nextSession,events:[...b.events,event,...(guided?[eventFor('rules_opened',nextSession)]:[])]}));setLessonTopic(nextTask.topic);setHelp(guided?'rules':null);setValidation('');lastTick.current=performance.now();window.scrollTo({top:0});
  }
  function download() {
    const blob=new Blob([JSON.stringify({schemaVersion:2,exportedAt:new Date().toISOString(),records:book.records,events:book.events,sessions,activeSession:book.session,notes:'No timing penalty. hintUsed tracks in-app help only; spoken help is unknown. Legacy confidence defaults are not observed self-assessments.'},null,2)],{type:'application/json'});
    const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=`matematyka-v3-${new Date().toISOString().slice(0,10)}.json`;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
  }
  function selectNumber(value:string) {
    if(!s)return;const values=s.answer?s.answer.split(', '):[];
    update({answer:(values.includes(value)?values.filter(v=>v!==value):[...values,value]).sort((a,b)=>Number(a)-Number(b)).join(', ')});
  }
  const selected=sessions.find(x=>x.id===selectedSession)??sessions.at(-1);
  const rows=selected?orderedResponses(book.records,selected.id):[];
  const summary=attemptSummary(rows,book.records);
  const nextTopic=topicPriority(book.records).find(t=>t!==selected?.topic)??'div4';
  const priority=topicPriority(book.records);
  const checking=!!s&&s.mode==='check'&&!s.completedAt;
  const choices=task?answerChoices(task):[];
  if(!ready)return <main className="number-lab">Otwieram zeszyt i zapisane wyniki…</main>;
  return <main className={`number-lab nl-v2 ${view==='work'?'nl-working-view':''}`}>
    <header className="nl-top"><a href="/dev/matematyka" className="nl-brand"><span className="nl-mark">p.</span> polymath <span className="nl-slash">/</span> pracownia liczb <small>03</small></a><span className="nl-local"><i/> zapis lokalny</span></header>
    <div className="nl-layout"><aside className="nl-sidebar"><div className="nl-label">TWÓJ ZESZYT / KLASA 5</div><h2>Matematyka</h2>
      <nav aria-label="Zeszyt">
        <button className={view==='home'?'selected':''} onClick={()=>{setView('home');setHelp(null);}}>01 <span>Plan ćwiczeń</span></button>
        <button className={view==='rules'?'selected':''} disabled={checking} onClick={()=>{if(view==='work'&&s)openHelp('rules');else{setLessonTopic(priority[0]);setView('rules');}}}>02 <span>Przypomnij zasady</span></button>
        <button className={view==='results'?'selected':''} disabled={checking} onClick={()=>{setSelectedSession(sessions.at(-1)?.id??'');setView('results');}}>03 <span>Wyniki i odpowiedzi</span></button>
      </nav>
      <div className="nl-side-note"><p>Możesz liczyć na kartce.<br/>Nie ma limitu czasu.</p><div className="nl-doodle">krok po kroku</div></div>
      <div className="nl-sync" role="status">{pendingRecords.length+pendingEvents.length?'Zapisuję zmiany…':book.records.length?'✓ Odpowiedzi zapisane na laptopie':'Gotowe do pracy'}{diskError&&<button onClick={()=>setRetry(x=>x+1)}>Ponów zapis</button>}</div><button className="nl-export" onClick={download}>↓ Eksport do analizy</button>
    </aside><section className="nl-paper">
      {saveError&&<div role="alert" className="nl-warning">{saveError}</div>}
      {view==='home'&&<>
        <div className="nl-kicker">PLAN ĆWICZEŃ · WERSJA 3</div><h1>Po kolei. Dasz radę.</h1>
        {s&&!s.completedAt&&<div className="nl-resume"><strong>W toku: {s.topic==='all'?'trening mieszany':TOPICS.find(t=>t.id===s.topic)?.title}</strong><span>{sessionRows.length}/{s.size} odpowiedzi</span><button onClick={()=>setView('work')}>Kontynuuj →</button></div>}
        <div className="nl-recommendation"><div><span className="nl-label">NA DOBRY POCZĄTEK</span><h2>Krótka powtórka</h2><p>{priority.slice(0,2).map(id=>TOPICS.find(t=>t.id===id)?.title).join(' + ')}<br/><small>8 zadań dobranych do ostatnich odpowiedzi</small></p></div><button className="nl-primary" onClick={()=>start('practice')}>Zacznij powtórkę →</button></div>
        <div className="nl-section-title"><h2>Wybierz temat</h2><button className="nl-text-button" onClick={()=>start('check')}>Diagnoza · 13 zadań</button></div>
        <div className="nl-topics">{TOPICS.map((t,i)=>{const p=topicProgress(t.id,book.records,sessions);return <article key={t.id} className={`nl-topic-card ${p.completed?'is-complete':''}`}>
          <div className="nl-card-head"><span className="nl-topic-number">{String(i+1).padStart(2,'0')}</span><h3>{t.title}</h3>{p.completed&&<span className="nl-complete" aria-label="Ukończona seria">✓</span>}</div>
          <p className="nl-topic-state">{p.level}</p>
          {p.latest?<p className="nl-series-score">{p.completed?'Ostatnia seria':p.latest.endedAt?'Zakończona wcześniej':'Seria w toku'}: <strong>{p.score}/{p.latest.size}</strong>{!p.completed&&` · ${p.answered} odpowiedzi`}</p>:<p className="nl-series-score">{p.count?`Próby w treningu mieszanym: ${p.count}`:'8 zadań w serii'}</p>}
          <button className="nl-card-start" onClick={()=>{if(s?.topic===t.id){setView('work');setHelp(null);}else start('practice',t.id);}}>{s?.topic===t.id?'Kontynuuj':p.completed?'Ćwicz ponownie':'Ćwicz'} <span>→</span></button>
        </article>;})}</div>
      </>}
      {view==='rules'&&<><div className="nl-kicker">POD RĘKĄ</div><h1>Zasada i przykład.</h1><label className="nl-select-label" htmlFor="lesson-topic">Temat</label><select id="lesson-topic" value={lessonTopic} onChange={e=>setLessonTopic(e.target.value as TopicId)}>{TOPICS.map(t=><option key={t.id} value={t.id}>{t.title}</option>)}</select><Lesson topic={lessonTopic}/><div className="nl-actionbar"><button className="nl-primary" onClick={()=>start('practice',lessonTopic)}>Przećwicz ten temat →</button><button className="nl-secondary" onClick={()=>setView('home')}>Plan ćwiczeń</button></div></>}
      {view==='work'&&task&&s&&<>
        <div className="nl-task-top"><span className="nl-kicker">{TOPICS.find(t=>t.id===task.topic)?.title} · {s.mode==='check'?'DIAGNOZA':'ĆWICZENIA'}</span><button className="nl-text-button" onClick={()=>finish()}>Na dziś koniec</button><button className="nl-text-button" onClick={pause}>{s.paused?'Wznów':'Przerwa'}</button></div>
        <div className="nl-progress"><span style={{width:`${sessionRows.length/s.size*100}%`}}/></div><p className="nl-label">ZADANIE {s.index+1} Z {s.size}<span className="nl-point">1 PUNKT</span></p>
        {s.paused?<div className="nl-pause"><h1>Chwila oddechu.</h1><button className="nl-primary" onClick={pause}>Wracam do zadania →</button></div>:<>
          <h1 tabIndex={-1} ref={headingRef} className="nl-question">{choices.length?displayPrompt(task).split(': ')[0]+'.':displayPrompt(task)}</h1>
          {!response?<form id="answer-form" onSubmit={e=>{e.preventDefault();if(s.answer.trim())submit();}}>
            {task.kind==='choice'?<fieldset className="nl-options"><legend>Twoja odpowiedź</legend>{task.options?.map(option=><label key={option} className={s.answer===option?'chosen':''}><input type="radio" name="answer" checked={s.answer===option} onChange={()=>update({answer:option})}/>{option}</label>)}</fieldset>:choices.length?<fieldset className="nl-number-choices"><legend>Zaznacz wszystkie pasujące liczby</legend>{choices.map(n=><label key={n} className={s.answer.split(', ').includes(n)?'chosen':''}><input type="checkbox" checked={s.answer.split(', ').includes(n)} onChange={()=>selectNumber(n)}/>{n}</label>)}</fieldset>:<><label className="nl-select-label" htmlFor="answer">Twoja odpowiedź</label><input ref={inputRef} id="answer" className="nl-answer" autoComplete="off" value={s.answer} maxLength={500} onChange={e=>update({answer:e.target.value})} placeholder={task.kind==='factors'?'Wpisz iloczyn':task.kind==='set'?'Wpisz liczby po przecinku':'Wpisz liczbę'}/>{task.kind==='factors'&&<div className="nl-input-tools"><button type="button" onClick={()=>{update({answer:s.answer+' × '});inputRef.current?.focus();}}>Wstaw ×</button><span>Możesz też użyć litery x.</span></div>}</>}
            {validation&&<p role="alert" className="nl-warning">{validation}</p>}
            <details className="nl-working"><summary>Brudnopis</summary><textarea aria-label="Moje obliczenia" maxLength={4000} value={s.working} onChange={e=>update({working:e.target.value})} placeholder="Tu możesz zapisać obliczenia."/></details>
          </form>:s.mode==='practice'?<><p className="nl-submitted">Twoja odpowiedź: <strong>{response.skipped?'Pominięte':response.answer}</strong>{response.hintUsed&&<small> · z pomocą w aplikacji</small>}</p><Feedback task={task} row={response}/></>:<div className="nl-feedback correct" role="status"><h2>Odpowiedź zapisana</h2><p>Rozwiązania zobaczysz po ostatnim zadaniu.</p></div>}
          <div className="nl-actionbar">
            {response?<button className="nl-primary" onClick={next}>Następne zadanie →</button>:<button form="answer-form" type="submit" className="nl-primary" disabled={!s.answer.trim()}>{s.mode==='check'?'Zapisz odpowiedź':'Sprawdź odpowiedź'} →</button>}
            {!response&&<button className="nl-text-button" onClick={()=>submit(true)}>Jeszcze nie wiem</button>}
            {s.mode==='practice'&&<button className="nl-secondary" onClick={()=>openHelp('hint')}>Podpowiedź</button>}
          </div>
        </>}
      </>}
      {view==='results'&&<>
        <div className="nl-kicker">WYNIKI · KAŻDA SERIA OSOBNO</div><h1>{selected?.completedAt?'Seria ukończona!':selected?.endedAt?'Na dziś wystarczy.':'Twoje odpowiedzi.'}</h1>
        {!sessions.length?<p>Najpierw rozwiąż kilka zadań. Tutaj pojawią się wyniki.</p>:<>
          <label className="nl-select-label" htmlFor="session">Seria</label><select id="session" value={selected?.id??''} onChange={e=>setSelectedSession(e.target.value)}>{[...sessions].reverse().map(x=><option key={x.id} value={x.id}>{x.topic==='all'?'Trening mieszany':TOPICS.find(t=>t.id===x.topic)?.title} · {new Date(x.startedAt).toLocaleString('pl-PL',{timeZone:'Europe/Warsaw',day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'})}{x.completedAt?' · ukończona':x.endedAt?' · zakończona wcześniej':' · w toku'}</option>)}</select>
          {selected&&<><div className="nl-result-score"><strong>{rows.reduce((n,r)=>n+r.points,0)}<small> / {selected.size}</small></strong><div>punktów w tej serii<p>{rows.length}/{selected.size} odpowiedzi · {rows.filter(r=>r.hintUsed).length} z pomocą w aplikacji</p></div>{selected.completedAt&&<span className="nl-complete">✓</span>}</div>
          <div className="nl-actions nl-results-actions"><button className="nl-primary" onClick={()=>start('practice',nextTopic)}>Dalej: {TOPICS.find(t=>t.id===nextTopic)?.title} →</button><button className="nl-secondary" onClick={()=>setView('home')}>Wróć do planu</button><button className="nl-text-button" onClick={()=>start('practice',selected.topic)}>Kolejna seria tego tematu</button></div>
          <p>Rozwiązane: {summary.assessed} · pominięte: {summary.skipped} · bez próby: {selected.size-rows.length}{summary.invalid>0&&` · błędny zapis: ${summary.invalid}`}</p><p>Nowe zadania: {summary.freshCorrect}/{summary.fresh} poprawnych · powtórzone: {summary.repeated}. Ukończenie serii nie oznacza opanowania tematu.</p><h2 className="nl-review-title">Odpowiedzi po kolei</h2>{rows.map((r,i)=><details key={r.id} className="nl-review" open={i===rows.length-1&&!r.correct}><summary><span className={r.correct?'nl-ok':'nl-miss'}>{r.correct?'✓':'✕'}</span><span>{i+1}. {r.prompt}</span><small>{r.points}/{r.maxPoints}</small></summary><p>Twoja odpowiedź: <strong>{r.skipped?'Pominięte':r.answer}</strong></p><p hidden={!r.correct&&!!TASKS.find(t=>t.id===r.taskId)}>Poprawna odpowiedź: <strong>{r.expectedAnswer}</strong></p>{!r.correct&&TASKS.find(t=>t.id===r.taskId)&&<Feedback task={TASKS.find(t=>t.id===r.taskId)!} row={r}/>}<small>{Math.round(r.activeMs/1000)} s aktywnie · {r.hintUsed?'z pomocą w aplikacji':'bez otwierania pomocy'}</small>{r.working&&<p>Obliczenia: {r.working}</p>}</details>)}</>}
        </>}
      </>}
      <footer className="nl-footer"><span>POLYMATH / MATEMATYKA 03</span><span>Najpierw zrozumieć. Potem zapamiętać.</span></footer>
    </section></div>
    {help&&task&&<div className="nl-help-overlay"><section ref={helpRef} className="nl-help-panel" onKeyDown={e=>{
      if(e.key==='Escape'){e.preventDefault();closeHelp();}
      if(e.key==='Tab'){
        const buttons=Array.from(helpRef.current?.querySelectorAll<HTMLButtonElement>('button')??[]);
        const first=buttons[0],last=buttons.at(-1);
        if(e.shiftKey&&document.activeElement===first){e.preventDefault();last?.focus();}
        else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first?.focus();}
      }
    }} role="dialog" aria-modal="true" aria-label="Pomoc do zadania"><header><strong>{help==='hint'?'Podpowiedź':'Zasada i przykład'}</strong><button autoFocus className="nl-secondary" onClick={closeHelp}>Wróć do zadania →</button></header>{help==='hint'?<><p className="nl-hint-text">{task.hint}</p><button className="nl-text-button" onClick={()=>openHelp('rules')}>Pokaż przykład krok po kroku</button></>:<Lesson topic={lessonTopic}/>}</section></div>}
    <FeedbackWidget context={{view:help?'help:'+help:view,taskId:task?.id??null,sessionId:s?.id??null,topic:task?.topic??null,prompt:task?displayPrompt(task):null,contentVersion:'2026-11-11'}} onActiveChange={setFeedbackActive}/>
  </main>;
}
