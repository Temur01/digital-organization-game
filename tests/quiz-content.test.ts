import { describe, expect, it } from 'vitest';
import { MYTHS } from '../src/content/quiz/myths';
import { packById, QUIZ_PACKS } from '../src/content/quiz/packs';
import { QUIZ_QUESTIONS, QUIZ_TOPICS, type QuizQuestion, type QuizTopic } from '../src/content/quiz/questions';
import { THREATS } from '../src/content/quiz/threats';

const NEW_TOPICS: QuizTopic[] = ['cloud', 'mobile', 'physical', 'supply', 'incident'];
const fresh = QUIZ_QUESTIONS.filter((q) => NEW_TOPICS.includes(q.topic));

const lengths = (q: QuizQuestion) => ({
  right: q.options.find((o) => o.id === q.correct)!.text.length,
  wrong: q.options.filter((o) => o.id !== q.correct).map((o) => o.text.length),
});

describe('yangi mavzular: mazmun shartnomasi', () => {
  it('har bir yangi mavzuda kamida 10 ta savol', () => {
    for (const topic of NEW_TOPICS) {
      expect(QUIZ_TOPICS[topic]).toBeTruthy();
      expect(fresh.filter((q) => q.topic === topic).length, topic).toBeGreaterThanOrEqual(10);
    }
  });

  it('id’lar butun bankda, vaziyatlar esa o‘zaro takrorlanmaydi', () => {
    const all = [...QUIZ_QUESTIONS, ...MYTHS];
    expect(new Set(all.map((q) => q.id)).size).toBe(all.length);
    expect(new Set(all.map((q) => q.scenario)).size).toBe(all.length);
  });

  it.each(fresh.map((q) => [q.id, q] as const))('%s — to‘rt xil variant, izoh va halol manba', (_id, q) => {
    expect(q.options.map((o) => o.id)).toEqual(['a', 'b', 'c', 'd']);
    expect(new Set(q.options.map((o) => o.text.toLowerCase())).size).toBe(4);
    expect(q.options.some((o) => o.id === q.correct)).toBe(true);
    // 3D javob taxtasiga sig‘ishi kerak
    for (const o of q.options) expect(o.text.length, o.text).toBeLessThanOrEqual(85);
    expect(q.explanation.length).toBeGreaterThan(80);
    expect(q.source).toMatch(/^Qo‘shimcha mashq · .+/);
    expect(JSON.stringify(q.options)).not.toMatch(/yuqoridagi|hammasi to‘g‘ri|barchasi to‘g‘ri/i);
  });

  it('javob uzunligidan bilinmaydi: na eng uzuni, na eng qisqasi', () => {
    const longest = fresh.filter((q) => lengths(q).right > Math.max(...lengths(q).wrong));
    const shortest = fresh.filter((q) => lengths(q).right < Math.min(...lengths(q).wrong));
    expect(longest.length / fresh.length, longest.map((q) => q.id).join(', ')).toBeLessThanOrEqual(0.25);
    expect(shortest.length / fresh.length, shortest.map((q) => q.id).join(', ')).toBeLessThanOrEqual(0.25);
    for (const q of longest) expect(lengths(q).right - Math.max(...lengths(q).wrong), q.id).toBeLessThanOrEqual(12);
  });

  it('to‘g‘ri javob id’lari a–d bo‘ylab teng taqsimlangan', () => {
    for (const id of ['a', 'b', 'c', 'd']) {
      const share = fresh.filter((q) => q.correct === id).length / fresh.length;
      expect(share, id).toBeGreaterThanOrEqual(0.2);
      expect(share, id).toBeLessThanOrEqual(0.3);
    }
  });
});

describe('butun bank', () => {
  it('hostlar faqat .example zonasida', () => {
    for (const q of [...QUIZ_QUESTIONS, ...MYTHS, ...THREATS]) {
      const text = JSON.stringify(q);
      expect(text, q.id).not.toMatch(/https?:|www\./i);
      expect(text, q.id).not.toMatch(/\b[a-z0-9-]+\.(uz|com|net|org|ru|io|dev|app|info)\b/i);
    }
  });

  it('matnda to‘g‘ri tirnoq va apostrof ishlatiladi', () => {
    for (const q of [...fresh, ...MYTHS]) expect([q.scenario, q.prompt, q.explanation, ...q.options.map((o) => o.text)].join(' '), q.id).not.toMatch(/['"`]/);
  });

  it('yangi mavzular o‘z sinovida ochiladi, eski sinov id’lari saqlangan', () => {
    expect(packById('bulut-mobil-v1').questions.map((q) => q.topic)).toEqual(expect.arrayContaining(['cloud', 'mobile']));
    expect(packById('ofis-hamkorlar-v1').questions.map((q) => q.topic)).toEqual(expect.arrayContaining(['physical', 'supply']));
    expect(new Set(packById('hodisaga-javob-v1').questions.map((q) => q.topic))).toEqual(new Set(['incident']));
    expect(QUIZ_PACKS.map((p) => p.id)).toEqual(
      expect.arrayContaining(['aldov-ustalari-v1', 'himoya-vositalari-v1', 'malumot-qoriqchisi-v1', 'haqiqat-afsona-v1']),
    );
  });
});
