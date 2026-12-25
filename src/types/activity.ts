/** Himoya sohalari: girih qalqonning sakkiz bo‘lagi */
export const FIELDS = ['phishing', 'accounts', 'malware', 'data', 'network', 'cloud', 'physical', 'incident'] as const;
export type DefenseField = (typeof FIELDS)[number];

/** Mashq markazidagi mashg‘ulot turlari */
export type ActivityKind = 'soc' | 'case' | 'lab' | 'daily';

export interface ActivityResult {
  kind: ActivityKind;
  /** Mashg‘ulot ichidagi barqaror id (smena, ish, tajriba yoki sana) — o‘zgartirilmaydi */
  id: string;
  score: number;
  maxScore: number;
  stars: 0 | 1 | 2 | 3;
  finishedAt: string;
  /** Har bir qaror qaysi sohaga tegishli va to‘g‘rimi — qalqonni to‘ldiradi */
  answers?: PracticeAnswer[];
}

export interface PracticeAnswer {
  field: DefenseField;
  ok: boolean;
}

export interface ActivityBest {
  score: number;
  maxScore: number;
  stars: 0 | 1 | 2 | 3;
  attempts: number;
  lastAt: string;
}

export interface FieldScore {
  ok: number;
  total: number;
}

/** Xatolar daftari (Leitner qutilari): xato savol 1, 3, 7 kundan keyin qaytadi */
export interface ReviewCard {
  box: 0 | 1 | 2;
  /** YYYY-MM-DD, mahalliy sana */
  due: string;
}
