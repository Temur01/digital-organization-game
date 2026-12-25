import { describe, expect, it } from 'vitest';
import {
  answerRoot,
  buildCaseResult,
  chainNodes,
  chainStatus,
  checkChain,
  closeCase,
  createCase,
  gapBetween,
  MAX_SCORE,
  moveStep,
  moveTarget,
  openEvidence,
  scoreCase,
  startChain,
  startConclusion,
  submitEvidence,
  toggleMark,
  toggleMeasure,
  type CaseState,
} from '../src/cases/engine';
import { parseSessions } from '../src/cases/session';
import { CASE_IDS, type CaseDef } from '../src/cases/types';
import { CASES } from '../src/content/cases';
import { stepClock, stepDay } from '../src/content/uz/cases';

const NOW = Date.parse('2026-12-20T09:00:00Z');
const def = CASES[0]!;
const fresh = () => createCase(def, () => 0.3, NOW);

const mark = (s: CaseState, ids: string[]) => ids.reduce((acc, id) => toggleMark(openEvidence(acc, id), id), s);
const relevantIds = (d: CaseDef) => d.evidence.filter((e) => e.relevant).map((e) => e.id);

/** Qadamlarni faqat o‘yindagi yuqoriga/pastga amali bilan joyiga qo‘yadi */
function sortChain(d: CaseDef, s: CaseState): CaseState {
  d.steps.forEach((step, i) => {
    while (s.order.indexOf(step.id) > i) s = moveStep(d, s, step.id, -1);
  });
  return s;
}

function solve(d: CaseDef): CaseState {
  let s = startChain(
    submitEvidence(
      mark(
        createCase(d, () => 0.3, NOW),
        relevantIds(d),
      ),
    ),
  );
  s = startConclusion(d, checkChain(d, sortChain(d, s)));
  s = answerRoot(d, s, d.roots.find((r) => r.correct)!.id);
  return closeCase(d.measures.filter((m) => m.best).reduce((acc, m) => toggleMeasure(acc, m.id), s));
}

describe('tergov dvigateli', () => {
  it('benuqson tergov 100 ball va uch yulduz beradi', () => {
    for (const d of CASES) {
      const result = buildCaseResult(d, solve(d), NOW);
      expect(result, d.id).toMatchObject({ kind: 'case', id: d.id, score: MAX_SCORE, maxScore: MAX_SCORE, stars: 3 });
      expect(result.answers!.every((a) => a.ok)).toBe(true);
    }
  });

  it('ochilmagan dalil belgilanmaydi, belgisiz topshirib bo‘lmaydi', () => {
    const s = fresh();
    const closed = def.evidence[3]!.id;
    expect(toggleMark(s, closed).marked).toEqual([]);
    expect(submitEvidence(s).phase).toBe('evidence');
    expect(toggleMark(toggleMark(openEvidence(s, closed), closed), closed).marked).toEqual([]);
  });

  it('hammasini belgilash aniq tanlashdan ancha kam ball beradi va ball manfiy bo‘lmaydi', () => {
    for (const d of CASES) {
      const start = createCase(d, () => 0.3, NOW);
      const all = scoreCase(
        d,
        submitEvidence(
          mark(
            start,
            d.evidence.map((e) => e.id),
          ),
        ),
      );
      expect(all.evidence, d.id).toBeLessThanOrEqual(24);
      const noise = d.evidence.filter((e) => !e.relevant).map((e) => e.id);
      expect(scoreCase(d, submitEvidence(mark(start, noise))).evidence).toBe(0);
    }
  });

  it('boshlang‘ich tartib hech qachon tayyor javob emas', () => {
    for (const d of CASES)
      for (let i = 0; i < 50; i++) {
        let seed = i / 50;
        const s = createCase(d, () => (seed = (seed * 9301 + 0.49297) % 1), NOW);
        expect(s.order).not.toEqual(d.steps.map((x) => x.id));
        expect([...s.order].sort()).toEqual(d.steps.map((x) => x.id).sort());
      }
  });

  it('har urinishda ball kamayadi, uch urinishdan keyin tartib ochiladi', () => {
    const chain = startChain(submitEvidence(mark(fresh(), relevantIds(def))));
    const steps = def.steps.map((s) => s.id);
    // Bitta juftlik almashgan: qolganlari qotadi
    const swapped = { ...chain, order: [steps[1]!, steps[0]!, ...steps.slice(2)] };
    const first = checkChain(def, swapped);
    expect(first.locked).toEqual(steps.slice(2));
    expect(chainStatus(def, first)).toBe('open');

    const second = checkChain(def, sortChain(def, first));
    expect(chainStatus(def, second)).toBe('solved');
    expect(scoreCase(def, second).chain).toBe(24);
    expect(scoreCase(def, checkChain(def, sortChain(def, checkChain(def, first)))).chain).toBe(12);

    const failed = checkChain(def, checkChain(def, first));
    expect(chainStatus(def, failed)).toBe('revealed');
    expect(scoreCase(def, failed).chain).toBe(steps.length - 2);
    expect(checkChain(def, failed)).toBe(failed);
    expect(startConclusion(def, failed).phase).toBe('root');
  });

  it('qotgan qadam joyidan qimirlamaydi, boshqalar undan sakrab o‘tadi', () => {
    const chain = startChain(submitEvidence(mark(fresh(), relevantIds(def))));
    const [a, b, c, ...rest] = def.steps.map((s) => s.id) as [string, string, string, ...string[]];
    const s = checkChain(def, { ...chain, order: [c, b, a, ...rest] });
    expect(moveTarget(s, b, 1)).toBe(-1);
    expect(moveStep(def, s, b, 1)).toBe(s);
    expect(moveStep(def, s, c, 1).order).toEqual([a, b, c, ...rest]);
  });

  it('ikkitadan ortiq chora tanlanmaydi, bittasi bilan ish yopilmaydi', () => {
    let s = answerRoot(def, { ...solve(def), phase: 'root', rootId: null, measures: [] }, def.roots[0]!.id);
    const [a, b, c] = def.measures.map((m) => m.id) as [string, string, string];
    s = toggleMeasure(s, a);
    expect(closeCase(s)).toBe(s);
    s = toggleMeasure(toggleMeasure(s, b), c);
    expect(s.measures).toEqual([a, b]);
    expect(closeCase(s).phase).toBe('debrief');
  });

  it('chora zanjirni o‘z halqasidan boshlab to‘xtatadi', () => {
    const s = solve(def);
    expect(chainNodes(def, s)).toEqual(def.steps.map(() => 'proven'));
    expect(chainNodes(def, s, def.steps[2]!.id)).toEqual(def.steps.map((_, i) => (i < 2 ? 'proven' : 'stopped')));
    expect(chainNodes(def, fresh())).toEqual(def.steps.map(() => 'empty'));
  });

  it('halqalar orasidagi vaqt eng mos birlikda', () => {
    expect(gapBetween('2026-04-12T10:05', '2026-04-12T10:20')).toEqual({ n: 15, unit: 'minute' });
    expect(gapBetween('2026-04-19T22:00', '2026-04-20T03:00')).toEqual({ n: 5, unit: 'hour' });
    expect(gapBetween('2026-02-27T10:00', '2026-03-02T10:00')).toEqual({ n: 3, unit: 'day' });
  });
});

describe('sessiya', () => {
  const saved = (state: unknown, active: string | null = def.id) => JSON.stringify({ active, cases: { [def.id]: state } });

  it('yangilangandan keyin ish shu joydan davom etadi', () => {
    const s = mark(fresh(), relevantIds(def).slice(0, 2));
    expect(parseSessions(saved(s), CASES, NOW + 60_000)).toEqual({ active: def.id, cases: { [def.id]: s } });
  });

  it('buzilgan, eskirgan yoki id’lari mos kelmaydigan holat tashlab yuboriladi', () => {
    const empty = { active: null, cases: {} };
    const s = fresh();
    expect(parseSessions('{', CASES, NOW)).toEqual(empty);
    expect(parseSessions(null, CASES, NOW)).toEqual(empty);
    expect(parseSessions(saved({ ...s, phase: 'boshqa' }), CASES, NOW)).toEqual(empty);
    expect(parseSessions(saved({ ...s, order: s.order.slice(1) }), CASES, NOW)).toEqual(empty);
    expect(parseSessions(saved({ ...s, marked: ['yo‘q-dalil'] }), CASES, NOW)).toEqual(empty);
    expect(parseSessions(saved({ ...s, phase: 'measures', rootId: null }), CASES, NOW)).toEqual(empty);
    expect(parseSessions(saved(s), CASES, NOW + 13 * 60 * 60 * 1000)).toEqual(empty);
  });
});

describe('ishlar mazmuni', () => {
  const unique = (ids: string[]) => new Set(ids).size === ids.length;

  it('beshta ish, barqaror id’lar', () => {
    expect(CASES.map((c) => c.id)).toEqual([...CASE_IDS]);
  });

  it.each(CASES.map((c) => [c.id, c] as const))('%s: tuzilish va havolalar to‘g‘ri', (_, c) => {
    expect(c.evidence.length).toBeGreaterThanOrEqual(7);
    expect(c.evidence.length).toBeLessThanOrEqual(9);
    expect(c.evidence.filter((e) => !e.relevant).length).toBeGreaterThanOrEqual(3);
    expect([5, 6]).toContain(c.steps.length);
    expect(c.roots.filter((r) => r.correct)).toHaveLength(1);
    expect([5, 6]).toContain(c.measures.length);
    expect(c.measures.filter((m) => m.best)).toHaveLength(2);
    for (const list of [c.evidence, c.steps, c.roots, c.measures]) expect(unique(list.map((x) => x.id))).toBe(true);
    for (const m of c.measures) {
      if (m.best) expect(m.breaks, m.id).toBeDefined();
      if (m.breaks) expect(c.steps.map((s) => s.id)).toContain(m.breaks);
    }
  });

  it.each(CASES.map((c) => [c.id, c] as const))('%s: tartibni dalillardagi vaqt belgilaydi', (_, c) => {
    const times = c.steps.map((s) => s.at);
    expect(unique(times)).toBe(true);
    expect([...times].sort()).toEqual(times);
    for (const step of c.steps) {
      const source = c.evidence.find((e) => e.id === step.evidence)!;
      expect(source.relevant, step.id).toBe(true);
      const text = JSON.stringify(source.body);
      expect(text, step.id).toContain(stepClock(step.at));
      expect(text, step.id).toContain(`${step.at.slice(8, 10)}.${step.at.slice(5, 7)}`);
      expect(stepDay(step.at)).toMatch(/^\d{1,2}-[a-z]+$/);
    }
  });

  it('har bir aloqador dalilda ajratiladigan joy bor, oddiy yozuvda yo‘q', () => {
    for (const c of CASES) for (const e of c.evidence) expect(JSON.stringify(e.body).includes('"key":true'), `${c.id}/${e.id}`).toBe(e.relevant);
  });

  it('faqat .example manzillar va hujjatlar uchun ajratilgan IP’lar', () => {
    const text = JSON.stringify(CASES);
    expect(text).not.toMatch(/https?:|www\./i);
    expect(text).not.toMatch(/[a-z0-9-]\.(?:uz|com|net|org|ru|io|info|biz)\b/i);
    for (const [, host] of text.matchAll(/@([a-z0-9.-]+)/g)) expect(host).toMatch(/\.example$/);
    for (const [ip] of text.matchAll(/\b\d{1,3}(?:\.\d{1,3}){3}\b/g)) expect(ip).toMatch(/^(10\.|192\.0\.2\.|198\.51\.100\.|203\.0\.113\.)/);
  });

  it('to‘g‘ri javob tizimli ravishda eng uzun yoki birinchi emas', () => {
    const roots = CASES.map((c) => ({ at: c.roots.findIndex((r) => r.correct), lengths: c.roots.map((r) => r.text.length) }));
    expect(roots.filter((r) => r.at === 0).length).toBeLessThanOrEqual(2);
    expect(roots.filter((r) => r.lengths[r.at] === Math.max(...r.lengths)).length).toBeLessThanOrEqual(2);
    const longestPair = CASES.filter((c) => {
      const byLength = [...c.measures].sort((a, b) => b.text.length - a.text.length);
      return byLength[0]!.best && byLength[1]!.best;
    });
    expect(longestPair.map((c) => c.id).length).toBeLessThanOrEqual(1);
  });

  it('matnda tekis apostrof va emoji yo‘q', () => {
    const text = JSON.stringify(CASES);
    expect(text).not.toMatch(/[a-zA-Z]'[a-zA-Z]/);
    expect(text).not.toMatch(/\p{Extended_Pictographic}/u);
  });
});
