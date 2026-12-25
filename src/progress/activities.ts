import type { ActivityBest, ActivityKind, ActivityResult } from '../types/activity';

export type ActivityBests = Record<string, ActivityBest>;

export const activityKey = (kind: ActivityKind, id: string) => `${kind}:${id}`;

/** 90% — uch yulduz, 70% — ikki, 45% — bir */
export function starsFor(score: number, maxScore: number): ActivityResult['stars'] {
  const pct = maxScore > 0 ? score / maxScore : 0;
  return pct >= 0.9 ? 3 : pct >= 0.7 ? 2 : pct >= 0.45 ? 1 : 0;
}

export function applyActivity(bests: ActivityBests | undefined, r: ActivityResult): ActivityBests {
  const key = activityKey(r.kind, r.id);
  const prev = bests?.[key];
  const better = !prev || r.score / r.maxScore > prev.score / prev.maxScore;
  return {
    ...bests,
    [key]: {
      score: better ? r.score : prev.score,
      maxScore: better ? r.maxScore : prev.maxScore,
      stars: prev && prev.stars > r.stars ? prev.stars : r.stars,
      attempts: (prev?.attempts ?? 0) + 1,
      lastAt: r.finishedAt,
    },
  };
}

export const bestsOf = (bests: ActivityBests | undefined, kind: ActivityKind): ActivityBest[] =>
  Object.entries(bests ?? {})
    .filter(([key]) => key.startsWith(`${kind}:`))
    .map(([, best]) => best);
