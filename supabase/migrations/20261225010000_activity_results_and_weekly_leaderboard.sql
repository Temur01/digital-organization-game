-- Mashq markazi natijalari va haftalik reyting.
-- Loyiha: docs/features/weekly-leaderboard-and-sync.md
-- Umumiy reyting (get_leaderboard) va guruh musobaqasi qoidalari o‘zgarmaydi.

-- ============================================================
-- Mashg‘ulot natijalari: navbatchi smena, tergov, laboratoriya, kunlik mashq
-- ============================================================
create table public.activity_results (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  kind text not null check (kind in ('soc', 'case', 'lab', 'daily')),
  activity_id text not null check (char_length(activity_id) between 1 and 64),
  score integer not null check (score >= 0),
  max_score integer not null check (max_score between 1 and 10000 and score <= max_score),
  stars smallint not null check (stars between 0 and 3),
  finished_at timestamptz not null check (isfinite(finished_at)),
  created_at timestamptz not null default now(),
  -- Navbatdan qayta yuborilganda takror yozilmasligi uchun
  unique (user_id, kind, activity_id, finished_at)
);

alter table public.activity_results enable row level security;

create policy "activity_results: o‘zini o‘qish" on public.activity_results
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "activity_results: o‘ziga yozish" on public.activity_results
  for insert to authenticated with check ((select auth.uid()) = user_id);

-- Supabase yangi jadvalga hamma huquqni beradi: faqat o‘qish va qo‘shish qoladi.
-- `created_at` ro‘yxatda yo‘q: qabul qilingan vaqtni faqat server qo‘yadi.
revoke all on public.activity_results from public, anon, authenticated;
grant select on public.activity_results to authenticated;
grant insert (user_id, kind, activity_id, score, max_score, stars, finished_at) on public.activity_results to authenticated;

-- Eski jadvallarda ham `created_at` ni brauzer yozolmasin: aks holda kelajak sanasi bilan soxta natija tayyorlab qo‘yish mumkin
revoke insert on public.mission_results, public.quiz_results from anon, authenticated;
grant insert (user_id, mission_id, outcome, score, max_score, stars, clues_found, finished_at) on public.mission_results to authenticated;
grant insert (user_id, quiz_id, score, correct, total, best_streak, duration_ms, answers, finished_at) on public.quiz_results to authenticated;

create index activity_results_finished_idx on public.activity_results (finished_at);
create index mission_results_finished_idx on public.mission_results (finished_at);
create index quiz_results_finished_idx on public.quiz_results (finished_at);

-- ============================================================
-- Haftalik reyting: dushanba 00:00 (Toshkent) dan boshlab
-- ============================================================
create function private.week_start(at timestamptz) returns timestamptz
language sql immutable set search_path = '' as $$
  select date_trunc('week', at at time zone 'Asia/Tashkent') at time zone 'Asia/Tashkent'
$$;
revoke all on function private.week_start(timestamptz) from public, anon, authenticated;

-- Har missiya, smena, ish va tajriba — eng yaxshi natija, 100 ballgacha; bilim sinovi — haftadagi bitta eng yaxshisi, 100 ballgacha;
-- kunlik mashq — kuniga bitta, 20 ballgacha. Id’larni brauzer yuboradi, shuning uchun hisobga olinadigan soni turlar bo‘yicha cheklangan.
-- Ro‘yxatga kirmagan foydalanuvchining o‘z qatori oxirida qo‘shiladi (ko‘pi bilan limit_count + 1 qator).
create function public.get_weekly_leaderboard(limit_count integer default 20)
returns table (rank bigint, display_name text, points bigint, stars bigint, is_me boolean)
language sql stable security definer set search_path = '' as $$
  with week as (
    select private.week_start(now()) as since, private.week_start(now()) + interval '7 days' as until
  ),
  best as (
    select r.user_id, 'mission' as kind, r.mission_id as item, max(round(100.0 * r.score / r.max_score)) as points, max(r.stars) as stars
    from public.mission_results r, week w
    where r.finished_at >= w.since and r.finished_at < w.until and r.finished_at <= r.created_at + interval '5 minutes'
    group by r.user_id, r.mission_id
    union all
    select q.user_id, 'quiz', '', max(round(100.0 * q.correct / q.total)), 0
    from public.quiz_results q, week w
    where q.finished_at >= w.since and q.finished_at < w.until and q.finished_at <= q.created_at + interval '5 minutes'
    group by q.user_id
    union all
    select a.user_id, a.kind, a.activity_id, max(round(100.0 * a.score / a.max_score)), max(a.stars)
    from public.activity_results a, week w
    where a.kind <> 'daily' and a.finished_at >= w.since and a.finished_at < w.until and a.finished_at <= a.created_at + interval '5 minutes'
    group by a.user_id, a.kind, a.activity_id
    union all
    select a.user_id, 'daily', to_char(a.finished_at at time zone 'Asia/Tashkent', 'YYYY-MM-DD'), max(round(20.0 * a.score / a.max_score)), 0
    from public.activity_results a, week w
    where a.kind = 'daily' and a.finished_at >= w.since and a.finished_at < w.until and a.finished_at <= a.created_at + interval '5 minutes'
    group by 1, 3
  ),
  capped as (
    select b.*, row_number() over (partition by b.user_id, b.kind order by b.points desc, b.stars desc) as n from best b
  ),
  totals as (
    select c.user_id, sum(c.points)::bigint as points, sum(c.stars)::bigint as stars
    from capped c where c.n <= case c.kind when 'mission' then 30 else 20 end
    group by c.user_id having sum(c.points) > 0
  ),
  ranked as (
    select t.user_id, t.points, t.stars, rank() over (order by t.points desc, t.stars desc) as place,
           row_number() over (order by t.points desc, t.stars desc, t.user_id) as n,
           private.short_name(p.full_name) as name
    from totals t join public.profiles p on p.id = t.user_id
  )
  select r.place, r.name, r.points, r.stars, coalesce(r.user_id = (select auth.uid()), false)
  from ranked r
  where r.n <= greatest(1, least(coalesce(limit_count, 20), 100)) or r.user_id = (select auth.uid())
  order by r.n
$$;

revoke all on function public.get_weekly_leaderboard(integer) from public, anon, authenticated;
grant execute on function public.get_weekly_leaderboard(integer) to anon, authenticated;
