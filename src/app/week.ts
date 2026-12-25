/** Haftalik reyting davri: dushanba 00:00, Toshkent vaqti (UTC+5, yozgi vaqt yo‘q). Serverdagi private.week_start bilan bir xil. */
const OFFSET = 5 * 3_600_000;
const DAY = 86_400_000;
const WEEK = 7 * DAY;
/** 1970-01-05 — dushanba */
const FIRST_MONDAY = 4 * DAY;

export interface Week {
  start: number;
  end: number;
}

export function weekOf(now: number): Week {
  const local = now + OFFSET - FIRST_MONDAY;
  const start = Math.floor(local / WEEK) * WEEK + FIRST_MONDAY - OFFSET;
  return { start, end: start + WEEK };
}

/** Toshkentdagi kun va oy (0–11) */
export function tashkentDate(at: number): { day: number; month: number } {
  const d = new Date(at + OFFSET);
  return { day: d.getUTCDate(), month: d.getUTCMonth() };
}
