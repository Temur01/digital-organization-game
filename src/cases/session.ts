import * as z from 'zod/mini';
import { MAX_CHECKS, MEASURES_TO_PICK, type CaseState } from './engine';
import { CASE_IDS, type CaseDef, type CaseId } from './types';

const KEY = 'raqamli-qalqon:session:cases';
const MAX_AGE_MS = 12 * 60 * 60 * 1000;

export interface CaseSessions {
  active: CaseId | null;
  cases: Partial<Record<CaseId, CaseState>>;
}

const ids = z.array(z.string());
const stateSchema = z.object({
  caseId: z.enum(CASE_IDS),
  phase: z.enum(['evidence', 'review', 'chain', 'root', 'measures', 'debrief']),
  startedAt: z.number(),
  opened: ids,
  marked: ids,
  order: ids,
  checks: z.int().check(z.minimum(0), z.maximum(MAX_CHECKS)),
  locked: ids,
  rootId: z.nullable(z.string()),
  measures: z.array(z.string()).check(z.maxLength(MEASURES_TO_PICK)),
});
const sessionsSchema = z.object({ active: z.nullable(z.enum(CASE_IDS)), cases: z.record(z.string(), z.unknown()) });

const subset = (list: string[], all: { id: string }[]) => new Set(list).size === list.length && list.every((id) => all.some((x) => x.id === id));

/** Matnlar yangilanib, id’lar o‘zgargan bo‘lsa, eski sessiya mos kelmaydi */
function fits(def: CaseDef, s: CaseState): boolean {
  return (
    subset(s.opened, def.evidence) &&
    subset(s.marked, def.evidence) &&
    subset(s.order, def.steps) &&
    s.order.length === def.steps.length &&
    subset(s.locked, def.steps) &&
    subset(s.measures, def.measures) &&
    (s.rootId === null ? s.phase !== 'measures' && s.phase !== 'debrief' : subset([s.rootId], def.roots))
  );
}

export function parseSessions(raw: string | null, defs: CaseDef[], now: number): CaseSessions {
  const empty: CaseSessions = { active: null, cases: {} };
  if (!raw) return empty;
  try {
    const parsed = sessionsSchema.safeParse(JSON.parse(raw));
    if (!parsed.success) return empty;
    const cases: CaseSessions['cases'] = {};
    for (const def of defs) {
      const state = stateSchema.safeParse(parsed.data.cases[def.id]);
      if (!state.success || state.data.caseId !== def.id || now - state.data.startedAt > MAX_AGE_MS || !fits(def, state.data)) continue;
      cases[def.id] = state.data;
    }
    const { active } = parsed.data;
    return { active: active && cases[active] ? active : null, cases };
  } catch {
    return empty;
  }
}

export function loadCaseSessions(defs: CaseDef[], now: number): CaseSessions {
  try {
    return parseSessions(sessionStorage.getItem(KEY), defs, now);
  } catch {
    return { active: null, cases: {} };
  }
}

export function saveCaseSessions(s: CaseSessions): void {
  try {
    if (Object.keys(s.cases).length === 0) sessionStorage.removeItem(KEY);
    else sessionStorage.setItem(KEY, JSON.stringify(s));
  } catch {
    /* saqlash imkoni yo‘q — yangilanganda ish boshidan ochiladi */
  }
}
