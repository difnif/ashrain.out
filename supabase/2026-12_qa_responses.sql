-- ashrain.out — 정반합(질문으로 배우기) (2026-12) · 응답 기록 qa_responses
-- 인지 · 이해 문항의 답, 응용에서 고른 질문과 그 이유, 풀이에서 직접 쓴 질문(원문 그대로)을 한 줄씩 쌓는다.
-- 쓰임: ① 문항 정답률 · 질문별 선택률 ② 고른 이유 → 다음 질문을 만들 때의 재료 ③ 「해당 없음」 새 질문 → 질문 은행 보강.
-- 콘텐츠(단원 · 질문)는 레포의 팩 파일(src/shared/qa/<과목>/packs)에 있고 DB에는 없다 —
--   unit_id · picked 는 팩의 id(단원 id, 질문 id j1 · b2 · h1 …)를 그대로 적는다.
-- 본인 것만 넣고 읽는다. 관리자는 모두 읽는다. 고치기 · 지우기는 없다(쌓기 전용).
-- 이 표가 없어도 화면은 돌아간다 — 기록은 기기에 모아 두었다가 표가 생기면 올린다(src/shared/qa/store.js). 여러 번 실행해도 안전.

create table if not exists public.qa_responses (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  client_id uuid not null unique,               -- 기기가 붙인 id — 같은 줄을 다시 올려도 한 번만 들어간다
  client_ts timestamptz,                        -- 기기에서 답한 때
  subject text not null,                        -- sci (다음: his · soc)
  app text,                                     -- seirocco …
  unit_id text not null,
  stage text not null check (stage in ('cog', 'comp', 'apply', 'solve')),
  item text,                                    -- 인지 · 이해: 문항 번호(1부터) / 응용 · 풀이: 겨냥한 유형(정 · 반 · 합)
  picked text,                                  -- 인지 · 이해: 고른 보기(팩에 적힌 순서, 0부터) / 응용 · 풀이: 고른 질문 id
  correct boolean,                              -- 풀이에서 「해당 없음」이면 null
  body text check (char_length(body) <= 1000),  -- 응용: 고른 이유 / 풀이: 직접 쓴 질문 원문
  shown jsonb,                                  -- 응용: 보여 준 질문 id들 / 풀이: [[질문 id, 가까운 정도], …]
  none boolean not null default false,          -- 풀이: 「해당 없음」 — 은행에 없는 새 질문
  self_type text,                               -- 「해당 없음」일 때 스스로 고른 유형
  created_at timestamptz not null default now()
);
comment on table public.qa_responses is '정반합(질문으로 배우기) 응답 기록 — 고른 질문 · 이유 · 직접 쓴 질문. 쌓기 전용';
create index if not exists qa_responses_unit_idx on public.qa_responses (subject, unit_id, stage);
create index if not exists qa_responses_user_idx on public.qa_responses (user_id, created_at desc);

alter table public.qa_responses enable row level security;
drop policy if exists qa_responses_insert_own on public.qa_responses;
create policy qa_responses_insert_own on public.qa_responses
  for insert to authenticated with check (user_id = (select auth.uid()));
drop policy if exists qa_responses_select on public.qa_responses;
create policy qa_responses_select on public.qa_responses
  for select to authenticated using (user_id = (select auth.uid()) or public.is_admin());
revoke all on table public.qa_responses from anon;
