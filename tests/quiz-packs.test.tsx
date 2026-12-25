import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useAuthStore } from '../src/app/auth';
import { useGameStore } from '../src/app/store';
import { readPending } from '../src/app/sync';
import { MYTHS } from '../src/content/quiz/myths';
import { packById, QUIZ_PACKS } from '../src/content/quiz/packs';
import { QUIZ_QUESTIONS } from '../src/content/quiz/questions';
import { quiz as t } from '../src/content/uz/extra';
import { createDefaultProgress } from '../src/persistence/storage';
import { applyFiftyFifty, createQuizSession, QUESTIONS_PER_SESSION, QUIZ_ID } from '../src/quiz/engine';
import { QuizScreen } from '../src/screens/QuizScreen';

// jsdom’da kanvas yo‘q
vi.mock('canvas-confetti', () => ({ default: Object.assign(vi.fn(), { create: () => vi.fn() }) }));

const result = (quizId: string, score: number) => ({ quizId, score, maxScore: 100, correct: 5, total: 10, bestStreak: 2, durationMs: 1, answers: {}, finishedAt: new Date().toISOString() });

beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
  useAuthStore.setState({ status: 'guest', profile: null, configured: false });
  useGameStore.setState({ progress: createDefaultProgress(), screen: 'quiz', toasts: [] });
});

describe('sinov turlari', () => {
  it('har bir sinovda bir sessiyaga yetarli savol bor, id’lar noyob', () => {
    expect(new Set(QUIZ_PACKS.map((p) => p.id)).size).toBe(QUIZ_PACKS.length);
    for (const p of QUIZ_PACKS) expect(p.questions.length, p.id).toBeGreaterThanOrEqual(QUESTIONS_PER_SESSION);
    const ids = [...QUIZ_QUESTIONS, ...MYTHS].map((q) => q.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('mavzuli sinovlar birgalikda barcha savollarni qamrab oladi', () => {
    const themed = QUIZ_PACKS.filter((p) => p.id !== QUIZ_ID && !p.practice).flatMap((p) => p.questions);
    expect(themed).toHaveLength(QUIZ_QUESTIONS.length);
  });

  it('reytingli sinovlarda to‘rt variant, mashqda ikki', () => {
    for (const p of QUIZ_PACKS) for (const q of p.questions) expect(q.options, q.id).toHaveLength(p.practice ? 2 : 4);
  });

  it('«Haqiqat yoki afsona»: javoblar muvozanatli, tugmalar tartibi o‘zgarmaydi, 50/50 ishlamaydi', () => {
    const truths = MYTHS.filter((q) => q.correct === 'true').length / MYTHS.length;
    expect(truths).toBeGreaterThan(0.3);
    expect(truths).toBeLessThan(0.7);
    const s = createQuizSession(MYTHS);
    for (const q of s.questions) expect(q.options.map((o) => o.id)).toEqual(['true', 'false']);
    expect(applyFiftyFifty(s)).toBe(s);
  });

  it('to‘g‘ri javob odatda eng uzuni emas', () => {
    const longest = QUIZ_QUESTIONS.filter((q) => {
      const right = q.options.find((o) => o.id === q.correct)!.text.length;
      return q.options.every((o) => o.id === q.correct || o.text.length < right);
    });
    expect(longest.length / QUIZ_QUESTIONS.length, longest.map((q) => q.id).join(', ')).toBeLessThan(0.4);
  });

  it('noma’lum id — aralash sinov', () => {
    expect(packById(undefined).id).toBe(QUIZ_ID);
    expect(packById('yo‘q').id).toBe(QUIZ_ID);
  });
});

describe('natijalarni saqlash', () => {
  it('mashq rekordga va reytingga qo‘shilmaydi', () => {
    useGameStore.getState().finishQuiz(result('haqiqat-afsona-v1', 90), true);
    const p = useGameStore.getState().progress;
    expect(p.quizBest).toBeUndefined();
    expect(p.quizBests?.['haqiqat-afsona-v1']).toBe(90);
    expect(readPending()).toHaveLength(0);
  });

  it('mavzuli sinov: o‘z rekordi va umumiy rekord, pasaymaydi', () => {
    const { finishQuiz } = useGameStore.getState();
    finishQuiz(result('aldov-ustalari-v1', 80));
    finishQuiz(result('aldov-ustalari-v1', 40));
    const p = useGameStore.getState().progress;
    expect(p.quizBests?.['aldov-ustalari-v1']).toBe(80);
    expect(p.quizBest).toBe(80);
    expect(readPending()).toHaveLength(2);
  });
});

describe('sinov ekrani', () => {
  it('tanlash → 10 ta savol → natija → boshqa sinov', async () => {
    const user = userEvent.setup();
    render(<QuizScreen />);
    for (const p of QUIZ_PACKS) expect(screen.getByRole('button', { name: new RegExp(p.title) })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Haqiqat yoki afsona/ }));
    expect(screen.queryByRole('button', { name: /50\/50/ })).not.toBeInTheDocument();
    for (let i = 0; i < QUESTIONS_PER_SESSION; i++) {
      // Oldingi savol kartasi chiqib ketguncha kutamiz: undagi tugmalar o‘chirilgan
      await waitFor(() => expect(screen.getByRole('button', { name: /Haqiqat/ })).toBeEnabled(), { timeout: 3000 });
      await user.click(screen.getByRole('button', { name: /Haqiqat/ }));
      await user.click(await screen.findByRole('button', { name: i === QUESTIONS_PER_SESSION - 1 ? new RegExp(t.finish) : new RegExp(t.next) }));
    }
    expect(await screen.findByText(new RegExp('Bu mashq edi'))).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: new RegExp(t.other) }));
    expect(await screen.findByRole('heading', { name: t.choose })).toBeInTheDocument();
  }, 20_000);
});
