import { isLocalRequest } from '@/features/number-lab/local-store';
import { validateFeedback } from '@/features/feedback/model';
import { readFeedback,saveFeedback } from '@/features/feedback/store';
export const runtime='nodejs';
export async function POST(request:Request){
 if(!isLocalRequest(request))return new Response(null,{status:404});
 try{
  const raw=await request.text();if(raw.length>4200000)return new Response(null,{status:413});
  let data;try{data=JSON.parse(raw);}catch{return new Response(null,{status:400});}
  if(data?.action==='list')return Response.json({records:await readFeedback()},{headers:{'Cache-Control':'no-store'}});
  const record=validateFeedback(data);if(!record)return new Response(null,{status:400});
  await saveFeedback(record);return Response.json({saved:record.id});
 }catch{return Response.json({error:'Could not access local feedback files.'},{status:500});}
}
