import { beforeEach, describe, expect, it } from 'vitest';
import { QUIZ_QUESTIONS, type QuizQuestion } from '../src/content/quiz/questions';
import { calendarWeeks, summarizeBook, weekdayIndex } from '../src/daily/calendar';
import { seededRng } from '../src/daily/random';
import { buildDailySet, buildPracticeSet, DAILY_SIZE, MAX_REVIEW } from '../src/daily/select';
import { advance, checkAnswers, dailyResult, loadDailySession, pick, restoreSession, saveDailySession, startSession } from '../src/daily/session';
import { addDays } from '../src/progress/dates';
import { TOPIC_FIELD } from '../src/progress/mastery';
import type { ReviewBook } from '../src/progress/review';
import { FIELDS } from '../src/types/activity';

const TODAY = '2026-12-25';
const pool = QUIZ_QUESTIONS;
const book = (n: number, due: string): ReviewBook => Object.fromEntries(pool.slice(0, n).map((q) => [q.id, { box: 0, due }]));
const ids = (items: { id: string }[]) => items.map((i) => i.id);

describe('kunlik to‘plam', () => {
  it('bir xil kun va progress — bir xil to‘plam; boshqa kuni boshqacha', () => {
    const input = { pool, review: book(2, TODAY), day: TODAY };
    expect(buildDailySet(input)).toEqual(buildDailySet(input));
    const sets = Array.from({ length: 10 }, (_, i) => ids(buildDailySet({ pool, day: addDays(TODAY, i) })).join());
    expect(new Set(sets).size).toBeGreaterThan(5);
  });

  it('har kuni 5 ta takrorlanmas savol', () => {
    for (let i = 0; i < 60; i++) {
      const set = buildDailySet({ pool, review: book(i % 9, TODAY), day: addDays(TODAY, i) });
      expect(new Set(ids(set)).size).toBe(DAILY_SIZE);
    }
  });

  it('muddati kelgan xatolar birinchi, lekin uchtadan ko‘p emas', () => {
    const review = book(6, addDays(TODAY, -1));
    const set = buildDailySet({ pool, review, day: TODAY });
    expect(set.slice(0, MAX_REVIEW).every((i) => i.reason === 'review' && review[i.id])).toBe(true);
    expect(set.slice(MAX_REVIEW).some((i) => review[i.id])).toBe(false);
  });

  it('muddati kelmagan va ro‘yxatdan olib tashlangan savollar tushmaydi', () => {
    const review: ReviewBook = { ...book(4, addDays(TODAY, 2)), 'yoq-savol': { box: 0, due: TODAY } };
    const set = buildDailySet({ pool, review, day: TODAY });
    expect(set).toHaveLength(DAILY_SIZE);
    expect(set.some((i) => review[i.id])).toBe(false);
  });

  it('eng zaif ikki sohadan bittadan savol va to‘g‘ri sabab', () => {
    const mastery = Object.fromEntries(FIELDS.map((f) => [f, { ok: 10, total: 10 }]));
    mastery.accounts = { ok: 2, total: 10 };
    delete mastery.data;
    const set = buildDailySet({ pool, mastery, day: TODAY });
    expect(set.slice(0, 2).map((i) => [i.field, i.reason])).toEqual([
      ['data', 'untried'],
      ['accounts', 'weak'],
    ]);
    expect(set.slice(2).every((i) => i.reason === 'mix')).toBe(true);
  });

  it('kichik ro‘yxatda ham ishlaydi, variantlar yo‘qolmaydi', () => {
    const small = pool.slice(0, 3);
    const set = buildDailySet({ pool: small, review: book(3, addDays(TODAY, 3)), day: TODAY });
    expect(set).toHaveLength(3);
    for (const item of set)
      expect([...item.order].sort()).toEqual(
        small
          .find((q) => q.id === item.id)!
          .options.map((o) => o.id)
          .sort(),
      );
    expect(buildDailySet({ pool: [], day: TODAY })).toEqual([]);
  });

  it('to‘g‘ri javob bir joyda turib qolmaydi', () => {
    const places = new Set<number>();
    for (let i = 0; i < 20; i++) {
      for (const item of buildDailySet({ pool, day: addDays(TODAY, i) })) places.add(item.order.indexOf(pool.find((q) => q.id === item.id)!.correct));
    }
    expect(places.size).toBe(4);
  });

  it('qo‘shimcha mashq faqat daftardan, muddati kelganlar oldin', () => {
    const review = { ...book(7, addDays(TODAY, 3)), [pool[6]!.id]: { box: 1, due: TODAY } } as ReviewBook;
    const set = buildPracticeSet({ pool, review, day: TODAY }, seededRng('x'));
    expect(set).toHaveLength(DAILY_SIZE);
    expect(set[0]!.id).toBe(pool[6]!.id);
    expect(set.every((i) => review[i.id])).toBe(true);
    expect(buildPracticeSet({ pool, day: TODAY }, seededRng('x'))).toEqual([]);
  });
});

describe('mashq sessiyasi', () => {
  beforeEach(() => sessionStorage.clear());
  const begin = () => startSession('daily', TODAY, buildDailySet({ pool, day: TODAY }));
  const question = (id: string): QuizQuestion => pool.find((q) => q.id === id)!;

  it('javob o‘zgarmaydi, javobsiz oldinga o‘tilmaydi, natija aniq sanaladi', () => {
    let s = begin();
    expect(advance(s)).toBe(s);
    expect(pick(s, 'yoq')).toBe(s);
    s.items.forEach((item, i) => {
      const { correct, options } = question(item.id);
      const wrong = options.find((o) => o.id !== correct)!.id;
      s = pick(s, i === 0 ? wrong : correct);
      expect(pick(s, i === 0 ? correct : wrong)).toBe(s);
      s = advance(s);
    });
    expect(s.phase).toBe('done');
    const checked = checkAnswers(s, pool);
    expect(checked[0]).toEqual({ questionId: s.items[0]!.id, topic: question(s.items[0]!.id).topic, correct: false });
    expect(TOPIC_FIELD[checked[0]!.topic]).toBe(s.items[0]!.field);
    expect(dailyResult(checked, TODAY, new Date())).toMatchObject({ kind: 'daily', id: TODAY, score: 4, maxScore: 5, stars: 2, answers: [] });
  });

  it('yangilashdan keyin davom etadi; eskirgan yoki buzilgani tashlab yuboriladi', () => {
    const s = pick(begin(), begin().items[0]!.order[0]!);
    saveDailySession(s);
    expect(loadDailySession(TODAY, pool)).toEqual(s);
    expect(loadDailySession(addDays(TODAY, 1), pool)).toBeNull();
    expect(restoreSession({ ...s, index: 9 }, TODAY, pool)).toBeNull();
    expect(restoreSession({ ...s, answers: {} }, TODAY, pool)).toBeNull();
    expect(
      restoreSession(
        s,
        TODAY,
        pool.filter((q) => q.id !== s.items[2]!.id),
      ),
    ).toBeNull();
    sessionStorage.setItem('raqamli-qalqon:session:daily', '{buzuq');
    expect(loadDailySession(TODAY, pool)).toBeNull();
  });
});

describe('kalendar va daftar', () => {
  it('besh hafta dushanbadan boshlanadi va bugungi hafta bilan tugaydi', () => {
    expect(weekdayIndex('2026-12-21')).toBe(0);
    expect(weekdayIndex('2026-12-27')).toBe(6);
    const weeks = calendarWeeks(['2026-12-24', '2026-11-23'], TODAY);
    expect(weeks).toHaveLength(5);
    expect(weeks[0]![0]).toEqual({ day: '2026-11-23', done: true, when: 'past' });
    expect(weeks[4]!.map((d) => d.when)).toEqual(['past', 'past', 'past', 'past', 'today', 'future', 'future']);
    expect(weeks[4]![3]!.done).toBe(true);
  });

  it('qaytish kunlari jamlanadi, noma’lum savol sanalmaydi', () => {
    const [a, b, c] = pool.map((q) => q.id) as [string, string, string];
    const review: ReviewBook = {
      [a]: { box: 0, due: addDays(TODAY, -4) },
      [b]: { box: 1, due: addDays(TODAY, 3) },
      [c]: { box: 1, due: addDays(TODAY, 3) },
      yoq: { box: 0, due: TODAY },
    };
    expect(summarizeBook(review, pool, TODAY)).toEqual({ total: 3, dueNow: 1, upcoming: [{ day: addDays(TODAY, 3), count: 2 }] });
  });
});
