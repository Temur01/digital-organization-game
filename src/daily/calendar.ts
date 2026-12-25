import type { QuizQuestion } from '../content/quiz/questions';
import { addDays } from '../progress/dates';
import type { ReviewBook } from '../progress/review';

export const CALENDAR_WEEKS = 5;

export interface CalendarDay {
  day: string;
  done: boolean;
  when: 'past' | 'today' | 'future';
}

/** Dushanba — 0 */
export function weekdayIndex(day: string): number {
  const [y, m, d] = day.split('-').map(Number);
  return (new Date(y!, m! - 1, d!).getDay() + 6) % 7;
}

/** Oxirgi hafta — bugungi hafta; har qator dushanbadan boshlanadi */
export function calendarWeeks(days: readonly string[] | undefined, today: string): CalendarDay[][] {
  const done = new Set(days);
  const first = addDays(today, -weekdayIndex(today) - 7 * (CALENDAR_WEEKS - 1));
  return Array.from({ length: CALENDAR_WEEKS }, (_, w) =>
    Array.from({ length: 7 }, (_, d) => {
      const day = addDays(first, w * 7 + d);
      return { day, done: done.has(day), when: day === today ? 'today' : day < today ? 'past' : 'future' };
    }),
  );
}

export interface BookSummary {
  total: number;
  dueNow: number;
  /** Keyingi qaytishlar, sana bo‘yicha */
  upcoming: { day: string; count: number }[];
}

/** Savollar ro‘yxatidan olib tashlangan id’lar sanalmaydi */
export function summarizeBook(book: ReviewBook | undefined, pool: readonly QuizQuestion[], today: string): BookSummary {
  const known = new Set(pool.map((q) => q.id));
  const cards = Object.entries(book ?? {}).flatMap(([id, c]) => (known.has(id) ? [c] : []));
  const byDay = new Map<string, number>();
  for (const c of cards) {
    if (c.due > today) byDay.set(c.due, (byDay.get(c.due) ?? 0) + 1);
  }
  return {
    total: cards.length,
    dueNow: cards.filter((c) => c.due <= today).length,
    upcoming: [...byDay].sort(([a], [b]) => a.localeCompare(b)).map(([day, count]) => ({ day, count })),
  };
}
