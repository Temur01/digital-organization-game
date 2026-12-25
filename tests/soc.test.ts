import { beforeEach, describe, expect, it } from 'vitest';
import { SHIFTS } from '../src/content/soc';
import { createShift, decide, isComplete, nextOpen, openEvidence, outcomeOf, summarize, timeLeft } from '../src/soc/engine';
import { loadSocSession, saveSocSession } from '../src/soc/session';
import { SHIFT_IDS, type Call, type Shift, type SocAlert, type SocState } from '../src/soc/types';
import { FIELDS } from '../src/types/activity';

const shifts = SHIFT_IDS.map((id) => SHIFTS[id]);
const alerts = shifts.flatMap((s) => s.alerts);
const threats = alerts.filter((a) => a.truth === 'threat');
const harmless = alerts.filter((a) => a.truth === 'harmless');
const right = (a: SocAlert): Call =>
  a.truth === 'harmless' ? { verdict: 'harmless', responseId: null } : { verdict: 'threat', responseId: a.responses.find((r) => r.grade === 'best')!.id };
const cheapest = (a: SocAlert) => a.evidence.filter((e) => e.finding).sort((x, y) => x.cost - y.cost)[0]!;

function play(shift: Shift, pick: (a: SocAlert) => string[], call: (a: SocAlert) => Call = right): SocState {
  return shift.alerts.reduce((s, a) => {
    const opened = pick(a).reduce((x, id) => openEvidence(shift, x, a.id, id), s);
    return decide(shift, opened, a.id, call(a));
  }, createShift(shift));
}

describe('smena qoidalari', () => {
  it.each(SHIFT_IDS)('%s: kerakli dalilni topgan navbatchi uch yulduz oladi', (id) => {
    const s = summarize(
      SHIFTS[id],
      play(SHIFTS[id], (a) => [cheapest(a).id]),
    );
    expect(s).toMatchObject({ stars: 3, defense: 100, trust: 100 });
    expect(s.score).toBeLessThanOrEqual(s.maxScore);
    expect(s.answers).toHaveLength(8);
    expect(s.answers.every((a) => a.ok)).toBe(true);
  });

  it.each(SHIFT_IDS)('%s: ikkitadan hal qiluvchi dalilga vaqt yetadi, hammasini ochishga yetmaydi', (id) => {
    const shift = SHIFTS[id];
    const two = play(shift, (a) =>
      a.evidence
        .filter((e) => e.finding)
        .sort((x, y) => x.cost - y.cost)
        .slice(0, 2)
        .map((e) => e.id),
    );
    expect(Object.values(two.opened).flat().length).toBeGreaterThanOrEqual(shift.alerts.length * 2 - 1);
    expect(summarize(shift, two).stars).toBe(3);
    const greedy = play(shift, (a) => a.evidence.map((e) => e.id));
    const opened = Object.values(greedy.opened).flat().length;
    expect(opened).toBeLessThan(shift.alerts.flatMap((a) => a.evidence).length);
    expect(timeLeft(shift, greedy)).toBeGreaterThanOrEqual(0);
    expect(summarize(shift, greedy).stars).toBeLessThan(3);
  });

  it('vaqt yetmasa yoki qaror qabul qilingan bo‘lsa, dalil ochilmaydi va takror pul olinmaydi', () => {
    const shift = { ...SHIFTS.tong, budget: 5 };
    const [a, b] = shift.alerts as [SocAlert, SocAlert];
    const one = openEvidence(shift, createShift(shift), a.id, 'logins');
    expect(timeLeft(shift, one)).toBe(0);
    expect(openEvidence(shift, one, a.id, 'logins')).toBe(one);
    expect(openEvidence(shift, one, b.id, b.evidence[0]!.id)).toBe(one);
    const done = decide(SHIFTS.tong, createShift(SHIFTS.tong), a.id, right(a));
    expect(openEvidence(SHIFTS.tong, done, a.id, 'logins')).toBe(done);
  });

  it('qaror bir marta qabul qilinadi, chorasiz tahdid qarori qabul qilinmaydi', () => {
    const shift = SHIFTS.tong;
    const a = shift.alerts[1]!;
    const start = createShift(shift);
    expect(decide(shift, start, a.id, { verdict: 'threat', responseId: null })).toBe(start);
    const done = decide(shift, start, a.id, { verdict: 'harmless', responseId: null });
    expect(decide(shift, done, a.id, right(a))).toBe(done);
  });

  it('dalilsiz to‘g‘ri taxmin dalil va vaqt bonusini bermaydi', () => {
    const s = summarize(
      SHIFTS.kun,
      play(SHIFTS.kun, () => []),
    );
    expect(s.timeBonus).toBe(0);
    expect(s.outcomes.every((o) => o.ok && o.points.evidence === 0)).toBe(true);
    expect(s.stars).toBeLessThan(3);
  });

  it('o‘tkazib yuborilgan tahdid himoyani, zararsiz hodisaga keskin chora ishonchni tushiradi', () => {
    const quiet = summarize(
      SHIFTS.kun,
      play(
        SHIFTS.kun,
        () => [],
        () => ({ verdict: 'harmless', responseId: null }),
      ),
    );
    expect(quiet.defense).toBeLessThan(40);
    expect(quiet.trust).toBe(100);
    const panic = summarize(
      SHIFTS.tun,
      play(
        SHIFTS.tun,
        () => [],
        (a) => ({ verdict: 'threat', responseId: a.responses.find((r) => r.grade === 'drastic')!.id }),
      ),
    );
    expect(panic.trust).toBeLessThan(40);
    for (const s of [quiet, panic]) expect(s.stars).toBeLessThanOrEqual(1);
  });

  it('chora darajalari ball va zararda farqlanadi', () => {
    const of = (a: SocAlert, grade: string) => outcomeOf(a, { verdict: 'threat', responseId: a.responses.find((r) => r.grade === grade)!.id }, []);
    for (const a of threats) {
      const [best, ok, weak, drastic] = ['best', 'ok', 'weak', 'drastic'].map((g) => of(a, g));
      expect(best!.points.total).toBeGreaterThan(ok!.points.total);
      expect(ok!.points.total).toBeGreaterThan(weak!.points.total);
      expect([ok!.ok, weak!.ok, drastic!.ok]).toEqual([true, false, false]);
      expect(weak!.defenseLoss).toBeGreaterThan(ok!.defenseLoss);
      expect(drastic!.trustLoss).toBeGreaterThan(weak!.trustLoss);
    }
  });

  it('navbat hal qilinmagan keyingi ogohlantirishga o‘tadi', () => {
    const shift = SHIFTS.tong;
    let s = createShift(shift);
    s = { ...decide(shift, s, shift.alerts[7]!.id, right(shift.alerts[7]!)), selected: shift.alerts[7]!.id };
    expect(nextOpen(shift, s)).toBe(shift.alerts[0]!.id);
    const all = play(shift, () => []);
    expect(isComplete(shift, all)).toBe(true);
    expect(nextOpen(shift, all)).toBeNull();
  });
});

describe('smena sessiyasi', () => {
  beforeEach(() => sessionStorage.clear());
  const KEY = 'raqamli-qalqon:session:soc';

  it('saqlangan smena tiklanadi', () => {
    const s = play(SHIFTS.tun, (a) => [cheapest(a).id]);
    saveSocSession(s);
    expect(loadSocSession(SHIFTS)).toEqual(s);
    saveSocSession(null);
    expect(loadSocSession(SHIFTS)).toBeNull();
  });

  it('buzilgan yoki eskirgan smena tashlab yuboriladi', () => {
    const s = createShift(SHIFTS.tong);
    const id = s.selected;
    const everything = Object.fromEntries(SHIFTS.tong.alerts.map((a) => [a.id, a.evidence.map((e) => e.id)]));
    for (const bad of [
      { shift: 'peshin' },
      { ...s, selected: 'eski' },
      { ...s, opened: { [id]: ['yoq'] } },
      { ...s, opened: everything },
      { ...s, calls: { [id]: { verdict: 'threat', responseId: null } } },
    ]) {
      sessionStorage.setItem(KEY, JSON.stringify(bad));
      expect(loadSocSession(SHIFTS)).toBeNull();
    }
    sessionStorage.setItem(KEY, '{');
    expect(loadSocSession(SHIFTS)).toBeNull();
  });
});

describe('smena mazmuni', () => {
  const unique = (ids: string[]) => new Set(ids).size === ids.length;

  it('3 smena, 8 tadan ogohlantirish, har smenada sakkizala soha', () => {
    for (const s of shifts) {
      expect(s.alerts).toHaveLength(8);
      expect(s.alerts.map((a) => a.field).sort()).toEqual([...FIELDS].sort());
    }
    expect(unique(alerts.map((a) => a.id))).toBe(true);
  });

  it('35–40% zararsiz, daraja esa haqiqatni oshkor qilmaydi', () => {
    const share = harmless.length / alerts.length;
    expect(share).toBeGreaterThanOrEqual(0.35);
    expect(share).toBeLessThanOrEqual(0.4);
    expect(harmless.some((a) => a.severity === 'high')).toBe(true);
    expect(threats.some((a) => a.severity === 'low')).toBe(true);
    expect(threats.some((a) => a.severity === 'high')).toBe(true);
    // Hech bir daraja javobni aytib bermaydi: har birida ikkala holat ham bor va hech biri 75% dan oshmaydi
    for (const severity of ['high', 'medium', 'low']) {
      const same = alerts.filter((a) => a.severity === severity);
      const share = same.filter((a) => a.truth === 'threat').length / same.length;
      expect(share, severity).toBeGreaterThanOrEqual(0.25);
      expect(share, severity).toBeLessThanOrEqual(0.75);
    }
  });

  it.each(alerts.map((a) => [a.id, a] as const))('%s tuzilishi to‘g‘ri', (_, a) => {
    expect(a.evidence.length).toBeGreaterThanOrEqual(3);
    expect(a.evidence.length).toBeLessThanOrEqual(5);
    expect(unique(a.evidence.map((e) => e.id))).toBe(true);
    expect(unique(a.responses.map((r) => r.id))).toBe(true);
    const decisive = a.evidence.filter((e) => e.finding);
    expect(decisive.length).toBeGreaterThanOrEqual(1);
    expect(decisive.length).toBeLessThan(a.evidence.length);
    for (const e of a.evidence) {
      expect(e.cost).toBeGreaterThan(0);
      const v = e.view;
      const rows = { log: 'rows', mail: 'headers', access: 'entries', chat: 'lines', record: 'fields', volume: 'bars' }[v.type];
      const size = (v as unknown as Record<string, unknown[]>)[rows]!.length;
      for (const m of v.mark ?? []) expect(m).toBeLessThan(size);
      expect(!!v.mark).toBe(!!e.finding);
      if (v.type === 'log') for (const r of v.rows) expect(r).toHaveLength(v.columns.length);
    }
    const grades = a.responses.map((r) => r.grade);
    // Choralar soni haqiqatni oshkor qilmasin
    expect(grades).toHaveLength(4);
    if (a.truth === 'threat') {
      expect([...grades].sort()).toEqual(['best', 'drastic', 'ok', 'weak']);
      expect(a.damage).toBeGreaterThan(0);
      expect(a.ifMissed).toBeTruthy();
    } else {
      expect(grades).toContain('drastic');
      expect(grades.every((g) => g === 'weak' || g === 'drastic')).toBe(true);
    }
  });

  it('eng yaxshi chora joyi va uzunligi bilan bilinib qolmaydi', () => {
    const at = threats.map((a) => a.responses.findIndex((r) => r.grade === 'best'));
    for (const i of [0, 1, 2, 3]) expect(at.filter((x) => x === i).length).toBeLessThanOrEqual(threats.length * 0.4);
    const longest = threats.filter((a) => {
      const best = a.responses.find((r) => r.grade === 'best')!.text.length;
      return a.responses.every((r) => r.grade === 'best' || r.text.length < best);
    });
    expect(longest.length).toBeLessThanOrEqual(threats.length * 0.4);
    const first = alerts.filter((a) => a.evidence[0]!.finding);
    expect(first.length).toBeLessThanOrEqual(alerts.length * 0.4);
  });

  it('faqat .example domenlari, havola va to‘g‘ri apostroflar', () => {
    const text = JSON.stringify(shifts);
    expect(text).not.toMatch(/https?:|www\.|"[^"]*\w'\w/);
    const hosts = text.match(/[a-z0-9-]+(?:\.[a-z0-9-]+)*\.(?:com|net|org|uz|ru|io|info|example)\b/gi) ?? [];
    expect(hosts.length).toBeGreaterThan(10);
    for (const h of hosts) expect(h).toMatch(/\.example$/);
  });
});
