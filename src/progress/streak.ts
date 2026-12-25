import { addDays } from './dates';

export const MAX_DAYS = 400;

export function addDay(days: readonly string[] | undefined, day: string): string[] {
  return [...new Set([...(days ?? []), day])].sort().slice(-MAX_DAYS);
}

/** Ketma-ket kunlar. Bugun hali mashq qilinmagan bo‘lsa, kechagacha bo‘lgan seriya saqlanib turadi. */
export function currentStreak(days: readonly string[] | undefined, today: string): number {
  const set = new Set(days);
  let day = set.has(today) ? today : addDays(today, -1);
  let n = 0;
  while (set.has(day)) {
    n++;
    day = addDays(day, -1);
  }
  return n;
}

export function longestStreak(days: readonly string[] | undefined): number {
  let best = 0;
  let run = 0;
  let prev = '';
  for (const day of [...new Set(days)].sort()) {
    run = prev && addDays(prev, 1) === day ? run + 1 : 1;
    best = Math.max(best, run);
    prev = day;
  }
  return best;
}
