import { starsFor } from '../progress/activities';
import type { PracticeAnswer } from '../types/activity';
import type { Call, Grade, Shift, SocAlert, SocState } from './types';

export const POINTS = { verdict: 50, response: 30, partial: 15, evidence: 20, time: 40 } as const;
export const ALERT_MAX = POINTS.verdict + POINTS.response + POINTS.evidence;
/** Vaqtning shuncha ulushi qolsa, tejash bonusi to‘liq beriladi */
const FULL_BONUS_LEFT = 0.3;
const TRUST_LOSS = { harmlessWeak: 5, harmlessDrastic: 15, threatDrastic: 10 } as const;

export interface Outcome {
  alertId: string;
  verdictOk: boolean;
  /** To‘g‘ri hukm va foydali chora */
  ok: boolean;
  /** Zararsiz deb yopilganda chora yo‘q */
  grade: Grade | null;
  /** Hukm hal qiluvchi dalilga tayanganmi */
  grounded: boolean;
  points: { verdict: number; response: number; evidence: number; total: number };
  defenseLoss: number;
  trustLoss: number;
}

export interface ShiftSummary {
  score: number;
  maxScore: number;
  stars: 0 | 1 | 2 | 3;
  timeBonus: number;
  defense: number;
  trust: number;
  outcomes: Outcome[];
  answers: PracticeAnswer[];
}

export function createShift(shift: Shift): SocState {
  return { shift: shift.id, selected: shift.alerts[0]!.id, opened: {}, calls: {} };
}

const alertById = (shift: Shift, id: string) => shift.alerts.find((a) => a.id === id);

export function timeUsed(shift: Shift, state: SocState): number {
  return shift.alerts.reduce((sum, a) => sum + a.evidence.reduce((s, e) => s + (state.opened[a.id]?.includes(e.id) ? e.cost : 0), 0), 0);
}

export const timeLeft = (shift: Shift, state: SocState) => shift.budget - timeUsed(shift, state);

export function selectAlert(shift: Shift, state: SocState, alertId: string): SocState {
  return alertById(shift, alertId) ? { ...state, selected: alertId } : state;
}

export function openEvidence(shift: Shift, state: SocState, alertId: string, evidenceId: string): SocState {
  const item = alertById(shift, alertId)?.evidence.find((e) => e.id === evidenceId);
  const opened = state.opened[alertId] ?? [];
  if (!item || state.calls[alertId] || opened.includes(evidenceId) || item.cost > timeLeft(shift, state)) return state;
  return { ...state, opened: { ...state.opened, [alertId]: [...opened, evidenceId] } };
}

export function decide(shift: Shift, state: SocState, alertId: string, call: Call): SocState {
  const alert = alertById(shift, alertId);
  if (!alert || state.calls[alertId]) return state;
  if (call.verdict === 'harmless') return { ...state, calls: { ...state.calls, [alertId]: { verdict: 'harmless', responseId: null } } };
  if (!alert.responses.some((r) => r.id === call.responseId)) return state;
  return { ...state, calls: { ...state.calls, [alertId]: call } };
}

export function outcomeOf(alert: SocAlert, call: Call, opened: string[] = []): Outcome {
  const verdictOk = call.verdict === alert.truth;
  const grade = call.verdict === 'threat' ? (alert.responses.find((r) => r.id === call.responseId)?.grade ?? null) : null;
  const grounded = verdictOk && alert.evidence.some((e) => e.finding && opened.includes(e.id));
  const handled = verdictOk && (alert.truth === 'harmless' || grade === 'best');
  const damage = alert.damage ?? 0;

  const verdict = verdictOk ? POINTS.verdict : 0;
  const response = handled ? POINTS.response : verdictOk && grade === 'ok' ? POINTS.partial : 0;
  const evidence = grounded ? POINTS.evidence : 0;

  let defenseLoss = 0;
  let trustLoss = 0;
  if (alert.truth === 'threat') {
    if (!verdictOk) defenseLoss = damage;
    else if (grade === 'weak' || grade === 'drastic') defenseLoss = Math.round(damage / 2);
    if (grade === 'drastic') trustLoss = TRUST_LOSS.threatDrastic;
  } else if (!verdictOk) {
    trustLoss = grade === 'drastic' ? TRUST_LOSS.harmlessDrastic : TRUST_LOSS.harmlessWeak;
  }

  return {
    alertId: alert.id,
    verdictOk,
    ok: handled || (verdictOk && grade === 'ok'),
    grade,
    grounded,
    points: { verdict, response, evidence, total: verdict + response + evidence },
    defenseLoss,
    trustLoss,
  };
}

export type Tone = 'ok' | 'partial' | 'wrong';
export const toneOf = (o: Outcome): Tone => (!o.verdictOk ? 'wrong' : o.points.response === POINTS.response ? 'ok' : 'partial');

export const isComplete = (shift: Shift, state: SocState) => shift.alerts.every((a) => state.calls[a.id]);

/** Navbatdagi hal qilinmagan ogohlantirish: tanlanganidan keyin, oxirida boshidan */
export function nextOpen(shift: Shift, state: SocState): string | null {
  const at = shift.alerts.findIndex((a) => a.id === state.selected);
  const rest = [...shift.alerts.slice(at + 1), ...shift.alerts.slice(0, at + 1)];
  return rest.find((a) => !state.calls[a.id])?.id ?? null;
}

/** Oraliq holat ham shu yerdan olinadi: hal qilinmaganlari hisobga kirmaydi */
export function summarize(shift: Shift, state: SocState): ShiftSummary {
  const decided = shift.alerts.filter((a) => state.calls[a.id]);
  const outcomes = decided.map((a) => outcomeOf(a, state.calls[a.id]!, state.opened[a.id]));
  const sum = (pick: (o: Outcome) => number) => outcomes.reduce((n, o) => n + pick(o), 0);
  const leftShare = Math.min(1, timeLeft(shift, state) / shift.budget / FULL_BONUS_LEFT);
  const groundedShare = outcomes.filter((o) => o.grounded).length / shift.alerts.length;
  const timeBonus = Math.round(POINTS.time * leftShare * groundedShare);
  const score = sum((o) => o.points.total) + timeBonus;
  const maxScore = shift.alerts.length * ALERT_MAX + POINTS.time;
  return {
    score,
    maxScore,
    stars: starsFor(score, maxScore),
    timeBonus,
    defense: Math.max(0, 100 - sum((o) => o.defenseLoss)),
    trust: Math.max(0, 100 - sum((o) => o.trustLoss)),
    outcomes,
    answers: decided.map((a, i) => ({ field: a.field, ok: outcomes[i]!.ok })),
  };
}
