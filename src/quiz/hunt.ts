import type { ThreatItem, ThreatKind } from '../content/quiz/threats';
import type { DefenseField, PracticeAnswer } from '../types/activity';
import { maxScoreFor, pointsFor, shuffle, type QuizResult } from './engine';

/** «Tahdid ovi»: xavflisini urish, xavfsizini o‘tkazib yuborish. Sof mantiq — vaqt va 3D sahnadan xabarsiz. */
export const HUNT_ID = 'tahdid-ovi-v1';
export const WAVES = 3;
export const WAVE_SIZE = 8;
const THREATS_PER_WAVE = 5;

/** Nishon yetib kelish vaqti va oraliq (s): har to‘lqin tezroq */
export const WAVE_PACE = [
  { travel: 9, interval: 3 },
  { travel: 7.5, interval: 2.5 },
  { travel: 6.5, interval: 2.1 },
] as const;

export interface HuntVerdict {
  shot: boolean;
  correct: boolean;
  points: number;
}

export interface HuntState {
  waves: ThreatItem[][];
  wave: number;
  phase: 'ready' | 'wave' | 'break' | 'done';
  verdicts: Record<string, HuntVerdict>;
  score: number;
  streak: number;
  bestStreak: number;
  startedAt: number;
}

export function createHunt(pool: readonly ThreatItem[], rng: () => number = Math.random, now = Date.now()): HuntState {
  const threats = shuffle(
    pool.filter((i) => i.threat),
    rng,
  );
  const safe = shuffle(
    pool.filter((i) => !i.threat),
    rng,
  );
  const waves = Array.from({ length: WAVES }, (_, w) =>
    shuffle(
      [
        ...threats.slice(w * THREATS_PER_WAVE, (w + 1) * THREATS_PER_WAVE),
        ...safe.slice(w * (WAVE_SIZE - THREATS_PER_WAVE), (w + 1) * (WAVE_SIZE - THREATS_PER_WAVE)),
      ],
      rng,
    ),
  );
  return { waves, wave: 0, phase: 'ready', verdicts: {}, score: 0, streak: 0, bestStreak: 0, startedAt: now };
}

export function startWave(s: HuntState): HuntState {
  if (s.phase === 'ready') return { ...s, phase: 'wave' };
  if (s.phase === 'break') return { ...s, wave: s.wave + 1, phase: 'wave' };
  return s;
}

/** Nishon urildi (`shot`) yoki qalqongacha yetib keldi. Har nishon faqat bir marta baholanadi. */
export function judge(s: HuntState, id: string, shot: boolean): HuntState {
  const wave = s.waves[s.wave]!;
  const target = wave.find((i) => i.id === id);
  if (s.phase !== 'wave' || !target || s.verdicts[id]) return s;
  const correct = target.threat === shot;
  const streak = correct ? s.streak + 1 : 0;
  const points = correct ? pointsFor(streak) : 0;
  const verdicts = { ...s.verdicts, [id]: { shot, correct, points } };
  const over = wave.every((i) => verdicts[i.id]);
  return {
    ...s,
    verdicts,
    score: s.score + points,
    streak,
    bestStreak: Math.max(s.bestStreak, streak),
    phase: !over ? 'wave' : s.wave === s.waves.length - 1 ? 'done' : 'break',
  };
}

export const huntMistakes = (s: HuntState, items: readonly ThreatItem[] = s.waves.flat()): ThreatItem[] =>
  items.filter((i) => s.verdicts[i.id]?.correct === false);

export function buildHuntResult(s: HuntState, now = Date.now()): QuizResult {
  const verdicts = Object.entries(s.verdicts);
  const total = s.waves.flat().length;
  return {
    quizId: HUNT_ID,
    score: s.score,
    maxScore: maxScoreFor(total),
    correct: verdicts.filter(([, v]) => v.correct).length,
    total,
    bestStreak: s.bestStreak,
    durationMs: Math.max(0, now - s.startedAt),
    answers: Object.fromEntries(verdicts.map(([id, v]) => [id, v.shot ? 'shot' : 'passed'])),
    finishedAt: new Date(now).toISOString(),
  };
}

/** «Odat» nishonlari turli sohalarga tegishli, shuning uchun qalqonga qo‘shilmaydi */
const KIND_FIELD: Partial<Record<ThreatKind, DefenseField>> = { message: 'phishing', web: 'phishing', call: 'phishing', file: 'malware' };

export const huntAnswers = (s: HuntState): PracticeAnswer[] =>
  s.waves.flat().flatMap((i) => {
    const field = KIND_FIELD[i.kind];
    const verdict = s.verdicts[i.id];
    return field && verdict ? [{ field, ok: verdict.correct }] : [];
  });
