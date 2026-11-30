-- ashrain.out — 문항 채굴(⛏) 2026-11-30 (v2: 열린 문항 목록 방식)
-- 취지(Park, 2026-09-11 · 11-30): 수십만 문항을 다 보여 주지 않고, 개념마다 기본 250문항만 열어 둔 채
--   학생이 그 개념 문항을 90 % 이상 맞힐 때마다 모두를 위해 10문항씩 더 캐낸다(내 숙달이 모두의 광맥을 연다).
--   전체 분모는 공개하지 않는다 — 「함께 캐낸 문항」 카운터만.
-- 안전선: 기본 개방분은 늘 열려 있어 학습이 채굴에 묶이지 않는다. 결제는 곡괭이가 아니다(채굴은 풀이로만).
--
-- v2 로 바꾼 이유(2026-11-30 사고): v1 은 test_items.buried 열을 11만 행에 한꺼번에 바꾸다가 1 GB 표를 통째로 다시 써
--   디스크가 차서 DB 가 1 ~ 2분 읽기 전용이 됐다(데이터 손실 없음, 자동 복구). v2 는 큰 표를 건드리지 않고
--   작은 목록 표 mine_open(열린 문항 id)만 쓴다. 모든 무거운 작업은 학기 단위(mine_rank_unit · mine_open_unit)로 나눠 돈다.
--
-- 구조
--   mine_ranks  (concept_id, rank, item_id)  개념마다 캐내는 차례 — 틀(template)을 돌아가며 섞어 한 틀이 몰리지 않게
--   mine_veins  (concept_id, total, base, opened)  opened = 지금까지 연 차례(다음에 캘 rank)
--   mine_open   (item_id)  열린 문항 — 어느 개념에서든 rank < opened 이면 여기에 있다
--   mine_events 채굴 기록 — 한 세트 · 한 개념에 한 번, 한 사람 · 한 개념 · 하루 3번까지
-- 학생 읽기(RLS): live 이고 (열린 문항이거나 내가 푼 문항). 관리자는 전부.
-- 새 문항을 올린 뒤(push-items · 초등 적재)에는 mine_rank_unit → mine_open_unit 을 그 학기에 다시 돌린다(몇 번 돌려도 같다).

drop policy if exists ti_read on public.test_items;                -- v1 규칙(buried 참조)을 먼저 원래대로
create policy ti_read on public.test_items for select to authenticated using (status = 'live');
alter table public.test_items drop column if exists buried;      -- v1 흔적 정리(쓰기 없이 지워짐)
drop index if exists public.ti_open_concepts;

create table if not exists public.mine_ranks (
  concept_id text not null,
  rank int not null,
  item_id uuid not null references public.test_items(id) on delete cascade,
  primary key (concept_id, rank)
);
create unique index if not exists mine_ranks_ci on public.mine_ranks (concept_id, item_id);
create index if not exists mine_ranks_item on public.mine_ranks (item_id);

create table if not exists public.mine_veins (
  concept_id text primary key,
  total int not null default 0,
  base int not null default 0,
  opened int not null default 0,
  updated_at timestamptz not null default now()
);

create table if not exists public.mine_open (
  item_id uuid primary key references public.test_items(id) on delete cascade,
  opened_at timestamptz not null default now()
);

create table if not exists public.mine_events (
  id bigserial primary key,
  user_id uuid not null,
  set_id text not null,
  concept_id text not null,
  n int not null,
  ok int not null,
  opened int not null,
  day date not null default ((now() at time zone 'Asia/Seoul')::date),
  created_at timestamptz not null default now(),
  unique (user_id, set_id, concept_id)
);
create index if not exists mine_events_day on public.mine_events (day);
create index if not exists mine_events_created on public.mine_events (created_at desc);

alter table public.mine_ranks enable row level security;
alter table public.mine_veins enable row level security;
alter table public.mine_open enable row level security;
alter table public.mine_events enable row level security;
drop policy if exists mr_admin on public.mine_ranks;
create policy mr_admin on public.mine_ranks for all to authenticated using (is_admin()) with check (is_admin());
drop policy if exists mv_read on public.mine_veins;   -- 전체 분모(total)는 학생에게 보이지 않게 — 숫자는 mine_stats 로
drop policy if exists mv_admin on public.mine_veins;
create policy mv_admin on public.mine_veins for all to authenticated using (is_admin()) with check (is_admin());
drop policy if exists mo_admin on public.mine_open;
create policy mo_admin on public.mine_open for all to authenticated using (is_admin()) with check (is_admin());
drop policy if exists mo_read on public.mine_open;   -- 열린 문항 id 목록 — 학생 읽기 규칙이 참조한다(id 만 있어 드러날 것이 없다)
create policy mo_read on public.mine_open for select to authenticated using (true);
drop policy if exists me_own on public.mine_events;
create policy me_own on public.mine_events for select to authenticated using (user_id = auth.uid() or is_admin());

-- 학기(unit) 하나의 개념들에 차례를 매긴다 — 차례에 없는 live 문항만 끝에 붙인다
create or replace function public.mine_rank_unit(p_unit text)
returns int language plpgsql security definer set search_path to 'public' as $f$
declare cs text[]; added int;
begin
  if not is_admin() and current_user not in ('postgres', 'service_role', 'supabase_admin') then raise exception 'admin only'; end if;
  select array_agg(id) into cs from public.concepts where unit_id = p_unit;
  if cs is null then return 0; end if;
  with cand as (
    select cid, t.id, coalesce(t.template_id, t.math_key, t.id::text) tpl
    from public.test_items t, unnest(t.concept_ids) cid
    where t.status = 'live' and t.concept_ids && cs and cid = any (cs)
      and not exists (select 1 from public.mine_ranks r where r.concept_id = cid and r.item_id = t.id)
  ), k as (
    select cid, id, row_number() over (partition by cid, tpl order by md5(id::text)) rt, md5(tpl || cid) th from cand
  ), o as (
    select cid, id, row_number() over (partition by cid order by rt, th) - 1 rn from k
  )
  insert into public.mine_ranks (concept_id, rank, item_id)
  select o.cid, coalesce((select max(rank) from public.mine_ranks m where m.concept_id = o.cid), -1) + 1 + o.rn, o.id from o;
  get diagnostics added = row_count;
  return added;
end $f$;

-- 학기 하나의 광맥 표를 맞추고 열린 목록을 채운다 — 새 개념은 base 만큼, 기존 개념은 opened 를 지킨다
create or replace function public.mine_open_unit(p_unit text, p_base int default 250)
returns int language plpgsql security definer set search_path to 'public' as $f$
declare cs text[]; added int;
begin
  if not is_admin() and current_user not in ('postgres', 'service_role', 'supabase_admin') then raise exception 'admin only'; end if;
  select array_agg(id) into cs from public.concepts where unit_id = p_unit;
  if cs is null then return 0; end if;
  insert into public.mine_veins (concept_id, total, base, opened)
  select concept_id, count(*), least(p_base, count(*)), least(p_base, count(*))
  from public.mine_ranks where concept_id = any (cs) group by concept_id
  on conflict (concept_id) do update set total = excluded.total,
    opened = greatest(public.mine_veins.opened, least(public.mine_veins.base, excluded.total)), updated_at = now();
  insert into public.mine_open (item_id)
  select distinct r.item_id from public.mine_ranks r join public.mine_veins v using (concept_id)
  where r.concept_id = any (cs) and r.rank < v.opened
  on conflict do nothing;
  get diagnostics added = row_count;
  return added;
end $f$;
revoke all on function public.mine_rank_unit(text) from public, anon;
revoke all on function public.mine_open_unit(text, int) from public, anon;
grant execute on function public.mine_rank_unit(text) to authenticated;
grant execute on function public.mine_open_unit(text, int) to authenticated;

create or replace function public.mine_dig(p_set_id text)
returns jsonb language plpgsql security definer set search_path to 'public' as $f$
declare
  uid uuid := auth.uid();
  step constant int := 10;        -- 한 번 캘 때 여는 문항 수
  per_day constant int := 3;      -- 한 사람 · 한 개념 · 하루 채굴 횟수
  today date := (now() at time zone 'Asia/Seoul')::date;
  g record; v record; ids uuid[]; mx int; out jsonb := '[]'::jsonb; nowc int;
begin
  if uid is null or coalesce(p_set_id, '') = '' then return jsonb_build_object('dug', out); end if;
  for g in
    with a as (
      select distinct on (x.item_id) x.item_id, x.correct
      from public.attempts x
      where x.user_id = uid and x.set_id = p_set_id and coalesce(x.retry_n, 0) = 0
      order by x.item_id, x.ts
    )
    select cid, count(*)::int n, count(*) filter (where a.correct)::int ok
    from a join public.test_items t on t.id = a.item_id, unnest(t.concept_ids) cid
    group by cid
    having count(*) >= 5 and count(*) filter (where a.correct) >= ceil(0.9 * count(*))
  loop
    if exists (select 1 from public.mine_events e where e.user_id = uid and e.set_id = p_set_id and e.concept_id = g.cid) then continue; end if;
    select count(*) into nowc from public.mine_events e where e.user_id = uid and e.concept_id = g.cid and e.day = today;
    if nowc >= per_day then continue; end if;
    select * into v from public.mine_veins where concept_id = g.cid for update;
    if not found then continue; end if;
    select array_agg(item_id order by rank), max(rank) into ids, mx from (
      select r.item_id, r.rank from public.mine_ranks r join public.test_items t on t.id = r.item_id
      where r.concept_id = g.cid and r.rank >= v.opened and t.status = 'live'
        and not exists (select 1 from public.mine_open o where o.item_id = r.item_id)
      order by r.rank limit step
    ) z;
    if ids is null then
      insert into public.mine_events (user_id, set_id, concept_id, n, ok, opened) values (uid, p_set_id, g.cid, g.n, g.ok, 0);
      out := out || jsonb_build_object('concept_id', g.cid, 'n', g.n, 'ok', g.ok, 'opened', 0, 'done', true);
      continue;
    end if;
    insert into public.mine_open (item_id) select unnest(ids) on conflict do nothing;
    update public.mine_veins set opened = mx + 1, updated_at = now() where concept_id = g.cid;
    insert into public.mine_events (user_id, set_id, concept_id, n, ok, opened) values (uid, p_set_id, g.cid, g.n, g.ok, cardinality(ids));
    out := out || jsonb_build_object('concept_id', g.cid, 'n', g.n, 'ok', g.ok, 'opened', cardinality(ids),
      'done', not exists (select 1 from public.mine_ranks r join public.test_items t on t.id = r.item_id
                          where r.concept_id = g.cid and r.rank > mx and t.status = 'live'
                            and not exists (select 1 from public.mine_open o where o.item_id = r.item_id)));
  end loop;
  return jsonb_build_object('dug', out, 'total', (select coalesce(sum(opened), 0) from public.mine_events));
end $f$;
revoke all on function public.mine_dig(text) from public, anon;
grant execute on function public.mine_dig(text) to authenticated;

create or replace function public.mine_stats()
returns jsonb language sql stable security definer set search_path to 'public' as $f$
  select jsonb_build_object(
    'dug',     (select coalesce(sum(opened), 0) from public.mine_events),
    'open',    (select count(*) from public.mine_open o join public.test_items t on t.id = o.item_id where t.status = 'live'),
    'today',   (select count(distinct user_id) from public.mine_events where day = (now() at time zone 'Asia/Seoul')::date),
    'mine',    (select coalesce(sum(opened), 0) from public.mine_events where user_id = auth.uid()),
    'recent',  coalesce((select jsonb_agg(x) from (
                 select e.concept_id, c.title, e.opened, e.created_at
                 from public.mine_events e left join public.concepts c on c.id = e.concept_id
                 where e.opened > 0 order by e.created_at desc limit 5) x), '[]'::jsonb),
    'veins',   (select jsonb_build_object('n', count(*), 'done', count(*) filter (where opened >= total)) from public.mine_veins)
  );
$f$;
revoke all on function public.mine_stats() from public, anon;
grant execute on function public.mine_stats() to authenticated;
drop function if exists public.mine_sync(int);

-- ── 2단계(차례 · 열린 목록을 모든 학기에 채운 뒤에만 — 2026-11_mining_switch 로 적용): 학생 읽기 규칙 · 집계 ──
drop policy if exists ti_read on public.test_items;
create policy ti_read on public.test_items for select to authenticated using (
  status = 'live' and (
    exists (select 1 from public.mine_open o where o.item_id = test_items.id)
    or id in (select a.item_id from public.attempts a where a.user_id = auth.uid())
  )
);

-- 학기별 문항 수 · 개념별 문항 수 — 열린 문항만 센다
create or replace function public.live_counts(p_qtypes text[] default null, p_with_rubric boolean default false,
  p_with_figure boolean default false, p_difficulty integer default null)
returns jsonb language sql stable security definer set search_path to 'public' as $f$
  with rows as (
    select t.unit_id, t.concept_ids
    from public.test_items t join public.mine_open o on o.item_id = t.id
    where t.status = 'live'
      and (p_qtypes is null or t.qtype = any (p_qtypes))
      and (not p_with_rubric or (t.solution -> 'rubric') is not null)
      and (not p_with_figure or t.figure is not null)
      and (p_difficulty is null or t.difficulty = p_difficulty)
  ),
  u as (select unit_id, count(*) as n from rows where unit_id is not null group by unit_id),
  c as (select cid, count(*) as n from rows, unnest(coalesce(concept_ids, '{}'::text[])) as cid group by cid)
  select jsonb_build_object(
    'unit',    coalesce((select jsonb_object_agg(unit_id, n) from u), '{}'::jsonb),
    'concept', coalesce((select jsonb_object_agg(cid, n) from c), '{}'::jsonb)
  );
$f$;

-- 개념별 난이도(1 ~ 5)별 열린 문항 수 — 출제 화면이 「하 ~ 상」 비율로 뽑을 때 미리 본다
create or replace function public.open_diff_counts(p_concepts text[], p_qtypes text[] default null)
returns jsonb language sql stable security definer set search_path to 'public' as $f$
  select coalesce(jsonb_object_agg(cid, d), '{}'::jsonb) from (
    select cid, jsonb_object_agg(difficulty, n) d from (
      select cid, t.difficulty, count(*) n
      from public.test_items t join public.mine_open o on o.item_id = t.id, unnest(t.concept_ids) cid
      where t.status = 'live' and t.concept_ids && p_concepts and cid = any (p_concepts)
        and (p_qtypes is null or t.qtype = any (p_qtypes))
      group by cid, t.difficulty
    ) x group by cid
  ) y;
$f$;

