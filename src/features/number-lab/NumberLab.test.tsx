import React from 'react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { NumberLab } from './NumberLab';
import { STORAGE_KEY } from './records';
beforeEach(()=>{const values=new Map<string,string>();vi.stubGlobal('localStorage',{getItem:(k:string)=>values.get(k)??null,setItem:(k:string,v:string)=>values.set(k,v),removeItem:(k:string)=>values.delete(k),clear:()=>values.clear()});vi.stubGlobal('fetch',vi.fn().mockResolvedValue({ok:true,json:async()=>({records:[],events:[],warnings:0})}));vi.spyOn(window,'scrollTo').mockImplementation(()=>{});});
afterEach(()=>{cleanup();vi.restoreAllMocks();vi.unstubAllGlobals();});
const notebook=()=>JSON.parse(localStorage.getItem(STORAGE_KEY)!);
async function startFactors(){await screen.findByText('Po kolei. Dasz radę.');const card=screen.getByRole('heading',{name:'Czynniki pierwsze'}).closest('article')!;fireEvent.click(within(card).getByRole('button'));}
it('starts directly from a topic, records help immediately, saves a draft and precise feedback',async()=>{
 render(<NumberLab/>);await startFactors();
 expect(screen.getByLabelText('Twoja odpowiedź')).toHaveAttribute('placeholder','Wpisz iloczyn');
 expect(screen.queryByText('Zgaduję')).not.toBeInTheDocument();
 fireEvent.change(screen.getByLabelText('Twoja odpowiedź'),{target:{value:'4 * 2'}});
 fireEvent.click(screen.getByText('Podpowiedź'));
 expect(notebook().events.some((e:{type:string})=>e.type==='hint_opened')).toBe(true);
 fireEvent.click(screen.getByText('Pokaż przykład krok po kroku'));
 expect(screen.getByText('Przykład krok po kroku')).toBeVisible();
 fireEvent.keyDown(screen.getByRole('dialog'),{key:'Escape'});
 expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
 fireEvent.change(screen.getByLabelText('Moje obliczenia'),{target:{value:'8=4*2'}});
 fireEvent.click(screen.getByText(/Sprawdź odpowiedź/));
 await waitFor(()=>expect(notebook().synced).toHaveLength(1));
 expect(notebook().records[0]).toMatchObject({schemaVersion:2,answer:'4 * 2',points:0,hintUsed:true,confidence:null,working:'8=4*2',position:1,sessionSize:8});
 expect(screen.getByText(/liczbą pierwszą/)).toBeVisible();
 fireEvent.click(screen.getByText(/Następne zadanie/));expect(screen.getByLabelText('Twoja odpowiedź')).toHaveValue('');
 fireEvent.click(screen.getByText('Przerwa'));expect(screen.getByText('Chwila oddechu.')).toBeVisible();
 fireEvent.click(screen.getByText(/Wracam do zadania/));
});
it('completes a series automatically and keeps its answers in order',async()=>{
 render(<NumberLab/>);await startFactors();
 for(let i=0;i<8;i++){fireEvent.click(screen.getByText('Jeszcze nie wiem'));if(i<7)fireEvent.click(screen.getByText(/Następne zadanie/));}
 expect(screen.getByText('Seria ukończona!')).toBeVisible();
 expect(notebook().session).toBeNull();
 expect(notebook().events.some((e:{type:string})=>e.type==='session_completed')).toBe(true);
 expect(document.querySelectorAll('.nl-review')).toHaveLength(8);
 expect(document.querySelectorAll('.nl-review')[7]).toHaveAttribute('open');
 fireEvent.click(screen.getByText('Wróć do planu'));
 expect(screen.getByLabelText('Ukończona seria')).toBeVisible();
});
it('restores disk history despite unreadable browser storage',async()=>{
 localStorage.setItem(STORAGE_KEY,'broken');render(<NumberLab/>);
 expect(await screen.findByRole('alert')).toHaveTextContent('Nie udało się odczytać');
 expect(await screen.findByText('Po kolei. Dasz radę.')).toBeVisible();
 expect(notebook().records).toEqual([]);
});
