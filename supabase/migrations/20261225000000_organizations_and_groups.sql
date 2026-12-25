-- Tashkilot a’zoligi, ixtiyoriy umumiy hisobot va guruh musobaqalari.
-- Loyiha: docs/features/organizations-and-group-competition.md
--
-- Xavfsizlik modeli:
--   * Jadvallar brauzerdan umuman o‘qilmaydi va yozilmaydi (RLS yoqilgan, siyosat yo‘q, huquqlar olib tashlangan).
--   * Hamma amal «security definer» funksiyalar orqali: har biri a’zolik va rolni o‘zi tekshiradi.
--   * Taklif kodining faqat xeshi saqlanadi; kod yaratilganda bir marta ko‘rsatiladi.
--   * Hisobot faqat rozi bo‘lgan xodimlar bo‘yicha, yaxlitlangan va kamida `min_cohort` kishi bo‘lsagina qaytadi.
-- Funksiyalar xatoda ham {"ok": false, "error": "..."} qaytaradi: `raise` urinishlar hisobini bekor qilib yuborar edi.

create schema if not exists private;
revoke all on schema private from public;

-- ============================================================
-- Jadvallar
-- ============================================================
create table public.organizations (
  id uuid primary key default gen_random_uuid(),
  -- Bitta o‘rnatish = bitta tashkilot
  singleton boolean not null default true unique check (singleton),
  name text not null check (char_length(btrim(name)) between 2 and 80),
  short_name text check (char_length(btrim(short_name)) between 1 and 20),
  reporting_enabled boolean not null default false,
  min_cohort smallint not null default 5 check (min_cohort between 5 and 50),
  invite_hash bytea unique,
  invite_expires_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger organizations_touch before update on public.organizations
  for each row execute function public.touch_updated_at();

create table public.organization_memberships (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  role text not null default 'member' check (role in ('admin', 'member')),
  -- Umumiy hisobotga qo‘shilish: faqat xodimning o‘z roziligi bilan
  analytics_opt_in boolean not null default false,
  analytics_changed_at timestamptz,
  joined_at timestamptz not null default now(),
  left_at timestamptz
);
create unique index organization_memberships_active on public.organization_memberships (organization_id, user_id) where left_at is null;
create index organization_memberships_user on public.organization_memberships (user_id) where left_at is null;

create table public.groups (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 2 and 40),
  status text not null default 'active' check (status in ('active', 'ended')),
  starts_at timestamptz not null default now(),
  ends_at timestamptz not null check (ends_at > starts_at),
  scoring_version smallint not null default 1,
  invite_hash bytea unique,
  invite_expires_at timestamptz,
  created_at timestamptz not null default now()
);

create table public.group_memberships (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  role text not null default 'member' check (role in ('owner', 'member')),
  joined_at timestamptz not null default now(),
  left_at timestamptz,
  removed boolean not null default false
);
create unique index group_memberships_active on public.group_memberships (group_id, user_id) where left_at is null;
create index group_memberships_user on public.group_memberships (user_id) where left_at is null;

create table public.group_name_reports (
  group_id uuid not null references public.groups (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (group_id, user_id)
);

-- Kod terish va guruh yaratish urinishlari (spam va taxmin qilishga qarshi)
create table public.rate_events (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  kind text not null,
  created_at timestamptz not null default now()
);
create index rate_events_lookup on public.rate_events (user_id, kind, created_at);

alter table public.organizations enable row level security;
alter table public.organization_memberships enable row level security;
alter table public.groups enable row level security;
alter table public.group_memberships enable row level security;
alter table public.group_name_reports enable row level security;
alter table public.rate_events enable row level security;
revoke all on public.organizations, public.organization_memberships, public.groups, public.group_memberships, public.group_name_reports, public.rate_events
  from public, anon, authenticated;

-- ============================================================
-- Yordamchilar (private: REST orqali chaqirilmaydi)
-- ============================================================
create function private.fail(code text) returns jsonb
language sql immutable set search_path = '' as $$ select jsonb_build_object('ok', false, 'error', code) $$;

-- 10 belgi, 32 harfli alifbo (0/O, 1/I yo‘q): 2^50 variant. Manba — gen_random_uuid() ning tasodifiy baytlari
create function private.new_code() returns text
language plpgsql volatile set search_path = '' as $$
declare
  alphabet constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  bytes bytea := decode(replace(gen_random_uuid()::text, '-', ''), 'hex');
  out text := '';
  i integer;
begin
  -- 6- va 8-baytlarda UUID versiyasi bor — ular ishlatilmaydi
  foreach i in array array[0, 1, 2, 3, 4, 5, 9, 10, 11, 12] loop
    out := out || substr(alphabet, get_byte(bytes, i) % 32 + 1, 1);
  end loop;
  return out;
end $$;

create function private.code_hash(code text) returns bytea
language sql immutable set search_path = '' as $$
  select sha256(convert_to(upper(regexp_replace(coalesce(code, ''), '[^A-Za-z0-9]', '', 'g')), 'UTF8'))
$$;

-- true — ruxsat. Bir foydalanuvchining parallel so‘rovlari navbat bilan hisoblanadi
create function private.allow(kind_in text, max_count integer, per interval) returns boolean
language plpgsql volatile set search_path = '' as $$
declare
  uid uuid := auth.uid();
begin
  perform pg_advisory_xact_lock(hashtextextended(uid::text || kind_in, 0));
  delete from public.rate_events where user_id = uid and created_at < now() - interval '2 days';
  if (select count(*) from public.rate_events where user_id = uid and kind = kind_in and created_at > now() - per) >= max_count then
    return false;
  end if;
  insert into public.rate_events (user_id, kind) values (uid, kind_in);
  return true;
end $$;

create function private.my_org(need_admin boolean default false) returns uuid
language sql stable set search_path = '' as $$
  select organization_id from public.organization_memberships
  where user_id = auth.uid() and left_at is null and (not need_admin or role = 'admin')
  limit 1
$$;

create function private.group_role(gid uuid) returns text
language sql stable set search_path = '' as $$
  select m.role from public.group_memberships m
  where m.group_id = gid and m.user_id = auth.uid() and m.left_at is null
$$;

-- «Ism F.»: familiya to‘liq ko‘rsatilmaydi (get_leaderboard bilan bir xil)
create function private.short_name(full_name text) returns text
language sql immutable set search_path = '' as $$
  select btrim(split_part(btrim(full_name), ' ', 1) || coalesce(' ' || nullif(left(split_part(btrim(full_name), ' ', 2), 1), '') || '.', ''))
$$;

-- Boshqaruvchisi qolmagan guruh eng eski a’zoga o‘tadi; a’zosi qolmasa — yakunlanadi
create function private.settle_group(gid uuid) returns void
language plpgsql volatile set search_path = '' as $$
begin
  if exists (select 1 from public.group_memberships where group_id = gid and left_at is null and role = 'owner') then return; end if;
  update public.group_memberships set role = 'owner'
  where id = (select id from public.group_memberships where group_id = gid and left_at is null order by joined_at, id limit 1);
  if not found then
    update public.groups set status = 'ended', ends_at = greatest(least(ends_at, now()), starts_at + interval '1 second'), invite_hash = null where id = gid and status = 'active';
  end if;
end $$;

create function private.group_member_deleted() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  -- Hisob o‘chirilganda; guruhning o‘zi o‘chirilayotgan bo‘lsa — hech narsa topilmaydi
  if old.left_at is null and old.role = 'owner' then perform private.settle_group(old.group_id); end if;
  return null;
end $$;
create trigger group_memberships_deleted after delete on public.group_memberships
  for each row execute function private.group_member_deleted();

create function private.drop_from_group(gid uuid, uid uuid, kicked boolean) returns boolean
language plpgsql volatile set search_path = '' as $$
begin
  update public.group_memberships set left_at = now(), removed = kicked, role = 'member'
  where group_id = gid and user_id = uid and left_at is null;
  if not found then return false; end if;
  perform private.settle_group(gid);
  return true;
end $$;

-- ============================================================
-- Tashkilot
-- ============================================================
create function public.org_state() returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'ok', true,
    'exists', exists (select 1 from public.organizations),
    'membership', (
      select jsonb_build_object(
        'name', o.name, 'short_name', o.short_name, 'role', m.role, 'joined_at', m.joined_at,
        'reporting_enabled', o.reporting_enabled, 'min_cohort', o.min_cohort, 'analytics_opt_in', m.analytics_opt_in,
        'admin', case when m.role = 'admin' then jsonb_build_object(
          'members', (select count(*) from public.organization_memberships x where x.organization_id = o.id and x.left_at is null),
          'invite_expires_at', case when o.invite_hash is not null and o.invite_expires_at > now() then o.invite_expires_at end,
          'reported_groups', coalesce((
            select jsonb_agg(jsonb_build_object('id', g.id, 'name', g.name, 'reports', r.n) order by r.n desc)
            from public.groups g
            join (select group_id, count(*) as n from public.group_name_reports group by group_id) r on r.group_id = g.id
            where g.organization_id = o.id), '[]'::jsonb)
        ) end)
      from public.organization_memberships m join public.organizations o on o.id = m.organization_id
      where m.user_id = auth.uid() and m.left_at is null
    ))
$$;

-- `confirm = false` — faqat tashkilot nomini ko‘rsatadi, `true` — qo‘shadi
create function public.org_join(code text, confirm boolean default false) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare
  org public.organizations;
begin
  if auth.uid() is null then return private.fail('auth'); end if;
  if private.my_org() is not null then return private.fail('already_member'); end if;
  if not private.allow('invite', 12, interval '1 hour') then return private.fail('rate_limited'); end if;
  select * into org from public.organizations where invite_hash = private.code_hash(code) and invite_expires_at > now();
  if not found then return private.fail('bad_code'); end if;
  if confirm then
    insert into public.organization_memberships (organization_id, user_id) values (org.id, auth.uid()) on conflict do nothing;
  end if;
  return jsonb_build_object('ok', true, 'name', org.name, 'joined', confirm);
end $$;

create function public.org_leave() returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare
  org uuid := private.my_org();
  g uuid;
begin
  if org is null then return private.fail('not_member'); end if;
  -- Ikki administrator bir vaqtda chiqib ketib, tashkilotni egasiz qoldirmasin
  perform 1 from public.organizations where id = org for update;
  if private.my_org(true) is not null and not exists (
    select 1 from public.organization_memberships where organization_id = org and role = 'admin' and left_at is null and user_id <> auth.uid()
  ) then return private.fail('last_admin'); end if;
  for g in select m.group_id from public.group_memberships m join public.groups x on x.id = m.group_id
           where m.user_id = auth.uid() and m.left_at is null and x.organization_id = org loop
    perform private.drop_from_group(g, auth.uid(), false);
  end loop;
  update public.organization_memberships set left_at = now(), analytics_opt_in = false
  where organization_id = org and user_id = auth.uid() and left_at is null;
  return jsonb_build_object('ok', true);
end $$;

create function public.org_set_analytics(opt_in boolean) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare
  org uuid := private.my_org();
begin
  if org is null then return private.fail('not_member'); end if;
  if opt_in and not (select reporting_enabled from public.organizations where id = org) then return private.fail('reporting_off'); end if;
  update public.organization_memberships set analytics_opt_in = coalesce(opt_in, false), analytics_changed_at = now()
  where organization_id = org and user_id = auth.uid() and left_at is null;
  return jsonb_build_object('ok', true);
end $$;

create function public.org_update(new_name text, new_short_name text, reporting boolean, cohort integer) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare
  org uuid := private.my_org(true);
begin
  if org is null then return private.fail('forbidden'); end if;
  if char_length(btrim(coalesce(new_name, ''))) not between 2 and 80 or char_length(btrim(coalesce(new_short_name, ''))) > 20
     or cohort is null or cohort not between 5 and 50 or reporting is null then return private.fail('invalid'); end if;
  update public.organizations set name = btrim(new_name), short_name = nullif(btrim(new_short_name), ''), reporting_enabled = reporting, min_cohort = cohort where id = org;
  -- Hisobot o‘chirilsa roziliklar ham bekor bo‘ladi: qayta yoqilganda xodimlardan yangidan so‘raladi
  if not reporting then
    update public.organization_memberships set analytics_opt_in = false, analytics_changed_at = now() where organization_id = org and analytics_opt_in;
  end if;
  return jsonb_build_object('ok', true);
end $$;

create function public.org_invite(revoke boolean default false) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare
  org uuid := private.my_org(true);
  code text := private.new_code();
  expires timestamptz := now() + interval '30 days';
begin
  if org is null then return private.fail('forbidden'); end if;
  if revoke then
    update public.organizations set invite_hash = null, invite_expires_at = null where id = org;
    return jsonb_build_object('ok', true);
  end if;
  update public.organizations set invite_hash = private.code_hash(code), invite_expires_at = expires where id = org;
  return jsonb_build_object('ok', true, 'code', code, 'expires_at', expires);
end $$;

-- Umumiy hisobot. Davrlar qat’iy (30/90/365 kun), foizlar 5 gacha yaxlitlanadi, ishtirokchilar soni 5 talik pog‘onada:
-- filtrlarni yoki ketma-ket hisobotlarni solishtirib, bir kishining natijasini ajratib olish qiyinlashadi.
create function public.org_report(days integer) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  org uuid := private.my_org(true);
  k integer;
  since timestamptz;
  people integer;
begin
  if org is null then return private.fail('forbidden'); end if;
  if days is null or days not in (30, 90, 365) then return private.fail('invalid'); end if;
  select min_cohort into k from public.organizations where id = org and reporting_enabled;
  if k is null then return private.fail('reporting_off'); end if;
  since := now() - make_interval(days => days);

  select count(*) into people from public.organization_memberships m
  where m.organization_id = org and m.left_at is null and m.analytics_opt_in
    and (exists (select 1 from public.mission_results r where r.user_id = m.user_id and r.finished_at between since and now())
      or exists (select 1 from public.quiz_results q where q.user_id = m.user_id and q.finished_at between since and now()));
  if people < k then return jsonb_build_object('ok', true, 'suppressed', true, 'min_cohort', k); end if;

  return (
    with staff as (
      select user_id from public.organization_memberships where organization_id = org and left_at is null and analytics_opt_in
    ),
    missions as (
      select r.user_id, r.mission_id, max(r.score::numeric / r.max_score) as pct, bool_or(r.outcome = 'passed') as passed
      from public.mission_results r join staff using (user_id)
      where r.finished_at between since and now() group by 1, 2
    ),
    by_mission as (
      select mission_id, avg(pct) as pct, avg(passed::int) as passed from missions group by 1 having count(distinct user_id) >= k
    ),
    quiz as (
      select q.user_id, avg(q.correct::numeric / q.total) as pct from public.quiz_results q join staff using (user_id)
      where q.finished_at between since and now() group by 1
    ),
    monthly as (
      select user_id, date_trunc('month', finished_at at time zone 'UTC') as month, avg(score::numeric / max_score) as pct
      from public.mission_results join staff using (user_id)
      where finished_at between since and now() group by 1, 2
    ),
    trend as (
      select month, avg(pct) as pct from monthly group by 1 having count(*) >= k
    )
    select jsonb_build_object(
      'ok', true, 'suppressed', false, 'min_cohort', k, 'since', since, 'until', now(),
      'participants_at_least', people / 5 * 5,
      'mission', (select case when count(distinct user_id) >= k then jsonb_build_object(
          'passed', round(avg(passed::int) * 20) * 5, 'score', round(avg(pct) * 20) * 5) end from missions),
      'quiz', (select case when count(*) >= k then jsonb_build_object('correct', round(avg(pct) * 20) * 5) end from quiz),
      'by_mission', coalesce((select jsonb_agg(jsonb_build_object('mission_id', mission_id, 'score', round(pct * 20) * 5, 'passed', round(passed * 20) * 5) order by pct) from by_mission), '[]'::jsonb),
      'trend', coalesce((select jsonb_agg(jsonb_build_object('month', to_char(month, 'YYYY-MM'), 'score', round(pct * 20) * 5) order by month) from trend), '[]'::jsonb)
    ));
end $$;

-- Shikoyat qilingan guruh nomini almashtirish
create function public.org_reset_group_name(target uuid) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
begin
  update public.groups set name = 'Guruh' where id = target and organization_id = private.my_org(true);
  if not found then return private.fail('forbidden'); end if;
  delete from public.group_name_reports where group_id = target;
  return jsonb_build_object('ok', true);
end $$;

-- ============================================================
-- Guruhlar
-- ============================================================
create function public.groups_list() returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('ok', true, 'organization', (select name from public.organizations where id = private.my_org()),
    'groups', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', g.id, 'name', g.name, 'role', m.role, 'starts_at', g.starts_at, 'ends_at', g.ends_at,
        'active', g.status = 'active' and g.ends_at > now(),
        'members', (select count(*) from public.group_memberships x where x.group_id = g.id and x.left_at is null)
      ) order by g.status = 'active' and g.ends_at > now() desc, g.ends_at desc)
      from public.group_memberships m join public.groups g on g.id = m.group_id
      where m.user_id = auth.uid() and m.left_at is null), '[]'::jsonb))
$$;

create function public.group_create(group_name text, days integer) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare
  org uuid := private.my_org();
  code text := private.new_code();
  gid uuid;
begin
  if auth.uid() is null then return private.fail('auth'); end if;
  if org is null then return private.fail('org_required'); end if;
  if char_length(btrim(coalesce(group_name, ''))) not between 2 and 40 or days is null or days not in (7, 30, 90) then return private.fail('invalid'); end if;
  if not private.allow('group_create', 5, interval '1 day') then return private.fail('rate_limited'); end if;
  insert into public.groups (organization_id, name, ends_at, invite_hash, invite_expires_at)
  values (org, btrim(group_name), now() + make_interval(days => days), private.code_hash(code), now() + make_interval(days => days)) returning id into gid;
  insert into public.group_memberships (group_id, user_id, role) values (gid, auth.uid(), 'owner');
  return jsonb_build_object('ok', true, 'id', gid, 'code', code);
end $$;

create function public.group_join(code text, confirm boolean default false) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare
  g public.groups;
  org uuid := private.my_org();
begin
  if auth.uid() is null then return private.fail('auth'); end if;
  if org is null then return private.fail('org_required'); end if;
  if not private.allow('invite', 12, interval '1 hour') then return private.fail('rate_limited'); end if;
  -- Qatorni qulflaymiz: parallel qo‘shilishlar chegaradan oshirmasin. Boshqa tashkilot kodi — oddiy «noto‘g‘ri kod»
  select * into g from public.groups
  where invite_hash = private.code_hash(code) and invite_expires_at > now() and organization_id = org and status = 'active' and ends_at > now()
  for update;
  if not found then return private.fail('bad_code'); end if;
  if exists (select 1 from public.group_memberships where group_id = g.id and user_id = auth.uid() and left_at is null) then return private.fail('already_member'); end if;
  if exists (select 1 from public.group_memberships where group_id = g.id and user_id = auth.uid() and removed) then return private.fail('removed'); end if;
  if (select count(*) from public.group_memberships where group_id = g.id and left_at is null) >= 50 then return private.fail('full'); end if;
  if confirm then insert into public.group_memberships (group_id, user_id) values (g.id, auth.uid()); end if;
  return jsonb_build_object('ok', true, 'id', g.id, 'name', g.name, 'ends_at', g.ends_at, 'joined', confirm);
end $$;

create function public.group_leave(target uuid) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
begin
  if not private.drop_from_group(target, auth.uid(), false) then return private.fail('not_member'); end if;
  return jsonb_build_object('ok', true);
end $$;

create function public.group_remove_member(target uuid, member uuid) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare
  uid uuid;
begin
  if private.group_role(target) is distinct from 'owner' then return private.fail('forbidden'); end if;
  select user_id into uid from public.group_memberships where id = member and group_id = target and left_at is null;
  if uid is null or uid = auth.uid() then return private.fail('invalid'); end if;
  perform private.drop_from_group(target, uid, true);
  return jsonb_build_object('ok', true);
end $$;

create function public.group_rename(target uuid, new_name text) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
begin
  if private.group_role(target) is distinct from 'owner' then return private.fail('forbidden'); end if;
  if char_length(btrim(coalesce(new_name, ''))) not between 2 and 40 then return private.fail('invalid'); end if;
  update public.groups set name = btrim(new_name) where id = target;
  return jsonb_build_object('ok', true);
end $$;

create function public.group_invite(target uuid, revoke boolean default false) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare
  code text := private.new_code();
begin
  if private.group_role(target) is distinct from 'owner' then return private.fail('forbidden'); end if;
  if revoke then
    update public.groups set invite_hash = null, invite_expires_at = null where id = target;
    return jsonb_build_object('ok', true);
  end if;
  update public.groups set invite_hash = private.code_hash(code), invite_expires_at = ends_at where id = target and status = 'active' and ends_at > now();
  if not found then return private.fail('ended'); end if;
  return jsonb_build_object('ok', true, 'code', code);
end $$;

create function public.group_end(target uuid) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
begin
  if private.group_role(target) is distinct from 'owner' then return private.fail('forbidden'); end if;
  update public.groups set status = 'ended', ends_at = greatest(now(), starts_at + interval '1 second'), invite_hash = null where id = target and status = 'active' and ends_at > now();
  if not found then return private.fail('ended'); end if;
  return jsonb_build_object('ok', true);
end $$;

create function public.group_report_name(target uuid) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
begin
  if private.group_role(target) is null then return private.fail('not_member'); end if;
  insert into public.group_name_reports (group_id, user_id) values (target, auth.uid()) on conflict do nothing;
  return jsonb_build_object('ok', true);
end $$;

-- Ball = davr ichida har missiyadagi eng yaxshi natija + eng yaxshi bilim sinovi.
-- Kechikib sinxronlangan natija ham kiradi, lekin server uni davr tugaganidan keyin bir kundan kechikmay olgan bo‘lishi kerak.
create function public.group_leaderboard(target uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  g public.groups;
  my_role text := private.group_role(target);
begin
  if my_role is null then return private.fail('not_member'); end if;
  select * into g from public.groups where id = target;
  return (
    with members as (
      select m.id, m.user_id, m.role from public.group_memberships m where m.group_id = target and m.left_at is null
    ),
    points as (
      select user_id, sum(score) as points from (
        select r.user_id, max(r.score) as score from public.mission_results r join members using (user_id)
        where r.finished_at between g.starts_at and g.ends_at and r.finished_at <= r.created_at + interval '5 minutes' and r.created_at <= g.ends_at + interval '1 day'
        group by r.user_id, r.mission_id
        union all
        select q.user_id, max(q.score) from public.quiz_results q join members using (user_id)
        where q.finished_at between g.starts_at and g.ends_at and q.finished_at <= q.created_at + interval '5 minutes' and q.created_at <= g.ends_at + interval '1 day'
        group by q.user_id
      ) s group by user_id having sum(score) > 0
    ),
    ranked as (
      select m.id, m.user_id, m.role, p.points, case when p.points is not null then rank() over (order by p.points desc nulls last) end as place,
             count(*) over (partition by p.points) > 1 and p.points is not null as tied,
             private.short_name(coalesce(pr.full_name, 'Ishtirokchi')) as name
      from members m left join points p using (user_id) left join public.profiles pr on pr.id = m.user_id
    )
    select jsonb_build_object(
      'ok', true, 'id', g.id, 'name', g.name, 'role', my_role, 'starts_at', g.starts_at, 'ends_at', g.ends_at,
      'active', g.status = 'active' and g.ends_at > now(),
      'has_invite', g.invite_hash is not null and g.invite_expires_at > now(),
      'members', (select count(*) from members), 'eligible', (select count(*) from points),
      'me', (select jsonb_build_object('rank', place, 'points', coalesce(points, 0)) from ranked where user_id = auth.uid()),
      -- Ikki kishidan kam natija bo‘lsa, reyting emas, faqat holat ko‘rsatiladi. `member` — a’zolik id’si, faqat boshqaruvchiga
      'rows', (select coalesce(jsonb_agg(jsonb_strip_nulls(jsonb_build_object(
          'rank', case when (select count(*) from points) >= 2 then place end,
          'points', case when (select count(*) from points) >= 2 or user_id = auth.uid() then coalesce(points, 0) end,
          'tied', tied, 'name', name, 'is_me', user_id = auth.uid(), 'owner', role = 'owner',
          'member', case when my_role = 'owner' then id end)) order by place nulls last, name), '[]'::jsonb) from ranked)
    ));
end $$;

-- ============================================================
-- Birinchi administrator: faqat loyiha egasi (SQL Editor yoki `bun run db:org-admin`)
-- ============================================================
create function private.setup_organization(org_name text, admin_email text) returns text
language plpgsql volatile set search_path = '' as $$
declare
  uid uuid;
  org uuid;
begin
  select id into uid from auth.users where lower(email) = lower(btrim(admin_email));
  if uid is null then raise exception 'Bu email bilan hisob topilmadi: avval o‘yinda ro‘yxatdan o‘ting'; end if;
  insert into public.organizations (name) values (btrim(org_name))
    on conflict (singleton) do update set name = excluded.name returning id into org;
  insert into public.organization_memberships (organization_id, user_id, role) values (org, uid, 'admin')
    on conflict (organization_id, user_id) where left_at is null do update set role = 'admin';
  return 'ok';
end $$;

-- Supabase yangi funksiyalarga avtomatik huquq beradi: hammasini olib, faqat keraklilarini kirgan foydalanuvchiga beramiz
revoke all on all functions in schema private from public, anon, authenticated;
do $$
declare
  f regprocedure;
begin
  for f in select p.oid::regprocedure from pg_proc p join pg_namespace n on n.oid = p.pronamespace
           where n.nspname = 'public' and p.proname in ('org_state', 'org_join', 'org_leave', 'org_set_analytics', 'org_update', 'org_invite', 'org_report', 'org_reset_group_name',
             'groups_list', 'group_create', 'group_join', 'group_leave', 'group_remove_member', 'group_rename', 'group_invite', 'group_end', 'group_report_name', 'group_leaderboard') loop
    execute format('revoke all on function %s from public, anon', f);
    execute format('grant execute on function %s to authenticated', f);
  end loop;
end $$;
