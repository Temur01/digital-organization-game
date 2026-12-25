import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { PendingItem } from '../src/app/sync';

type Row = Record<string, unknown>;
// Soxta PostgREST: javobda ko‘pi bilan `maxRows` qator beradi, yo‘q jadvalga PGRST205 qaytaradi
const server = {
  tables: {} as Record<string, Row[] | undefined>,
  errors: {} as Record<string, { code: string }>,
  writes: [] as string[],
  reads: [] as string[],
  maxRows: 1000,
  onWrite: () => {},
};
const MISSING = { code: 'PGRST205' };
vi.mock('../src/lib/supabase', () => ({
  isBackendConfigured: true,
  supabase: {
    auth: { getSession: async () => ({ data: { session: { user: { id: 'u1' } } } }) },
    from: (table: string) => ({
      upsert: async (row: Row) => {
        server.writes.push(table);
        server.onWrite();
        const error = server.errors[table] ?? (server.tables[table] ? null : MISSING);
        if (!error) server.tables[table]!.push(row);
        return { error };
      },
      select: () => ({
        order: () => ({
          range: async (from: number, to: number) => {
            server.reads.push(table);
            const rows = server.tables[table];
            if (!rows || server.errors[table]) return { data: null, count: null, error: server.errors[table] ?? MISSING };
            return { data: [...rows].reverse().slice(from, Math.min(to + 1, from + server.maxRows)), count: rows.length, error: null };
          },
        }),
      }),
    }),
  },
}));

const { PENDING_KEY, enqueueResult, flushPending, pullServerBest, readPending } = await import('../src/app/sync');
const { useGameStore } = await import('../src/app/store');
const { createDefaultProgress } = await import('../src/persistence/storage');

const at = (n: number) => new Date(Date.UTC(2026, 11, 21, 6, 0, n)).toISOString();
const quiz = (n: number): PendingItem => ({
  kind: 'quiz',
  data: { quizId: 'q', score: n, maxScore: 154, correct: 5, total: 10, bestStreak: 1, durationMs: 1, answers: {}, finishedAt: at(n) },
});
const lab = (n: number): PendingItem => ({ kind: 'activity', data: { kind: 'lab', id: `l${n}`, score: 5, maxScore: 10, stars: 1, finishedAt: at(n) } });
const seed = (items: PendingItem[]) => localStorage.setItem(PENDING_KEY, JSON.stringify(items));
const kinds = () => readPending().map((i) => i.kind);
const activityRow = (over: Row): Row => ({ kind: 'soc', activity_id: 'a', score: 5, max_score: 10, stars: 1, finished_at: at(1), ...over });

beforeEach(() => {
  localStorage.clear();
  Object.assign(server, {
    tables: { mission_results: [], quiz_results: [], activity_results: [] },
    errors: {},
    writes: [],
    reads: [],
    maxRows: 1000,
    onWrite: () => {},
  });
  useGameStore.setState({ progress: createDefaultProgress() });
});

describe('navbat', () => {
  it('hamma turdagi natija yuboriladi va navbat bo‘shaydi', async () => {
    seed([quiz(1), lab(2)]);
    expect(await flushPending()).toBe(2);
    expect(readPending()).toEqual([]);
    expect(server.tables.activity_results).toEqual([{ user_id: 'u1', kind: 'lab', activity_id: 'l2', score: 5, max_score: 10, stars: 1, finished_at: at(2) }]);
  });

  it('jadval yo‘q bo‘lsa: bir marta so‘raladi, boshqa natijalar ketadi, mashg‘ulotlar keyinga qoladi', async () => {
    server.tables.activity_results = undefined;
    seed([lab(1), lab(2), quiz(3), lab(4)]);
    expect(await flushPending()).toBe(1);
    expect(server.writes).toEqual(['activity_results', 'quiz_results']);
    expect(kinds()).toEqual(['activity', 'activity', 'activity']);
    // Migratsiya qo‘llangach keyingi urinishda yetib boradi
    server.tables.activity_results = [];
    expect(await flushPending()).toBe(3);
    expect(readPending()).toEqual([]);
  });

  it('bitta natija rad etilsa, qolganlari baribir yuboriladi', async () => {
    server.errors.activity_results = { code: '23514' };
    seed([lab(1), lab(2), quiz(3)]);
    expect(await flushPending()).toBe(1);
    expect(server.writes).toHaveLength(3);
    expect(kinds()).toEqual(['activity', 'activity']);
  });

  it('navbat to‘lganda mashg‘ulotlar missiya va sinov natijasini siqib chiqarmaydi', async () => {
    server.tables = {};
    seed([quiz(1), quiz(2), ...Array.from({ length: 198 }, (_, i) => lab(i + 3))]);
    enqueueResult(lab(500));
    enqueueResult(quiz(501));
    await flushPending();
    const left = readPending();
    expect(left).toHaveLength(200);
    expect(left.filter((i) => i.kind === 'quiz')).toHaveLength(3);
    expect(left.at(-2)).toEqual(lab(500));
    expect(left).not.toContainEqual(lab(3));
  });

  it('yuborish paytida qo‘shilgan natija, navbat to‘la bo‘lsa ham, yo‘qolmaydi', async () => {
    server.tables.activity_results = undefined;
    seed([...Array.from({ length: 199 }, (_, i) => lab(i)), quiz(900)]);
    server.onWrite = () => {
      server.onWrite = () => {};
      enqueueResult(quiz(901));
    };
    await flushPending();
    expect(readPending()).toContainEqual(quiz(901));
    expect(readPending()).not.toContainEqual(quiz(900));
  });
});

describe('serverdan tiklash', () => {
  it('1000 dan ko‘p qatorni ham, server chegarasi kichik bo‘lsa ham to‘liq o‘qiydi', async () => {
    server.maxRows = 400;
    server.tables.mission_results = Array.from({ length: 1001 }, (_, i) => ({ mission_id: 'm1-phishing', outcome: 'passed', score: i, stars: 2 }));
    const best = await pullServerBest();
    expect(best?.missions['m1-phishing']).toEqual({ bestScore: 1000, bestStars: 2, attempts: 1001, passed: true });
    expect(server.reads.filter((t) => t === 'mission_results')).toHaveLength(3);
  });

  it('mashg‘ulotlar: nisbati yaxshi natija, urinishlar soni va kunlik mashq kunlari', async () => {
    server.tables.activity_results = [
      activityRow({ score: 9, stars: 3, finished_at: '2026-12-22T06:00:00+00:00' }),
      activityRow({ score: 50, max_score: 100, finished_at: '2026-12-21T06:00:00+00:00' }),
      activityRow({ kind: 'daily', activity_id: '2026-12-05', finished_at: at(5) }),
      activityRow({ kind: 'daily', activity_id: '2026-12-06', finished_at: at(6) }),
    ];
    const best = await pullServerBest();
    expect(best?.activities?.['soc:a']).toEqual({ score: 9, maxScore: 10, stars: 3, attempts: 2, lastAt: '2026-12-22T06:00:00.000Z' });
    expect(best?.dailyDays).toEqual(['2026-12-05', '2026-12-06']);
  });

  it('mashg‘ulot jadvali yo‘q bo‘lsa, missiyalar baribir tiklanadi', async () => {
    server.tables.activity_results = undefined;
    server.tables.mission_results = [{ mission_id: 'm1-phishing', outcome: 'passed', score: 40, stars: 2 }];
    const best = await pullServerBest();
    expect(best?.missions['m1-phishing']?.passed).toBe(true);
    expect(best?.activities).toBeUndefined();
    useGameStore.setState((s) => ({ progress: { ...s.progress, dailyDays: ['2026-12-01'] } }));
    useGameStore.getState().mergeServerProgress(best!);
    expect(useGameStore.getState().progress.dailyDays).toEqual(['2026-12-01']);
  });

  it('missiyalarni o‘qib bo‘lmasa, hech narsa birlashtirilmaydi', async () => {
    server.errors.mission_results = { code: '500' };
    expect(await pullServerBest()).toBeNull();
  });

  it('birlashtirish brauzerdagi natijani pasaytirmaydi, yetishmaganini qo‘shadi', () => {
    const base = { attempts: 2, lastAt: at(1) };
    useGameStore.setState((s) => ({
      progress: {
        ...s.progress,
        activities: { 'soc:a': { ...base, score: 9, maxScore: 10, stars: 2 }, 'lab:l': { ...base, score: 1, maxScore: 10, stars: 0 } },
        dailyDays: ['2026-12-20', '2026-12-22'],
      },
    }));
    useGameStore.getState().mergeServerProgress({
      missions: {},
      quizBest: 0,
      activities: { 'soc:a': { score: 80, maxScore: 100, stars: 3, attempts: 5, lastAt: at(9) }, 'case:c': { ...base, score: 3, maxScore: 10, stars: 0 } },
      dailyDays: ['2026-12-21', '2026-12-22'],
    });
    const p = useGameStore.getState().progress;
    expect(p.activities?.['soc:a']).toEqual({ score: 9, maxScore: 10, stars: 3, attempts: 5, lastAt: at(9) });
    expect(Object.keys(p.activities ?? {}).sort()).toEqual(['case:c', 'lab:l', 'soc:a']);
    expect(p.dailyDays).toEqual(['2026-12-20', '2026-12-21', '2026-12-22']);
  });
});
