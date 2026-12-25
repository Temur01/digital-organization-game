import { nextTask, type LabId, type LabRun, type LabTask, type Points } from './run';

const VERSION = 1;
const key = (lab: LabId) => `raqamli-qalqon:session:lab:${lab}`;
const isInt = (v: unknown, max: number): v is number => typeof v === 'number' && Number.isInteger(v) && v >= 0 && v <= max;

export function saveLabRun(run: LabRun, tasks: readonly LabTask[]): void {
  try {
    sessionStorage.setItem(key(run.lab), JSON.stringify({ v: VERSION, tasks: tasks.map((t) => t.id), run }));
  } catch {
    /* saqlash imkoni yo‘q — yangilanganda boshidan boshlanadi */
  }
}

export function clearLabRun(lab: LabId): void {
  try {
    sessionStorage.removeItem(key(lab));
  } catch {
    /* ahamiyatsiz */
  }
}

/** Eskirgan yoki buzilgan yozuv tashlab yuboriladi. Javobi berilgan topshiriqdan keyingisi ochiladi. */
export function loadLabRun(lab: LabId, tasks: readonly LabTask[]): LabRun | null {
  try {
    const raw = sessionStorage.getItem(key(lab));
    if (!raw) return null;
    const saved = JSON.parse(raw) as { v?: unknown; tasks?: unknown; run?: Partial<LabRun> } | null;
    const run = saved?.run;
    if (saved?.v !== VERSION || !run || run.lab !== lab) return null;
    if (JSON.stringify(saved.tasks) !== JSON.stringify(tasks.map((t) => t.id))) return null;
    const { index, tries, settled, points } = run;
    if (!isInt(index, tasks.length - 1) || !isInt(tries, 2) || typeof settled !== 'boolean') return null;
    if (!Array.isArray(points) || points.length !== index + (settled ? 1 : 0) || !points.every((p) => isInt(p, 2))) return null;
    if (points.length >= tasks.length || (!settled && tries >= tasks[index]!.tries)) return null;
    return nextTask({ lab, index, tries, settled, points: points as Points[] });
  } catch {
    return null;
  }
}
