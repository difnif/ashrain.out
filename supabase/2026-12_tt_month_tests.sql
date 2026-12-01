-- 강사도구 월별 테스트 점수 (2026-12) — 「월말평가」라는 구분은 두지 않고, 달마다 대표 테스트 이름을 직접 적고 점수를 넣는다.
-- 최근 6개월 점수 · 석차 추이를 보고서에 싣는다. 석차는 숨길 수 있다(테스트 전체 · 학생 하나 · 보고서 하나).
-- 여러 번 실행해도 안전. 본인 것만(RLS owner + tt_allowed()).

-- 1) 테스트 — 달마다 하나 이상(학년 · 반마다 다를 수 있음)
create table if not exists public.tt_tests (
  id          bigint generated always as identity primary key,
  owner       uuid not null default auth.uid() references auth.users(id) on delete cascade,
  month       date not null check (extract(day from month) = 1),                          -- 그달 1일
  name        text not null check (char_length(name) between 1 and 80),                  -- 예: 11월 현행평가 · 2학기 중간 대비 모의고사
  max_score   numeric not null default 100 check (max_score > 0 and max_score <= 1000),   -- 만점
  day         date,                                                                        -- 본 날(모르면 비움)
  hide_rank   boolean not null default false,                                              -- 이 테스트 석차를 보고서에서 숨김
  note        text not null default '' check (char_length(note) <= 300),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
comment on table public.tt_tests is '강사도구 월별 테스트 — 달마다 대표 테스트 이름 · 만점. 점수는 tt_test_scores. 본인 것만.';
create index if not exists tt_tests_month on public.tt_tests (month desc);

-- 2) 점수 — 테스트 · 학생마다 하나. 석차는 비우면 그 테스트 안에서 자동(같은 점수는 같은 등수)
create table if not exists public.tt_test_scores (
  id          bigint generated always as identity primary key,
  owner       uuid not null default auth.uid() references auth.users(id) on delete cascade,
  test_id     bigint not null references public.tt_tests(id) on delete cascade,
  student_id  bigint not null references public.tt_students(id) on delete cascade,
  score       numeric check (score is null or (score >= 0 and score <= 1000)),
  absent      boolean not null default false,                                              -- 결시
  rank        integer check (rank is null or rank >= 1),                                   -- 직접 넣은 석차(비우면 자동)
  total       integer check (total is null or total >= 1),                                 -- 직접 넣은 응시 인원(비우면 자동)
  hide_rank   boolean not null default false,                                              -- 이 학생 석차를 보고서에서 숨김
  note        text not null default '' check (char_length(note) <= 300),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  unique (test_id, student_id)
);
comment on table public.tt_test_scores is '강사도구 월별 테스트 점수 — 점수 · 결시 · 석차(비우면 자동) · 석차 숨김. 본인 것만.';
create index if not exists tt_test_scores_student on public.tt_test_scores (student_id);

do $$
declare t text;
begin
  foreach t in array array['tt_tests', 'tt_test_scores'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists %I on public.%I', t || '_own', t);
    execute format('create policy %I on public.%I for all to authenticated using (owner = (select auth.uid()) and public.tt_allowed()) with check (owner = (select auth.uid()) and public.tt_allowed())', t || '_own', t);
    execute format('revoke all on table public.%I from anon', t);
  end loop;
end $$;
