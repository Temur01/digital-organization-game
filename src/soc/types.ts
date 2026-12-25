import type { DefenseField } from '../types/activity';

export const SHIFT_IDS = ['tong', 'kun', 'tun'] as const;
export type ShiftId = (typeof SHIFT_IDS)[number];

/** Tizim qo‘ygan daraja: ataylab adashtirishi mumkin */
export type Severity = 'low' | 'medium' | 'high';
export type Verdict = 'harmless' | 'threat';
/** ok — qisman to‘g‘ri, weak — yetarli emas, drastic — zarari foydasidan katta */
export type Grade = 'best' | 'ok' | 'weak' | 'drastic';

type Pair = [label: string, value: string];

/** `mark` — hal qiluvchi qatorlar, faqat qarordan keyin ko‘rsatiladi */
export type EvidenceView = { mark?: number[] } & (
  | { type: 'log'; columns: string[]; rows: string[][] }
  | { type: 'mail'; headers: Pair[]; body: string[] }
  | { type: 'access'; holder: string; card: string; entries: [time: string, door: string, result: string][] }
  | { type: 'chat'; person: string; role: string; lines: { me?: boolean; time: string; text: string }[] }
  | { type: 'record'; form: string; fields: Pair[] }
  | { type: 'volume'; caption: string; unit?: string; bars: [label: string, value: number][] }
);

export interface Evidence {
  id: string;
  label: string;
  /** Smena vaqtidan ketadigan daqiqa */
  cost: number;
  /** Bor bo‘lsa — dalil hal qiluvchi; matn izohda chiqadi */
  finding?: string;
  view: EvidenceView;
}

export interface ResponseOption {
  id: string;
  text: string;
  grade: Grade;
  why: string;
}

export interface SocAlert {
  id: string;
  field: DefenseField;
  title: string;
  source: string;
  time: string;
  severity: Severity;
  truth: Verdict;
  evidence: Evidence[];
  responses: ResponseOption[];
  why: string;
  /** Oddiy xodim shunday holatda nima qiladi */
  habit: string;
  /** Faqat haqiqiy tahdid: e’tiborsiz qolsa nima bo‘ladi */
  ifMissed?: string;
  damage?: number;
}

export interface Shift {
  id: ShiftId;
  budget: number;
  alerts: SocAlert[];
}

export interface Call {
  verdict: Verdict;
  responseId: string | null;
}

export interface SocState {
  shift: ShiftId;
  selected: string;
  opened: Record<string, string[]>;
  calls: Record<string, Call>;
}
