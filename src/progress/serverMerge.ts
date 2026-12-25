import type { ActivityBest } from '../types/activity';
import type { ActivityBests } from './activities';

/** Ikki manbadagi (serverdagi va brauzerdagi) bir mashg‘ulot natijasini birlashtiradi: hech biri pasaymaydi */
function mergeBest(a: ActivityBest, b: ActivityBest): ActivityBest {
  const better = b.score / b.maxScore > a.score / a.maxScore ? b : a;
  return {
    score: better.score,
    maxScore: better.maxScore,
    stars: a.stars > b.stars ? a.stars : b.stars,
    attempts: Math.max(a.attempts, b.attempts),
    lastAt: Date.parse(b.lastAt) > Date.parse(a.lastAt) ? b.lastAt : a.lastAt,
  };
}

export function mergeActivityBests(local: ActivityBests | undefined, server: ActivityBests): ActivityBests {
  const out: ActivityBests = { ...local };
  for (const [key, best] of Object.entries(server)) {
    const mine = out[key];
    out[key] = mine ? mergeBest(mine, best) : best;
  }
  return out;
}
