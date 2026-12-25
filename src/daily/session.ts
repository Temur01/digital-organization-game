import * as z from 'zod/mini';
import type { QuizQuestion } from '../content/quiz/questions';
import { starsFor } from '../progress/activities';
import { FIELDS, type ActivityResult } from '../types/activity';
import type { DailyItem } from './select';

export interface DailySession {
  kind: 'daily' | 'practice';
  /** Boshlangan kun: ertasiga eskirgan hisoblanadi */
  day: string;
  items: DailyItem[];
  index: number;
  phase: 'question' | 'answered' | 'done';
  /** savol id → tanlangan variant id */
  answers: Record<string, string>;
}

export const startSession = (kind: DailySession['kind'], day: string, items: DailyItem[]): DailySession => ({
  kind,
  day,
  items,
  index: 0,
  phase: 'question',
  answers: {},
});

export function pick(s: DailySession, choice: string): DailySession {
  const item = s.items[s.index];
  if (s.phase !== 'question' || !item?.order.includes(choice)) return s;
  return { ...s, phase: 'answered', answers: { ...s.answers, [item.id]: choice } };
}

export function advance(s: DailySession): DailySession {
  if (s.phase !== 'answered') return s;
  return s.index + 1 >= s.items.length ? { ...s, phase: 'done' } : { ...s, index: s.index + 1, phase: 'question' };
}

export interface CheckedAnswer {
  questionId: string;
  topic: QuizQuestion['topic'];
  correct: boolean;
}

export function checkAnswers(s: DailySession, pool: readonly QuizQuestion[]): CheckedAnswer[] {
  return s.items.flatMap(({ id }) => {
    const q = pool.find((c) => c.id === id);
    return q && s.answers[id] ? [{ questionId: id, topic: q.topic, correct: s.answers[id] === q.correct }] : [];
  });
}

/** `answers` bo‘sh: qalqonni recordAnswers yangilaydi, aks holda javoblar ikki marta sanaladi */
export function dailyResult(checked: readonly CheckedAnswer[], day: string, now: Date): ActivityResult {
  const score = checked.filter((a) => a.correct).length;
  return { kind: 'daily', id: day, score, maxScore: checked.length, stars: starsFor(score, checked.length), finishedAt: now.toISOString(), answers: [] };
}

const schema = z.object({
  kind: z.enum(['daily', 'practice']),
  day: z.string(),
  items: z
    .array(z.object({ id: z.string(), field: z.enum(FIELDS), reason: z.enum(['review', 'weak', 'untried', 'mix']), order: z.array(z.string()) }))
    .check(z.minLength(1)),
  index: z.int().check(z.minimum(0)),
  phase: z.enum(['question', 'answered', 'done']),
  answers: z.record(z.string(), z.string()),
});

/** Buzilgan, kechagi yoki savollari o‘zgargan sessiya — null */
export function restoreSession(raw: unknown, today: string, pool: readonly QuizQuestion[]): DailySession | null {
  const parsed = schema.safeParse(raw);
  if (!parsed.success) return null;
  const s = parsed.data;
  const intact = s.items.every(({ id, order }) => {
    const options = pool.find((q) => q.id === id)?.options.map((o) => o.id);
    return options?.length === order.length && options.every((o) => order.includes(o));
  });
  const answered = s.phase === 'done' ? s.items.length : s.index + (s.phase === 'answered' ? 1 : 0);
  const consistent =
    s.index < s.items.length && s.items.every((item, i) => (i < answered ? item.order.includes(s.answers[item.id] ?? '') : !s.answers[item.id]));
  return s.day === today && intact && consistent ? s : null;
}

const KEY = 'raqamli-qalqon:session:daily';

export function loadDailySession(today: string, pool: readonly QuizQuestion[]): DailySession | null {
  try {
    return restoreSession(JSON.parse(sessionStorage.getItem(KEY) ?? 'null'), today, pool);
  } catch {
    return null;
  }
}

export function saveDailySession(s: DailySession | null): void {
  try {
    if (s) sessionStorage.setItem(KEY, JSON.stringify(s));
    else sessionStorage.removeItem(KEY);
  } catch {
    /* saqlab bo‘lmasa — yangilanganda boshidan boshlanadi */
  }
}
