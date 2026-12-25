import type { QuizQuestion } from '../content/quiz/questions';
import { fieldLevel, TOPIC_FIELD, type Mastery } from '../progress/mastery';
import { dueQuestions, type ReviewBook } from '../progress/review';
import { shuffle } from '../quiz/engine';
import { FIELDS, type DefenseField } from '../types/activity';
import { seededRng } from './random';

export const DAILY_SIZE = 5;
export const MAX_REVIEW = 3;
/** Zaif sohalar soni: har biridan bittadan savol */
export const MAX_WEAK = 2;

/** review — xatolar daftaridan; weak — past darajali soha; untried — hali mashq qilinmagan soha; mix — tasodifiy */
export type PickReason = 'review' | 'weak' | 'untried' | 'mix';

export interface DailyItem {
  id: string;
  field: DefenseField;
  reason: PickReason;
  /** Variant id’lari ko‘rsatiladigan tartibda */
  order: string[];
}

export interface SelectInput {
  pool: readonly QuizQuestion[];
  review?: ReviewBook;
  mastery?: Mastery;
  day: string;
}

const toItem = (q: QuizQuestion, reason: PickReason, seed: string): DailyItem => ({
  id: q.id,
  field: TOPIC_FIELD[q.topic],
  reason,
  order: shuffle(
    q.options.map((o) => o.id),
    seededRng(`${seed}:${q.id}`),
  ),
});

/** Kun va progress bir xil bo‘lsa — to‘plam ham bir xil */
export function buildDailySet({ pool, review, mastery, day }: SelectInput): DailyItem[] {
  const byId = new Map(pool.map((q) => [q.id, q]));
  const picked = new Map<string, DailyItem>();
  const take = (q: QuizQuestion, reason: PickReason) => picked.set(q.id, toItem(q, reason, day));

  dueQuestions(review, day)
    .flatMap((id) => byId.get(id) ?? [])
    .slice(0, MAX_REVIEW)
    .forEach((q) => take(q, 'review'));

  const rng = seededRng(day);
  const mixed = shuffle([...byId.values()], rng);
  // Daftardagi savol o‘z kunini kutadi: muddatidan oldingi to‘g‘ri javob hisoblanmaydi
  const fresh = mixed.filter((q) => !review?.[q.id]);

  const weakest = shuffle(FIELDS, rng).sort((a, b) => fieldLevel(mastery, a) - fieldLevel(mastery, b));
  let weakLeft = MAX_WEAK;
  for (const field of weakest) {
    if (!weakLeft || picked.size >= DAILY_SIZE) break;
    const q = fresh.find((c) => TOPIC_FIELD[c.topic] === field && !picked.has(c.id));
    if (!q) continue;
    take(q, mastery?.[field]?.total ? 'weak' : 'untried');
    weakLeft--;
  }

  while (picked.size < DAILY_SIZE) {
    const used = new Set([...picked.values()].map((i) => i.field));
    const left = (from: QuizQuestion[]) => from.filter((q) => !picked.has(q.id));
    const rest = left(fresh);
    const q = rest.find((c) => !used.has(TOPIC_FIELD[c.topic])) ?? rest[0] ?? left(mixed)[0];
    if (!q) break;
    take(q, review?.[q.id] ? 'review' : 'mix');
  }
  return [...picked.values()];
}

/** Qo‘shimcha mashq: avval muddati kelganlar, keyin daftardagi qolgan savollar */
export function buildPracticeSet({ pool, review, day }: SelectInput, rng: () => number): DailyItem[] {
  const due = new Set(dueQuestions(review, day));
  return shuffle(
    pool.filter((q) => review?.[q.id]),
    rng,
  )
    .sort((a, b) => Number(due.has(b.id)) - Number(due.has(a.id)))
    .slice(0, DAILY_SIZE)
    .map((q) => toItem(q, 'review', String(rng())));
}
