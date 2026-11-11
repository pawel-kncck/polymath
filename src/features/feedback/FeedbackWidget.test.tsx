import React from 'react';
import { afterEach,beforeEach,expect,it,vi } from 'vitest';
import { cleanup,fireEvent,render,screen,waitFor } from '@testing-library/react';
import { FeedbackWidget } from './FeedbackWidget';
import { FEEDBACK_QUEUE_KEY } from './model';
vi.mock('./capture',()=>({captureFeedback:vi.fn().mockResolvedValue('data:image/png;base64,YQ==')}));
const context={view:'work',taskId:'factors-002',sessionId:'test-session',topic:'factors',prompt:'Factorize 12',contentVersion:'2026-11-09'};
beforeEach(()=>{const values=new Map<string,string>();vi.stubGlobal('localStorage',{getItem:(k:string)=>values.get(k)??null,setItem:(k:string,v:string)=>values.set(k,v)});vi.stubGlobal('fetch',vi.fn().mockResolvedValue({ok:true,json:async()=>({records:[]})}));});
afterEach(()=>{cleanup();vi.unstubAllGlobals();});
it('selects an element without activating it, saves context, and closes feedback',async()=>{
 const clicked=vi.fn(),active=vi.fn();render(<><button onClick={clicked}>Target button</button><FeedbackWidget context={context} onActiveChange={active}/></>);
 fireEvent.click(await screen.findByText(/Leave feedback/));fireEvent.click(screen.getByText('Select an element →'));fireEvent.click(screen.getByText('Target button'));
 expect(clicked).not.toHaveBeenCalled();fireEvent.change(screen.getByLabelText('Your comment'),{target:{value:'Make the button clearer'}});
 await waitFor(()=>expect(screen.getByText('Save feedback')).toBeEnabled());fireEvent.click(screen.getByText('Save feedback'));
 expect(await screen.findByText('Feedback saved on this laptop.')).toBeVisible();expect(screen.getByText('Make the button clearer')).toBeVisible();
 const body=vi.mocked(fetch).mock.calls.map(call=>JSON.parse(call[1]!.body as string)).find(r=>r.comment);expect(body).toMatchObject({comment:'Make the button clearer',context,target:{kind:'element',anchor:{text:'Target button'}},screenshot:'data:image/png;base64,YQ=='});expect(JSON.parse(localStorage.getItem(FEEDBACK_QUEUE_KEY)!)).toEqual([]);
 fireEvent.click(screen.getByLabelText('Close feedback'));expect(active).toHaveBeenLastCalledWith(false);
});
it('retains failed saves and retries the same UUID',async()=>{
 vi.stubGlobal('fetch',vi.fn().mockImplementation(async(_url,options)=>({ok:JSON.parse(options.body).action==='list',json:async()=>({records:[]})})));
 render(<><p>Target phrase</p><FeedbackWidget context={context} onActiveChange={()=>{}}/></>);
 fireEvent.click(await screen.findByText(/Leave feedback/));fireEvent.click(screen.getByText('Select an element →'));fireEvent.click(screen.getByText('Target phrase'));fireEvent.change(screen.getByLabelText('Your comment'),{target:{value:'Clarify wording'}});await waitFor(()=>expect(screen.getByText('Save feedback')).toBeEnabled());fireEvent.click(screen.getByText('Save feedback'));expect(await screen.findByRole('alert')).toHaveTextContent('Not saved to disk');const id=JSON.parse(localStorage.getItem(FEEDBACK_QUEUE_KEY)!)[0].id;
 vi.stubGlobal('fetch',vi.fn().mockResolvedValue({ok:true,json:async()=>({records:[]})}));fireEvent.click(screen.getByText('Save feedback'));await screen.findByText('Feedback saved on this laptop.');expect(JSON.parse(vi.mocked(fetch).mock.calls[0][1]!.body as string).id).toBe(id);
});
