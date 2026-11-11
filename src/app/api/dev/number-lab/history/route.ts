import { isLocalRequest } from '@/features/number-lab/local-store';
import { loadHistory } from '@/features/number-lab/history-store';
export const runtime='nodejs';
export async function POST(request:Request) {
  if(!isLocalRequest(request))return new Response(null,{status:404});
  try{return Response.json(await loadHistory(),{headers:{'Cache-Control':'no-store'}});}
  catch{return Response.json({error:'Nie udało się odczytać historii.'},{status:500});}
}
