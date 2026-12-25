import { beforeEach, describe, expect, it } from 'vitest';
import { saveEarnedSeals } from '../src/app/background';
import { useGameStore } from '../src/app/store';
import { readPending } from '../src/app/sync';
import { createDefaultProgress, loadProgress, STORAGE_KEY } from '../src/persistence/storage';

const store = () => useGameStore.getState();
const shift = { kind: 'soc', id: 'tong', score: 90, maxScore: 100, stars: 3, finishedAt: '2026-12-25T06:00:00.000Z' } as const;

beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
  useGameStore.setState({ progress: createDefaultProgress() });
});

describe('umumiy kompyuter: progress egasi', () => {
  it('mehmon progressi birinchi kirgan odamga o‘tadi', () => {
    store().finishActivity(shift);
    store().adoptOwner('ali');
    expect(store().progress.activities?.['soc:tong']?.score).toBe(90);
  });

  it('boshqa odam kirsa toza boshlaydi, qaytgan egasi esa o‘zinikini topadi', () => {
    store().adoptOwner('ali');
    store().finishActivity(shift);
    store().keepSeals(['first-mission']);
    sessionStorage.setItem('raqamli-qalqon:session:soc', '{}');
    store().adoptOwner('vali');
    expect(store().progress.activities).toBeUndefined();
    expect(store().progress.seals).toBeUndefined();
    expect(sessionStorage.getItem('raqamli-qalqon:session:soc')).toBeNull();
    store().adoptOwner('ali');
    expect(store().progress.seals).toEqual(['first-mission']);
    expect(loadProgress().ownerId).toBe('ali');
  });

  it('yuborilmagan natijada egasi yoziladi', () => {
    store().adoptOwner('ali');
    store().finishActivity(shift);
    expect(readPending()[0]?.owner).toBe('ali');
  });
});

describe('saqlangan ma’lumot chidamliligi', () => {
  it('bitta buzuq yozuv qolganlarini o‘chirmaydi', () => {
    const best = { score: 1, maxScore: 2, stars: 1, attempts: 1, lastAt: '' };
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        ...createDefaultProgress(),
        activities: { 'soc:tong': best, 'soc:kun': 5 },
        dailyDays: ['2026-12-01', 'kecha'],
        mastery: { phishing: { ok: 1, total: 2 }, hakerlik: { ok: 1, total: 1 } },
      }),
    );
    const p = loadProgress();
    expect(p.activities).toEqual({ 'soc:tong': best });
    expect(p.dailyDays).toEqual(['2026-12-01']);
    expect(p.mastery).toEqual({ phishing: { ok: 1, total: 2 } });
  });

  it('kunlik mashq boshlangan kuniga yoziladi', () => {
    store().finishActivity({ ...shift, kind: 'daily', id: '2026-12-24' });
    expect(store().progress.dailyDays).toEqual(['2026-12-24']);
  });

  it('afsonalar takrorlash daftariga tushmaydi, qalqonga esa qo‘shiladi', () => {
    store().recordAnswers([{ questionId: 'myth-1', topic: 'phishing', correct: false }], false);
    expect(store().progress.review).toBeUndefined();
    expect(store().progress.mastery?.phishing?.total).toBe(1);
  });

  it('muhr sahifa ochilmasdan saqlanadi', async () => {
    for (let d = 10; d < 24; d++) store().finishActivity({ ...shift, kind: 'daily', id: `2026-12-${d}` });
    await saveEarnedSeals();
    expect(store().progress.seals?.length).toBeGreaterThan(0);
  });
});
