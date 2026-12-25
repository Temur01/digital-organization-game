-- Ruxsat va maxfiylik sinovlari. Har `assert` — hujjatdagi qabul mezonlaridan biri.
create schema t;
grant usage on schema t to anon, authenticated;
create table t.vars (k text primary key, v text);
grant select, insert, update on t.vars to authenticated;
create function t.get(k_in text) returns text language sql as $$ select v from t.vars where k = k_in $$;
create function t.put(k_in text, v_in text) returns void language sql as $$ insert into t.vars values (k_in, v_in) on conflict (k) do update set v = excluded.v $$;
-- Foydalanuvchi nomidan (RLS va huquqlar bilan) chaqirish
create function t.uid(n text) returns uuid language sql immutable as $$ select ('00000000-0000-0000-0000-' || lpad(n, 12, '0'))::uuid $$;
create function t.as_user(n text, stmt text) returns jsonb language plpgsql as $$
declare r jsonb;
begin
  perform set_config('request.jwt.claim.sub', t.uid(n)::text, true);
  set local role authenticated;
  execute 'select to_jsonb(x) from (select ' || stmt || ') y(x)' into r;
  reset role;
  return r;
exception when others then reset role; return jsonb_build_object('exception', sqlerrm);
end $$;

-- 1 = administrator, 2..9 xodimlar, 20 = begona
insert into auth.users (id, email, raw_user_meta_data)
select t.uid(n::text), 'u' || n || '@kompaniya.example', jsonb_build_object('full_name', 'Xodim' || n || ' Familiya' || n) from unnest(array[1,2,3,4,5,6,7,8,9,20]) n;
select private.setup_organization('Kompaniya', 'U1@kompaniya.example');

do $$
declare r jsonb; code text; gcode text; gid text; mid text; i int;
begin
  -- Jadvallarga to‘g‘ridan-to‘g‘ri kirish va ichki funksiyalar yopiq
  foreach code in array array['organizations', 'organization_memberships', 'groups', 'group_memberships', 'group_name_reports', 'rate_events'] loop
    r := t.as_user('1', format('(select count(*) from public.%I)', code));
    assert r->>'exception' like 'permission denied%', code || ': ' || r::text;
  end loop;
  assert t.as_user('1', $q$private.setup_organization('X', 'u2@kompaniya.example')$q$) ? 'exception', 'setup ochiq';
  assert not has_function_privilege('anon', 'public.org_state()', 'execute'), 'anon org_state';
  assert not has_function_privilege('anon', 'public.group_leaderboard(uuid)', 'execute'), 'anon leaderboard';

  -- Qo‘shilish: nom yetarli emas, kod kerak, avval tasdiq
  r := t.as_user('2', 'public.org_state()');
  assert (r->>'exists')::boolean and r->'membership' = 'null'::jsonb, 'begona holat ' || r::text;
  assert r::text not like '%Kompaniya%', 'nom a’zo bo‘lmaganga ko‘rindi';
  assert t.as_user('2', $q$public.org_join('Kompaniya', true)$q$)->>'error' = 'bad_code', 'nom bilan qo‘shildi';
  assert t.as_user('2', 'public.org_invite()')->>'error' = 'forbidden', 'oddiy foydalanuvchi kod yaratdi';
  code := t.as_user('1', 'public.org_invite()')->>'code';
  assert code ~ '^[A-HJ-NP-Z2-9]{10}$', 'kod shakli ' || coalesce(code, 'null');
  assert not exists (select 1 from public.organizations where encode(invite_hash, 'escape') like '%' || code || '%'), 'kod ochiq saqlangan';
  r := t.as_user('2', format('public.org_join(%L)', lower(left(code, 5) || '-' || right(code, 5))));
  assert r->>'name' = 'Kompaniya' and not (r->>'joined')::boolean, 'ko‘rib chiqish ' || r::text;
  assert t.as_user('2', 'public.org_state()')->'membership' = 'null'::jsonb, 'tasdiqsiz qo‘shildi';
  for i in 2..9 loop assert (t.as_user(i::text, format('public.org_join(%L, true)', code))->>'joined')::boolean, 'qo‘shilish ' || i; end loop;
  assert t.as_user('2', format('public.org_join(%L, true)', code))->>'error' = 'already_member', 'ikki marta';
  assert (t.as_user('2', 'public.org_state()')->'membership')->'admin' = 'null'::jsonb, 'xodimga admin ma’lumoti';

  -- Kod taxmin qilish cheklangan; bekor qilingan va muddati o‘tgan kod ishlamaydi
  for i in 1..12 loop r := t.as_user('20', $q$public.org_join('AAAAAAAAAA')$q$); end loop;
  assert r->>'error' = 'bad_code', 'erta cheklandi';
  assert t.as_user('20', format('public.org_join(%L, true)', code))->>'error' = 'rate_limited', 'cheklov ishlamadi';
  delete from public.rate_events;
  update public.organizations set invite_expires_at = now() - interval '1 second';
  assert t.as_user('20', format('public.org_join(%L, true)', code))->>'error' = 'bad_code', 'eskirgan kod';
  perform t.as_user('1', 'public.org_invite(true)');
  assert t.as_user('20', format('public.org_join(%L, true)', code))->>'error' = 'bad_code', 'bekor kod';

  -- Natijalar: 2..9 xodimlar
  for i in 2..9 loop
    insert into public.mission_results (user_id, mission_id, outcome, score, max_score, stars, finished_at) values (t.uid(i::text), 'm1-phishing', 'passed', 50 + i, 100, 2, now());
    insert into public.quiz_results (user_id, quiz_id, score, correct, total, finished_at, answers) values (t.uid(i::text), 'q', 100, 7, 10, now(), '{"secret":"x"}');
  end loop;
  insert into public.mission_results (user_id, mission_id, outcome, score, max_score, stars, finished_at) values (t.uid('2'), 'm2-suspicious-file', 'passed', 90, 100, 3, now());

  -- Hisobot: sukut bo‘yicha o‘chiq, rozilik kerak, kichik guruh yashiriladi
  assert t.as_user('1', 'public.org_report(30)')->>'error' = 'reporting_off', 'hisobot ochiq';
  assert t.as_user('2', 'public.org_set_analytics(true)')->>'error' = 'reporting_off', 'rozilik erta';
  assert t.as_user('2', $q$public.org_update('X1', null, true, 5)$q$)->>'error' = 'forbidden', 'xodim sozladi';
  assert t.as_user('1', $q$public.org_update('Kompaniya', 'KMP', true, 4)$q$)->>'error' = 'invalid', 'chegara 5 dan past';
  assert (t.as_user('1', $q$public.org_update('Kompaniya', 'KMP', true, 5)$q$)->>'ok')::boolean, 'yoqish';
  assert (t.as_user('1', 'public.org_report(30)')->>'suppressed')::boolean, 'roziliksiz hisobot';
  for i in 2..5 loop perform t.as_user(i::text, 'public.org_set_analytics(true)'); end loop;
  r := t.as_user('1', 'public.org_report(30)');
  assert (r->>'suppressed')::boolean and not r ? 'mission' and not r ? 'participants_at_least', '4 kishi ko‘rindi ' || r::text;
  perform t.as_user('6', 'public.org_set_analytics(true)');
  r := t.as_user('1', 'public.org_report(30)');
  assert not (r->>'suppressed')::boolean and (r->>'participants_at_least')::int = 5, 'hisobot ' || r::text;
  assert jsonb_array_length(r->'by_mission') = 1 and r->'by_mission'->0->>'mission_id' = 'm1-phishing', 'kichik kesim yashirilmadi ' || r::text;
  assert ((r->'mission'->>'score')::int % 5) = 0, 'yaxlitlanmagan';
  assert r::text !~* 'xodim|kompaniya.example|secret|user_id|00000000-0000', 'hisobotda shaxsiy ma’lumot ' || r::text;
  assert t.as_user('2', 'public.org_report(30)')->>'error' = 'forbidden', 'xodim hisobotni ko‘rdi';
  assert t.as_user('1', 'public.org_report(1)')->>'error' = 'invalid', 'erkin davr';
  perform t.as_user('6', 'public.org_set_analytics(false)');
  assert (t.as_user('1', 'public.org_report(30)')->>'suppressed')::boolean, 'rad etgan xodim qoldi';
  perform t.as_user('1', $q$public.org_update('Kompaniya', 'KMP', false, 5)$q$);
  assert not exists (select 1 from public.organization_memberships where analytics_opt_in), 'o‘chirilganda rozilik qoldi';

  -- Guruh yaratish va qo‘shilish (avvalgi natijalar guruhdan oldin olingan)
  update public.mission_results set finished_at = finished_at - interval '1 minute';
  update public.quiz_results set finished_at = finished_at - interval '1 minute';
  assert t.as_user('20', $q$public.group_create('Begona', 7)$q$)->>'error' = 'org_required', 'begona guruh yaratdi';
  assert t.as_user('2', $q$public.group_create('A', 7)$q$)->>'error' = 'invalid', 'qisqa nom';
  assert t.as_user('2', $q$public.group_create('Qalqonlar', 8)$q$)->>'error' = 'invalid', 'erkin muddat';
  r := t.as_user('2', $q$public.group_create('  Qalqonlar ', 7)$q$);
  gid := r->>'id'; gcode := r->>'code';
  assert t.as_user('20', format('public.group_join(%L, true)', gcode))->>'error' = 'org_required', 'begona qo‘shildi';
  assert not (t.as_user('3', format('public.group_join(%L)', gcode))->>'joined')::boolean, 'guruh tasdiqsiz';
  assert t.as_user('3', format('public.group_leaderboard(%L)', gid))->>'error' = 'not_member', 'a’zo bo‘lmagan ko‘rdi';
  r := t.as_user('2', format('public.group_leaderboard(%L)', gid));
  assert (r->>'eligible')::int = 0, 'boshlanishdan oldingi natija ' || r::text;

  -- Musobaqa davri: ichidagi eng yaxshi natija, tashqaridagisi kirmaydi
  update public.groups set starts_at = now() - interval '2 days' where id = gid::uuid;
  delete from public.mission_results; delete from public.quiz_results;
  insert into public.mission_results (user_id, mission_id, outcome, score, max_score, stars, finished_at) values
    (t.uid('2'), 'm1-phishing', 'failed', 20, 100, 0, now() - interval '3 hours'), (t.uid('2'), 'm1-phishing', 'passed', 60, 100, 2, now() - interval '2 hours'),
    (t.uid('2'), 'm2-suspicious-file', 'passed', 90, 100, 3, now() - interval '5 days'), (t.uid('2'), 'm3-mfa-incident', 'passed', 90, 100, 3, now() + interval '1 day');
  insert into public.quiz_results (user_id, quiz_id, score, correct, total, finished_at) values (t.uid('2'), 'a', 40, 4, 10, now()), (t.uid('2'), 'b', 30, 3, 10, now());
  r := t.as_user('2', format('public.group_leaderboard(%L)', gid));
  assert (r->'me'->>'points')::int = 100, 'ball 60+40 bo‘lishi kerak ' || r::text;
  assert not (r->'rows'->0) ? 'rank', 'bitta natija bilan reyting ' || r::text;
  assert (t.as_user('3', format('public.group_join(%L, true)', gcode))->>'joined')::boolean, 'guruhga qo‘shilish';
  perform t.as_user('4', format('public.group_join(%L, true)', gcode));
  insert into public.quiz_results (user_id, quiz_id, score, correct, total, finished_at) values (t.uid('3'), 'a', 100, 9, 10, now());
  r := t.as_user('3', format('public.group_leaderboard(%L)', gid));
  assert (r->>'eligible')::int = 2 and (r->'me'->>'rank')::int = 1 and (r->'rows'->0->>'tied')::boolean and (r->'rows'->1->>'rank')::int = 1, 'durang ' || r::text;
  assert jsonb_array_length(r->'rows') = 3 and not (r->'rows'->2) ? 'rank' and not (r->'rows'->2->>'tied')::boolean, 'natijasiz a’zo ' || r::text;
  assert r::text !~ 'Familiya|@|user_id|answers|00000000-0000' and r::text like '%Xodim3 F.%', 'guruhda shaxsiy ma’lumot ' || r::text;
  assert not (r->'rows'->0) ? 'member', 'oddiy a’zoga boshqaruv id';

  -- Boshqaruv huquqlari
  foreach code in array array['public.group_rename(%L, ''Yangi nom'')', 'public.group_invite(%L)', 'public.group_end(%L)'] loop
    assert t.as_user('3', format(code, gid))->>'error' = 'forbidden', code;
  end loop;
  mid := t.as_user('2', format('public.group_leaderboard(%L)', gid))->'rows'->2->>'member';
  assert t.as_user('3', format('public.group_remove_member(%L, %L)', gid, mid))->>'error' = 'forbidden', 'a’zo chiqardi';
  assert (t.as_user('2', format('public.group_remove_member(%L, %L)', gid, mid))->>'ok')::boolean, 'chiqarish';
  assert t.as_user('4', format('public.group_join(%L, true)', gcode))->>'error' = 'removed', 'chiqarilgan qaytdi';
  assert t.as_user('4', format('public.group_leaderboard(%L)', gid))->>'error' = 'not_member', 'chiqarilgan ko‘rdi';
  code := t.as_user('2', format('public.group_invite(%L)', gid))->>'code';
  assert t.as_user('5', format('public.group_join(%L, true)', gcode))->>'error' = 'bad_code', 'eski kod';

  -- Nom ustidan shikoyat
  perform t.as_user('3', format('public.group_report_name(%L)', gid));
  assert jsonb_array_length(t.as_user('1', 'public.org_state()')->'membership'->'admin'->'reported_groups') = 1, 'shikoyat';
  assert t.as_user('3', format('public.org_reset_group_name(%L)', gid))->>'error' = 'forbidden', 'a’zo nomni tashladi';
  assert (t.as_user('1', format('public.org_reset_group_name(%L)', gid))->>'ok')::boolean, 'nom tashlash';

  -- Chiqish: boshqaruv o‘tadi; tashkilotdan chiqqan guruhdan ham chiqadi; oxirgi admin chiqolmaydi
  assert (t.as_user('2', 'public.org_leave()')->>'ok')::boolean, 'tashkilotdan chiqish';
  assert jsonb_array_length(t.as_user('2', 'public.groups_list()')->'groups') = 0, 'guruhda qoldi';
  assert t.as_user('3', format('public.group_leaderboard(%L)', gid))->>'role' = 'owner', 'boshqaruv o‘tmadi';
  assert t.as_user('1', 'public.org_leave()')->>'error' = 'last_admin', 'oxirgi admin chiqdi';
  assert (t.as_user('3', format('public.group_end(%L)', gid))->>'ok')::boolean, 'yakunlash';
  assert t.as_user('5', format('public.group_join(%L, true)', code))->>'error' = 'bad_code', 'tugagan musobaqa';
  assert t.as_user('3', format('public.group_invite(%L)', gid))->>'error' = 'ended', 'tugaganga kod';

  -- Hisob o‘chirilganda guruh egasiz qolmaydi
  r := t.as_user('5', $q$public.group_create('Ikkinchi', 30)$q$);
  perform t.as_user('6', format('public.group_join(%L, true)', r->>'code'));
  delete from auth.users where id = t.uid('5');
  assert t.as_user('6', format('public.group_leaderboard(%L)', r->>'id'))->>'role' = 'owner', 'o‘chirilgan ega';
  -- Kuniga 5 ta guruh
  for i in 1..5 loop r := t.as_user('7', $q$public.group_create('Spam', 7)$q$); end loop;
  assert (r->>'ok')::boolean, '5-guruh';
  assert t.as_user('7', $q$public.group_create('Spam', 7)$q$)->>'error' = 'rate_limited', 'guruh cheklovi';
  raise notice 'HAMMASI OTDI';
end $$;
