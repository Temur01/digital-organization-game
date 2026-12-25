import { starsFor } from '../progress/activities';
import type { ActivityResult, DefenseField } from '../types/activity';

export const LAB_IDS = ['parol', 'manzil', 'shifr', 'ruxsat'] as const;
export type LabId = (typeof LAB_IDS)[number];

export const TASK_POINTS = 2;
export type Points = 0 | 1 | 2;

/** Har bir topshiriqning umumiy qismi */
export interface LabTask {
  id: string;
  field: DefenseField;
  prompt: string;
  /** 2 — birinchi xatodan keyin yana bir urinish bor (1 ball bilan) */
  tries: 1 | 2;
  hint?: string;
  lesson: string;
}

export interface LabRun {
  lab: LabId;
  index: number;
  tries: number;
  settled: boolean;
  points: Points[];
}

export const startRun = (lab: LabId): LabRun => ({ lab, index: 0, tries: 0, settled: false, points: [] });

/** To‘liq javob: birinchi urinishda 2, ikkinchisida 1 ball */
export function submitAnswer(run: LabRun, tasks: readonly LabTask[], points: Points): LabRun {
  const task = tasks[run.index];
  if (!task || run.settled) return run;
  const tries = run.tries + 1;
  if (points < TASK_POINTS && tries < task.tries) return { ...run, tries };
  const earned = Math.min(points, TASK_POINTS - run.tries) as Points;
  return { ...run, tries, settled: true, points: [...run.points, earned] };
}

export function nextTask(run: LabRun): LabRun {
  return run.settled ? { ...run, index: run.index + 1, tries: 0, settled: false } : run;
}

export const isRunComplete = (run: LabRun, tasks: readonly LabTask[]) => run.points.length === tasks.length;

export function runResult(run: LabRun, tasks: readonly LabTask[], finishedAt: string): ActivityResult {
  const score = run.points.reduce<number>((sum, p) => sum + p, 0);
  const maxScore = tasks.length * TASK_POINTS;
  return {
    kind: 'lab',
    id: run.lab,
    score,
    maxScore,
    stars: starsFor(score, maxScore),
    finishedAt,
    answers: tasks.map((t, i) => ({ field: t.field, ok: run.points[i] === TASK_POINTS })),
  };
}
