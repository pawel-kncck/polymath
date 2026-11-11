import { expect,it } from 'vitest';
import { anchorFor,areaTarget,box,dragBox,mergeFeedback,selectorFor,textTarget,validateFeedback,type FeedbackRecord } from './model';
export const sample:FeedbackRecord={schemaVersion:1,id:'12345678-1234-4123-8123-123456789012',createdAt:'2026-11-08T20:00:00Z',pathname:'/dev/matematyka',comment:'Make this clearer',target:{kind:'area',rect:{x:10,y:20,width:100,height:50},elements:[]},context:{view:'home',taskId:null,sessionId:null,topic:null,prompt:null,contentVersion:'2026-11-09'},viewport:{width:1280,height:800,scrollX:0,scrollY:100,devicePixelRatio:2},screenshot:null,captureError:null};
it('normalizes dragged rectangles in either direction',()=>{expect(dragBox({x:110,y:70},{x:10,y:20})).toEqual(sample.target.rect);expect(box({x:1.1,y:2.8,width:4.2,height:5.7})).toEqual({x:1,y:3,width:4,height:6});});
it('identifies elements with a selector and retains text, labels and geometry',()=>{document.body.innerHTML='<div id="test-root"><p>First</p><p aria-label="Second paragraph">Second</p><img src="/test.png" alt="diagram"/></div>';const p=document.querySelectorAll('p')[1];expect(selectorFor(p)).toBe('#test-root > p:nth-of-type(2)');expect(anchorFor(p)).toMatchObject({text:'Second',label:'Second paragraph',tag:'p'});expect(anchorFor(document.querySelector('img')!)).toMatchObject({label:'diagram',imageSrc:expect.any(String)});expect(textTarget(null)).toBeNull();document.body.innerHTML='';});
it('captures exact text plus context and excludes feedback controls from area anchors',()=>{
 document.body.innerHTML='<p id="phrase">Before selected phrase after</p><div data-feedback-root><button>Ignore</button></div>';
 const node=document.querySelector('#phrase')!.firstChild!;const range=document.createRange();range.setStart(node,7);range.setEnd(node,22);Object.assign(range,{getBoundingClientRect:()=>({x:10,y:20,width:100,height:20}),getClientRects:()=>[{x:10,y:20,width:100,height:20}]});const selection=window.getSelection()!;selection.removeAllRanges();selection.addRange(range);
 expect(textTarget(selection)).toMatchObject({quote:'selected phrase',prefix:'Before ',suffix:' after',startOffset:7,endOffset:22,anchor:{selector:'#phrase'}});
 document.querySelector('#phrase')!.getBoundingClientRect=()=>({x:10,y:20,width:100,height:20,left:10,right:110,top:20,bottom:40,toJSON:()=>{}});
 expect(areaTarget({x:0,y:0,width:200,height:100}).elements).toHaveLength(1);selection.removeAllRanges();document.body.innerHTML='';
});
it('validates feedback, rejects malformed input and deduplicates retries',()=>{
 expect(validateFeedback(sample)).toEqual(sample);expect(mergeFeedback([sample],[sample])).toHaveLength(1);
 for(const patch of [{id:'../unsafe'},{comment:''},{comment:'x'.repeat(4001)},{screenshot:'data:text/html,hello'},{pathname:'https://example.com'},{target:{kind:'text',rect:sample.target.rect}},{viewport:{...sample.viewport,width:-1}},{target:{kind:'area',rect:{...sample.target.rect,x:Infinity}}}])expect(validateFeedback({...sample,...patch})).toBeNull();expect(validateFeedback(null)).toBeNull();
});
