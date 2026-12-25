import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useGameStore } from '../src/app/store';
import { caseById } from '../src/content/cases';
import { cases as t } from '../src/content/uz/cases';
import { createDefaultProgress } from '../src/persistence/storage';
import { CasesScreen } from '../src/screens/CasesScreen';

vi.mock('canvas-confetti', () => ({ default: Object.assign(vi.fn(), { create: () => vi.fn() }) }));

const def = caseById('ochiq-ombor');

beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
  useGameStore.setState({ progress: createDefaultProgress(), screen: 'cases', toasts: [] });
});

const evidenceButton = (id: string) => {
  const i = def.evidence.findIndex((e) => e.id === id);
  return screen.getByRole('button', { name: new RegExp(`^${i + 1}-dalil`) });
};

async function markRelevant(user: ReturnType<typeof userEvent.setup>) {
  for (const e of def.evidence.filter((x) => x.relevant)) {
    await user.click(evidenceButton(e.id));
    await user.click(screen.getByRole('button', { name: t.evidence.mark }));
  }
}

describe('Kiber tergov ekrani', () => {
  it('ish boshidan oxirigacha klaviatura bilan o‘ynaladi va natija bir marta yoziladi', async () => {
    const user = userEvent.setup();
    const finish = vi.spyOn(useGameStore.getState(), 'finishActivity');
    useGameStore.setState({ finishActivity: finish });
    render(<CasesScreen />);

    await user.click(screen.getByRole('button', { name: t.list.start }));
    expect(screen.getByRole('heading', { level: 1, name: def.title })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: t.evidence.submit })).toBeDisabled();
    await markRelevant(user);
    await user.click(screen.getByRole('button', { name: t.evidence.submit }));

    expect(screen.getByRole('heading', { name: t.evidence.reviewTitle(6, 6) })).toHaveFocus();
    expect(screen.getByText(new RegExp(def.evidence[0]!.why.slice(0, 40)))).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: t.evidence.toChain }));

    const order = () =>
      within(screen.getByRole('list', { name: t.chain.order }))
        .getAllByRole('listitem')
        .map((li) => li.textContent ?? '');
    for (const [i, step] of def.steps.entries()) {
      while (order().findIndex((x) => x.includes(step.text)) > i) {
        const up = screen.getByRole('button', { name: t.chain.up(step.text) });
        up.focus();
        await user.keyboard('{Enter}');
      }
    }
    await user.click(screen.getByRole('button', { name: t.chain.check }));
    expect(screen.getByText(t.chain.solved(36))).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: t.chain.toRoot }));

    await user.click(screen.getByRole('radio', { name: def.roots.find((r) => r.correct)!.text }));
    await user.click(screen.getByRole('button', { name: t.root.submit }));
    for (const m of def.measures.filter((x) => x.best)) await user.click(screen.getByRole('checkbox', { name: m.text }));
    expect(screen.getByRole('checkbox', { name: def.measures.find((m) => !m.best)!.text })).toBeDisabled();
    await user.click(screen.getByRole('button', { name: t.measures.submit }));

    expect(screen.getByText(t.debrief.score(100))).toBeInTheDocument();
    expect(screen.getByText(def.debrief.habit)).toBeInTheDocument();
    expect(finish).toHaveBeenCalledTimes(1);
    expect(useGameStore.getState().progress.activities?.['case:ochiq-ombor']).toMatchObject({ score: 100, stars: 3, attempts: 1 });

    // Foydasiz chora zanjirni uzmaydi, samaralisi uzadi
    await user.click(screen.getByRole('button', { name: new RegExp(def.measures.find((m) => !m.best)!.text) }));
    expect(screen.getByText(t.debrief.noCut)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: new RegExp(def.measures.find((m) => m.breaks === 'topildi')!.text) }));
    expect(screen.getAllByText(new RegExp(t.axis.state.stopped))).toHaveLength(4);

    // Yangilash natijani ikkinchi marta yozmaydi
    cleanup();
    render(<CasesScreen />);
    expect(finish).toHaveBeenCalledTimes(1);
  });

  it('noto‘g‘ri tartibda qaysi qadam joyida emasligini aytadi va dalilni ochadi', async () => {
    const user = userEvent.setup();
    render(<CasesScreen />);
    await user.click(screen.getByRole('button', { name: t.list.start }));
    await markRelevant(user);
    await user.click(screen.getByRole('button', { name: t.evidence.submit }));
    await user.click(screen.getByRole('button', { name: t.evidence.toChain }));
    await user.click(screen.getByRole('button', { name: t.chain.check }));

    expect(screen.getByText(new RegExp(t.chain.tries(2)))).toBeInTheDocument();
    const [hint] = screen.getAllByRole('button', { name: /dalilga qarang/ });
    await user.click(hint!);
    const dialog = screen.getByRole('dialog');
    await user.click(within(dialog).getByRole('button', { name: t.chain.close }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('sahifa yangilansa davom etadi, ro‘yxatga qaytilsa ish «davom etmoqda» bo‘ladi', async () => {
    const user = userEvent.setup();
    render(<CasesScreen />);
    await user.click(screen.getByRole('button', { name: t.list.start }));
    await user.click(screen.getByRole('button', { name: t.evidence.mark }));
    cleanup();

    render(<CasesScreen />);
    expect(screen.getByRole('button', { name: t.evidence.mark })).toHaveAttribute('aria-pressed', 'true');
    await user.click(screen.getByRole('button', { name: t.back }));
    expect(screen.getByText(t.list.running)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: t.list.resume }));
    expect(screen.getByRole('button', { name: t.evidence.mark })).toHaveAttribute('aria-pressed', 'true');
  });
});
