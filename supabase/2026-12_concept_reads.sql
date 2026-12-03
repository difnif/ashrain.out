-- ashrain.out — 개념 읽기 자취 concept_reads (2026-12)
-- 개념 화면에서 학생이 본 단락 · 마지막으로 머문 단락 · 끝까지 읽은 때를 개념마다 한 줄로 둔다.
-- 쓰임: ① 다른 기기에서도 「지난번엔 ○○까지 — 이어 읽기」 · 「✓ 읽음」 ② 학부모 보고서 · 강사도구에서 읽기 진척(서버 API, service role).
-- 화면은 이 표가 없어도 돈다 — 기기(localStorage)에 먼저 적고 나중에 올린다(src/lib/conceptRead.js · conceptReadSync.js).
-- 올리기는 concept_read_put 하나로 — 본 단락은 합집합, 끝까지 읽은 때는 처음 것을 지킨다(두 기기가 번갈아 써도 잃지 않게).
-- 본인 것만 넣고 · 고치고 · 읽는다. 관리자는 모두 읽는다. 여러 번 실행해도 안전.

create table if not exists public.concept_reads (
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  concept_id text not null check (char_length(concept_id) between 1 and 80),   -- concepts.id (m1-1-03 …)
  seen text[] not null default '{}' check (cardinality(seen) <= 300),          -- 본 단락 id(blocks[].id)
  n smallint check (n between 0 and 300),                                       -- 그때 본문 단락 수
  last_block text check (char_length(last_block) <= 80),                        -- 마지막으로 머문 단락(이어 읽기 자리)
  done_at timestamptz,                                                          -- 끝까지 읽은 때(처음 한 번)
  first_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (user_id, concept_id)
);
comment on table public.concept_reads is '개념 읽기 자취 — 본 단락 · 이어 읽기 자리 · 끝까지 읽은 때. 개념마다 한 줄';
create index if not exists concept_reads_user_updated_idx on public.concept_reads (user_id, updated_at desc);

alter table public.concept_reads enable row level security;
drop policy if exists concept_reads_select on public.concept_reads;
create policy concept_reads_select on public.concept_reads
  for select to authenticated using (user_id = (select auth.uid()) or public.is_admin());
drop policy if exists concept_reads_insert_own on public.concept_reads;
create policy concept_reads_insert_own on public.concept_reads
  for insert to authenticated with check (user_id = (select auth.uid()));
drop policy if exists concept_reads_update_own on public.concept_reads;
create policy concept_reads_update_own on public.concept_reads
  for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
revoke all on table public.concept_reads from anon;

-- 올리기 — 없으면 넣고, 있으면 본 단락을 합치고 · 이어 읽기 자리를 새것으로 · 끝까지 읽은 때는 처음 것을 둔다
create or replace function public.concept_read_put(p_concept_id text, p_seen text[], p_n int default null, p_last text default null, p_done boolean default false)
returns void
language sql
security invoker
set search_path = ''
as $$
  insert into public.concept_reads as r (user_id, concept_id, seen, n, last_block, done_at)
  values ((select auth.uid()), p_concept_id, coalesce(p_seen, '{}'), p_n, p_last, case when p_done then now() end)
  on conflict (user_id, concept_id) do update set
    seen = (select coalesce(array_agg(distinct x), '{}') from unnest(r.seen || excluded.seen) as u(x)),
    n = coalesce(excluded.n, r.n),
    last_block = coalesce(excluded.last_block, r.last_block),
    done_at = coalesce(r.done_at, excluded.done_at),
    updated_at = now();
$$;
revoke all on function public.concept_read_put(text, text[], int, text, boolean) from public, anon;
grant execute on function public.concept_read_put(text, text[], int, text, boolean) to authenticated;
