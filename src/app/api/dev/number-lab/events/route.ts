import { isLocalRequest } from '@/features/number-lab/local-store';
import { validateEvent } from '@/features/number-lab/learning';
import { saveEvent } from '@/features/number-lab/history-store';
export const runtime='nodejs';
export async function POST(request:Request) {
  if(!isLocalRequest(request))return new Response(null,{status:404});
  try {
    const raw=await request.text();if(raw.length>16000)return new Response(null,{status:413});
    const event=validateEvent(JSON.parse(raw));if(!event)return new Response(null,{status:400});
    await saveEvent(event);return Response.json({saved:event.id});
  }catch{return Response.json({error:'Nie udało się zapisać zdarzenia.'},{status:500});}
}
