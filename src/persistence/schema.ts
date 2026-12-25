import * as z from 'zod/mini';
import { DEFAULT_AUDIO_SETTINGS } from '../game/audio/audioConfig';
import { clampVolume } from '../game/audio/audioSettings';
import { FIELDS } from '../types/activity';

const stars = z.union([z.literal(0), z.literal(1), z.literal(2), z.literal(3)]);
const outcome = z.enum(['safe', 'risky', 'critical']);

export const missionResultSchema = z.object({
  missionId: z.string(),
  outcome: z.enum(['passed', 'failed']),
  score: z.number().check(z.minimum(0)),
  maxScore: z.number().check(z.minimum(0)),
  stars,
  cluesFound: z.array(z.string()),
  decisions: z.array(
    z.object({
      decisionId: z.string(),
      firstChoiceId: z.string(),
      firstOutcome: outcome,
      finalChoiceId: z.string(),
      attempts: z.int().check(z.minimum(1)),
    }),
  ),
  finishedAt: z.string(),
});

export const missionProgressSchema = z.object({
  status: z.enum(['locked', 'available', 'completed']),
  attempts: z.int().check(z.minimum(0)),
  bestScore: z.number().check(z.minimum(0)),
  bestStars: stars,
  lastResult: z.optional(missionResultSchema),
});

/** Balandlik: 0–1 ga keltiriladi; son bo‘lmasa — standart */
const volume = (fallback: number) =>
  z.catch(
    z.pipe(
      z.number(),
      z.transform((v: number) => clampVolume(v)),
    ),
    fallback,
  );

export const settingsSchema = z.object({
  textScale: z.union([z.literal(1), z.literal(1.25), z.literal(1.5)]),
  reducedMotion: z.enum(['system', 'on', 'off']),
  highContrast: z.boolean(),
  listMode: z.boolean(),
  sound: z.boolean(),
  voice: z.optional(z.boolean()),
  music: z.optional(z.boolean()),
  fullscreen: z.optional(z.boolean()),
  guideSeen: z.optional(z.boolean()),
  // Buzilgan audio sozlamalari butun progressni o‘chirib yubormasligi uchun: noto‘g‘ri maydon — standart qiymat,
  // butunlay noto‘g‘ri obyekt — undefined (eski belgilardan hisoblanadi)
  audio: z.catch(
    z.optional(
      z.object({
        master: volume(DEFAULT_AUDIO_SETTINGS.master),
        music: volume(DEFAULT_AUDIO_SETTINGS.music),
        sfx: volume(DEFAULT_AUDIO_SETTINGS.sfx),
        ambience: volume(DEFAULT_AUDIO_SETTINGS.ambience),
        muted: z.catch(z.boolean(), false),
      }),
    ),
    undefined,
  ),
});

/** missions — qisman: noma’lum yoki yetishmayotgan yozuvlar normalize() da tiklanadi. */
const best = z.object({
  score: z.number().check(z.minimum(0)),
  maxScore: z.number().check(z.positive()),
  stars,
  attempts: z.int().check(z.minimum(0)),
  lastAt: z.string(),
});
const day = z.string().check(z.regex(/^\d{4}-\d{2}-\d{2}$/));
const reviewCard = z.object({ box: z.union([z.literal(0), z.literal(1), z.literal(2)]), due: day });
const fieldScore = z.object({ ok: z.number().check(z.minimum(0)), total: z.number().check(z.minimum(0)) });

/** Bitta buzuq yozuv qolganlarini o‘chirib yubormaydi: yaroqlilari saqlanadi */
const listOf = <T>(item: z.ZodMiniType<T>) =>
  z.catch(
    z.optional(
      z.pipe(
        z.array(z.unknown()),
        z.transform((list: unknown[]) =>
          list.flatMap((v) => {
            const r = item.safeParse(v);
            return r.success ? [r.data] : [];
          }),
        ),
      ),
    ),
    undefined,
  );
const recordOf = <T>(item: z.ZodMiniType<T>, keys?: readonly string[]) =>
  z.catch(
    z.optional(
      z.pipe(
        z.record(z.string(), z.unknown()),
        z.transform(
          (all: Record<string, unknown>) =>
            Object.fromEntries(
              Object.entries(all).flatMap(([key, v]) => {
                const r = item.safeParse(v);
                return r.success && (!keys || keys.includes(key)) ? [[key, r.data]] : [];
              }),
            ) as Record<string, T>,
        ),
      ),
    ),
    undefined,
  );

export const progressSchema = z.object({
  ownerId: z.catch(z.optional(z.string()), undefined),
  version: z.literal(1),
  selectedCharacter: z.nullable(z.enum(['bek', 'guli', 'aziz', 'malika'])),
  missions: z.record(z.string(), missionProgressSchema),
  settings: settingsSchema,
  quizBest: z.optional(z.number().check(z.minimum(0))),
  quizBests: recordOf(z.number().check(z.minimum(0))),
  activities: recordOf(best),
  dailyDays: listOf(day),
  review: recordOf(reviewCard),
  seals: listOf(z.string()),
  mastery: recordOf(fieldScore, FIELDS),
  updatedAt: z.string(),
});
