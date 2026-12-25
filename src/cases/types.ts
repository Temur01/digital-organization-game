import type { DefenseField } from '../types/activity';

export const CASE_IDS = ['ochiq-ombor', 'kamera', 'soxta-majlis', 'yetkazib-beruvchi', 'ichki-iz'] as const;
export type CaseId = (typeof CASE_IDS)[number];

/** `key` — tekshiruvdan keyin ajratib ko‘rsatiladigan hal qiluvchi joy */
interface Keyed {
  key?: true;
}

export type PhotoArtId = 'archive' | 'cameraLabel' | 'lockedScreen' | 'meeting';

export type EvidenceBody =
  | { kind: 'log'; source: string; lines: ({ at: string; text: string } & Keyed)[] }
  | { kind: 'email'; from: string; to: string; subject: string; at: string; text: ({ line: string } & Keyed)[] }
  | { kind: 'chat'; room: string; day: string; messages: ({ who: string; at: string; text: string } & Keyed)[] }
  | { kind: 'note'; who: string; role: string; at: string; answers: ({ q: string; a: string } & Keyed)[] }
  | { kind: 'photo'; art: PhotoArtId; caption: string; details: ({ text: string } & Keyed)[] }
  | { kind: 'form'; title: string; number: string; rows: ({ label: string; value: string } & Keyed)[]; stamp?: string }
  | { kind: 'table'; source: string; columns: string[]; rows: ({ cells: string[] } & Keyed)[] }
  | { kind: 'chart'; source: string; unit: string; bars: ({ label: string; value: number } & Keyed)[]; note: string };

export type EvidenceKind = EvidenceBody['kind'];

export interface Evidence {
  id: string;
  title: string;
  body: EvidenceBody;
  relevant: boolean;
  /** Nega aloqador yoki nega oddiy yozuv */
  why: string;
  field: DefenseField;
}

export interface ChainStep {
  id: string;
  /** Mahalliy vaqt, YYYY-MM-DDTHH:mm — tartibni shu belgilaydi */
  at: string;
  text: string;
  short: string;
  /** Vaqti yozilgan dalil */
  evidence: string;
}

export interface RootOption {
  id: string;
  text: string;
  correct?: true;
  why: string;
}

export interface Measure {
  id: string;
  text: string;
  best?: true;
  /** Shu chora bo‘lganda amalga oshmaydigan birinchi halqa */
  breaks?: string;
  why: string;
  field: DefenseField;
}

export interface CaseDef {
  id: CaseId;
  title: string;
  place: string;
  difficulty: 1 | 2 | 3;
  minutes: number;
  field: DefenseField;
  /** Ro‘yxatdagi bir jumla */
  hook: string;
  /** Ishga chaqiruv: nima ma’lum */
  briefing: string[];
  evidence: Evidence[];
  /** To‘g‘ri tartibda */
  steps: ChainStep[];
  rootQuestion: string;
  roots: RootOption[];
  measures: Measure[];
  debrief: { story: string; habit: string };
}
