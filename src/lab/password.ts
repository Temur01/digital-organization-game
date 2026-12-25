/**
 * Parol bardoshini chamalash: hujumchi qolipni (so‘z, sana, klaviatura qatori) biladi deb olinadi.
 * Taxminlar: docs/features/lab.md
 */
export type PartKind = 'common' | 'personal' | 'name' | 'word' | 'date' | 'year' | 'sequence' | 'repeat' | 'random';

export interface Dictionary {
  common: readonly string[];
  names: readonly string[];
  words: readonly string[];
}

export interface PasswordPart {
  text: string;
  kind: PartKind;
  /** Variantlar soni, log10 */
  log: number;
}

export interface PasswordEstimate {
  parts: PasswordPart[];
  log: number;
}

export const GUESSES = { common: 1000, personal: 10, name: 5000, word: 7776, date: 36_600, year: 120, sequence: 500, repeat: 2 } as const;

export const ATTACKS = {
  /** Sayt urinishlarni cheklaydi: soatiga 100 ta */
  online: 100 / 3600,
  /** Baza o‘g‘irlangan, parollar tez xesh bilan saqlangan: soniyasiga 10 milliard */
  offline: 1e10,
} as const;
export type Attack = keyof typeof ATTACKS;

export const YEAR = 365.25 * 86_400;

const ROWS = ['qwertyuiop', 'asdfghjkl', 'zxcvbnm', '1234567890'];
const LEET: Record<string, string> = { '@': 'a', '0': 'o', '1': 'i', '3': 'e', $: 's' };

const isSequence = (s: string) => {
  const back = [...s].reverse().join('');
  return ROWS.some((r) => r.includes(s) || r.includes(back));
};

function isDate(s: string): boolean {
  const m = /^(\d{2})(\d{2})(19|20)\d{2}$/.exec(s);
  return !!m && Number(m[1]) >= 1 && Number(m[1]) <= 31 && Number(m[2]) >= 1 && Number(m[2]) <= 12;
}

function matchPart(text: string, dict: Dictionary, personal: readonly string[]): PasswordPart | null {
  const lower = text.toLowerCase();
  const plain = [...lower].map((c) => LEET[c] ?? c).join('');
  const inList = (list: readonly string[]) => list.includes(lower) || list.includes(plain);
  // Bosh harf va @ → a kabi almashtirishlar hujumchining tayyor qoidalarida bor
  const variants = (text === lower ? 1 : 2) * (plain !== lower && !/^\d+$/.test(lower) ? 4 : 1);
  const part = (kind: Exclude<PartKind, 'random'>, k = variants): PasswordPart => ({ text, kind, log: Math.log10(GUESSES[kind] * k) });
  if (personal.includes(lower)) return part('personal');
  if (inList(dict.common)) return part('common');
  if (inList(dict.names)) return part('name');
  if (inList(dict.words)) return part('word');
  if (isDate(text)) return part('date', 1);
  if (/^(19|20)\d{2}$/.test(text)) return part('year', 1);
  if (text.length >= 4 && isSequence(lower)) return part('sequence');
  return null;
}

function randomPart(text: string): PasswordPart {
  const pool = (/[a-z]/.test(text) ? 26 : 0) + (/[A-Z]/.test(text) ? 26 : 0) + (/\d/.test(text) ? 10 : 0) + (/[^a-zA-Z\d]/.test(text) ? 33 : 0);
  return { text, kind: 'random', log: text.length * Math.log10(pool) };
}

export function estimatePassword(password: string, dict: Dictionary, personal: readonly string[] = []): PasswordEstimate {
  const n = password.length;
  // Eng arzon bo‘linish: tanilmagan har bir belgi 95 variant deb turiladi
  const best: { cost: number; from: number; part: PasswordPart | null }[] = [{ cost: 0, from: 0, part: null }];
  for (let end = 1; end <= n; end++) {
    let pick = { cost: best[end - 1]!.cost + Math.log10(95), from: end - 1, part: null as PasswordPart | null };
    for (let from = 0; from <= end - 3; from++) {
      const part = matchPart(password.slice(from, end), dict, personal);
      if (part && best[from]!.cost + part.log < pick.cost) pick = { cost: best[from]!.cost + part.log, from, part };
    }
    best.push(pick);
  }
  const raw: { text: string; part: PasswordPart | null }[] = [];
  for (let end = n; end > 0; end = best[end]!.from) raw.unshift({ text: password.slice(best[end]!.from, end), part: best[end]!.part });

  const parts: PasswordPart[] = [];
  let run = '';
  const flush = () => {
    if (run) parts.push(randomPart(run));
    run = '';
  };
  for (const r of raw) {
    if (r.part) {
      flush();
      parts.push(r.part);
    } else run += r.text;
  }
  flush();

  const seen = new Set<string>();
  const counted = parts.map((p) => {
    const id = p.text.toLowerCase();
    if (seen.has(id)) return { ...p, kind: 'repeat' as const, log: Math.log10(GUESSES.repeat) };
    seen.add(id);
    return p;
  });
  return { parts: counted, log: counted.reduce((sum, p) => sum + p.log, 0) };
}

/** Barcha variantni sinash vaqti, soniya */
export const crackSeconds = (log: number, attack: Attack) => 10 ** log / ATTACKS[attack];

export const survives = (log: number, attack: Attack, years: number) => crackSeconds(log, attack) >= years * YEAR;

/** Vaqt o‘qi: 1 soniyadan 10^18 soniyagacha, logarifmik; 0…1 */
export const AXIS_LOG = 18;
export const axisPosition = (seconds: number) => Math.min(1, Math.max(0, Math.log10(Math.max(seconds, 1)) / AXIS_LOG));

export function rollWords(words: readonly string[], count: number, rng: () => number): string[] {
  const left = [...words];
  return Array.from({ length: Math.min(count, left.length) }, () => left.splice(Math.floor(rng() * left.length), 1)[0]!);
}
