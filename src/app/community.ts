import { supabase } from '../lib/supabase';

/**
 * Tashkilot va guruhlar uchun server funksiyalari (supabase/migrations/20261225000000_organizations_and_groups.sql).
 * Ruxsatlarni server tekshiradi; bu yerda faqat chaqiruv va javob shakli.
 */
export type CommunityError =
  | 'auth' | 'bad_code' | 'already_member' | 'not_member' | 'rate_limited' | 'forbidden' | 'invalid' | 'last_admin'
  | 'reporting_off' | 'org_required' | 'removed' | 'full' | 'ended' | 'network' | 'not_installed';

export type Reply<T> = ({ ok: true } & T) | { ok: false; error: CommunityError };

export interface OrgMembership {
  name: string;
  short_name: string | null;
  role: 'admin' | 'member';
  joined_at: string;
  reporting_enabled: boolean;
  min_cohort: number;
  analytics_opt_in: boolean;
  admin: { members: number; invite_expires_at: string | null; reported_groups: { id: string; name: string; reports: number }[] } | null;
}

export interface OrgReport {
  suppressed: boolean;
  min_cohort: number;
  since?: string;
  until?: string;
  participants_at_least?: number;
  mission?: { passed: number; score: number } | null;
  quiz?: { correct: number } | null;
  by_mission?: { mission_id: string; score: number; passed: number }[];
  trend?: { month: string; score: number }[];
}

export interface GroupSummary {
  id: string;
  name: string;
  role: 'owner' | 'member';
  starts_at: string;
  ends_at: string;
  active: boolean;
  members: number;
}

export interface GroupRow {
  rank?: number;
  points?: number;
  tied: boolean;
  name: string;
  is_me: boolean;
  owner: boolean;
  /** A’zolik id’si: faqat guruh boshqaruvchisiga keladi */
  member?: string;
}

export interface GroupBoard extends GroupSummary {
  has_invite: boolean;
  eligible: number;
  me: { rank: number | null; points: number };
  rows: GroupRow[];
}

async function call<T>(fn: string, args: Record<string, unknown> = {}): Promise<Reply<T>> {
  if (!supabase) return { ok: false, error: 'not_installed' };
  try {
    const { data, error } = await supabase.rpc(fn, args);
    // PGRST202 / 42883 — funksiya yo‘q: administrator migratsiyani hali qo‘llamagan
    if (error) return { ok: false, error: error.code === 'PGRST202' || error.code === '42883' ? 'not_installed' : error.code === '42501' ? 'auth' : 'network' };
    return data as Reply<T>;
  } catch {
    return { ok: false, error: 'network' };
  }
}

type Done = Record<never, never>;
export const community = {
  orgState: () => call<{ exists: boolean; membership: OrgMembership | null }>('org_state'),
  orgJoin: (code: string, confirm: boolean) => call<{ name: string; joined: boolean }>('org_join', { code, confirm }),
  orgLeave: () => call<Done>('org_leave'),
  orgSetAnalytics: (opt_in: boolean) => call<Done>('org_set_analytics', { opt_in }),
  orgUpdate: (new_name: string, new_short_name: string, reporting: boolean, cohort: number) => call<Done>('org_update', { new_name, new_short_name, reporting, cohort }),
  orgInvite: (revoke = false) => call<{ code?: string }>('org_invite', { revoke }),
  orgReport: (days: number) => call<OrgReport>('org_report', { days }),
  orgResetGroupName: (target: string) => call<Done>('org_reset_group_name', { target }),
  groups: () => call<{ organization: string | null; groups: GroupSummary[] }>('groups_list'),
  groupCreate: (group_name: string, days: number) => call<{ id: string; code: string }>('group_create', { group_name, days }),
  groupJoin: (code: string, confirm: boolean) => call<{ id: string; name: string; ends_at: string; joined: boolean }>('group_join', { code, confirm }),
  groupBoard: (target: string) => call<GroupBoard>('group_leaderboard', { target }),
  groupLeave: (target: string) => call<Done>('group_leave', { target }),
  groupRemove: (target: string, member: string) => call<Done>('group_remove_member', { target, member }),
  groupRename: (target: string, new_name: string) => call<Done>('group_rename', { target, new_name }),
  groupInvite: (target: string, revoke = false) => call<{ code?: string }>('group_invite', { target, revoke }),
  groupEnd: (target: string) => call<Done>('group_end', { target }),
  groupReport: (target: string) => call<Done>('group_report_name', { target }),
};

export function inviteLink(kind: 'groups' | 'organization', code: string): string {
  return `${window.location.origin}${window.location.pathname}#/${kind === 'groups' ? 'guruhlar' : 'tashkilot'}?kod=${code}`;
}

/** Sana o‘yinchi qurilmasining vaqt mintaqasida: 25.12.2026 */
export function localDate(iso: string): string {
  const d = new Date(iso);
  return [d.getDate(), d.getMonth() + 1].map((n) => String(n).padStart(2, '0')).join('.') + `.${d.getFullYear()}`;
}
