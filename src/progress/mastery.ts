import type { QuizTopic } from '../content/quiz/questions';
import { FIELDS, type DefenseField, type FieldScore, type PracticeAnswer } from '../types/activity';
import type { MissionTopic } from '../types/models';

export type Mastery = Partial<Record<DefenseField, FieldScore>>;

export const TOPIC_FIELD: Record<QuizTopic, DefenseField> = {
  phishing: 'phishing',
  social: 'phishing',
  deepfake: 'phishing',
  password: 'accounts',
  malware: 'malware',
  supply: 'malware',
  data: 'data',
  facts: 'data',
  network: 'network',
  mobile: 'network',
  cloud: 'cloud',
  physical: 'physical',
  incident: 'incident',
};

export const MISSION_FIELD: Record<MissionTopic, DefenseField> = {
  phishing: 'phishing',
  malware: 'malware',
  mfa: 'accounts',
  password: 'accounts',
  incident: 'incident',
  physical: 'physical',
  privacy: 'data',
};

/** Eski javoblar asta-sekin ahamiyatini yo‘qotadi: daraja so‘nggi ~30 ta qarorni aks ettiradi */
const WINDOW = 30;
/** Shuncha javobgacha daraja to‘liq hisoblanmaydi: bitta to‘g‘ri javob — hali mahorat emas */
const ENOUGH = 10;

export function addAnswers(mastery: Mastery | undefined, answers: readonly PracticeAnswer[]): Mastery {
  const next: Mastery = { ...mastery };
  for (const { field, ok } of answers) {
    const prev = next[field] ?? { ok: 0, total: 0 };
    const keep = prev.total >= WINDOW ? (WINDOW - 1) / prev.total : 1;
    next[field] = { ok: prev.ok * keep + (ok ? 1 : 0), total: prev.total * keep + 1 };
  }
  return next;
}

/** Pastga yaxlitlanadi: 59,9% hech qachon «60%» bo‘lib ko‘rinmaydi */
export const percent = (share: number) => Math.floor(share * 100 + 1e-6);

/** 0–1 */
export function fieldLevel(mastery: Mastery | undefined, field: DefenseField): number {
  const s = mastery?.[field];
  if (!s || s.total <= 0) return 0;
  return Math.min(1, s.ok / s.total) * Math.min(1, s.total / ENOUGH);
}

export function shieldLevel(mastery: Mastery | undefined): number {
  return FIELDS.reduce((sum, f) => sum + fieldLevel(mastery, f), 0) / FIELDS.length;
}

/** Eng zaif soha — keyingi mashq uchun tavsiya */
export function weakestField(mastery: Mastery | undefined): DefenseField {
  return FIELDS.reduce((low, f) => (fieldLevel(mastery, f) < fieldLevel(mastery, low) ? f : low));
}
