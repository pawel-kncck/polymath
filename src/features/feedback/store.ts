import { mkdir,writeFile,readdir,readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { validateFeedback,type FeedbackRecord } from './model';
const ROOT=join(process.cwd(),'.local','feedback');
export async function saveFeedback(record:FeedbackRecord,root=ROOT){await mkdir(root,{recursive:true});try{await writeFile(join(root,record.id+'.json'),JSON.stringify(record,null,2)+'\n',{flag:'wx',mode:0o600});}catch(e){if((e as NodeJS.ErrnoException).code!=='EEXIST')throw e;}}
export async function readFeedback(root=ROOT){let names:string[];try{names=await readdir(root);}catch(e){if((e as NodeJS.ErrnoException).code==='ENOENT')return [];throw e;}const records:FeedbackRecord[]=[];for(const name of names.filter(n=>/^[a-f0-9-]{36}\.json$/i.test(n))){const r=validateFeedback(JSON.parse(await readFile(join(root,name),'utf8')));if(r)records.push(r);}return records.sort((a,b)=>b.createdAt.localeCompare(a.createdAt));}
