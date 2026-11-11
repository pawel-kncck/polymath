import { displayPrompt } from './learning';
import { TASKS, gradeAnswer, type TopicId } from './model';

export const STORAGE_KEY = 'polymath-number-lab-v1-student-start';
export type ResponseRecord = {
  schemaVersion: 1 | 2; contentVersion: '2026-11-08' | '2026-11-09' | '2026-11-11'; id: string; sessionId: string;
  taskId: string; topic: TopicId; mode: 'practice' | 'check';
  prompt: string; expectedAnswer: string; answer: string; working: string;
  confidence: 'sure' | 'unsure' | 'guess' | null;
  position?: number; sessionSize?: number; inputMode?: 'text' | 'selection'; hintUsed: boolean; skipped: boolean;
  startedAt: string; submittedAt: string; activeMs: number; elapsedMs: number;
  correct: boolean; points: number; maxPoints: number; errorTag: string | null;
};
export function validateRecord(value: unknown): ResponseRecord | null {
  if (!value || typeof value !== 'object') return null;
  const r = value as ResponseRecord;
  const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
  const task = TASKS.find(t => t.id === r.taskId);
  if (!task || !uuid.test(r.id) || !uuid.test(r.sessionId) || ![1,2].includes(r.schemaVersion) || !(r.schemaVersion===1?['2026-11-08']:['2026-11-09','2026-11-11']).includes(r.contentVersion)
    || !['practice','check'].includes(r.mode) || !(['sure','unsure','guess'].includes(r.confidence as string) || (r.schemaVersion===2 && r.confidence===null))
    || typeof r.answer !== 'string' || r.answer.length > 500 || typeof r.working !== 'string' || r.working.length > 4000
    || typeof r.hintUsed !== 'boolean' || typeof r.skipped !== 'boolean'
    || !Number.isFinite(r.activeMs) || r.activeMs < 0 || !Number.isFinite(r.elapsedMs) || r.elapsedMs < r.activeMs
    || typeof r.startedAt !== 'string' || typeof r.submittedAt !== 'string'
    || !Number.isFinite(Date.parse(r.startedAt)) || !Number.isFinite(Date.parse(r.submittedAt))
    || Date.parse(r.submittedAt) < Date.parse(r.startedAt)) return null;
  if (r.schemaVersion===2 && (!Number.isInteger(r.position) || !Number.isInteger(r.sessionSize) || r.position!<1 || r.position!>r.sessionSize! || r.sessionSize!>13 || !['text','selection'].includes(r.inputMode!))) return null;
  const grade = gradeAnswer(task, r.skipped ? '' : r.answer);
  // Recompute all assessment fields; never trust client-supplied scores.
  return { schemaVersion: r.schemaVersion, contentVersion: r.contentVersion, id:r.id, sessionId:r.sessionId,
    taskId:task.id, topic:task.topic, mode:r.mode, prompt:r.schemaVersion===2?displayPrompt(task):task.prompt, expectedAnswer:task.answer,
    answer:r.answer, working:r.working, confidence:r.confidence, hintUsed:r.hintUsed,
    skipped:r.skipped, startedAt:r.startedAt, submittedAt:r.submittedAt,
    activeMs:Math.round(r.activeMs), elapsedMs:Math.round(r.elapsedMs), correct: !r.skipped && grade.correct,
    points:r.skipped ? 0 : grade.points, maxPoints:grade.maxPoints, errorTag:r.skipped ? 'skipped' : grade.errorTag, ...(r.schemaVersion===2?{position:r.position,sessionSize:r.sessionSize,inputMode:r.inputMode}:{}) };
}
export function topicStats(records: ResponseRecord[], topic: TopicId) {
  const rows = records.filter(r => r.topic === topic);
  const unaided = rows.filter(r => !r.hintUsed);
  return { count: rows.length, correct: rows.filter(r=>r.correct).length,
    unaidedCorrect: unaided.filter(r=>r.correct).length, unaidedCount:unaided.length,
    meanActiveSeconds:rows.length ? Math.round(rows.reduce((s,r)=>s+r.activeMs,0)/rows.length/1000) : null };
}
