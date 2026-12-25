import { describe, expect, it } from 'vitest';
import { MISSION_LIST } from '../src/missions/data';
import { buildResult, createInitialState, missionReducer, type MissionAction } from '../src/missions/engine/missionReducer';
import { maxScore } from '../src/missions/engine/scoring';
import type { Mission, MissionRuntimeState } from '../src/types/models';
import { ACK, READY, SAFE_SCRIPTS, choose, run } from './helpers';

function seeded(seed: number) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

/** Tasodifiy, lekin mumkin bo‘lgan harakatlar: o‘yinchi har xil tugmani bosadi */
function randomAction(m: Mission, r: () => number): MissionAction {
  const pick = <T>(a: T[]) => a[Math.floor(r() * a.length)]!;
  const decision = pick(Object.values(m.decisions));
  return pick<MissionAction>([
    READY,
    ACK,
    { type: 'CLOSE_OVERLAY' },
    { type: 'PAUSE' },
    { type: 'RESUME' },
    { type: 'ACTIVATE_HOTSPOT', hotspotId: pick(m.hotspots).id },
    { type: 'OPEN_DECISION', decisionId: decision.id },
    { type: 'FIND_CLUE', clueId: pick(Object.keys(m.clues)) },
    choose(decision.id, pick(decision.choices).id),
  ]);
}

describe('har bir jiddiy xato oqibatga olib boradi', () => {
  const cases = MISSION_LIST.flatMap((m) =>
    Object.values(m.decisions).flatMap((d) => d.choices.filter((c) => c.outcome === 'critical').map((c) => [`${d.id} → ${c.id}`, m, d.id, c.id, d] as const)),
  );

  it.each(cases)('%s', (_name, m, decisionId, choiceId, decision) => {
    // Ideal o‘yinni shu qarorgacha o‘ynab, keyin xato tanlaymiz
    const script = SAFE_SCRIPTS[m.id];
    const at = script.findIndex((a) => a.type === 'CHOOSE' && a.decisionId === decisionId);
    const before = run(m.id, script.slice(0, at));
    const wrong = run(m.id, [choose(decisionId, choiceId), ACK], before);
    expect(wrong.phase).toBe('consequence');
    const failed = run(m.id, [ACK], wrong);
    expect(failed.phase).toBe('failed');
    expect(buildResult(failed, m)).toMatchObject({ outcome: 'failed', stars: 0 });
    const consequence = m.consequences[decision.choices.find((c) => c.id === choiceId)!.consequenceId!]!;
    expect(consequence.steps.length).toBeGreaterThanOrEqual(3);
    expect(consequence.prevention.length).toBeGreaterThan(20);
  });
});

describe('dvigatel barqarorligi', () => {
  it.each(MISSION_LIST.map((m) => [m.id, m] as const))('%s — tasodifiy bosishlar holatni buzmaydi', (_id, m) => {
    for (let seed = 1; seed <= 12; seed++) {
      const r = seeded(seed * 7919);
      let s: MissionRuntimeState = createInitialState(m.id);
      for (let i = 0; i < 250; i++) {
        s = missionReducer(s, randomAction(m, r), m);
        expect(s.score).toBeGreaterThanOrEqual(0);
        expect(s.score).toBeLessThanOrEqual(maxScore(m));
        expect(new Set(s.cluesFound).size).toBe(s.cluesFound.length);
        expect(new Set(s.flags).size).toBe(s.flags.length);
        if (s.phase === 'deciding') expect(s.activeOverlay?.type).toBe('decision');
      }
    }
  });

  it.each(MISSION_LIST.map((m) => [m.id, m] as const))('%s — ideal o‘yin: to‘liq ball va uch yulduz', (id, m) => {
    const done = run(id, SAFE_SCRIPTS[id]);
    const result = buildResult(done, m);
    expect(result).toMatchObject({ outcome: 'passed', stars: 3, score: maxScore(m) });
  });
});
