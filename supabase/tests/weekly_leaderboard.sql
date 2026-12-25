-- Mashg‘ulot natijalari va haftalik reyting. Yordamchi funksiyalar (t.*) organizations_and_groups.sql da.
delete from public.mission_results; delete from public.quiz_results;
insert into auth.users (id, email, raw_user_meta_data)
select t.uid(n::text), 'w' || n || '@kompaniya.example', jsonb_build_object('full_name', 'Hafta' || n || ' Sharipov' || n) from unnest(array[31,32,33,34,35]) n;

-- Yozish: natija qatorlar soni (yoki xato matni). anon uchun alohida rol
create function t.run(role_in text, n text, stmt text) returns text language plpgsql as $$
declare c int;
begin
  perform set_config('request.jwt.claim.sub', case when role_in = 'anon' then '' else t.uid(n)::text end, true);
  execute format('set local role %I', role_in);
  execute stmt;
  get diagnostics c = row_count;
  reset role;
  return c::text;
exception when others then reset role; return sqlstate || ' ' || sqlerrm;
end $$;
-- Brauzer yuboradigan so‘rov bilan bir xil: ustunlar ro‘yxati va ON CONFLICT DO NOTHING
create function t.act(owner text, kind text, id text, score int, max_score int, stars int, at timestamptz) returns text language sql as $$
  select format('insert into public.activity_results (user_id, kind, activity_id, score, max_score, stars, finished_at) values (%L, %L, %L, %s, %s, %s, %L) on conflict (user_id, kind, activity_id, finished_at) do nothing', t.uid(owner), kind, id, score, max_score, stars, at)
$$;
create function t.weekly(n text, lim int default 100) returns jsonb language sql as $$
  select t.as_user(n, format('(select coalesce(jsonb_agg(to_jsonb(w)), ''[]''::jsonb) from public.get_weekly_leaderboard(%s) w)', lim))
$$;
create function t.mine(n text) returns int language sql as $$
  select coalesce((select (r->>'points')::int from jsonb_array_elements(t.weekly(n)) r where (r->>'is_me')::boolean), 0)
$$;

do $$
declare
  r jsonb; s text; c text; i int;
  since timestamptz := private.week_start(now());
begin
  -- Hafta chegarasi: Toshkentda dushanba 00:00 = yakshanba 19:00 UTC; serverning o‘z vaqt mintaqasi ta’sir qilmaydi
  foreach c in array array['UTC', 'America/New_York', 'Asia/Tashkent'] loop
    perform set_config('timezone', c, true);
    assert private.week_start('2026-12-20 18:59:59+00') = '2026-12-13 19:00:00+00', 'yakshanba 23:59 ' || c;
    assert private.week_start('2026-12-20 19:00:00+00') = '2026-12-20 19:00:00+00', 'dushanba 00:00 ' || c;
    assert private.week_start('2027-01-01 12:00:00+00') = '2026-12-27 19:00:00+00', 'yil almashishi ' || c;
  end loop;
  perform set_config('timezone', 'UTC', true);

  -- Huquqlar: o‘zi qo‘shadi va o‘qiydi, boshqa hech narsa
  assert t.run('authenticated', '31', t.act('31', 'soc', 's1', 50, 200, 1, now())) = '1', 'o‘ziga yozish';
  assert t.run('authenticated', '31', t.act('31', 'soc', 's1', 50, 200, 1, now())) = '0', 'takror yuborish';
  assert t.run('authenticated', '32', t.act('31', 'soc', 's1', 200, 200, 3, now() - interval '1 second')) like '42501%', 'birov nomidan yozdi';
  assert t.run('authenticated', '32', $q$insert into public.activity_results (kind, activity_id, score, max_score, stars, finished_at) values ('lab', 'own', 1, 10, 0, now())$q$) = '1', 'user_id sukut qiymati';
  assert t.as_user('31', '(select count(*) from public.activity_results)')::int = 1 and t.as_user('32', $q$(select count(*) from public.activity_results where kind = 'soc')$q$)::int = 0, 'begona qator ko‘rindi';
  assert t.run('authenticated', '31', 'update public.activity_results set score = 200') like '42501%', 'yangilash ochiq';
  assert t.run('authenticated', '31', 'delete from public.activity_results') like '42501%', 'o‘chirish ochiq';
  assert t.run('authenticated', '31', 'truncate public.activity_results') like '42501%', 'truncate ochiq';
  assert t.run('anon', '', 'select 1 from public.activity_results') like '42501%', 'anon o‘qidi';
  assert t.run('anon', '', t.act('31', 'soc', 'x', 1, 10, 0, now())) like '42501%', 'anon yozdi';
  assert t.run('authenticated', '31', 'select private.week_start(now())') like '42501%', 'ichki funksiya ochiq';

  -- `created_at` ni brauzer qo‘ya olmaydi (uch jadvalda ham), oddiy yuborish esa ishlaydi
  assert t.run('authenticated', '31', $q$insert into public.activity_results (kind, activity_id, score, max_score, stars, finished_at, created_at) values ('lab', 'f', 1, 1, 0, now(), now())$q$) like '42501%', 'activity created_at';
  assert t.run('authenticated', '31', $q$insert into public.mission_results (mission_id, outcome, score, max_score, stars, finished_at, created_at) values ('m', 'passed', 1, 1, 0, now(), now())$q$) like '42501%', 'mission created_at';
  assert t.run('authenticated', '31', $q$insert into public.quiz_results (quiz_id, score, correct, total, finished_at, created_at) values ('q', 1, 1, 1, now(), now())$q$) like '42501%', 'quiz created_at';
  assert t.run('authenticated', '31', format('insert into public.mission_results (user_id, mission_id, outcome, score, max_score, stars, clues_found, finished_at) values (%L, ''m1'', ''failed'', 0, 50, 0, 1, now()) on conflict (user_id, mission_id, finished_at) do nothing', t.uid('31'))) = '1', 'missiya yuborish buzildi';
  assert t.run('authenticated', '31', format('insert into public.quiz_results (user_id, quiz_id, score, correct, total, best_streak, duration_ms, answers, finished_at) values (%L, ''q'', 0, 0, 10, 0, 1, ''{}'', now()) on conflict (user_id, quiz_id, finished_at) do nothing', t.uid('31'))) = '1', 'sinov yuborish buzildi';

  -- Cheklovlar
  foreach s in array array[t.act('31', 'hack', 'x', 1, 10, 0, now()), t.act('31', 'soc', '', 1, 10, 0, now()), t.act('31', 'soc', repeat('a', 65), 1, 10, 0, now()), t.act('31', 'soc', 'x', 11, 10, 0, now()),
    t.act('31', 'soc', 'x', -1, 10, 0, now()), t.act('31', 'soc', 'x', 0, 0, 0, now()), t.act('31', 'soc', 'x', 1, 10001, 0, now()), t.act('31', 'soc', 'x', 1, 10, 4, now()), t.act('31', 'soc', 'x', 1, 10, 0, 'infinity')] loop
    assert t.run('authenticated', '31', s) like '23514%', 'cheklov ishlamadi: ' || s;
  end loop;

  -- Bir xil o‘lchov: 50/200 = 25 ball; missiya eng yaxshisi 40/50 = 80; sinovlardan bittasi, 7/10 = 70
  assert t.mine('31') = 25, 'me’yorlash ' || t.mine('31');
  insert into public.mission_results (user_id, mission_id, outcome, score, max_score, stars, finished_at) values (t.uid('31'), 'm1', 'passed', 40, 50, 2, since), (t.uid('31'), 'm1', 'passed', 30, 50, 3, since + interval '1 second');
  insert into public.quiz_results (user_id, quiz_id, score, correct, total, finished_at) values (t.uid('31'), 'a', 98, 7, 10, since), (t.uid('31'), 'b', 900, 3, 10, since);
  assert t.mine('31') = 25 + 80 + 70, 'yig‘indi ' || t.mine('31');
  assert (select (x->>'stars')::int from jsonb_array_elements(t.weekly('31')) x where (x->>'is_me')::boolean) = 4, 'yulduzlar';

  -- O‘tgan hafta, kelajak sana va keyingi hafta kirmaydi; kech sinxronlangan shu haftalik natija kiradi
  insert into public.activity_results (user_id, kind, activity_id, score, max_score, stars, finished_at, created_at) values
    (t.uid('31'), 'lab', 'eski', 10, 10, 3, since - interval '1 second', since),
    (t.uid('31'), 'lab', 'kelajak', 10, 10, 3, since + interval '3 days', since + interval '2 days'),
    (t.uid('31'), 'lab', 'keyingi', 10, 10, 3, since + interval '7 days', since + interval '7 days');
  assert t.mine('31') = 175, 'davrdan tashqari ' || t.mine('31');
  insert into public.activity_results (user_id, kind, activity_id, score, max_score, stars, finished_at, created_at) values
    (t.uid('31'), 'lab', 'chegara', 10, 10, 3, since, since), (t.uid('31'), 'lab', 'kech', 5, 10, 1, since + interval '1 hour', since + interval '6 days');
  assert t.mine('31') = 325, 'chegara va kech yuborilgan ' || t.mine('31');

  -- Kunlik mashq: Toshkent kuniga bitta, 20 ballgacha; boshqa id bilan ko‘paytirib bo‘lmaydi
  insert into public.activity_results (user_id, kind, activity_id, score, max_score, stars, finished_at, created_at)
    select t.uid('33'), 'daily', 'soxta-' || n, 10, 10, 3, since + make_interval(mins => n), since + interval '1 day' from generate_series(1, 300) n;
  assert t.mine('33') = 20, 'kunlik ' || t.mine('33');
  insert into public.activity_results (user_id, kind, activity_id, score, max_score, stars, finished_at, created_at)
    select t.uid('33'), 'daily', 'kun', 10, 10, 3, since + make_interval(days => n), since + interval '7 days' from generate_series(0, 6) n;
  assert t.mine('33') = 140, 'haftada 7 kun ' || t.mine('33');

  -- To‘qib chiqarilgan id’lar soni cheklangan
  insert into public.activity_results (user_id, kind, activity_id, score, max_score, stars, finished_at) select t.uid('34'), 'soc', 'x' || n, 1, 1, 3, since from generate_series(1, 500) n;
  insert into public.mission_results (user_id, mission_id, outcome, score, max_score, stars, finished_at) select t.uid('34'), 'x' || n, 'passed', 1, 1, 3, since from generate_series(1, 500) n;
  assert t.mine('34') = 5000, 'soxta id ' || t.mine('34');

  -- Tartib, durang, chegara va o‘z qatori. 32: 1/10 = 10 ball, 35 natijasiz
  r := t.weekly('32', 1);
  assert jsonb_array_length(r) = 2 and (r->0->>'points')::int = 5000 and not (r->0->>'is_me')::boolean and (r->1->>'is_me')::boolean and (r->1->>'rank')::int = 4, 'o‘z qatori ' || r::text;
  assert jsonb_array_length(t.weekly('35', 1)) = 1 and jsonb_array_length(t.weekly('35', -5)) = 1, 'chegara';
  assert t.as_user('35', '(select count(*) from public.get_weekly_leaderboard(null))')::int = 4, 'null chegara';
  insert into public.activity_results (user_id, kind, activity_id, score, max_score, stars, finished_at) values (t.uid('35'), 'lab', 'own', 1, 10, 0, since);
  r := t.weekly('35');
  assert (r->3->>'rank')::int = 4 and (r->4->>'rank')::int = 4, 'durang ' || r::text;

  -- Maxfiylik: faqat besh ustun, «Ism F.»; mehmon uchun ham shu
  assert (select array_agg(k order by k) from jsonb_object_keys(r->0) k) = array['display_name', 'is_me', 'points', 'rank', 'stars'], 'ustunlar ' || (r->0)::text;
  assert r::text !~ 'Sharipov|@|kompaniya|00000000-0000' and r::text like '%Hafta31 S.%', 'shaxsiy ma’lumot ' || r::text;
  perform set_config('request.jwt.claim.sub', '', true);
  set local role anon;
  assert (select count(*) = 5 and bool_and(is_me is false) from public.get_weekly_leaderboard()), 'mehmon ko‘rinishi';
  reset role;
  assert (select prosecdef and proconfig = array['search_path=""'] from pg_proc where proname = 'get_weekly_leaderboard'), 'security definer / search_path';

  -- Umumiy reyting qoidasi o‘zgarmagan: xom ball, mashg‘ulotlarsiz (31: 40 + 900)
  assert (select points from public.get_leaderboard(100) where display_name = 'Hafta31 S.') = 940, 'umumiy reyting o‘zgardi';
  assert not exists (select 1 from public.get_leaderboard(100) where display_name = 'Hafta33 S.'), 'mashg‘ulot umumiy reytingga kirdi';

  -- Hisob o‘chirilsa, natijalari ham o‘chadi
  delete from auth.users where id = t.uid('33');
  assert not exists (select 1 from public.activity_results where user_id = t.uid('33')), 'o‘chirilgan hisob natijasi';
  raise notice 'HAFTALIK REYTING: HAMMASI OTDI';
end $$;
