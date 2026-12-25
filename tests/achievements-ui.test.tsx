import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useAuthStore } from '../src/app/auth';
import { useGameStore } from '../src/app/store';
import { MISSION_LIST } from '../src/missions/data';
import { createDefaultProgress } from '../src/persistence/storage';
import { AchievementsScreen } from '../src/screens/AchievementsScreen';
import { FIELDS } from '../src/types/activity';

beforeEach(() => {
  localStorage.clear();
  useAuthStore.setState({ status: 'guest', profile: null, configured: false });
  useGameStore.setState({ progress: { ...createDefaultProgress(), selectedCharacter: 'guli' }, screen: 'achievements' });
});

const complete = (count: number) => {
  const p = useGameStore.getState().progress;
  const missions = { ...p.missions };
  for (const m of MISSION_LIST.slice(0, count)) missions[m.id] = { status: 'completed', attempts: 1, bestScore: 1, bestStars: 2 };
  useGameStore.setState({ progress: { ...p, missions, mastery: Object.fromEntries(FIELDS.map((f) => [f, { ok: 7, total: 10 }])) } });
};

describe('yutuqlar ekrani', () => {
  it('sertifikat uchun aynan nima yetishmasligini ko‘rsatadi', async () => {
    complete(13);
    const user = userEvent.setup();
    render(<AchievementsScreen />);
    const panel = within(screen.getByRole('region', { name: 'Sertifikat' }));
    expect(panel.getByText('13 / 14')).toBeInTheDocument();
    expect(panel.getByText(MISSION_LIST[13]!.title)).toBeInTheDocument();
    expect(panel.getByText('Qalqon yetarli darajada.')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Chop etish' })).not.toBeInTheDocument();
    await user.click(panel.getByRole('button', { name: 'Missiyalar xaritasi' }));
    expect(useGameStore.getState().screen).toBe('map');
  });

  it('olingan muhr keyingi natija pasaysa ham saqlanib qoladi', () => {
    complete(1);
    const { unmount } = render(<AchievementsScreen />);
    unmount();
    expect(useGameStore.getState().progress.seals).toContain('mission-first');
    useGameStore.setState((s) => ({ progress: { ...createDefaultProgress(), seals: s.progress.seals } }));
    render(<AchievementsScreen />);
    const seal = screen.getByRole('heading', { name: 'Ilk missiya' }).closest('li')!;
    expect(within(seal).getByText('Olingan')).toBeInTheDocument();
  });

  it('tayyor sertifikatda ism, tashkilot, yulduz, daraja va halol izoh bor; chop etiladi', async () => {
    complete(14);
    const print = vi.spyOn(window, 'print').mockImplementation(() => {});
    render(<AchievementsScreen />);
    const paper = within(screen.getByRole('group', { name: 'Sertifikat ko‘rinishi' }));
    for (const text of ['Guli', 'Kompaniya', '42 tadan 28 ta', 'Hodisaga javob', /rasmiy malaka hujjati emas/])
      expect(paper.getByText(text)).toBeInTheDocument();
    expect(paper.getAllByText('70%')).toHaveLength(9);
    await userEvent.setup().click(screen.getByRole('button', { name: 'Chop etish' }));
    expect(print).toHaveBeenCalledOnce();
    print.mockRestore();
  });
});
