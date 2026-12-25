import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { LeaderboardRow } from '../src/lib/supabase';

type Reply = { data: LeaderboardRow[] | null; error: { code: string } | null };
const server: { week: Reply; all: Reply } = { week: { data: [], error: null }, all: { data: [], error: null } };
vi.mock('../src/lib/supabase', () => ({
  isBackendConfigured: true,
  supabase: { rpc: async (fn: string) => (fn === 'get_weekly_leaderboard' ? server.week : server.all) },
}));

const { useAuthStore } = await import('../src/app/auth');
const { useGameStore } = await import('../src/app/store');
const { weekOf } = await import('../src/app/week');
const { board } = await import('../src/content/uz/leaderboard');
const { LeaderboardScreen } = await import('../src/screens/LeaderboardScreen');

const row = (rank: number, display_name: string, points: number, is_me = false): LeaderboardRow => ({ rank, display_name, points, stars: 3, is_me });
const ok = (data: LeaderboardRow[]): Reply => ({ data, error: null });
const fail = (code: string): Reply => ({ data: null, error: { code } });

beforeEach(() => {
  server.week = ok([row(1, 'Dilnoza K.', 300), row(2, 'Temur S.', 260, true)]);
  server.all = ok([row(1, 'Jasur A.', 900)]);
  useAuthStore.setState({ status: 'signedIn', userId: 'u1', syncing: false, profile: null });
  useGameStore.setState({ screen: 'leaderboard', auxReturnTo: 'map' });
});

describe('hafta davri', () => {
  it('dushanba 00:00 Toshkent vaqtida almashadi', () => {
    const monday = Date.UTC(2026, 11, 20, 19);
    expect(weekOf(monday)).toEqual({ start: monday, end: Date.UTC(2026, 11, 27, 19) });
    expect(weekOf(monday - 1).end).toBe(monday);
    expect(board.range(weekOf(monday))).toBe('21–27-dekabr');
    expect(board.range(weekOf(Date.UTC(2026, 11, 30)))).toBe('28-dekabr – 3-yanvar');
  });

  it('qolgan vaqt', () => {
    expect(board.timeLeft(2 * 86_400_000 + 5 * 3_600_000)).toBe('Yakunlanishiga 2 kun 5 soat qoldi');
    expect(board.timeLeft(90 * 60_000)).toBe('Yakunlanishiga 1 soat 30 daqiqa qoldi');
    expect(board.timeLeft(10)).toBe('Yakunlanishiga 1 daqiqa qoldi');
  });
});

describe('reyting ekrani', () => {
  it('avval haftalik jadval: o‘z qatori va oldingi o‘ringacha farq', async () => {
    render(<LeaderboardScreen />);
    const me = await screen.findByRole('row', { name: /Temur S\./ });
    expect(within(me).getByText(board.you)).toBeInTheDocument();
    expect(screen.getByText(board.place(2, 40))).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: board.tabs.week })).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByRole('table', { name: board.caption.week })).toBeInTheDocument();
  });

  it('bo‘limlar klaviatura bilan almashadi', async () => {
    const user = userEvent.setup();
    render(<LeaderboardScreen />);
    await screen.findByText('Dilnoza K.');
    await user.click(screen.getByRole('tab', { name: board.tabs.week }));
    await user.keyboard('{ArrowRight}');
    const all = screen.getByRole('tab', { name: board.tabs.all });
    expect(all).toHaveFocus();
    expect(await screen.findByText('Jasur A.')).toBeInTheDocument();
    expect(screen.queryByText('Dilnoza K.')).not.toBeInTheDocument();
    expect(screen.getByRole('tabpanel', { name: board.tabs.all })).toBeInTheDocument();
    expect(screen.getByText(board.notListed.all)).toBeInTheDocument();
  });

  it('serverda haftalik funksiya yo‘q: tushuntirish va umumiy reyting', async () => {
    server.week = fail('PGRST202');
    render(<LeaderboardScreen />);
    expect(await screen.findByText(board.weeklyMissing)).toBeInTheDocument();
    expect(await screen.findByText('Jasur A.')).toBeInTheDocument();
  });

  it('boshqa xatoda qayta urinish mumkin', async () => {
    server.week = fail('500');
    const user = userEvent.setup();
    render(<LeaderboardScreen />);
    expect(await screen.findByRole('alert')).toHaveTextContent(board.error);
    server.week = ok([row(1, 'Malika T.', 50)]);
    await user.click(screen.getByRole('button', { name: board.retry }));
    expect(await screen.findByText('Malika T.')).toBeInTheDocument();
  });

  it('ro‘yxatdan tashqaridagi o‘z o‘rni oxirida turadi, noto‘g‘ri farq aytilmaydi', async () => {
    server.week = ok([...Array.from({ length: 20 }, (_, i) => row(i + 1, `X${i} Y.`, 900 - i)), row(47, 'Temur S.', 35, true)]);
    render(<LeaderboardScreen />);
    expect(await screen.findByText(board.placeOnly(47))).toBeInTheDocument();
    expect(screen.getAllByRole('row').at(-1)).toHaveTextContent(/47.*Temur S\./);
  });

  it('mehmon jadvalni ko‘radi va kirishga o‘ta oladi', async () => {
    useAuthStore.setState({ status: 'guest', userId: null });
    server.week = ok([row(1, 'Dilnoza K.', 300)]);
    const user = userEvent.setup();
    render(<LeaderboardScreen />);
    expect(await screen.findByText('Dilnoza K.')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: board.signIn }));
    expect(useGameStore.getState().screen).toBe('auth');
  });

  it('bo‘sh hafta mashq markaziga yo‘naltiradi', async () => {
    server.week = ok([]);
    const user = userEvent.setup();
    render(<LeaderboardScreen />);
    expect(await screen.findByText(board.empty.week)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: board.toHub }));
    expect(useGameStore.getState().screen).toBe('hub');
  });
});
