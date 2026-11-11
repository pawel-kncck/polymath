import type { Target,FeedbackRecord } from './model';
/** Normalize only the cloned page: the real page never scrolls or moves. */
export function prepareCaptureClone(doc:Document,viewport:FeedbackRecord['viewport']){
 const fixed=Array.from(doc.body.querySelectorAll<HTMLElement>('*')).filter(e=>doc.defaultView?.getComputedStyle(e).position==='fixed').map(e=>({e,rect:e.getBoundingClientRect()}));
 for(const {e,rect} of fixed){doc.body.appendChild(e);Object.assign(e.style,{position:'absolute',top:`${rect.top+viewport.scrollY}px`,left:`${rect.left+viewport.scrollX}px`,right:'auto',bottom:'auto',width:`${rect.width}px`,height:`${rect.height}px`});}
 Object.assign(doc.body.style,{transform:`translate(${-viewport.scrollX}px, ${-viewport.scrollY}px)`,transformOrigin:'top left',width:`${viewport.width}px`,margin:'0'});
}
/** DOM-rendered screenshot, not an OS screen capture. No screen-sharing permission. */
export async function captureFeedback(target:Target,viewport:FeedbackRecord['viewport']):Promise<string>{
 const html2canvas=(await import('html2canvas')).default;
 // The foreign-object renderer mishandles nonzero crop offsets. Translate the
 // clone instead, render at 1:1, then downsample onto a fresh untransformed canvas.
 const source=await html2canvas(document.body,{x:0,y:0,width:viewport.width,height:viewport.height,scrollX:viewport.scrollX,scrollY:viewport.scrollY,windowWidth:viewport.width,windowHeight:viewport.height,scale:1,logging:false,useCORS:true,imageTimeout:3000,foreignObjectRendering:true,ignoreElements:e=>e.hasAttribute('data-feedback-root'),onclone:doc=>prepareCaptureClone(doc,viewport)});
 const canvas=document.createElement('canvas'),scale=Math.min(1,1600/viewport.width);canvas.width=Math.round(viewport.width*scale);canvas.height=Math.round(viewport.height*scale);
 const context=canvas.getContext('2d');if(!context)throw new Error('Canvas unavailable');context.drawImage(source,0,0,canvas.width,canvas.height);
 context.strokeStyle='#c46024';context.fillStyle='rgba(196,96,36,0.10)';context.lineWidth=3;
 for(const rect of target.rects?.length?target.rects:[target.rect]){context.fillRect(rect.x*scale,rect.y*scale,rect.width*scale,rect.height*scale);context.strokeRect(rect.x*scale,rect.y*scale,rect.width*scale,rect.height*scale);}
 const result=canvas.toDataURL('image/png');if(result.length>4000000)throw new Error('Screenshot too large');return result;
}
