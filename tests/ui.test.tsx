import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useAuthStore } from '../src/app/auth';
import { useGameStore } from '../src/app/store';
import { CHARACTER_IDS } from '../src/content/characters';
import { ui } from '../src/content/uz/ui';
import { MISSIONS } from '../src/missions/data';
import { createDefaultProgress } from '../src/persistence/storage';
import { CharacterSelectScreen } from '../src/screens/CharacterSelectScreen';
import { MissionMapScreen } from '../src/screens/MissionMapScreen';
import { TitleScreen } from '../src/screens/TitleScreen';
import { SimEmailClient } from '../src/sim/SimEmailClient';
import { SimItPortal } from '../src/sim/SimItPortal';
import { DecisionPanel } from '../src/ui/DecisionPanel';
import { READY, act as activate, run } from './helpers';

beforeEach(() => {
  localStorage.clear();
  useGameStore.setState({ progress: createDefaultProgress(), screen: 'title', mission: null, lastResult: null, toasts: [] });
  // .env.local bo‘lgan mashinada ham natija bir xil: hisob tugmasi ko‘rsatilmaydi
  useAuthStore.setState({ status: 'guest', profile: null, configured: false });
});

describe('ekranlar', () => {
  it('bosh menyu → personaj tanlash → xarita', async () => {
    const user = userEvent.setup();
    const { unmount } = render(<TitleScreen />);
    await user.click(screen.getByRole('button', { name: 'Yangi o‘yin' }));
    expect(useGameStore.getState().screen).toBe('characterSelect');
    unmount();

    const select = render(<CharacterSelectScreen />);
    const guli = screen.getByRole('radio', { name: /Guli/ });
    await user.click(guli);
    expect(guli).toBeChecked();
    await user.click(screen.getByRole('button', { name: /Shu qahramon bilan boshlash/ }));
    expect(useGameStore.getState().screen).toBe('map');
    expect(useGameStore.getState().progress.selectedCharacter).toBe('guli');
    select.unmount();

    render(<MissionMapScreen />);
    // Mehmon Guli’ni tanladi — xaritada «Guli» (avval xato bilan «Bek» chiqardi)
    expect(screen.getByText('Guli')).toBeInTheDocument();
    expect(screen.queryByText(/O‘yinchi/)).not.toBeInTheDocument();
    const locked = screen.getByRole('button', { name: /Topilgan fleshka/ });
    expect(locked).toHaveAttribute('aria-disabled', 'true');
    await user.click(locked);
    expect(useGameStore.getState().screen).toBe('map');
    await user.click(screen.getByRole('button', { name: /Shoshilinch hisob-faktura/ }));
    expect(useGameStore.getState().screen).toBe('briefing');
  });

  it('personajlar strelka tugmalari bilan almashadi', async () => {
    const user = userEvent.setup();
    render(<CharacterSelectScreen />);
    const bek = screen.getByRole('radio', { name: /Bek/ });
    bek.focus();
    await user.keyboard('{ArrowRight}');
    expect(screen.getByRole('radio', { name: /Guli/ })).toBeChecked();
  });

  it('kirgan foydalanuvchi: jinsiga mos qahramon oldindan belgilanadi, lekin istalganini tanlaydi', async () => {
    const user = userEvent.setup();
    useAuthStore.setState({
      status: 'signedIn',
      profile: { id: 'u1', full_name: 'Temur Aliyev', email: 't@k.uz', gender: 'male', position: 'Yurist' },
    });
    useGameStore.setState({ screen: 'characterSelect' });
    const { unmount } = render(<CharacterSelectScreen />);
    expect(screen.getAllByRole('radio')).toHaveLength(CHARACTER_IDS.length);
    expect(screen.getByRole('radio', { name: /Bek/ })).toBeChecked();
    expect(screen.getByText(ui.characterSelect.ownName('Temur'))).toBeInTheDocument();
    await user.click(screen.getByRole('radio', { name: /Aziz/ }));
    await user.click(screen.getByRole('button', { name: /Shu qahramon bilan boshlash/ }));
    expect(useGameStore.getState().progress.selectedCharacter).toBe('aziz');
    unmount();

    render(<MissionMapScreen />);
    // O‘yinda qahramon ismi emas, foydalanuvchining o‘z ismi ko‘rinadi
    expect(screen.getByText('Temur')).toBeInTheDocument();
    expect(screen.queryByText(/O‘yinchi/)).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: ui.map.changeCharacter })).toBeInTheDocument();
  });

  it('ayol foydalanuvchiga Guli taklif qilinadi; profil keyin yuklansa ham', () => {
    render(<CharacterSelectScreen />);
    expect(screen.getByRole('radio', { name: /Bek/ })).toBeChecked();
    act(() =>
      useAuthStore.setState({
        status: 'signedIn',
        profile: { id: 'u2', full_name: 'Malika', email: 'm@k.uz', gender: 'female', position: 'Buxgalter' },
      }),
    );
    expect(screen.getByRole('radio', { name: /Guli/ })).toBeChecked();
  });
});

describe('simulyatsiyalar xavfsizligi', () => {
  const mission = MISSIONS['m1-phishing'];

  it('pochtada haqiqiy havola yo‘q; «havola» faqat o‘yin ichidagi qarorni ishga tushiradi', async () => {
    const user = userEvent.setup();
    const dispatch = vi.fn();
    const state = run('m1-phishing', [READY, activate('m1-computer')]);
    const { baseElement } = render(<SimEmailClient mission={mission} state={state} dispatch={dispatch} playerName="Bek" onClose={() => {}} />);
    expect(baseElement.querySelector('a')).toBeNull();
    const link = screen.getByRole('button', { name: 'kompaniya.example/hisob' });
    expect(screen.getByRole('tooltip')).toHaveTextContent('kompaniya-tolov.example/login');
    await user.click(link);
    expect(dispatch).toHaveBeenCalledWith({ type: 'CHOOSE', decisionId: 'm1-d-action', choiceId: 'click-link' });
  });

  it('belgilash rejimida shubhali joyni bosish belgi topadi', async () => {
    const user = userEvent.setup();
    const dispatch = vi.fn();
    const state = run('m1-phishing', [READY, activate('m1-computer')]);
    render(<SimEmailClient mission={mission} state={state} dispatch={dispatch} playerName="Bek" onClose={() => {}} />);
    await user.click(screen.getByRole('button', { name: /Belgilash rejimi/ }));
    await user.click(screen.getByRole('button', { name: /buxgalteriya@kompaniya-tolov\.example/ }));
    expect(dispatch).toHaveBeenCalledWith({ type: 'FIND_CLUE', clueId: 'm1-c-domain' });
  });

  it('IT portalda matn kiritish maydoni yo‘q (parol yozilmaydi)', () => {
    const m3 = MISSIONS['m3-mfa-incident'];
    const before = run('m3-mfa-incident', [READY]);
    const { baseElement, rerender } = render(<SimItPortal mission={m3} state={before} dispatch={() => {}} playerName="Guli" onClose={() => {}} />);
    const textInputs = () => baseElement.querySelectorAll('input:not([type="checkbox"]):not([type="radio"]), textarea');
    expect(textInputs()).toHaveLength(0);
    const afterReport = { ...before, flags: [...before.flags, 'done:m3-d-report'] };
    rerender(<SimItPortal mission={m3} state={afterReport} dispatch={() => {}} playerName="Guli" onClose={() => {}} />);
    expect(screen.getByText('Guli1999')).toBeInTheDocument();
    expect(textInputs()).toHaveLength(0);
  });
});

describe('qaror paneli', () => {
  it('raqam tugmasi bilan tanlash', async () => {
    const user = userEvent.setup();
    const onChoose = vi.fn();
    const decision = MISSIONS['m1-phishing'].decisions['m1-d-verify']!;
    render(<DecisionPanel decision={decision} playerName="Bek" onChoose={onChoose} onEscape={() => {}} />);
    const buttons = within(screen.getByRole('dialog')).getAllByRole('button');
    await user.keyboard('2');
    expect(onChoose).toHaveBeenCalledTimes(1);
    expect(buttons[1]).toHaveTextContent(decision.choices.find((c) => c.id === onChoose.mock.calls[0]![0])!.label);
  });
});
