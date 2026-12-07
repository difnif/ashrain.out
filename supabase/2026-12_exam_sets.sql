-- ashrain.out — 시험 세트(코드) 보관 (2026-12-07, 시험 보기 전용방)
-- 학생이 학생앱에서 시험(단원 테스트 등)을 시작하면, 또는 강사가 강사도구 「시험 만들기」에서 만들면
-- 문항 목록을 코드 6글자(프린트 코드와 같은 글자: 0·O·1·I·L 뺌)로 묶어 둔다.
--   · 강사도구에서 그 코드를 넣으면 채점용 프린트로 등록된다(tt_prints · options.app_set).
--   · 학생앱 「코드로 시험 보기」에 그 코드를 넣으면 같은 문항 · 같은 차례로 시험을 본다(강사 출제).
-- 코드는 서버가 만든다(exam_set_create) — 다른 세트 · 어느 강사의 프린트 코드와도 겹치지 않게.
-- 여러 번 실행해도 안전.

create table if not exists public.exam_sets (
  code        text primary key check (code ~ '^[2-9A-HJKMNP-Z]{6}$'),
  owner       uuid not null default auth.uid() references auth.users(id) on delete cascade,
  source      text not null check (source in ('student', 'teacher')),
  title       text not null default '',
  test_type   text not null default 'unit',
  scope       jsonb not null default '{}'::jsonb,     -- {kind, id, title, unitId, conceptIds[]} (학생) · {concepts[], units[]} (강사)
  item_ids    uuid[] not null,                        -- 출제 차례 그대로
  settings    jsonb not null default '{}'::jsonb,     -- {minutes, diffMode, diffPlan, qtypes, figure, target ...}
  created_at  timestamptz not null default now()
);
comment on table public.exam_sets is '시험 세트 — 학생앱 응시 · 강사도구 시험 만들기가 만든 문항 묶음. 코드로 강사도구 등록 · 학생앱 응시.';
create index if not exists exam_sets_owner on public.exam_sets (owner, created_at desc);

alter table public.exam_sets enable row level security;
drop policy if exists exam_sets_read on public.exam_sets;
create policy exam_sets_read on public.exam_sets for select to authenticated
  using (owner = (select auth.uid()) or public.tt_allowed());
drop policy if exists exam_sets_del on public.exam_sets;
create policy exam_sets_del on public.exam_sets for delete to authenticated
  using (owner = (select auth.uid()));
-- 넣기는 함수로만(코드 발급) — insert 정책 없음

-- 코드 발급 + 넣기. source 'teacher' 는 강사(tt_allowed)만. 문항은 live 인 것만 남긴다(차례 유지).
create or replace function public.exam_set_create(p_source text, p_title text, p_test_type text, p_scope jsonb,
  p_item_ids uuid[], p_settings jsonb default '{}'::jsonb)
returns text language plpgsql security definer set search_path to 'public' as $f$
declare
  alpha constant text := '23456789ABCDEFGHJKMNPQRSTUVWXYZ';
  c text; ids uuid[]; i int;
begin
  if auth.uid() is null then raise exception 'login required'; end if;
  if p_source not in ('student', 'teacher') then raise exception 'bad source'; end if;
  if p_source = 'teacher' and not public.tt_allowed() then raise exception 'teacher only'; end if;
  select array_agg(x.id order by x.ord) into ids
  from unnest(coalesce(p_item_ids, '{}')) with ordinality as x(id, ord)
  where exists (select 1 from public.test_items t where t.id = x.id and t.status = 'live');
  if ids is null or cardinality(ids) = 0 then raise exception 'no items'; end if;
  if cardinality(ids) > 120 then raise exception 'too many items'; end if;
  for tries in 1..60 loop
    c := '';
    for i in 1..6 loop c := c || substr(alpha, 1 + floor(random() * 31)::int, 1); end loop;
    if not exists (select 1 from public.exam_sets s where s.code = c)
       and not exists (select 1 from public.tt_prints p where p.code = c) then
      insert into public.exam_sets (code, owner, source, title, test_type, scope, item_ids, settings)
      values (c, auth.uid(), p_source, left(coalesce(p_title, ''), 120), coalesce(nullif(p_test_type, ''), 'unit'),
              coalesce(p_scope, '{}'::jsonb), ids, coalesce(p_settings, '{}'::jsonb));
      return c;
    end if;
  end loop;
  raise exception 'code exhausted';
end $f$;

-- 코드로 세트 + 문항(차례대로) 읽기 — 로그인한 누구나(코드를 아는 사람). 문항은 열림(채굴) 여부와 무관하게 이 세트 것만.
create or replace function public.exam_set_get(p_code text)
returns jsonb language sql stable security definer set search_path to 'public' as $f$
  select case when auth.uid() is null then null else (
    select jsonb_build_object(
      'code', s.code, 'source', s.source, 'title', s.title, 'test_type', s.test_type, 'scope', s.scope,
      'settings', s.settings, 'created_at', s.created_at, 'mine', s.owner = auth.uid(),
      'items', coalesce((
        select jsonb_agg(to_jsonb(t) - 'gen_meta' order by x.ord)
        from unnest(s.item_ids) with ordinality as x(id, ord) join public.test_items t on t.id = x.id
        where t.status = 'live'), '[]'::jsonb))
    from public.exam_sets s where s.code = upper(replace(coalesce(p_code, ''), '-', ''))) end;
$f$;

revoke all on function public.exam_set_create(text, text, text, jsonb, uuid[], jsonb) from public, anon;
revoke all on function public.exam_set_get(text) from public, anon;
grant execute on function public.exam_set_create(text, text, text, jsonb, uuid[], jsonb) to authenticated;
grant execute on function public.exam_set_get(text) to authenticated;
