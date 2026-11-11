export const FEEDBACK_QUEUE_KEY='polymath-feedback-pending-v1';
export type Box={x:number;y:number;width:number;height:number};
export type Anchor={selector:string;tag:string;text:string;label:string;rect:Box;imageSrc?:string};
export type Target={kind:'element'|'text'|'area';rect:Box;anchor?:Anchor;quote?:string;prefix?:string;suffix?:string;endSelector?:string;startOffset?:number;endOffset?:number;rects?:Box[];elements?:Anchor[]};
export type FeedbackContext={view:string;taskId:string|null;sessionId:string|null;topic:string|null;prompt:string|null;contentVersion:string};
export type FeedbackRecord={schemaVersion:1;id:string;createdAt:string;pathname:string;comment:string;target:Target;context:FeedbackContext;viewport:{width:number;height:number;scrollX:number;scrollY:number;devicePixelRatio:number};screenshot:string|null;captureError:string|null};
export function box(rect:{x:number;y:number;width:number;height:number}):Box{return {x:Math.round(rect.x),y:Math.round(rect.y),width:Math.round(rect.width),height:Math.round(rect.height)};}
export function dragBox(a:{x:number;y:number},b:{x:number;y:number}):Box{return box({x:Math.min(a.x,b.x),y:Math.min(a.y,b.y),width:Math.abs(a.x-b.x),height:Math.abs(a.y-b.y)});}
export function selectorFor(element:Element):string {
 const parts:string[]=[];let current:Element|null=element;
 while(current&&parts.length<20){if(current.id&&/^[a-zA-Z][\w-]*$/.test(current.id)){parts.unshift('#'+current.id);break;}const tag=current.tagName.toLowerCase();const siblings=current.parentElement?Array.from(current.parentElement.children).filter(e=>e.tagName===current!.tagName):[current];parts.unshift(`${tag}:nth-of-type(${siblings.indexOf(current)+1})`);current=current.parentElement;}
 return parts.join(' > ');
}
export function anchorFor(element:Element):Anchor {
 return {selector:selectorFor(element),tag:element.tagName.toLowerCase(),text:(element.textContent??'').trim().slice(0,2000),label:(element.getAttribute('aria-label')??element.getAttribute('alt')??'').slice(0,500),rect:box(element.getBoundingClientRect()),...(element instanceof HTMLImageElement?{imageSrc:element.currentSrc.slice(0,2000)}:{})};
}
export function textTarget(selection:Selection|null):Target|null {
 if(!selection||selection.isCollapsed||!selection.rangeCount)return null;
 const range=selection.getRangeAt(0),quote=selection.toString().trim();
 const start=range.startContainer.nodeType===Node.ELEMENT_NODE?range.startContainer as Element:range.startContainer.parentElement;
 const end=range.endContainer.nodeType===Node.ELEMENT_NODE?range.endContainer as Element:range.endContainer.parentElement;
 if(!quote||!start||!end||start.closest('[data-feedback-root]')||end.closest('[data-feedback-root]'))return null;
 return {kind:'text',rect:box(range.getBoundingClientRect()),rects:Array.from(range.getClientRects()).slice(0,100).map(box),anchor:anchorFor(start),quote:quote.slice(0,4000),prefix:(range.startContainer.textContent??'').slice(Math.max(0,range.startOffset-100),range.startOffset),suffix:(range.endContainer.textContent??'').slice(range.endOffset,range.endOffset+100),endSelector:selectorFor(end),startOffset:range.startOffset,endOffset:range.endOffset};
}
export function areaTarget(rect:Box):Target {
 const elements=Array.from(document.querySelectorAll('h1,h2,h3,p,button,input,img,svg,label')).filter(e=>!e.closest('[data-feedback-root]')).filter(e=>{const b=e.getBoundingClientRect();return b.width>0&&b.height>0&&b.left<rect.x+rect.width&&b.right>rect.x&&b.top<rect.y+rect.height&&b.bottom>rect.y;}).slice(0,15).map(anchorFor);
 return {kind:'area',rect,elements};
}
const isString=(v:unknown,max:number):v is string=>typeof v==='string'&&v.length<=max;
const validBox=(v:unknown):v is Box=>{const b=v as Box;return !!b&&['x','y','width','height'].every(k=>Number.isFinite(b[k as keyof Box])&&Math.abs(b[k as keyof Box])<100000)&&b.width>=0&&b.height>=0;};
const validAnchor=(v:unknown):v is Anchor=>{const a=v as Anchor;return !!a&&isString(a.selector,4000)&&isString(a.tag,100)&&isString(a.text,2000)&&isString(a.label,500)&&validBox(a.rect)&&(a.imageSrc===undefined||isString(a.imageSrc,2000));};
export function validateFeedback(value:unknown):FeedbackRecord|null {
 if(!value||typeof value!=='object')return null;const r=value as FeedbackRecord,t=r.target,c=r.context,v=r.viewport;
 if(r.schemaVersion!==1||!isString(r.id,36)||!/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(r.id)||!isString(r.createdAt,40)||!Number.isFinite(Date.parse(r.createdAt))||r.pathname!=='/dev/matematyka'||!isString(r.comment,4000)||!r.comment.trim()||!t||!['element','text','area'].includes(t.kind)||!validBox(t.rect))return null;
 if((t.kind!=='area'&&!validAnchor(t.anchor))||(t.anchor!==undefined&&!validAnchor(t.anchor))||(t.kind==='text'&&(!isString(t.quote,4000)||!t.quote.trim())))return null;
 for(const key of ['prefix','suffix','endSelector'] as const)if(t[key]!==undefined&&!isString(t[key],4000))return null;
 for(const key of ['startOffset','endOffset'] as const)if(t[key]!==undefined&&(!Number.isInteger(t[key])||t[key]!<0))return null;
 if(t.elements!==undefined&&(!Array.isArray(t.elements)||t.elements.length>15||!t.elements.every(validAnchor)))return null;
 if(t.rects!==undefined&&(!Array.isArray(t.rects)||t.rects.length>100||!t.rects.every(validBox)))return null;
 if(!c||!isString(c.view,100)||!isString(c.contentVersion,100)||![c.taskId,c.sessionId,c.topic,c.prompt].every(s=>s===null||isString(s,4000)))return null;
 if(!v||!['width','height','scrollX','scrollY','devicePixelRatio'].every(k=>Number.isFinite(v[k as keyof typeof v])&&v[k as keyof typeof v]>=0&&v[k as keyof typeof v]<100000)||v.width<1||v.height<1||v.devicePixelRatio<=0)return null;
 if(!(r.screenshot===null||(isString(r.screenshot,4000000)&&/^data:image\/png;base64,[A-Za-z0-9+/]+=*$/.test(r.screenshot)))||!(r.captureError===null||isString(r.captureError,500)))return null;
 // Round-trip through JSON strips prototypes. No supplied strings are executed or rendered as HTML.
 return JSON.parse(JSON.stringify(r));
}
export function mergeFeedback(...groups:FeedbackRecord[][]):FeedbackRecord[]{return [...new Map(groups.flat().map(r=>[r.id,r])).values()].sort((a,b)=>b.createdAt.localeCompare(a.createdAt));}
