-- 강사도구 학부모 보고서 (2026-12) — ① 외부 보고서(매쓰플랫 보고서 PDF를 읽어 둔 것) ② 보고서(무엇을 골라 어떻게 만들었는지)
-- 보고서는 PDF로 저장하지 않고, 고른 것(원천 · 스캔본 · 발췌 10개 · 코멘트 · 연구자료)을 적어 두었다가 열 때마다 다시 짠다.
-- 본인 것만(RLS). 여러 번 실행해도 안전.

-- 1) 외부 보고서 — 학생 · 기간마다. 매쓰플랫 월별 막대는 채점한 날로 잘리므로 쓰지 않고 「기간 합계」만 쓴다.
create table if not exists public.tt_ext_reports (
  id            bigint generated always as identity primary key,
  owner         uuid not null default auth.uid() references auth.users(id) on delete cascade,
  student_id    bigint not null references public.tt_students(id) on delete cascade,
  source        text not null default 'mathflat' check (source in ('mathflat', 'other')),
  period_start  date not null,
  period_end    date not null check (period_end >= period_start),
  template      text not null default '' check (template in ('', 'old', 'new')),      -- 매쓰플랫 구양식 · 신양식(2025-12~, 평균 난이도 있음)
  path          text,                                                                 -- 저장 공간 <uid>/tt/reports/ext/… (원본 PDF)
  name          text not null default '' check (char_length(name) <= 200),
  totals        jsonb not null default '{}'::jsonb,   -- {n_items, n_correct, n_wrong, accuracy, difficulty}
  types         jsonb not null default '[]'::jsonb,   -- [{name, n, wrong, difficulty?}] 기간 전체 유형별 풀이 수 · 오답 수
  comment       text not null default '' check (char_length(comment) <= 6000),        -- 보고서에 적혀 있던 코멘트(참고)
  raw_text      text not null default '' check (char_length(raw_text) <= 200000),     -- 읽어 낸 글자 전부(읽기 규칙을 고칠 때 다시 씀)
  deleted       boolean not null default false,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);
comment on table public.tt_ext_reports is '강사도구 외부 보고서 — 학생 · 기간마다 매쓰플랫 보고서 PDF에서 읽은 기간 합계(totals)와 유형별 풀이 · 오답(types), 원문 글자(raw_text). 본인 것만.';
create index if not exists tt_ext_reports_student on public.tt_ext_reports (student_id, period_end desc);

-- 2) 보고서 — 학생 · 기간마다 고른 것
create table if not exists public.tt_reports (
  id            bigint generated always as identity primary key,
  owner         uuid not null default auth.uid() references auth.users(id) on delete cascade,
  student_id    bigint not null references public.tt_students(id) on delete cascade,
  title         text not null default '' check (char_length(title) <= 120),           -- 예: 11월분
  code          text not null default '' check (char_length(code) <= 12),             -- 자가진단 용지 오른쪽 위 코드(돌려받을 때 찾기)
  period_start  date not null,
  period_end    date not null check (period_end >= period_start),
  picks         jsonb not null default '{}'::jsonb,   -- {ext:[id], rounds:[「채점id:차」], books:[「교재id:날:차」]}
  scans         jsonb not null default '{}'::jsonb,   -- {off:[스캔id], cands:[…15], chosen:[후보 key …10], edits:{key:{box, cap}}}
  comment       text not null default '' check (char_length(comment) <= 6000),
  research      jsonb not null default '[]'::jsonb,   -- 첨부하기로 한 연구자료 id
  options       jsonb not null default '{}'::jsonb,   -- {selfcheck: 자가진단 용지 넣기}
  status        text not null default 'draft' check (status in ('draft', 'done')),
  done_at       timestamptz,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);
comment on table public.tt_reports is '강사도구 학부모 보고서 — 학생 · 기간마다 고른 원천(picks) · 스캔본과 발췌(scans) · 강사 코멘트 · 첨부 연구자료 · 상태(draft · done). 문서는 열 때마다 다시 짠다. 본인 것만.';
create index if not exists tt_reports_student on public.tt_reports (student_id, period_end desc);

do $$
declare t text;
begin
  foreach t in array array['tt_ext_reports', 'tt_reports'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists %I on public.%I', t || '_own', t);
    execute format('create policy %I on public.%I for all to authenticated using (owner = (select auth.uid()) and public.tt_allowed()) '
                   'with check (owner = (select auth.uid()) and public.tt_allowed())', t || '_own', t);
    execute format('revoke all on table public.%I from anon', t);
  end loop;
end $$;
