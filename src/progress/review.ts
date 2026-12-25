import type { ReviewCard } from '../types/activity';
import { addDays } from './dates';

/** Quti → necha kundan keyin qaytadi */
export const INTERVALS = [1, 3, 7] as const;

export type ReviewBook = Record<string, ReviewCard>;

/** Xato — birinchi qutiga; muddati kelgan savolga to‘g‘ri javob — keyingi qutiga; oxirgi qutidan — daftardan chiqadi. */
export function reviewAnswer(book: ReviewBook | undefined, questionId: string, correct: boolean, today: string): ReviewBook {
  const next = { ...book };
  const card = next[questionId];
  if (!correct) next[questionId] = { box: 0, due: addDays(today, INTERVALS[0]) };
  // Muddatidan oldingi to‘g‘ri javob hisoblanmaydi: hozirgina o‘qilgan izoh — hali esda qolgani emas
  else if (card && card.due <= today) {
    if (card.box === 2) delete next[questionId];
    else {
      const box = (card.box + 1) as ReviewCard['box'];
      next[questionId] = { box, due: addDays(today, INTERVALS[box]) };
    }
  }
  return next;
}

/** Bugun takrorlanadigan savollar: eng eskisi birinchi */
export function dueQuestions(book: ReviewBook | undefined, today: string): string[] {
  return Object.entries(book ?? {})
    .filter(([, c]) => c.due <= today)
    .sort(([a, x], [b, y]) => x.due.localeCompare(y.due) || a.localeCompare(b))
    .map(([id]) => id);
}
