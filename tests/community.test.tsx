import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

// Soxta server: har funksiya javobi testda beriladi, chaqiruvlar yozib boriladi
type Handler = (args: Record<string, unknown>) => unknown;
const server: { handlers: Record<string, Handler>; calls: [string, Record<string, unknown>][] } = { handlers: {}, calls: [] };
vi.mock('../src/lib/supabase', () => ({
  isBackendConfigured: true,
  supabase: {
    rpc: async (fn: string, args: Record<string, unknown>) => {
      server.calls.push([fn, args]);
      const handler = server.handlers[fn];
      return handler ? { data: handler(args), error: null } : { data: null, error: { code: 'PGRST202' } };
    },
  },
}));

const { useAuthStore } = await import('../src/app/auth');
const { useGameStore } = await import('../src/app/store');
const { communityErrors, groups, org, shared } = await import('../src/content/uz/community');
const { GroupsScreen } = await import('../src/screens/GroupsScreen');
const { OrganizationScreen } = await import('../src/screens/OrganizationScreen');
const { applyRoute, parseHash, stashInvite } = await import('../src/app/router');
const { loadInvite } = await import('../src/app/session');

const member = { name: 'Kompaniya', short_name: null, role: 'member', joined_at: '2026-12-01T00:00:00Z', reporting_enabled: true, min_cohort: 5, analytics_opt_in: false, admin: null };
const board = {
  ok: true, id: 'g1', name: 'Qalqonlar', role: 'owner', starts_at: '2026-12-20T00:00:00Z', ends_at: '2027-01-20T00:00:00Z', active: true, has_invite: true, members: 3, eligible: 2,
  me: { rank: 1, points: 90 },
  rows: [
    { rank: 1, points: 90, tied: true, name: 'Dilnoza K.', is_me: false, owner: false, member: 'm2' },
    { rank: 1, points: 90, tied: true, name: 'Temur S.', is_me: true, owner: true, member: 'm1' },
    { points: 0, tied: false, name: 'Jasur A.', is_me: false, owner: false, member: 'm3' },
  ],
};
const called = (fn: string) => server.calls.filter(([f]) => f === fn).map(([, a]) => a);

beforeEach(() => {
  sessionStorage.clear();
  server.calls = [];
  server.handlers = {};
  useAuthStore.setState({ status: 'signedIn', userId: 'u1', syncing: false, profile: null });
  useGameStore.setState({ screen: 'groups', toasts: [] });
});

describe('mehmon va o‘rnatilmagan server', () => {
  it.each([
    ['guruhlar', GroupsScreen, groups.guest],
    ['tashkilot', OrganizationScreen, org.guest],
  ])('%s: hisob kerakligi aytiladi, o‘yin to‘silmaydi, server chaqirilmaydi', async (_n, Screen, text) => {
    useAuthStore.setState({ status: 'guest' });
    render(<Screen />);
    expect(screen.getByText(text)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: shared.asGuest })).toBeInTheDocument();
    expect(server.calls).toEqual([]);
  });

  it('migratsiya qo‘llanmagan bo‘lsa tushunarli xabar chiqadi', async () => {
    render(<GroupsScreen />);
    expect(await screen.findByText(communityErrors.not_installed)).toBeInTheDocument();
  });
});

describe('tashkilot', () => {
  it('qo‘shilish ikki bosqichli: kod → nomni tasdiqlash', async () => {
    let joined = false;
    server.handlers.org_state = () => ({ ok: true, exists: true, membership: joined ? member : null });
    server.handlers.org_join = (a) => {
      if (a.code !== 'ABCDE-23456') return { ok: false, error: 'bad_code' };
      if (a.confirm) joined = true;
      return { ok: true, name: 'Kompaniya', joined: a.confirm };
    };
    const user = userEvent.setup();
    render(<OrganizationScreen />);
    const input = await screen.findByLabelText(shared.code);
    await user.type(input, 'Kompaniya');
    await user.click(screen.getByRole('button', { name: shared.continue }));
    expect(await screen.findByRole('alert')).toHaveTextContent(communityErrors.bad_code);
    await user.clear(input);
    await user.type(input, 'ABCDE-23456');
    await user.click(screen.getByRole('button', { name: shared.continue }));
    const dialog = await screen.findByRole('dialog', { name: org.confirm('Kompaniya') });
    expect(joined).toBe(false);
    await user.click(within(dialog).getByRole('button', { name: org.confirmYes }));
    expect(await screen.findByRole('button', { name: org.leave })).toBeInTheDocument();
  });

  it('hisobotga rozilik: sukut bo‘yicha o‘chiq, nima ko‘rinishi yozilgan', async () => {
    let opt = false;
    server.handlers.org_state = () => ({ ok: true, exists: true, membership: { ...member, analytics_opt_in: opt } });
    server.handlers.org_set_analytics = (a) => {
      opt = a.opt_in as boolean;
      return { ok: true };
    };
    render(<OrganizationScreen />);
    const box = await screen.findByRole('checkbox', { name: org.analytics.toggle });
    expect(box).not.toBeChecked();
    expect(screen.getByText(org.analytics.excludes)).toBeInTheDocument();
    await userEvent.setup().click(box);
    await waitFor(() => expect(box).toBeChecked());
  });

  it('kichik guruhda hisobot o‘rniga izoh', async () => {
    server.handlers.org_state = () => ({ ok: true, exists: true, membership: { ...member, role: 'admin', admin: { members: 3, invite_expires_at: null, reported_groups: [] } } });
    server.handlers.org_report = () => ({ ok: true, suppressed: true, min_cohort: 5 });
    render(<OrganizationScreen />);
    expect(await screen.findByText(org.report.suppressed(5))).toBeInTheDocument();
  });
});

describe('guruhlar', () => {
  it('tashkilotsiz — yo‘naltirish, bo‘sh holat — yaratish va qo‘shilish', async () => {
    server.handlers.groups_list = () => ({ ok: true, organization: null, groups: [] });
    const first = render(<GroupsScreen />);
    expect(await screen.findByText(groups.needOrg)).toBeInTheDocument();
    first.unmount();
    server.handlers.groups_list = () => ({ ok: true, organization: 'Kompaniya', groups: [] });
    render(<GroupsScreen />);
    expect(await screen.findByText(groups.empty)).toBeInTheDocument();
    expect(screen.getByText(groups.scoring)).toBeInTheDocument();
  });

  it('yaratish: nom tekshiriladi, kod bir marta ko‘rsatiladi', async () => {
    server.handlers.groups_list = () => ({ ok: true, organization: 'Kompaniya', groups: [] });
    server.handlers.group_create = () => ({ ok: true, id: 'g1', code: 'ABCDE23456' });
    server.handlers.group_leaderboard = () => board;
    const user = userEvent.setup();
    render(<GroupsScreen />);
    const name = await screen.findByLabelText(groups.name);
    await user.type(name, 'A');
    await user.click(screen.getByRole('button', { name: groups.create }));
    expect(await screen.findByRole('alert')).toHaveTextContent(groups.nameInvalid);
    expect(called('group_create')).toEqual([]);
    await user.type(name, 'lpha');
    await user.click(screen.getByRole('radio', { name: groups.periods[7] }));
    await user.click(screen.getByRole('button', { name: groups.create }));
    expect(await screen.findByText('ABCDE-23456')).toBeInTheDocument();
    expect(called('group_create')).toEqual([{ group_name: 'Alpha', days: 7 }]);
  });

  const openBoard = async (data: object) => {
    server.handlers.groups_list = () => ({ ok: true, organization: 'Kompaniya', groups: [{ ...board, ...data }] });
    server.handlers.group_leaderboard = () => ({ ...board, ...data });
    const user = userEvent.setup();
    render(<GroupsScreen />);
    await user.click(await screen.findByRole('button', { name: new RegExp(groups.open) }));
    await screen.findByRole('heading', { name: groups.board });
    return user;
  };

  it('reyting: o‘rnim yuqorida, durang belgilangan, o‘rin matn bilan aytiladi', async () => {
    await openBoard({});
    expect(screen.getByText(groups.myPlace(1, 90))).toBeInTheDocument();
    expect(screen.getAllByText(groups.tied)).toHaveLength(2);
    expect(screen.getAllByText(groups.place(1))).toHaveLength(2);
    expect(screen.getByText(groups.noPlace)).toBeInTheDocument();
    expect(screen.getByText(groups.fair)).toBeInTheDocument();
  });

  it('ikkitadan kam natija — reyting o‘rniga kutish holati; oddiy a’zoda boshqaruv yo‘q', async () => {
    await openBoard({ role: 'member', eligible: 1, me: { rank: 1, points: 90 }, rows: [{ tied: false, name: 'Dilnoza K.', is_me: false, owner: true }] });
    expect(screen.getByText(groups.waiting(1))).toBeInTheDocument();
    expect(screen.queryByText(groups.myPlace(1, 90))).not.toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: groups.manage })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /chiqarish/i })).not.toBeInTheDocument();
  });

  it('a’zoni chiqarish tasdiqdan keyin bajariladi', async () => {
    const user = await openBoard({});
    server.handlers.group_remove_member = () => ({ ok: true });
    await user.click(screen.getByRole('button', { name: groups.removeLabel('Dilnoza K.') }));
    expect(called('group_remove_member')).toEqual([]);
    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: groups.remove }));
    await waitFor(() => expect(called('group_remove_member')).toEqual([{ target: 'g1', member: 'm2' }]));
  });
});

describe('taklif havolasi', () => {
  it('kod eslab qolinadi, lekin avtomatik qo‘shmaydi', async () => {
    stashInvite('#/guruhlar?kod=ABCDE23456');
    applyRoute(parseHash('#/guruhlar?kod=ABCDE23456'));
    expect(useGameStore.getState().screen).toBe('groups');
    expect(loadInvite('groups')).toBe('ABCDE23456');
    expect(loadInvite('organization')).toBe('');
    server.handlers.groups_list = () => ({ ok: true, organization: 'Kompaniya', groups: [] });
    render(<GroupsScreen />);
    expect(await screen.findByLabelText(shared.code)).toHaveValue('ABCDE23456');
    expect(called('group_join')).toEqual([]);
  });

  it('begona sahifa yoki noto‘g‘ri kod e’tiborsiz qoladi', () => {
    stashInvite('#/xarita?kod=ABCDE23456');
    stashInvite('#/guruhlar?kod=<script>');
    expect(loadInvite('groups')).toBe('');
  });
});
