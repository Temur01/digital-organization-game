import * as z from 'zod/mini';
import { timeLeft } from './engine';
import { SHIFT_IDS, type Shift, type ShiftId, type SocState } from './types';

const KEY = 'raqamli-qalqon:session:soc';

const schema = z.object({
  shift: z.enum(SHIFT_IDS),
  selected: z.string(),
  opened: z.record(z.string(), z.array(z.string())),
  calls: z.record(z.string(), z.object({ verdict: z.enum(['harmless', 'threat']), responseId: z.nullable(z.string()) })),
});

export function saveSocSession(state: SocState | null): void {
  try {
    if (state) sessionStorage.setItem(KEY, JSON.stringify(state));
    else sessionStorage.removeItem(KEY);
  } catch {
    /* saqlash imkoni yo‘q — yangilanganda smena boshidan boshlanadi */
  }
}

/** Mazmun o‘zgargan yoki buzilgan bo‘lsa, eski smena tashlab yuboriladi */
export function loadSocSession(shifts: Record<ShiftId, Shift>): SocState | null {
  try {
    const parsed = schema.safeParse(JSON.parse(sessionStorage.getItem(KEY) ?? 'null'));
    if (!parsed.success) return null;
    const state = parsed.data;
    const shift = shifts[state.shift];
    const byId = new Map(shift.alerts.map((a) => [a.id, a]));
    const valid =
      byId.has(state.selected) &&
      Object.entries(state.opened).every(([id, items]) => items.every((e) => byId.get(id)?.evidence.some((x) => x.id === e))) &&
      Object.entries(state.calls).every(([id, call]) => {
        const alert = byId.get(id);
        return !!alert && (call.verdict === 'harmless' ? call.responseId === null : alert.responses.some((r) => r.id === call.responseId));
      }) &&
      timeLeft(shift, state) >= 0;
    return valid ? state : null;
  } catch {
    return null;
  }
}
