-- 강사도구 「공장」 (2026-12) — ① 템플릿(프린트 양식 · 옷장) ② 시드 문항(문제 공장) ③ 변주 가이드
-- 어떤 프린트든 변환하는 변환기 · 양식 학습 · 템플릿 생성이 쓰는 곳. 파일은 저장 공간 teacher-tool/<uid>/tt/factory/… 에.
-- 본인 것만(RLS). 여러 번 실행해도 안전.

-- 1) 템플릿 — 마음에 드는 프린트에서 뽑은 레이아웃(A · B안 중 고른 것) · 여러 부로 학습한 양식. 옷장에서 변환기에 걸지 정한다
create table if not exists public.tt_templates (
  id            bigint generated always as identity primary key,
  owner         uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name          text not null default '' check (char_length(name) <= 80),
  kind          text not null default 'made' check (kind in ('made', 'learned')),     -- made: 템플릿 생성 · learned: 양식 학습
  spec          jsonb not null default '{}'::jsonb,   -- 레이아웃 값(쪽 · 여백 · 단 · 머리 · 번호 · 글꼴 크기 · 간격 …) — 그림 · 글자 원문은 넣지 않음
  preview       text,                                 -- 저장 공간 factory/templates/<id>/preview.png
  source        jsonb not null default '{}'::jsonb,   -- {from: sample · learn, files: [파일 이름], variant: A · B}
  in_converter  boolean not null default false,       -- 변환기 양식에 띄울지(옷장에서 정함)
  deleted       boolean not null default false,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);
comment on table public.tt_templates is '강사도구 공장 템플릿 — 프린트 레이아웃 값(spec)과 미리보기, 변환기에 걸지(in_converter). 본인 것만.';
create index if not exists tt_templates_owner on public.tt_templates (owner, created_at desc);

-- 2) 시드 문항 — 프린트함 문항 · 그림 · PDF · 글 · 문서(docx · pptx · hwp · hwpx)에서 모은 것. 변주 · 내보내기에 쓴다
create table if not exists public.tt_seeds (
  id            bigint generated always as identity primary key,
  owner         uuid not null default auth.uid() references auth.users(id) on delete cascade,
  kind          text not null default 'text' check (kind in ('item', 'image', 'text', 'doc')),   -- item: 프린트함 문항 · image: 그림 · PDF에서 자른 것 · text: 적어 넣음 · doc: 문서에서 읽음
  title         text not null default '' check (char_length(title) <= 200),
  body          text not null default '' check (char_length(body) <= 20000),     -- 문제 글(수식 포함, 있으면)
  answer        text not null default '' check (char_length(answer) <= 4000),
  note          text not null default '' check (char_length(note) <= 4000),
  tags          text[] not null default '{}',
  source        jsonb not null default '{}'::jsonb,   -- {print: 코드, seq, file: 파일 이름, page}
  files         jsonb not null default '[]'::jsonb,   -- [{path, role: q · a · orig, name}] 저장 공간 factory/seeds/<id>/…
  deleted       boolean not null default false,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);
comment on table public.tt_seeds is '강사도구 공장 시드 문항 — 문제 글 · 정답 · 그림 파일 · 출처. 변주 · 압축 내보내기에 씀. 본인 것만.';
create index if not exists tt_seeds_owner on public.tt_seeds (owner, created_at desc);

-- 3) 변주 가이드 — 강사가 쓰고 보관하는 것(표준 가이드는 화면에 들어 있어 표에 넣지 않음)
create table if not exists public.tt_guides (
  id            bigint generated always as identity primary key,
  owner         uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name          text not null default '' check (char_length(name) <= 80),
  body          text not null default '' check (char_length(body) <= 50000),
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);
comment on table public.tt_guides is '강사도구 공장 변주 가이드 — 시드 묶음을 다른 AI에 맡길 때 같이 넣는 글. 본인 것만.';
create index if not exists tt_guides_owner on public.tt_guides (owner, updated_at desc);

do $$
declare t text;
begin
  foreach t in array array['tt_templates', 'tt_seeds', 'tt_guides'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists %I on public.%I', t || '_own', t);
    execute format('create policy %I on public.%I for all to authenticated using (owner = (select auth.uid()) and public.tt_allowed()) '
                   'with check (owner = (select auth.uid()) and public.tt_allowed())', t || '_own', t);
    execute format('revoke all on table public.%I from anon', t);
  end loop;
end $$;
