import { supabase } from '../lib/supabase';
import type { MissionResult } from '../types/models';
import type { QuizResult } from '../quiz/engine';
import type { ActivityKind, ActivityResult } from '../types/activity';
import { applyActivity, type ActivityBests } from '../progress/activities';
import { addDay } from '../progress/streak';

/**
 * Natijalar navbati: mehmon rejimida (yoki internet yo‘qligida) natijalar brauzerda kutadi,
 * foydalanuvchi kirgach serverga yuboriladi. Takroriy yuborish xavfsiz — bazada
 * (user_id, mission_id/quiz_id, finished_at) noyob.
 */
export const PENDING_KEY = 'raqamli-qalqon:pending-results';

export type PendingItem = ({ kind: 'mission'; data: MissionResult } | { kind: 'quiz'; data: QuizResult } | { kind: 'activity'; data: ActivityResult }) & {
  /** Natija egasi. Yo‘q bo‘lsa — mehmon: birinchi kirgan foydalanuvchiga yoziladi */
  owner?: string;
};

export function readPending(): PendingItem[] {
  try {
    const raw = localStorage.getItem(PENDING_KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? (parsed as PendingItem[]) : [];
  } catch {
    return [];
  }
}

const MAX_PENDING = 200;

/** Navbat to‘lsa, avval eng eski mashg‘ulotlar tushadi: ularning jadvali serverda hali bo‘lmasligi mumkin */
function trim(items: PendingItem[]): PendingItem[] {
  let extra = items.length - MAX_PENDING;
  return items.filter((i) => !(extra > 0 && i.kind === 'activity' && extra--)).slice(-MAX_PENDING);
}

function writePending(items: PendingItem[]): void {
  try {
    if (items.length === 0) localStorage.removeItem(PENDING_KEY);
    else localStorage.setItem(PENDING_KEY, JSON.stringify(trim(items)));
  } catch {
    /* saqlash imkoni yo‘q — mehmon rejimida natija faqat lokal progressda qoladi */
  }
}

export function enqueueResult(item: PendingItem, owner?: string): void {
  writePending([...readPending(), owner ? { ...item, owner } : item]);
  // Hozir ketayotgan yuborish bu natijani ko‘rmagan bo‘lishi mumkin
  void (flushing ? flushing.then(() => flushPending()) : flushPending());
}

let flushing: Promise<number> | null = null;

/** Navbatni serverga yuboradi; yuborilganlar sonini qaytaradi */
export function flushPending(): Promise<number> {
  flushing ??= doFlush().finally(() => {
    flushing = null;
  });
  return flushing;
}

/** Jadval hali yo‘q: PostgREST keshida (PGRST205) yoki bazaning o‘zida (42P01) — migratsiya qo‘llanmagan */
const isMissingTable = (error: { code?: string }) => error.code === 'PGRST205' || error.code === '42P01';

/** Takror yuborilgan natija e’tiborsiz qoladi (noyob kalit) */
function send(userId: string, item: PendingItem) {
  const db = supabase!;
  switch (item.kind) {
    case 'mission':
      return db.from('mission_results').upsert(
        {
          user_id: userId,
          mission_id: item.data.missionId,
          outcome: item.data.outcome,
          score: item.data.score,
          max_score: item.data.maxScore,
          stars: item.data.stars,
          clues_found: item.data.cluesFound.length,
          finished_at: item.data.finishedAt,
        },
        { onConflict: 'user_id,mission_id,finished_at', ignoreDuplicates: true },
      );
    case 'quiz':
      return db.from('quiz_results').upsert(
        {
          user_id: userId,
          quiz_id: item.data.quizId,
          score: item.data.score,
          correct: item.data.correct,
          total: item.data.total,
          best_streak: item.data.bestStreak,
          duration_ms: item.data.durationMs,
          answers: item.data.answers,
          finished_at: item.data.finishedAt,
        },
        { onConflict: 'user_id,quiz_id,finished_at', ignoreDuplicates: true },
      );
    case 'activity':
      return db.from('activity_results').upsert(
        {
          user_id: userId,
          kind: item.data.kind,
          activity_id: item.data.id,
          score: Math.round(item.data.score),
          max_score: Math.round(item.data.maxScore),
          stars: item.data.stars,
          finished_at: item.data.finishedAt,
        },
        { onConflict: 'user_id,kind,activity_id,finished_at', ignoreDuplicates: true },
      );
  }
}

async function doFlush(): Promise<number> {
  if (!supabase) return 0;
  const { data } = await supabase.auth.getSession();
  const userId = data.session?.user.id;
  if (!userId) return 0;

  const sent = new Set<string>();
  const missing = new Set<PendingItem['kind']>();
  for (const item of readPending()) {
    if (missing.has(item.kind) || (item.owner && item.owner !== userId)) continue;
    const { error } = await send(userId, item);
    if (!error) sent.add(JSON.stringify(item));
    else if (isMissingTable(error)) missing.add(item.kind);
  }
  // Faqat yuborilganlari olib tashlanadi: shu orada qo‘shilgan yangi natijalar navbatda qoladi
  if (sent.size > 0) writePending(readPending().filter((i) => !sent.has(JSON.stringify(i))));
  return sent.size;
}

export interface ServerBest {
  missions: Record<string, { bestScore: number; bestStars: number; attempts: number; passed: boolean }>;
  quizBest: number;
  /** `tur:id` → eng yaxshi natija. Serverda jadval bo‘lmasa yoki o‘qib bo‘lmasa — yo‘q */
  activities?: ActivityBests;
  /** Kunlik mashq bajarilgan kunlar */
  dailyDays?: string[];
}

const PAGE = 1000;
const MAX_PAGES = 20;

/** PostgREST bir javobda ko‘pi bilan 1000 qator beradi: hammasini yangisidan boshlab sahifalab o‘qiymiz. Xatoda — null */
async function selectAll(table: string, columns: string): Promise<Record<string, unknown>[] | null> {
  const rows: Record<string, unknown>[] = [];
  for (let page = 0; page < MAX_PAGES; page++) {
    const { data, error, count } = await supabase!
      .from(table)
      .select(columns, { count: 'exact' })
      .order('id', { ascending: false })
      .range(rows.length, rows.length + PAGE - 1);
    if (error) return null;
    const got = (data ?? []) as unknown as Record<string, unknown>[];
    rows.push(...got);
    if (got.length === 0 || rows.length >= (count ?? 0)) break;
  }
  return rows;
}

/** Serverdagi eng yaxshi natijalar — boshqa qurilmadagi progressni tiklash uchun */
export async function pullServerBest(): Promise<ServerBest | null> {
  if (!supabase) return null;
  const [missions, quizzes, activities] = await Promise.all([
    selectAll('mission_results', 'mission_id, outcome, score, stars'),
    selectAll('quiz_results', 'score'),
    selectAll('activity_results', 'kind, activity_id, score, max_score, stars, finished_at'),
  ]);
  if (!missions || !quizzes) return null;
  const out: ServerBest = { missions: {}, quizBest: 0 };
  for (const r of missions) {
    const m = (out.missions[r.mission_id as string] ??= { bestScore: 0, bestStars: 0, attempts: 0, passed: false });
    m.attempts++;
    if (r.outcome === 'passed') {
      m.passed = true;
      m.bestScore = Math.max(m.bestScore, r.score as number);
      m.bestStars = Math.max(m.bestStars, r.stars as number);
    }
  }
  for (const q of quizzes) out.quizBest = Math.max(out.quizBest, q.score as number);
  if (activities) {
    out.activities = {};
    out.dailyDays = [];
    // Eskisidan yangisiga: `lastAt` oxirgi urinishni ko‘rsatsin
    for (const { at, r } of activities.map((r) => ({ at: new Date(r.finished_at as string), r })).sort((a, b) => +a.at - +b.at)) {
      if (Number.isNaN(+at)) continue;
      out.activities = applyActivity(out.activities, {
        kind: r.kind as ActivityKind,
        id: r.activity_id as string,
        score: r.score as number,
        maxScore: r.max_score as number,
        stars: r.stars as ActivityResult['stars'],
        finishedAt: at.toISOString(),
      });
      // Kun id’ning o‘zida: qurilma vaqt mintaqasi uni surib yubormaydi
      if (r.kind === 'daily' && /^\d{4}-\d{2}-\d{2}$/.test(r.activity_id as string)) out.dailyDays = addDay(out.dailyDays, r.activity_id as string);
    }
  }
  return out;
}
