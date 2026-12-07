-- 강사도구 설문 응답 (2026-12-07) — 정답 없는 설문 프린트(등록 정보 survey: true, 예: 「어떤 질문이 더 좋을까?」 JAY-D9B · 7FQ-8M7)는
-- O/X 채점(tt_gradings · tt_marks — 결과가 O · X · U · P 로 막혀 있음) 대신, 학생이 고른 기호 · 쓴 글 · 까닭을 문항마다 한 줄로 남긴다.
-- 학생이 무엇을 골랐는지가 데이터(학생별 코퍼스) — 맞음 · 틀림을 매기지 않는다. 화면: 강사도구 #/tt/survey/<코드>[/<학생>]
-- 여러 번 실행해도 안전. 본인 것만(RLS owner + tt_allowed()). 프린트 · 학생을 지우면 함께 지워진다.

create table if not exists public.tt_responses (
  id          bigint generated always as identity primary key,
  owner       uuid not null default auth.uid() references auth.users(id) on delete cascade,
  print_id    bigint not null references public.tt_prints(id) on delete cascade,
  student_id  bigint not null references public.tt_students(id) on delete cascade,
  seq         integer not null check (seq >= 1),                                              -- 문항 차례(tt_print_items.seq)
  pick        text not null default '' check (char_length(pick) <= 20),                       -- 고른 기호 — 문제지 글자 그대로(가 · ① · 3)
  text        text not null default '' check (char_length(text) <= 2000),                     -- 직접 쓰는 문항에 쓴 글
  why         text not null default '' check (char_length(why) <= 1000),                      -- 까닭
  blank       boolean not null default false,                                                 -- 학생이 비워 둠(안 고름 · 안 씀)
  source      text not null default 'teacher' check (source in ('teacher', 'app')),           -- 강사가 종이를 보고 옮겨 적음 · 학생앱에서 냄
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  unique (print_id, student_id, seq)
);
comment on table public.tt_responses is '강사도구 설문 응답 — 설문 프린트(등록 정보 survey)의 문항마다 학생이 고른 기호 · 쓴 글 · 까닭. O/X 채점과 따로. 본인 것만.';
create index if not exists tt_responses_student on public.tt_responses (student_id);

do $$
begin
  execute 'alter table public.tt_responses enable row level security';
  execute 'drop policy if exists tt_responses_own on public.tt_responses';
  execute 'create policy tt_responses_own on public.tt_responses for all to authenticated using (owner = (select auth.uid()) and public.tt_allowed()) with check (owner = (select auth.uid()) and public.tt_allowed())';
  execute 'revoke all on table public.tt_responses from anon';
end $$;
