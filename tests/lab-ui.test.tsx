import { render, screen, within } from '@testing-library/react';
import userEvent, { type UserEvent } from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';
import { useGameStore } from '../src/app/store';
import { ADDRESS_TASKS, TRUSTED } from '../src/content/lab/manzil';
import { ACCESS_TASKS } from '../src/content/lab/ruxsat';
import { lab } from '../src/content/uz/lab';
import { startGrid } from '../src/lab/access';
import { parseAddress } from '../src/lab/address';
import { createDefaultProgress } from '../src/persistence/storage';
import { LabScreen } from '../src/screens/LabScreen';

beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
  document.documentElement.dataset.reducedMotion = 'true';
  useGameStore.setState({ progress: createDefaultProgress(), screen: 'title' });
});

const button = (name: string | RegExp) => screen.getByRole('button', { name });
const bests = () => useGameStore.getState().progress.activities ?? {};

async function openTasks(user: UserEvent, title: string) {
  await user.click(button(title));
  await user.click(button(lab.modes.tasks));
}

async function answerAddress(user: UserEvent, url: string) {
  const parsed = parseAddress(url)!;
  const pick = screen.getByRole('group', { name: lab.manzil.pick });
  // «https://» tanlanmaydi, shuning uchun radio tartibi bittaga siljigan
  await user.click(within(pick).getAllByRole('radio')[parsed.pieces.findIndex((p) => p.role === 'owner') - 1]!);
  await user.click(screen.getByRole('radio', { name: parsed.owner === TRUSTED ? lab.manzil.ours : lab.manzil.other }));
}

describe('laboratoriya', () => {
  it('manzil topshiriqlari oxirigacha o‘ynaladi va natija bir marta saqlanadi', async () => {
    const user = userEvent.setup();
    render(<LabScreen />);
    await openTasks(user, lab.labs.manzil.title);
    for (const [i, task] of ADDRESS_TASKS.entries()) {
      expect(screen.getByRole('heading', { name: task.prompt })).toBeInTheDocument();
      expect(button(lab.check)).toBeDisabled();
      await answerAddress(user, task.url);
      await user.click(button(lab.check));
      expect(screen.getByRole('status')).toHaveTextContent(lab.right);
      await user.click(button(i === ADDRESS_TASKS.length - 1 ? lab.finish : lab.next));
    }
    expect(screen.getByRole('heading', { name: lab.resultTitle })).toHaveFocus();
    expect(bests()['lab:manzil']).toMatchObject({ score: 12, maxScore: 12, stars: 3, attempts: 1 });
    expect(useGameStore.getState().progress.mastery?.phishing).toEqual({ ok: 6, total: 6 });

    await user.click(button(lab.again));
    expect(screen.getByRole('heading', { name: ADDRESS_TASKS[0]!.prompt })).toBeInTheDocument();
    expect(bests()['lab:manzil']!.attempts).toBe(1);
  });

  it('parol: erkin tajribada qayta ishlatish vaqtni yo‘q qiladi, topshiriqda ikkinchi urinish bor', async () => {
    const user = userEvent.setup();
    render(<LabScreen />);
    await user.click(button(lab.labs.parol.title));
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
    await user.click(button(lab.parol.clear));
    for (const w of ['tarvuz', 'kema', 'sandiq', 'lampa', 'soat']) await user.click(button(w));
    expect(screen.getByRole('status')).toHaveTextContent('Oflayn: 90 yil');
    await user.click(screen.getByRole('checkbox', { name: lab.parol.reuse }));
    expect(screen.getByRole('status')).toHaveTextContent(`Oflayn: ${lab.parol.reused}`);

    await user.click(button(lab.toTasks));
    await user.click(button('Malika'));
    await user.click(button('1994'));
    await user.click(button(lab.check));
    expect(screen.getByRole('status')).toHaveTextContent(lab.retry);
    await user.click(button(lab.parol.clear));
    for (const w of ['tarvuz', 'kema', 'sandiq']) await user.click(button(w));
    await user.click(button(lab.check));
    expect(screen.getByRole('status')).toHaveTextContent(lab.rightLate);
  });

  it('shifr: bitta belgi xeshni o‘zgartiradi, HTTPS firibgardan himoya qilmaydi', async () => {
    const user = userEvent.setup();
    render(<LabScreen />);
    await user.click(button(lab.labs.shifr.title));
    expect(screen.getByRole('status')).toHaveTextContent('256 katakning hammasi joyida');
    await user.click(screen.getByRole('checkbox', { name: '1 o‘rniga 7' }));
    expect(screen.getByRole('status')).toHaveTextContent(/256 katakdan \d+ tasi almashdi/);
    await user.click(screen.getByRole('radio', { name: lab.shifr.parts.wire }));
    await user.click(screen.getByRole('radio', { name: lab.shifr.https }));
    await user.click(screen.getByRole('radio', { name: lab.shifr.fraud }));
    expect(screen.getByRole('status')).toHaveTextContent(lab.shifr.wireVerdict.closedFraud);
  });

  it('ruxsat: jadval klaviatura bilan ishlaydi va oqibatni ko‘rsatadi', async () => {
    const user = userEvent.setup();
    render(<LabScreen />);
    await openTasks(user, lab.labs.ruxsat.title);
    const { board } = ACCESS_TASKS[0]!;
    const table = screen.getByRole('table', { name: lab.ruxsat.caption });
    expect(within(table).getAllByRole('columnheader')).toHaveLength(5);
    expect(within(table).getAllByRole('rowheader')).toHaveLength(4);
    startGrid(board).forEach((row, r) => expect(row).toHaveLength(board.rows[r]!.cells.length));
    for (const [r, row] of board.rows.entries())
      for (const [c, cell] of row.cells.entries()) {
        if (!cell.need) continue;
        within(table)
          .getByRole('button', { name: `${board.rows[r]!.name}, ${board.cols[c]}: Yo‘q` })
          .focus();
        await user.keyboard('{Enter}');
      }
    // Fonarikka ortiqcha ruxsat
    await user.click(button('Fonarik, Kontaktlar: Yo‘q'));
    await user.click(button(lab.check));
    expect(screen.getByRole('status')).toHaveTextContent('Fonarik kontaktlaringizni');
    await user.click(button('Fonarik, Kontaktlar: Bor'));
    await user.click(button(lab.check));
    expect(screen.getByText(lab.ruxsat.ready)).toBeInTheDocument();
  });

  it('yangilangandan keyin topshiriq davom etadi', async () => {
    const user = userEvent.setup();
    const first = render(<LabScreen />);
    await openTasks(user, lab.labs.manzil.title);
    await answerAddress(user, ADDRESS_TASKS[0]!.url);
    await user.click(button(lab.check));
    first.unmount();
    render(<LabScreen />);
    expect(screen.getByText(lab.resume(2))).toBeInTheDocument();
    await user.click(button(lab.labs.manzil.title));
    expect(screen.getByRole('heading', { name: ADDRESS_TASKS[1]!.prompt })).toBeInTheDocument();
  });
});
