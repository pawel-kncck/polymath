'use client';
import { useEffect,useRef,useState } from 'react';
import { createPortal } from 'react-dom';
import { anchorFor,areaTarget,box,dragBox,FEEDBACK_QUEUE_KEY,mergeFeedback,textTarget,validateFeedback,type Box,type FeedbackContext,type FeedbackRecord,type Target } from './model';
import { captureFeedback } from './capture';
import './feedback.css';
type Step='closed'|'choose'|'element'|'text'|'area'|'compose'|'list';
const isTool=(target:EventTarget|null)=>target instanceof Element&&!!target.closest('[data-feedback-root]');
export function FeedbackWidget({context,onActiveChange}:{context:FeedbackContext;onActiveChange:(active:boolean)=>void}){
 const [mounted,setMounted]=useState(false),[step,setStep]=useState<Step>('closed');
 const [highlight,setHighlight]=useState<Box|null>(null),[draft,setDraft]=useState<FeedbackRecord|null>(null),[comment,setComment]=useState('');
 const [capturing,setCapturing]=useState(false),[saving,setSaving]=useState(false),[message,setMessage]=useState(''),[error,setError]=useState('');
 const [records,setRecords]=useState<FeedbackRecord[]>([]),[pending,setPending]=useState<FeedbackRecord[]>([]);
 const dialog=useRef<HTMLDivElement>(null),launcher=useRef<HTMLButtonElement>(null),areaStart=useRef<{x:number;y:number}|null>(null),captureId=useRef('');
 const contextRef=useRef(context);contextRef.current=context;
 const pendingRef=useRef(pending);pendingRef.current=pending;
 const pickRef=useRef<(target:Target)=>void>(()=>{});
 useEffect(()=>{setMounted(true);try{const raw=JSON.parse(localStorage.getItem(FEEDBACK_QUEUE_KEY)||'[]');const queue=Array.isArray(raw)?raw.map(validateFeedback).filter((r):r is FeedbackRecord=>!!r):[];setPending(queue);setRecords(queue);}catch{setError('Could not restore the local feedback queue.');}},[]);
 useEffect(()=>{onActiveChange(step!=='closed');return ()=>onActiveChange(false);},[step,onActiveChange]);
 useEffect(()=>{if(['choose','compose','list'].includes(step))dialog.current?.querySelector<HTMLElement>(step==='compose'?'textarea':'button')?.focus();else if(step==='closed')launcher.current?.focus();},[step]);
 function close(){if(saving)return;if(capturing)setDraft(d=>d?{...d,captureError:'Screenshot capture was cancelled. Selection and page context are still saved.'}:d);captureId.current='';setCapturing(false);setStep('closed');setHighlight(null);areaStart.current=null;}
 function queue(records:FeedbackRecord[]){pendingRef.current=records;setPending(records);try{localStorage.setItem(FEEDBACK_QUEUE_KEY,JSON.stringify(records));}catch{setError('Browser storage is full. Keep this page open and retry saving to disk.');}}
 async function load(){try{const response=await fetch('/api/dev/feedback',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'list'})});if(!response.ok)throw new Error();const data=await response.json();setRecords(mergeFeedback(data.records,pendingRef.current));}catch{setError('Cannot read feedback from disk. Unsaved comments are still available here.');}}
 function open(){setError('');setMessage('');const selection=textTarget(window.getSelection());if(selection)pick(selection);else setStep(draft&&comment?'compose':'choose');void load();}
 async function screenshot(record:FeedbackRecord){setCapturing(true);captureId.current=record.id;try{const screenshot=await captureFeedback(record.target,record.viewport);if(captureId.current===record.id)setDraft(d=>d?.id===record.id?{...d,screenshot,captureError:null}:d);}catch{if(captureId.current===record.id)setDraft(d=>d?.id===record.id?{...d,screenshot:null,captureError:'Screenshot unavailable. Selection and page context are still saved.'}:d);}finally{if(captureId.current===record.id)setCapturing(false);}}
 function pick(target:Target){
  const record:FeedbackRecord={schemaVersion:1,id:crypto.randomUUID(),createdAt:new Date().toISOString(),pathname:location.pathname,comment:'',target,context:{...contextRef.current},viewport:{width:innerWidth,height:innerHeight,scrollX,scrollY,devicePixelRatio},screenshot:null,captureError:null};
  setDraft(record);setComment('');setHighlight(null);setError('');setMessage('');setStep('compose');window.getSelection()?.removeAllRanges();void screenshot(record);
 }
 pickRef.current=pick;
 useEffect(()=>{
  if(!['element','text','area'].includes(step))return;
  const move=(event:PointerEvent)=>{if(step==='element'&&!isTool(event.target)&&event.target instanceof Element)setHighlight(box(event.target.getBoundingClientRect()));};
  const click=(event:MouseEvent)=>{if(isTool(event.target))return;event.preventDefault();event.stopPropagation();event.stopImmediatePropagation();if(step==='element'&&event.target instanceof Element)pickRef.current({kind:'element',rect:box(event.target.getBoundingClientRect()),anchor:anchorFor(event.target)});};
  const up=()=>{if(step==='text'){const target=textTarget(window.getSelection());if(target)pickRef.current(target);}};
  const key=(event:KeyboardEvent)=>{if(event.key==='Escape'){event.preventDefault();event.stopImmediatePropagation();setStep('choose');setHighlight(null);}else if(step==='element'&&event.key==='Enter'&&!isTool(event.target)&&event.target instanceof Element){event.preventDefault();event.stopImmediatePropagation();pickRef.current({kind:'element',rect:box(event.target.getBoundingClientRect()),anchor:anchorFor(event.target)});}else if(step==='text'&&event.key==='Enter'&&!isTool(event.target)){const target=textTarget(window.getSelection());if(target){event.preventDefault();event.stopImmediatePropagation();pickRef.current(target);}}};
  document.addEventListener('pointermove',move,true);document.addEventListener('click',click,true);document.addEventListener('pointerup',up);document.addEventListener('keydown',key,true);
  return ()=>{document.removeEventListener('pointermove',move,true);document.removeEventListener('click',click,true);document.removeEventListener('pointerup',up);document.removeEventListener('keydown',key,true);};
 },[step]);
 async function persist(record:FeedbackRecord){const response=await fetch('/api/dev/feedback',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(record)});if(!response.ok)throw new Error();queue(pendingRef.current.filter(r=>r.id!==record.id));setRecords(r=>mergeFeedback(r,[record]));}
 async function save(){if(!draft||!comment.trim()||capturing||saving)return;const record=pendingRef.current.find(r=>r.id===draft.id)??{...draft,comment:comment.trim()};setSaving(true);setError('');queue(mergeFeedback(pendingRef.current,[record]));setRecords(r=>mergeFeedback(r,[record]));try{await persist(record);setMessage('Feedback saved on this laptop.');setDraft(null);setComment('');setStep('list');}catch{setError('Not saved to disk yet. Your comment is queued in this browser. Retry when the local server is available.');}finally{setSaving(false);}}
 async function retry(){setSaving(true);setError('');try{for(const record of [...pendingRef.current])await persist(record);setMessage('All feedback saved on this laptop.');}catch{setError('Still unable to save to disk. The pending comments remain in this browser.');}finally{setSaving(false);}}
 function exportNotes(){const blob=new Blob([JSON.stringify({schemaVersion:1,exportedAt:new Date().toISOString(),records:mergeFeedback(records,pending)},null,2)],{type:'application/json'});const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='polymath-feedback.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
 const picking=['element','text','area'].includes(step);
 if(!mounted)return null;
 return createPortal(<div data-feedback-root data-html2canvas-ignore className="pf-root">
  {step==='closed'&&<button ref={launcher} className="pf-launch" onPointerDown={e=>e.preventDefault()} onClick={open}>＋ Leave feedback{pending.length>0&&<span> · {pending.length} pending</span>}</button>}
  {picking&&<>
   <div className="pf-toolbar" role="toolbar" aria-label="Feedback selection"><strong>{step==='element'?'Click an element':step==='text'?'Highlight the phrase you want to comment on':'Drag a rectangle around an area'}</strong><button onClick={()=>{setStep('choose');setHighlight(null);}}>Change mode</button><button onClick={close}>Cancel · Esc</button></div>
   {step==='element'&&highlight&&<div className="pf-highlight" style={{left:highlight.x,top:highlight.y,width:highlight.width,height:highlight.height}}/>}
   {step==='area'&&<div className="pf-area" aria-label="Draw feedback area" onPointerDown={e=>{if(e.button!==0)return;e.preventDefault();areaStart.current={x:e.clientX,y:e.clientY};e.currentTarget.setPointerCapture(e.pointerId);setHighlight(null);}} onPointerMove={e=>{if(areaStart.current)setHighlight(dragBox(areaStart.current,{x:e.clientX,y:e.clientY}));}} onPointerUp={e=>{if(!areaStart.current)return;const rect=dragBox(areaStart.current,{x:e.clientX,y:e.clientY});areaStart.current=null;if(rect.width>=5&&rect.height>=5)pick(areaTarget(rect));else setHighlight(null);}} onPointerCancel={()=>{areaStart.current=null;setHighlight(null);}}>{highlight&&<div className="pf-highlight" style={{left:highlight.x,top:highlight.y,width:highlight.width,height:highlight.height}}/>}</div>}
  </>}
  {['choose','compose','list'].includes(step)&&<div className="pf-backdrop"><div ref={dialog} className="pf-panel" role="dialog" aria-modal="true" aria-label="Leave feedback" onKeyDown={e=>{
   if(e.key==='Escape'){e.stopPropagation();close();}
   if(e.key==='Tab'){const all=Array.from(dialog.current?.querySelectorAll<HTMLElement>('button:not(:disabled),textarea:not(:disabled),a[href],summary')??[]);const first=all[0],last=all.at(-1);if(e.shiftKey&&document.activeElement===first){e.preventDefault();last?.focus();}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first?.focus();}}
  }}>
   <header><div><small>DEVELOPMENT NOTES</small><h2>{step==='list'?'Your feedback':'Leave feedback'}</h2></div><button aria-label="Close feedback" onClick={close} disabled={saving}>×</button></header>
   {error&&<p role="alert" className="pf-error">{error}</p>}{message&&<p role="status" className="pf-success">{message}</p>}
   {step==='choose'&&<><p>Attach a comment to what you see. The question timer pauses while feedback is open.</p><div className="pf-modes">{([['element','Select an element','Point to a button, card, image or other UI element.'],['text','Select text','Highlight an exact phrase, then write your comment.'],['area','Select an area','Draw a rectangle to discuss spacing, layout or images.']] as const).map(([mode,title,description])=><button key={mode} onClick={()=>{setStep(mode);setHighlight(null);}}><strong>{title} →</strong><span>{description}</span></button>)}</div><button onClick={()=>{setStep('list');void load();}}>View saved feedback ({records.length})</button></>}
   {step==='compose'&&draft&&<>
    <div className="pf-target"><span>{draft.target.kind==='text'?'Selected text':draft.target.kind==='element'?'Selected element':'Selected area'}</span><p>{draft.target.quote||draft.target.anchor?.label||draft.target.anchor?.text||`${draft.target.rect.width} × ${draft.target.rect.height} px`}</p><button disabled={saving} onClick={()=>{captureId.current='';setCapturing(false);setStep('choose');}}>Reselect</button></div>
    {capturing?<p role="status">Preparing screenshot…</p>:draft.screenshot?<details className="pf-preview"><summary>View marked screenshot</summary><img src={draft.screenshot} alt="Page screenshot with the feedback target marked"/></details>:<p className="pf-warning">{draft.captureError}</p>}
    <label htmlFor="feedback-comment">Your comment</label><textarea id="feedback-comment" disabled={saving||pending.some(r=>r.id===draft.id)} value={comment} maxLength={4000} onChange={e=>setComment(e.target.value)} placeholder="What should change, and why?" rows={5}/>
    <footer><small>Saved locally. No message is sent to an LLM.</small><button className="pf-primary" disabled={!comment.trim()||capturing||saving} onClick={()=>void save()}>{saving?'Saving…':'Save feedback'}</button></footer>
   </>}
   {step==='list'&&<><div className="pf-list-actions"><button className="pf-primary" onClick={()=>{setStep('choose');setMessage('');}}>Add feedback</button><button onClick={exportNotes} disabled={!records.length}>Export JSON</button>{pending.length>0&&<button onClick={()=>void retry()} disabled={saving}>Retry {pending.length} pending</button>}</div>{!records.length?<p>No feedback yet. Select an element, phrase or area to add the first comment.</p>:<ol className="pf-notes">{records.map(r=><li key={r.id}><small>{r.target.kind} · {new Date(r.createdAt).toLocaleString()} · {pending.some(p=>p.id===r.id)?'Pending save':'Saved on laptop'}</small><p className="pf-comment">{r.comment}</p>{r.target.quote&&<blockquote>{r.target.quote}</blockquote>}{r.context.taskId&&<small>Question: {r.context.taskId}</small>}{r.screenshot&&<details><summary>Marked screenshot</summary><img src={r.screenshot} alt="Recorded page and selected feedback target"/></details>}</li>)}</ol>}</>}
  </div></div>}
 </div>,document.body);
}
