import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useAuthStore } from '../src/app/auth';
import { useGameStore } from '../src/app/store';
import { ui } from '../src/content/uz/ui';
import { MISSION_LIST, MISSIONS } from '../src/missions/data';
import { createDefaultProgress, normalize } from '../src/persistence/storage';
import { settingsSchema } from '../src/persistence/schema';
import { MissionMapScreen } from '../src/screens/MissionMapScreen';
import { SettingsScreen } from '../src/screens/SettingsScreen';
import { SimEmailClient } from '../src/sim/SimEmailClient';
import { PauseMenu } from '../src/ui/PauseMenu';
import type { MissionProgress } from '../src/types/models';
import { SAFE_SCRIPTS, run } from './helpers';

const done: MissionProgress = { status: 'completed', attempts: 1, bestScore: 10, bestStars: 3 };
const withCompleted = (n: number) => ({
  ...createDefaultProgress(),
  selectedCharacter: 'bek' as const,
  missions: normalize(Object.fromEntries(MISSION_LIST.slice(0, n).map((m) => [m.id, done]))),
});

beforeEach(() => {
  localStorage.clear();
  useAuthStore.setState({ status: 'guest', profile: null, configured: false });
  useGameStore.setState({ progress: withCompleted(0), screen: 'map', mission: null, toasts: [] });
});

describe('xarita', () => {
  it('boblar barcha missiyalarni aynan bir martadan ko‘rsatadi', () => {
    render(<MissionMapScreen />);
    const chapters = ui.map.chapters.map((c) => screen.getByRole('region', { name: c.title }));
    const total = chapters.reduce((n, c) => n + within(c).getAllByRole('listitem').length, 0);
    expect(total).toBe(MISSION_LIST.length);
  });

  it('«Keyingi missiya» birinchi tugallanmagan missiyani ochadi', async () => {
    useGameStore.setState({ progress: withCompleted(8) });
    render(<MissionMapScreen />);
    expect(screen.getByRole('region', { name: MISSIONS['m9-messenger-vote'].title })).toBeInTheDocument();
    await userEvent.setup().click(screen.getByRole('button', { name: new RegExp(ui.map.startNext) }));
    expect(useGameStore.getState().briefingMissionId).toBe('m9-messenger-vote');
  });

  it('hozirgi bob belgilanadi va «Xaritada ko‘rsatish» kartaga fokus beradi', async () => {
    const scroll = vi.fn();
    Element.prototype.scrollIntoView = scroll;
    useGameStore.setState({ progress: withCompleted(9) });
    render(<MissionMapScreen />);
    expect(within(screen.getByRole('region', { name: ui.map.chapters[2].title })).getByText(ui.map.here)).toBeInTheDocument();
    expect(screen.getAllByText(ui.map.here)).toHaveLength(1);
    await userEvent.setup().click(screen.getByRole('button', { name: new RegExp(ui.map.showOnMap) }));
    expect(scroll).toHaveBeenCalled();
    expect(document.getElementById('mission-m10-open-link')).toHaveFocus();
  });

  it('bobga o‘tish ro‘yxati natijani ko‘rsatadi va bob sarlavhasiga fokus beradi', async () => {
    Element.prototype.scrollIntoView = vi.fn();
    useGameStore.setState({ progress: withCompleted(5) });
    render(<MissionMapScreen />);
    const jumps = within(screen.getByRole('navigation', { name: ui.map.jumpTo })).getAllByRole('button');
    expect(jumps.map((b) => b.textContent)).toEqual(
      [[4, 4], [1, 4], [0, 3], [0, 3]].map(([d, t], i) => ui.map.chapters[i]!.title + ui.map.chapterProgress(d!, t!)),
    );
    expect(jumps[1]).toHaveAttribute('aria-current', 'true');
    await userEvent.setup().click(jumps[3]!);
    expect(screen.getByRole('heading', { name: ui.map.chapters[3].title })).toHaveFocus();
  });

  it('hammasi tugagan bo‘lsa — tabrik va bilim sinovi', () => {
    useGameStore.setState({ progress: withCompleted(MISSION_LIST.length) });
    render(<MissionMapScreen />);
    expect(screen.getByRole('region', { name: ui.map.allDone })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: new RegExp(ui.map.startNext) })).not.toBeInTheDocument();
  });
});

describe('o‘yin qo‘llanmasi', () => {
  it('sozlamalardan ochiladi va yopiladi', async () => {
    const user = userEvent.setup();
    render(<SettingsScreen />);
    await user.click(screen.getByRole('button', { name: ui.guide.open }));
    expect(screen.getByRole('dialog', { name: ui.guide.heading })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: ui.guide.start }));
    expect(screen.queryByRole('dialog', { name: ui.guide.heading })).not.toBeInTheDocument();
  });

  it('pauza menyusidan ochilganda progress va sozlamalar o‘zgarmaydi', async () => {
    const user = userEvent.setup();
    const before = useGameStore.getState().progress;
    render(<PauseMenu onResume={() => {}} onRestart={() => {}} onExit={() => {}} />);
    await user.click(screen.getByRole('button', { name: ui.guide.open }));
    await user.click(screen.getByRole('button', { name: ui.guide.start }));
    expect(screen.queryByRole('dialog', { name: ui.guide.heading })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: ui.pause.resume })).toBeInTheDocument();
    expect(useGameStore.getState().progress).toBe(before);
  });

  it('ko‘rilgani saqlanadi', () => {
    const settings = { ...createDefaultProgress().settings, guideSeen: true };
    expect(settingsSchema.parse(settings).guideSeen).toBe(true);
  });
});

describe('10-missiya pochtasi', () => {
  it('qarordan keyin o‘z xabarini ko‘rsatadi, «xavfsizlik jamoasiga yuborildi»ni emas', () => {
    const mission = MISSIONS['m10-open-link'];
    const state = run('m10-open-link', SAFE_SCRIPTS['m10-open-link']);
    render(<SimEmailClient mission={mission} state={state} dispatch={vi.fn()} playerName="Bek" onClose={() => {}} />);
    expect(screen.getByText(/muddatli ruxsat bilan/)).toBeInTheDocument();
    expect(screen.queryByText(new RegExp(ui.sim.email.reported))).not.toBeInTheDocument();
  });
});
