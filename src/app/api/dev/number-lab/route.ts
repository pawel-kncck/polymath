import { validateRecord } from '@/features/number-lab/records';
import { isLocalRequest, saveLocalRecord } from '@/features/number-lab/local-store';
export const runtime = 'nodejs';
export async function POST(request: Request) {
  if (!isLocalRequest(request)) return new Response(null, { status: 404 });
  try {
    const raw = await request.text();
    if (raw.length > 16000) return Response.json({ error: 'Zbyt duży zapis.' }, { status: 413 });
    const record = validateRecord(JSON.parse(raw));
    if (!record) return Response.json({ error: 'Nieprawidłowy zapis.' }, { status: 400 });
    await saveLocalRecord(record);
    return Response.json({ saved: record.id });
  } catch {
    return Response.json({ error: 'Nie udało się zapisać odpowiedzi na dysku.' }, { status: 500 });
  }
}
