import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import type { ResponseRecord } from './records';

export async function saveLocalRecord(record: ResponseRecord, root = join(process.cwd(), '.local', 'number-lab', 'responses')) {
  await mkdir(root, { recursive: true });
  try {
    await writeFile(join(root, `${record.id}.json`), JSON.stringify(record, null, 2) + '\n', { flag: 'wx', mode: 0o600 });
  } catch (error) {
    // Retried submissions have the same UUID and never duplicate a response.
    if ((error as NodeJS.ErrnoException).code !== 'EEXIST') throw error;
  }
}
export function isLocalRequest(request: Request, environment = process.env.NODE_ENV) {
  if (environment !== 'development') return false;
  const url = new URL(request.url);
  if (!['127.0.0.1', 'localhost', '[::1]'].includes(url.hostname)) return false;
  const origin = request.headers.get('origin');
  if (!origin) return false;
  try {
    const source = new URL(origin);
    // Next may normalize request.url to localhost; Host retains the browser authority.
    return ['127.0.0.1', 'localhost', '[::1]'].includes(source.hostname)
      && source.protocol === url.protocol
      && source.host === (request.headers.get('host') ?? url.host)
      && request.headers.get('content-type')?.split(';')[0] === 'application/json';
  } catch { return false; }
}
