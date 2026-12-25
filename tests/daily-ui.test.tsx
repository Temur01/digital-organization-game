import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';
import { useGameStore } from '../src/app/store';
import { QUIZ_QUESTIONS } from '../src/content/quiz/questions';
import { createDefaultProgress } from '../src/persistence/storage';
import { addDays, dayKey } from '../src/progress/dates';
import { DailyScreen } from '../src/screens/DailyScreen';

const known = QUIZ_QUESTIONS[0]!;
const progress = () => useGameStore.getState().progress;

beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
  useGameStore.setState({
    progress: { ...createDefaultProgress(), review: { [known.id]: { box: 0, due: dayKey() } }, dailyDays: [addDays(dayKey(), -1)] },
    screen: 'daily',
  });
});

async function answer(user: ReturnType<typeof userEvent.setup>, right: boolean) {
  const options = within(screen.getByRole('list', { name: 'Javob variantlari' })).getAllByRole('button');
  const q = QUIZ_QUESTIONS.find((c) => screen.queryByText(c.scenario) && c.options.every((o) => screen.queryByText(o.text)))!;
  const text = q.options.find((o) => (o.id === q.correct) === right)!.text;
  await user.click(options.find((b) => b.textContent === text)!);
  expect(screen.getByRole('status')).toHaveTextContent(q.explanation);
  return q;
}

describe('kunlik mashq ekrani', () => {
  it('5 savol: sabab, izoh, yangilash, natija bir marta yoziladi, qo‘shimcha mashq seriyani oshirmaydi', async () => {
    const user = userEvent.setup();
    render(<DailyScreen />);
    expect(screen.getByText('1 kun ketma-ket')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Mashqni boshlash' }));

    expect(screen.getByText('Bu savolda avval xato qilgansiz.')).toBeInTheDocument();
    expect((await answer(user, true)).id).toBe(known.id);
    await user.click(screen.getByRole('button', { name: 'Keyingi savol' }));
    const missed = await answer(user, false);

    // Sahifa yangilandi: shu savol va izoh joyida
    cleanup();
    render(<DailyScreen />);
    expect(screen.getByText('2-savol, jami 5 ta')).toBeInTheDocument();
    expect(screen.getByText(missed.explanation)).toBeInTheDocument();
    for (let i = 0; i < 3; i++) {
      await user.click(screen.getByRole('button', { name: 'Keyingi savol' }));
      await answer(user, true);
    }
    expect(progress().mastery).toBeUndefined();
    await user.click(screen.getByRole('button', { name: 'Natijani ko‘rish' }));

    expect(screen.getByRole('heading', { name: 'Bugungi mashq bajarildi' })).toBeInTheDocument();
    expect(screen.getByText('5 ta savoldan 4 tasiga to‘g‘ri javob berdingiz.')).toBeInTheDocument();
    expect(screen.getByText('2 kun ketma-ket')).toBeInTheDocument();
    expect(progress().activities?.[`daily:${dayKey()}`]).toMatchObject({ score: 4, maxScore: 5, attempts: 1 });
    expect(Object.values(progress().mastery!).reduce((n, f) => n + f.total, 0)).toBe(5);
    expect(progress().review).toEqual({ [known.id]: { box: 1, due: addDays(dayKey(), 3) }, [missed.id]: { box: 0, due: addDays(dayKey(), 1) } });

    await user.click(screen.getByRole('button', { name: 'Xatolar ustida mashq qilish' }));
    await answer(user, true);
    await user.click(screen.getByRole('button', { name: 'Keyingi savol' }));
    await answer(user, true);
    await user.click(screen.getByRole('button', { name: 'Natijani ko‘rish' }));
    expect(screen.getByRole('heading', { name: 'Qo‘shimcha mashq tugadi' })).toBeInTheDocument();
    expect(progress().dailyDays).toHaveLength(2);
    expect(progress().activities?.[`daily:${dayKey()}`]?.attempts).toBe(1);
  });

  it('uzilgan seriya aybsitilmaydi, boshqa kuni yangi to‘plam ochiladi', () => {
    useGameStore.setState({ progress: { ...progress(), dailyDays: [addDays(dayKey(), -5)] } });
    render(<DailyScreen />);
    expect(screen.getByText('Yangi seriya bugungi mashqdan boshlanadi.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Mashqni boshlash' })).toBeEnabled();
  });
});
