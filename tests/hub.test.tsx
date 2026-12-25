import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';
import { useGameStore } from '../src/app/store';
import { FIELD_MODE, MODES, training } from '../src/content/uz/training';
import { CASES } from '../src/content/cases';
import { SHIFTS } from '../src/content/soc';
import { LAB_IDS } from '../src/lab/run';
import { createDefaultProgress } from '../src/persistence/storage';
import { dayKey } from '../src/progress/dates';
import { HubScreen } from '../src/screens/HubScreen';
import { FIELDS } from '../src/types/activity';

const show = (patch = {}) => {
  useGameStore.setState({ progress: { ...createDefaultProgress(), ...patch }, screen: 'hub' });
  render(<HubScreen />);
};

describe('Mashq markazi', () => {
  beforeEach(() => localStorage.clear());

  it('yangi o‘yinchiga nimadan boshlashni aytadi', async () => {
    show();
    expect(screen.getByText(training.shield.empty)).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: training.daily.start }));
    expect(useGameStore.getState().screen).toBe('daily');
  });

  it('eng zaif sohaga mos mashqni tavsiya qiladi', async () => {
    const good = { ok: 20, total: 20 };
    show({ mastery: Object.fromEntries(FIELDS.map((f) => [f, f === 'cloud' ? { ok: 1, total: 5 } : good])) });
    expect(screen.getByText(training.shield.weak('Bulut xizmatlari'))).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: MODES.find((m) => m.screen === FIELD_MODE.cloud)!.title }));
    expect(useGameStore.getState().screen).toBe('soc');
  });

  it('bugungi mashq bajarilgan bo‘lsa — seriya va natija ko‘rinadi', () => {
    show({ dailyDays: [dayKey()] });
    expect(screen.getByText(training.daily.done)).toBeInTheDocument();
    expect(screen.getByText(training.daily.streak(1))).toBeInTheDocument();
  });

  it('sinovdan qaytganda markazga tushadi', async () => {
    show();
    await userEvent.click(screen.getByRole('button', { name: /^Bilim sinovi/ }));
    expect(useGameStore.getState().screen).toBe('quiz');
    useGameStore.getState().closeAux();
    expect(useGameStore.getState().screen).toBe('hub');
  });

  it('mashqlar soni haqiqiy mazmunga mos', () => {
    const totals = Object.fromEntries(MODES.flatMap((m) => (m.track ? [[m.track.kind, m.track.total]] : [])));
    expect(totals).toEqual({ soc: Object.keys(SHIFTS).length, case: CASES.length, lab: LAB_IDS.length });
  });
});
