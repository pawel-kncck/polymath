import { readdir,readFile,mkdir,writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import type { ResponseRecord } from './records';
import { validateEvent, type LearningEvent } from './learning';
const ROOT=join(process.cwd(),'.local','number-lab');
export async function saveEvent(event:LearningEvent,root=ROOT) {
  const dir=join(root,'events');await mkdir(dir,{recursive:true});
  try{await writeFile(join(dir,event.id+'.json'),JSON.stringify(event,null,2)+'\n',{flag:'wx',mode:0o600});}
  catch(error){if((error as NodeJS.ErrnoException).code!=='EEXIST')throw error;}
}
export async function loadHistory(root=ROOT):Promise<{records:ResponseRecord[];events:LearningEvent[];warnings:number}> {
  let warnings=0;
  async function readFolder(folder:string):Promise<unknown[]> {
    let files:string[];
    try{files=await readdir(join(root,folder));}catch(e){if((e as NodeJS.ErrnoException).code==='ENOENT')return [];throw e;}
    const rows:unknown[]=[];
    for(const name of files.filter(n=>/^[0-9a-f-]{36}\.json$/i.test(n))) {
      try {rows.push(JSON.parse(await readFile(join(root,folder,name),'utf8')));}catch{warnings++;}
    }
    return rows;
  }
  // Historical snapshots are not regraded against a newer question bank.
  const raw=await readFolder('responses');
  const records=raw.filter((r):r is ResponseRecord=>{const row=r as ResponseRecord;const ok=!!row&&typeof row.id==='string'&&typeof row.sessionId==='string'&&typeof row.prompt==='string'&&typeof row.answer==='string'&&typeof row.expectedAnswer==='string'&&typeof row.topic==='string'&&Number.isFinite(Date.parse(row.submittedAt))&&Number.isFinite(row.points);if(!ok)warnings++;return ok;});
  const events=(await readFolder('events')).flatMap(r=>{const e=validateEvent(r);if(!e)warnings++;return e?[e]:[];});
  return {records:records.sort((a,b)=>a.submittedAt.localeCompare(b.submittedAt)),events:events.sort((a,b)=>a.at.localeCompare(b.at)),warnings};
}
