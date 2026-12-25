import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { companyConfig } from '../src/app/config';
import { useGameStore } from '../src/app/store';
import { THREATS } from '../src/content/quiz/threats';
import { quiz, range } from '../src/content/uz/extra';
import { createDefaultProgress } from '../src/persistence/storage';
import { maxScoreFor } from '../src/quiz/engine';
import { buildHuntResult, createHunt, HUNT_ID, huntMistakes, judge, startWave, WAVE_SIZE, WAVES, type HuntState } from '../src/quiz/hunt';
import { ShootingScreen } from '../src/screens/ShootingScreen';

vi.mock('canvas-confetti', () => ({ default: Object.assign(vi.fn(), { create: () => vi.fn(), reset: vi.fn() }) }));
// jsdom’da WebGL yo‘q: ekran o‘zi ro‘yxat rejimiga o‘tishi kerak
vi.mock('../src/game/three/shootingRange', () => ({ createRange: () => null }));

const playWave = (s: HuntState, decide: (threat: boolean) => boolean) => s.waves[s.wave]!.reduce((acc, i) => judge(acc, i.id, decide(i.threat)), s);

describe('tahdid ovi: mazmun', () => {
  it('nishonlar noyob, qisqa va izohli; ikkala tur ham yetarli', () => {
    expect(new Set(THREATS.map((i) => i.id)).size).toBe(THREATS.length);
    expect(new Set(THREATS.map((i) => i.text)).size).toBe(THREATS.length);
    for (const i of THREATS) {
      expect(i.text.length, i.id).toBeLessThanOrEqual(56);
      expect(i.why.length, i.id).toBeGreaterThan(15);
    }
    expect(THREATS.filter((i) => i.threat).length).toBeGreaterThanOrEqual(15);
    expect(THREATS.filter((i) => !i.threat).length).toBeGreaterThanOrEqual(9);
  });

  it('tur yoki uzunlik javobni oshkor qilmaydi', () => {
    for (const kind of new Set(THREATS.map((i) => i.kind))) {
      expect(THREATS.some((i) => i.kind === kind && i.threat), kind).toBe(true);
      expect(THREATS.some((i) => i.kind === kind && !i.threat), kind).toBe(true);
    }
    const avg = (threat: boolean) => {
      const list = THREATS.filter((i) => i.threat === threat);
      return list.reduce((n, i) => n + i.text.length, 0) / list.length;
    };
    expect(Math.abs(avg(true) - avg(false))).toBeLessThan(8);
  });

  it('domenlar faqat .example zonasida, haqiqiy havola yo‘q', () => {
    for (const i of THREATS) {
      expect(i.text + i.why).not.toMatch(/https?:|\b[a-z-]+\.(uz|com|net|org|ru)\b/i);
    }
    expect(THREATS.some((i) => i.threat && i.text.includes(companyConfig.phishingDomain))).toBe(true);
  });
});

describe('tahdid ovi: mantiq', () => {
  it('har to‘lqinda 8 ta nishon, takrorlanmaydi, xavfli va xavfsiz aralash', () => {
    const s = createHunt(THREATS);
    expect(s.waves).toHaveLength(WAVES);
    expect(new Set(s.waves.flat().map((i) => i.id)).size).toBe(WAVES * WAVE_SIZE);
    for (const w of s.waves) expect(w.filter((i) => i.threat)).toHaveLength(5);
  });

  it('mukammal o‘yin — maksimal ball', () => {
    let s = createHunt(THREATS, () => 0.4, 0);
    for (let w = 0; w < WAVES; w++) s = playWave(startWave(s), (threat) => threat);
    expect(s.phase).toBe('done');
    const r = buildHuntResult(s, 5000);
    expect(r).toMatchObject({ quizId: HUNT_ID, correct: 24, total: 24, score: maxScoreFor(24), maxScore: maxScoreFor(24), bestStreak: 24, durationMs: 5000 });
  });

  it('hammasini urish foyda bermaydi: xavfsizlari xato bo‘ladi', () => {
    const s = playWave(startWave(createHunt(THREATS)), () => true);
    expect(s.phase).toBe('break');
    expect(huntMistakes(s)).toHaveLength(3);
    expect(huntMistakes(s).every((i) => !i.threat)).toBe(true);
  });

  it('nishon ikki marta baholanmaydi va to‘lqindan tashqarida hisoblanmaydi', () => {
    const ready = createHunt(THREATS);
    const first = ready.waves[0]![0]!;
    expect(judge(ready, first.id, true)).toBe(ready);
    const once = judge(startWave(ready), first.id, true);
    expect(judge(once, first.id, false)).toBe(once);
    expect(judge(once, ready.waves[1]![0]!.id, true)).toBe(once);
  });
});

describe('nishonlar zali ekrani', () => {
  beforeEach(() => {
    localStorage.clear();
    useGameStore.setState({ progress: { ...createDefaultProgress(), selectedCharacter: 'bek' }, screen: 'shooting', toasts: [] });
  });

  it('WebGL bo‘lmasa tahdid ovi ro‘yxat rejimida oxirigacha o‘ynaladi va mashq sifatida saqlanadi', async () => {
    const user = userEvent.setup();
    render(<ShootingScreen />);
    await user.click(screen.getByRole('button', { name: new RegExp(range.modes.hunt.title) }));
    for (let w = 0; w < WAVES; w++) {
      await user.click(screen.getByRole('button', { name: new RegExp(range.waveStart) }));
      for (let i = 0; i < WAVE_SIZE; i++) {
        const text = screen.getByRole('heading', { level: 1 }).textContent!;
        const item = THREATS.find((x) => text.endsWith(x.text))!;
        await user.click(screen.getByRole('button', { name: new RegExp(item.threat ? range.shoot : range.pass) }));
      }
    }
    await user.click(screen.getByRole('button', { name: new RegExp(quiz.finish) }));
    expect(screen.getByText(new RegExp(quiz.correctCount(24, 24)))).toBeInTheDocument();
    const { progress } = useGameStore.getState();
    expect(progress.quizBests?.[HUNT_ID]).toBe(maxScoreFor(24));
    expect(progress.quizBest ?? 0).toBe(0);
  });

  it('javob mashqi: tanlov, izoh va keyingi savol; pauza ochiladi va yopiladi', async () => {
    const user = userEvent.setup();
    render(<ShootingScreen />);
    await user.click(screen.getByRole('button', { name: new RegExp(range.modes.answers.title) }));
    expect(screen.getByText(quiz.question(1, 8))).toBeInTheDocument();
    await user.click(within(screen.getByRole('list')).getAllByRole('button')[0]!);
    const next = screen.getByRole('button', { name: new RegExp(range.next) });
    expect(next).toHaveFocus();
    await user.click(next);
    expect(screen.getByText(quiz.question(2, 8))).toBeInTheDocument();
    await user.keyboard('{Escape}');
    expect(screen.getByRole('dialog', { name: range.paused })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: range.resume }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  });
});
