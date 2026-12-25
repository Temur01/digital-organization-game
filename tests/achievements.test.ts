import { describe, expect, it } from 'vitest';
import { achievementsOf, CASE_IDS, certificateStatus, GROUPS, LAB_IDS, nearest, SOC_IDS, type AchievementId } from '../src/achievements/engine';
import { girihBorder, starPath } from '../src/achievements/girih';
import { QUIZ_PACKS } from '../src/content/quiz/packs';
import { ACHIEVEMENT_TEXT, GROUP_TEXT } from '../src/content/uz/achievements';
import { MISSION_LIST } from '../src/missions/data';
import { createDefaultProgress } from '../src/persistence/storage';
import { addDays } from '../src/progress/dates';
import { HUNT_ID } from '../src/quiz/hunt';
import { FIELDS } from '../src/types/activity';
import type { LocalProgress } from '../src/types/models';

const get = (p: LocalProgress, id: AchievementId) => achievementsOf(p).find((a) => a.id === id)!;
const mastery = (ok: number) => Object.fromEntries(FIELDS.map((f) => [f, { ok, total: 10 }]));

function played(count: number, firstOutcome: 'safe' | 'risky' = 'safe'): LocalProgress {
  const p = createDefaultProgress();
  for (const m of MISSION_LIST.slice(0, count)) {
    p.missions[m.id] = {
      status: 'completed',
      attempts: 1,
      bestScore: 10,
      bestStars: 3,
      lastResult: {
        missionId: m.id,
        outcome: 'passed',
        score: 10,
        maxScore: 10,
        stars: 3,
        cluesFound: Object.keys(m.clues),
        decisions: [{ decisionId: 'd', firstChoiceId: 'c', firstOutcome, finalChoiceId: 'c', attempts: 1 }],
        finishedAt: '2026-12-25T10:00:00.000Z',
      },
    };
  }
  return p;
}

function everything(): LocalProgress {
  const best = { score: 10, maxScore: 10, stars: 3 as const, attempts: 1, lastAt: '2026-12-25T10:00:00.000Z' };
  const keys = [...SOC_IDS.map((i) => `soc:${i}`), ...CASE_IDS.map((i) => `case:${i}`), ...LAB_IDS.map((i) => `lab:${i}`)];
  return {
    ...played(14),
    quizBests: Object.fromEntries([...QUIZ_PACKS.map((q) => q.id), HUNT_ID].map((id) => [id, 9999])),
    activities: Object.fromEntries(keys.map((k) => [k, best])),
    dailyDays: Array.from({ length: 30 }, (_, i) => addDays('2026-11-01', i)),
    mastery: mastery(10),
  };
}

describe('yutuqlar', () => {
  it('18–24 ta, id va nomlar takrorlanmas, har guruhda bor, matni to‘liq', () => {
    const list = achievementsOf(createDefaultProgress());
    expect(list.length).toBeGreaterThanOrEqual(18);
    expect(list.length).toBeLessThanOrEqual(24);
    expect(new Set(list.map((a) => a.id)).size).toBe(list.length);
    expect(new Set(list.map((a) => ACHIEVEMENT_TEXT[a.id].name)).size).toBe(list.length);
    for (const g of GROUPS) {
      expect(GROUP_TEXT[g].name).toBeTruthy();
      expect(list.some((a) => a.group === g)).toBe(true);
    }
  });

  it('yangi o‘yinchida hech biri yo‘q, hammasini bajarganda — barchasi olinadi', () => {
    expect(achievementsOf(createDefaultProgress()).filter((a) => a.earned || a.value > 0)).toEqual([]);
    expect(achievementsOf(everything()).filter((a) => !a.earned)).toEqual([]);
  });

  it('missiya hisobi va birinchi tanlov', () => {
    expect(get(played(7), 'mission-half')).toMatchObject({ value: 7, target: 7, earned: true });
    expect(get(played(7), 'mission-all')).toMatchObject({ value: 7, target: 14, earned: false });
    expect(get(played(7), 'stars-half').earned).toBe(true);
    expect(get(played(7), 'clean-seven').earned).toBe(true);
    expect(get(played(7, 'risky'), 'clean-one').earned).toBe(false);
  });

  it('nol yulduzli mashg‘ulot sanalmaydi, seriya uzilgandan keyin ham yutuq qoladi', () => {
    const best = { score: 1, maxScore: 10, stars: 0 as const, attempts: 1, lastAt: 'x' };
    const p = { ...createDefaultProgress(), activities: { 'case:kamera': best }, dailyDays: ['2026-01-01', '2026-01-02', '2026-01-03'] };
    expect(get(p, 'case-first').earned).toBe(false);
    expect(get({ ...p, activities: { 'case:kamera': { ...best, stars: 1 } } }, 'case-first').earned).toBe(true);
    expect(get(p, 'streak-three').earned).toBe(true);
  });

  it('serverdan faqat umumiy rekord kelsa ham sinov hisobga olinadi', () => {
    expect(get({ ...createDefaultProgress(), quizBest: 80 }, 'quiz-first').earned).toBe(true);
  });

  it('eng yaqinlari — boshlangan, lekin olinmaganlar', () => {
    const near = nearest(achievementsOf(played(13)));
    expect(near.length).toBeLessThanOrEqual(3);
    expect(near.map((a) => a.id)).toContain('mission-all');
    expect(near.every((a) => !a.earned && a.value > 0)).toBe(true);
    expect(nearest(achievementsOf(createDefaultProgress()))).toEqual([]);
  });
});

describe('sertifikat', () => {
  it('ikkala shart ham kerak', () => {
    expect(certificateStatus({ ...played(14), mastery: mastery(6) }).ready).toBe(true);
    expect(certificateStatus({ ...played(13), mastery: mastery(10) })).toMatchObject({ ready: false, missingMissions: [{ id: MISSION_LIST[13]!.id }] });
    const weak = certificateStatus({ ...played(14), mastery: { ...mastery(6), cloud: { ok: 5, total: 10 } } });
    expect(weak.ready).toBe(false);
    expect(weak.weakFields.map((f) => f.field)).toEqual(['cloud']);
  });
});

describe('girih', () => {
  it('yulduz 16 nuqtali, hoshiya faqat chetdagi kataklardan iborat', () => {
    expect(starPath(50, 50, 40).match(/[ML]/g)).toHaveLength(16);
    expect(girihBorder(0, 0, 40, 24, 8).stars.match(/Z/g)).toHaveLength(12);
  });
});
