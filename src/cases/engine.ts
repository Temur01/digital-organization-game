import { starsFor } from '../progress/activities';
import type { ActivityResult, PracticeAnswer } from '../types/activity';
import type { CaseDef, CaseId, ChainStep, Evidence } from './types';

export const SCORING = { evidence: 40, chain: [36, 24, 12], root: 10, measure: 7 } as const;
export const MAX_SCORE = 100;
export const MAX_CHECKS = SCORING.chain.length;
export const MEASURES_TO_PICK = 2;

export type CasePhase = 'evidence' | 'review' | 'chain' | 'root' | 'measures' | 'debrief';

export interface CaseState {
  caseId: CaseId;
  phase: CasePhase;
  startedAt: number;
  opened: string[];
  marked: string[];
  order: string[];
  /** Zanjir necha marta tekshirildi */
  checks: number;
  /** Oxirgi tekshiruvda joyi to‘g‘ri chiqqan qadamlar: ular qotadi */
  locked: string[];
  rootId: string | null;
  measures: string[];
}

export type EvidenceVerdict = 'hit' | 'miss' | 'extra' | 'clear';
export type ChainStatus = 'open' | 'solved' | 'revealed';

const toggle = (list: string[], id: string) => (list.includes(id) ? list.filter((x) => x !== id) : [...list, id]);

function shuffleSteps(steps: ChainStep[], rng: () => number): string[] {
  const ids = steps.map((s) => s.id);
  const out = [...ids];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j]!, out[i]!];
  }
  // Tayyor javob chiqib qolmasin
  return out.every((id, i) => id === ids[i]) ? [...out.slice(1), out[0]!] : out;
}

export function createCase(def: CaseDef, rng: () => number, now: number): CaseState {
  return {
    caseId: def.id,
    phase: 'evidence',
    startedAt: now,
    opened: [def.evidence[0]!.id],
    marked: [],
    order: shuffleSteps(def.steps, rng),
    checks: 0,
    locked: [],
    rootId: null,
    measures: [],
  };
}

export function openEvidence(s: CaseState, id: string): CaseState {
  return s.opened.includes(id) ? s : { ...s, opened: [...s.opened, id] };
}

/** Faqat ochib ko‘rilgan dalil belgilanadi */
export function toggleMark(s: CaseState, id: string): CaseState {
  return s.phase === 'evidence' && s.opened.includes(id) ? { ...s, marked: toggle(s.marked, id) } : s;
}

export function submitEvidence(s: CaseState): CaseState {
  return s.phase === 'evidence' && s.marked.length > 0 ? { ...s, phase: 'review' } : s;
}

export function verdictOf(s: CaseState, e: Evidence): EvidenceVerdict {
  const marked = s.marked.includes(e.id);
  if (e.relevant) return marked ? 'hit' : 'miss';
  return marked ? 'extra' : 'clear';
}

export const startChain = (s: CaseState): CaseState => (s.phase === 'review' ? { ...s, phase: 'chain' } : s);

export function chainStatus(def: CaseDef, s: CaseState): ChainStatus {
  if (s.checks > 0 && s.locked.length === def.steps.length) return 'solved';
  return s.checks >= MAX_CHECKS ? 'revealed' : 'open';
}

/** Qadamni eng yaqin qotmagan o‘rin bilan almashtiradi; joy bo‘lmasa -1 */
export function moveTarget(s: CaseState, id: string, dir: -1 | 1): number {
  if (s.locked.includes(id)) return -1;
  for (let i = s.order.indexOf(id) + dir; i >= 0 && i < s.order.length; i += dir) if (!s.locked.includes(s.order[i]!)) return i;
  return -1;
}

export function moveStep(def: CaseDef, s: CaseState, id: string, dir: -1 | 1): CaseState {
  const to = moveTarget(s, id, dir);
  if (s.phase !== 'chain' || chainStatus(def, s) !== 'open' || to < 0) return s;
  const order = [...s.order];
  const from = order.indexOf(id);
  [order[from], order[to]] = [order[to]!, order[from]!];
  return { ...s, order };
}

export function checkChain(def: CaseDef, s: CaseState): CaseState {
  if (s.phase !== 'chain' || chainStatus(def, s) !== 'open') return s;
  return { ...s, checks: s.checks + 1, locked: s.order.filter((id, i) => id === def.steps[i]!.id) };
}

export function startConclusion(def: CaseDef, s: CaseState): CaseState {
  return s.phase === 'chain' && chainStatus(def, s) !== 'open' ? { ...s, phase: 'root' } : s;
}

export function answerRoot(def: CaseDef, s: CaseState, id: string): CaseState {
  return s.phase === 'root' && def.roots.some((r) => r.id === id) ? { ...s, rootId: id, phase: 'measures' } : s;
}

export function toggleMeasure(s: CaseState, id: string): CaseState {
  if (s.phase !== 'measures' || (!s.measures.includes(id) && s.measures.length >= MEASURES_TO_PICK)) return s;
  return { ...s, measures: toggle(s.measures, id) };
}

export function closeCase(s: CaseState): CaseState {
  return s.phase === 'measures' && s.measures.length === MEASURES_TO_PICK ? { ...s, phase: 'debrief' } : s;
}

export interface CaseScore {
  evidence: number;
  chain: number;
  root: number;
  measures: number;
  total: number;
}

/** Ortiqcha belgi topilgan bittasini yeydi: hammasini belgilash foyda bermaydi */
function evidenceScore(def: CaseDef, s: CaseState): number {
  const count = (v: EvidenceVerdict) => def.evidence.filter((e) => verdictOf(s, e) === v).length;
  const relevant = def.evidence.filter((e) => e.relevant).length;
  return Math.round((SCORING.evidence * Math.max(0, count('hit') - count('extra'))) / relevant);
}

export function scoreCase(def: CaseDef, s: CaseState): CaseScore {
  const status = chainStatus(def, s);
  const parts = {
    evidence: s.phase === 'evidence' ? 0 : evidenceScore(def, s),
    chain: status === 'solved' ? SCORING.chain[s.checks - 1]! : status === 'revealed' ? s.locked.length : 0,
    root: def.roots.find((r) => r.id === s.rootId)?.correct ? SCORING.root : 0,
    measures: s.phase === 'debrief' ? def.measures.filter((m) => m.best && s.measures.includes(m.id)).length * SCORING.measure : 0,
  };
  return { ...parts, total: parts.evidence + parts.chain + parts.root + parts.measures };
}

function practiceAnswers(def: CaseDef, s: CaseState): PracticeAnswer[] {
  return [
    ...def.evidence.filter((e) => e.relevant).map((e) => ({ field: e.field, ok: s.marked.includes(e.id) })),
    { field: 'incident', ok: chainStatus(def, s) === 'solved' && s.checks < MAX_CHECKS },
    { field: def.field, ok: !!def.roots.find((r) => r.id === s.rootId)?.correct },
    ...def.measures.filter((m) => m.best).map((m) => ({ field: m.field, ok: s.measures.includes(m.id) })),
  ];
}

export function buildCaseResult(def: CaseDef, s: CaseState, now: number): ActivityResult {
  const score = scoreCase(def, s).total;
  return {
    kind: 'case',
    id: def.id,
    score,
    maxScore: MAX_SCORE,
    stars: starsFor(score, MAX_SCORE),
    finishedAt: new Date(now).toISOString(),
    answers: practiceAnswers(def, s),
  };
}

export type NodeState = 'empty' | 'found' | 'proven' | 'stopped';

/** O‘qdagi halqalar: dalili topilgan, joyi isbotlangan yoki chora tufayli yuz bermagan */
export function chainNodes(def: CaseDef, s: CaseState, breaks?: string): NodeState[] {
  if (s.phase === 'evidence') return def.steps.map(() => 'empty');
  const status = chainStatus(def, s);
  const cut = def.steps.findIndex((step) => step.id === breaks);
  return def.steps.map((step, i) => {
    if (cut >= 0 && i >= cut) return 'stopped';
    if (status !== 'open' || s.locked.includes(step.id)) return 'proven';
    return s.marked.includes(step.evidence) ? 'found' : 'empty';
  });
}

/** Ikki halqa orasidagi vaqt */
export function gapBetween(from: string, to: string): { n: number; unit: 'minute' | 'hour' | 'day' } {
  const minutes = Math.round((Date.parse(`${to}:00Z`) - Date.parse(`${from}:00Z`)) / 60_000);
  if (minutes < 60) return { n: minutes, unit: 'minute' };
  if (minutes < 24 * 60) return { n: Math.round(minutes / 60), unit: 'hour' };
  return { n: Math.round(minutes / (24 * 60)), unit: 'day' };
}
