import { QUIZ_PACKS } from '../content/quiz/packs';
import { THREATS } from '../content/quiz/threats';
import { MISSION_LIST } from '../missions/data';
import { bestsOf } from '../progress/activities';
import { fieldLevel, percent, shieldLevel } from '../progress/mastery';
import { longestStreak } from '../progress/streak';
import { maxScoreFor, QUESTIONS_PER_SESSION } from '../quiz/engine';
import { HUNT_ID, WAVE_SIZE, WAVES } from '../quiz/hunt';
import { FIELDS, type ActivityKind, type DefenseField } from '../types/activity';
import type { LocalProgress, MissionId } from '../types/models';

export const SOC_IDS = ['tong', 'kun', 'tun'] as const;
export const CASE_IDS = ['yetkazib-beruvchi', 'ochiq-ombor', 'ichki-iz', 'kamera', 'soxta-majlis'] as const;
export const LAB_IDS = ['parol', 'manzil', 'shifr', 'ruxsat'] as const;

export const GROUPS = ['missions', 'quizzes', 'centre', 'habit', 'shield'] as const;
export type AchievementGroup = (typeof GROUPS)[number];

const missionsOf = (p: LocalProgress) => MISSION_LIST.map((mission) => ({ mission, progress: p.missions[mission.id] }));
const completed = (p: LocalProgress) => missionsOf(p).filter((m) => m.progress.status === 'completed').length;
export const missionStars = (p: LocalProgress) => missionsOf(p).reduce((sum, m) => sum + m.progress.bestStars, 0);
export const MAX_MISSION_STARS = MISSION_LIST.length * 3;

const passedLast = (p: LocalProgress) =>
  missionsOf(p).flatMap(({ mission, progress }) => (progress.lastResult?.outcome === 'passed' ? [{ mission, result: progress.lastResult }] : []));
/** Barcha qarorlar birinchi urinishdayoq xavfsiz */
const cleanMissions = (p: LocalProgress) =>
  passedLast(p).filter(({ result }) => result.decisions.length > 0 && result.decisions.every((d) => d.firstOutcome === 'safe')).length;
const fullClues = (p: LocalProgress) =>
  passedLast(p).filter(({ mission, result }) => Object.keys(mission.clues).every((id) => result.cluesFound.includes(id))).length;

const rankedPacks = QUIZ_PACKS.filter((q) => !q.practice);
const quizIds = [...QUIZ_PACKS.map((q) => q.id), HUNT_ID];
const quizzesPlayed = (p: LocalProgress) => quizIds.filter((id) => (p.quizBests?.[id] ?? 0) > 0).length;
const bestQuizShare = (p: LocalProgress) =>
  Math.max(...rankedPacks.map((q) => (p.quizBests?.[q.id] ?? 0) / maxScoreFor(Math.min(QUESTIONS_PER_SESSION, q.questions.length))));
const huntSize = Math.min(THREATS.length, WAVES * WAVE_SIZE);
const huntShare = (p: LocalProgress) => (p.quizBests?.[HUNT_ID] ?? 0) / maxScoreFor(huntSize);

/** Kamida bir yulduz olingan mashg‘ulotlar */
const passed = (p: LocalProgress, kind: ActivityKind, ids: readonly string[]) => ids.filter((id) => (p.activities?.[`${kind}:${id}`]?.stars ?? 0) > 0).length;
const centreStars = (p: LocalProgress) =>
  (
    [
      ['soc', SOC_IDS],
      ['case', CASE_IDS],
      ['lab', LAB_IDS],
    ] as const
  ).reduce((sum, [kind, ids]) => sum + ids.reduce((s, id) => s + (p.activities?.[`${kind}:${id}`]?.stars ?? 0), 0), 0);
export const MAX_CENTRE_STARS = (SOC_IDS.length + CASE_IDS.length + LAB_IDS.length) * 3;

const dailyDone = (p: LocalProgress) => Math.max(new Set(p.dailyDays).size, bestsOf(p.activities, 'daily').length);

interface Rule {
  id: string;
  group: AchievementGroup;
  /** Muhr naqshining murakkabligi */
  tier: 1 | 2 | 3;
  target: number;
  unit?: 'percent';
  value(p: LocalProgress): number;
}

const RULES = [
  { id: 'mission-first', group: 'missions', tier: 1, target: 1, value: completed },
  { id: 'mission-half', group: 'missions', tier: 2, target: MISSION_LIST.length / 2, value: completed },
  { id: 'mission-all', group: 'missions', tier: 3, target: MISSION_LIST.length, value: completed },
  { id: 'stars-half', group: 'missions', tier: 2, target: MAX_MISSION_STARS / 2, value: missionStars },
  { id: 'stars-all', group: 'missions', tier: 3, target: MAX_MISSION_STARS, value: missionStars },
  { id: 'clean-one', group: 'missions', tier: 1, target: 1, value: cleanMissions },
  { id: 'clean-seven', group: 'missions', tier: 3, target: 7, value: cleanMissions },
  { id: 'clues-three', group: 'missions', tier: 2, target: 3, value: fullClues },

  { id: 'quiz-first', group: 'quizzes', tier: 1, target: 1, value: (p) => Math.max(quizzesPlayed(p), (p.quizBest ?? 0) > 0 ? 1 : 0) },
  { id: 'quiz-every', group: 'quizzes', tier: 2, target: quizIds.length, value: quizzesPlayed },
  { id: 'quiz-master', group: 'quizzes', tier: 3, target: 90, unit: 'percent', value: (p) => percent(bestQuizShare(p)) },
  { id: 'hunt-sharp', group: 'quizzes', tier: 2, target: 70, unit: 'percent', value: (p) => percent(huntShare(p)) },

  { id: 'soc-all', group: 'centre', tier: 2, target: SOC_IDS.length, value: (p) => passed(p, 'soc', SOC_IDS) },
  { id: 'soc-night', group: 'centre', tier: 3, target: 3, value: (p) => p.activities?.['soc:tun']?.stars ?? 0 },
  { id: 'case-first', group: 'centre', tier: 1, target: 1, value: (p) => passed(p, 'case', CASE_IDS) },
  { id: 'case-all', group: 'centre', tier: 3, target: CASE_IDS.length, value: (p) => passed(p, 'case', CASE_IDS) },
  { id: 'lab-all', group: 'centre', tier: 2, target: LAB_IDS.length, value: (p) => passed(p, 'lab', LAB_IDS) },
  { id: 'centre-stars', group: 'centre', tier: 3, target: 24, value: centreStars },

  { id: 'streak-three', group: 'habit', tier: 1, target: 3, value: (p) => longestStreak(p.dailyDays) },
  { id: 'streak-seven', group: 'habit', tier: 2, target: 7, value: (p) => longestStreak(p.dailyDays) },
  { id: 'daily-thirty', group: 'habit', tier: 3, target: 30, value: dailyDone },

  {
    id: 'field-strong',
    group: 'shield',
    tier: 1,
    target: 80,
    unit: 'percent',
    value: (p) => percent(Math.max(...FIELDS.map((f) => fieldLevel(p.mastery, f)))),
  },
  { id: 'field-even', group: 'shield', tier: 2, target: FIELDS.length, value: (p) => FIELDS.filter((f) => fieldLevel(p.mastery, f) >= 0.5).length },
  { id: 'shield-strong', group: 'shield', tier: 3, target: 80, unit: 'percent', value: (p) => percent(shieldLevel(p.mastery)) },
] as const satisfies readonly Rule[];

export type AchievementId = (typeof RULES)[number]['id'];

export interface Achievement {
  id: AchievementId;
  group: AchievementGroup;
  tier: 1 | 2 | 3;
  value: number;
  target: number;
  unit?: 'percent';
  earned: boolean;
}

export function achievementsOf(p: LocalProgress): Achievement[] {
  return RULES.map((rule: Rule & { id: AchievementId }) => {
    // Olingan muhr qaytarib olinmaydi: keyingi urinish yomonroq chiqsa ham
    const value = p.seals?.includes(rule.id) ? rule.target : Math.min(rule.value(p), rule.target);
    return { id: rule.id, group: rule.group, tier: rule.tier, target: rule.target, unit: rule.unit, value, earned: value >= rule.target };
  });
}

/** Boshlangan, lekin olinmaganlar — tugashiga eng yaqini birinchi */
export function nearest(list: readonly Achievement[], count = 3): Achievement[] {
  return list
    .filter((a) => !a.earned && a.value > 0)
    .sort((a, b) => b.value / b.target - a.value / a.target)
    .slice(0, count);
}

export const CERTIFICATE_LEVEL = 0.6;

export interface CertificateStatus {
  ready: boolean;
  missionsDone: number;
  missionsTotal: number;
  missingMissions: { id: MissionId; title: string }[];
  /** 0–1 */
  shield: number;
  /** 0–1, FIELDS tartibida */
  fields: { field: DefenseField; level: number }[];
  /** Talabdan past sohalar, eng pasti birinchi */
  weakFields: { field: DefenseField; level: number }[];
  stars: number;
  maxStars: number;
}

export function certificateStatus(p: LocalProgress): CertificateStatus {
  const missingMissions = missionsOf(p)
    .filter((m) => m.progress.status !== 'completed')
    .map(({ mission }) => ({ id: mission.id, title: mission.title }));
  const shield = shieldLevel(p.mastery);
  const fields = FIELDS.map((field) => ({ field, level: fieldLevel(p.mastery, field) }));
  return {
    ready: missingMissions.length === 0 && percent(shield) >= CERTIFICATE_LEVEL * 100,
    missionsDone: MISSION_LIST.length - missingMissions.length,
    missionsTotal: MISSION_LIST.length,
    missingMissions,
    shield,
    fields,
    weakFields: fields.filter((f) => f.level < CERTIFICATE_LEVEL).sort((a, b) => a.level - b.level),
    stars: missionStars(p),
    maxStars: MAX_MISSION_STARS,
  };
}
