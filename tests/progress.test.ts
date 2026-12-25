import { beforeEach, describe, expect, it } from 'vitest';
import { useGameStore } from '../src/app/store';
import { readPending } from '../src/app/sync';
import { createDefaultProgress, loadProgress, STORAGE_KEY } from '../src/persistence/storage';
import { applyActivity, starsFor } from '../src/progress/activities';
import { addDays, dayKey } from '../src/progress/dates';
import { addAnswers, fieldLevel, weakestField } from '../src/progress/mastery';
import { dueQuestions, reviewAnswer } from '../src/progress/review';
import { addDay, currentStreak, longestStreak } from '../src/progress/streak';
import type { ActivityResult } from '../src/types/activity';

const result = (patch: Partial<ActivityResult> = {}): ActivityResult => ({
  kind: 'soc',
  id: 's1',
  score: 80,
  maxScore: 100,
  stars: 2,
  finishedAt: '2026-12-25T10:00:00.000Z',
  ...patch,
});

describe('sana va seriya', () => {
  it('oy va yil chegarasidan o‘tadi', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28');
  });

  it('bugun mashq qilinmagan bo‘lsa ham kechagi seriya yo‘qolmaydi, ikki kun o‘tsa — uziladi', () => {
    const days = ['2026-12-22', '2026-12-23', '2026-12-24'];
    expect(currentStreak(days, '2026-12-24')).toBe(3);
    expect(currentStreak(days, '2026-12-25')).toBe(3);
    expect(currentStreak(days, '2026-12-26')).toBe(0);
    expect(longestStreak([...days, '2026-12-01'])).toBe(3);
    expect(addDay(days, '2026-12-24')).toEqual(days);
  });
});

describe('xatolar daftari', () => {
  it('xato savol 1, 3, 7 kundan keyin qaytadi va uch marta to‘g‘ri javobdan so‘ng chiqadi', () => {
    let book = reviewAnswer(undefined, 'q', false, '2026-12-01');
    expect(book.q).toEqual({ box: 0, due: '2026-12-02' });
    expect(reviewAnswer(book, 'q', true, '2026-12-01')).toEqual(book);
    book = reviewAnswer(book, 'q', true, '2026-12-02');
    expect(book.q).toEqual({ box: 1, due: '2026-12-05' });
    book = reviewAnswer(book, 'q', true, '2026-12-05');
    expect(dueQuestions(book, '2026-12-11')).toEqual([]);
    expect(dueQuestions(book, '2026-12-12')).toEqual(['q']);
    expect(reviewAnswer(book, 'q', true, '2026-12-12')).toEqual({});
  });
});

describe('mahorat', () => {
  it('bitta to‘g‘ri javob to‘liq daraja bermaydi, so‘nggi javoblar ko‘proq ta’sir qiladi', () => {
    expect(fieldLevel(addAnswers(undefined, [{ field: 'cloud', ok: true }]), 'cloud')).toBeCloseTo(0.1);
    const many = (ok: boolean, n: number) => Array.from({ length: n }, () => ({ field: 'cloud' as const, ok }));
    const good = addAnswers(undefined, many(true, 60));
    expect(fieldLevel(good, 'cloud')).toBe(1);
    expect(fieldLevel(addAnswers(good, many(false, 30)), 'cloud')).toBeLessThan(0.4);
    expect(weakestField(good)).not.toBe('cloud');
  });
});

describe('mashg‘ulot natijasi', () => {
  beforeEach(() => {
    localStorage.clear();
    useGameStore.setState({ progress: createDefaultProgress() });
  });

  it('eng yaxshi natija pasaymaydi', () => {
    const bests = applyActivity(applyActivity(undefined, result()), result({ score: 20, stars: 0 }));
    expect(bests['soc:s1']).toMatchObject({ score: 80, stars: 2, attempts: 2 });
    expect([starsFor(90, 100), starsFor(70, 100), starsFor(45, 100), starsFor(44, 100)]).toEqual([3, 2, 1, 0]);
  });

  it('saqlanadi, navbatga tushadi va kunlik mashq seriyani boshlaydi', () => {
    const now = new Date().toISOString();
    useGameStore.getState().finishActivity(result({ kind: 'daily', id: dayKey(), finishedAt: now, answers: [{ field: 'incident', ok: true }] }));
    const saved = loadProgress();
    expect(saved.dailyDays).toEqual([dayKey()]);
    expect(saved.mastery?.incident).toEqual({ ok: 1, total: 1 });
    expect(readPending()[0]?.kind).toBe('activity');
  });

  it('ball chegarasi nol bo‘lgan natija saqlanmaydi', () => {
    useGameStore.getState().finishActivity(result({ score: 0, maxScore: 0 }));
    expect(useGameStore.getState().progress.activities).toBeUndefined();
    expect(readPending()).toEqual([]);
  });

  it('buzilgan yangi maydonlar eski progressni o‘chirib yubormaydi', () => {
    const base = { ...createDefaultProgress(), selectedCharacter: 'guli' };
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...base, activities: 5, dailyDays: ['kecha'], review: { q: 1 }, mastery: { hakerlik: 1 } }));
    const p = loadProgress();
    expect(p.selectedCharacter).toBe('guli');
    expect(p.activities).toBeUndefined();
    expect(p.dailyDays ?? []).toEqual([]);
  });
});
