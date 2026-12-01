-- ashrain.out — 시록고 강사도구 (2026-12) · 「몇 월 데이터」 — 채점 데이터(프린트 채점의 차마다)를 어느 달 학습으로 넣을지
-- 한 프린트여도 1차 풀이는 11월, 2차 고친 것은 12월일 수 있어 차마다 정한다. 채점한 날과는 따로 선생님이 정한다
-- (채점이 밀려도 그달 데이터가 잘리지 않게). 보고서는 이 달로 채점 기록을 고르고, 안 정한 것은 채점한 날로 본다.
-- 정하는 곳: 채점 완료 때마다 · 결과 화면 · 「채점 데이터 정리」(최신순 · 검색 · 여럿 골라 한 번에). 바꾼 것은 업무 기록(되돌리기).
-- 본인 것만(RLS). 여러 번 실행해도 안전.
create table if not exists public.tt_round_months (
  id          bigint generated always as identity primary key,
  owner       uuid not null default auth.uid() references auth.users(id) on delete cascade,
  grading_id  bigint not null references public.tt_gradings(id) on delete cascade,
  round       integer not null check (round between 1 and 50),
  month       text not null check (month ~ '^\d{4}-(0[1-9]|1[0-2])$'),         -- 예: 2026-11
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  unique (grading_id, round)
);
comment on table public.tt_round_months is '강사도구 채점 데이터의 달 — 채점(grading_id)의 차(round)마다 몇 월 학습으로 넣을지(month, YYYY-MM). 채점한 날과 따로 선생님이 정함. 보고서가 채점 기록을 고를 때 씀. 본인 것만.';
create index if not exists tt_round_months_month on public.tt_round_months (month);

alter table public.tt_round_months enable row level security;
drop policy if exists tt_round_months_own on public.tt_round_months;
create policy tt_round_months_own on public.tt_round_months for all to authenticated
  using (owner = (select auth.uid()) and public.tt_allowed())
  with check (owner = (select auth.uid()) and public.tt_allowed()
              and exists (select 1 from public.tt_gradings g where g.id = grading_id));     -- 본인 채점에만(남의 채점 번호로는 못 넣음)
revoke all on table public.tt_round_months from anon;
