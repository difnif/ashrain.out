-- ashrain.out — 선생님께 채점 요청 (2026-12-09)
-- 학생이 학생앱에서 푼 프린트를 쪽마다 찍어 보내면 → 서버가 답을 읽어 정답과 맞대고 → 강사도구 채점 기록(tt_gradings · tt_sessions · tt_marks)에
-- 바로 매기고 → 스캔본(tt_scans)으로 붙이고 → 결과를 학생에게 돌려준다. 애매한 문항(글씨 · 단위 · 서술형)은 매기지 않고 「선생님 확인」으로 남긴다.
--   ① 강사도구 학생 ↔ 학생앱 계정 잇기: tt_students.app_user — 선생님이 학생 화면에서 학생의 고유번호(마이페이지)를 넣어 잇는다(tt_link_app_user).
--   ② 채점 요청 한 건 = tt_grade_requests 한 줄(선생님 것 · 보낸 학생은 자기 것을 읽기만).
--   ③ tt_req_apply — 서버(서비스 키)만 부른다. 선생님 계정으로(요청의 owner) 기존 강사도구 함수(tt_open_grading · tt_mark · tt_close_grading)를 그대로 써서 적는다.
-- 사진은 비공개 저장 공간 teacher-tool/<선생님 uid>/tt/<코드>/req/<요청 id>/pNN.jpg (서버가 올림).
-- SQL Editor 에서 그대로 실행 — 여러 번 실행해도 안전. 앞의 강사도구 SQL(2026-11_teacher_tool.sql 과 그 뒤 tt_* 파일들)이 먼저 들어가 있어야 한다.

-- ── ① 학생앱 계정 잇기 ─────────────────────────────────────────────────────
alter table public.tt_students add column if not exists app_user uuid references auth.users(id) on delete set null;
comment on column public.tt_students.app_user is '이 강사도구 학생과 이어진 학생앱 계정 — 선생님이 고유번호로 잇는다. 채점 요청 · 앱에서 낸 응답을 이 학생 몫으로 받는다.';
create unique index if not exists tt_students_app_user_uq on public.tt_students (owner, app_user) where app_user is not null;
create index if not exists tt_students_app_user on public.tt_students (app_user) where app_user is not null;

-- 스캔본 차수 칸(2026-11_tt_scans_round.sql 과 같음 — 없을 때만)
alter table public.tt_scans add column if not exists round smallint check (round between 1 and 9);

-- 잇기 · 끊기. p_member_code 가 비면 끊는다. → { ok, linked, name, nickname }
create or replace function public.tt_link_app_user(p_student bigint, p_member_code text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare st public.tt_students; v_uid uuid; v_name text; v_nick text;
  v_code text := upper(regexp_replace(coalesce(p_member_code, ''), '[^0-9A-Za-z]', '', 'g'));
begin
  if not public.tt_allowed() then raise exception '강사만 쓸 수 있어요' using errcode = '42501'; end if;
  select * into st from public.tt_students where id = p_student and owner = auth.uid();
  if not found then raise exception '그런 학생이 없어요' using errcode = 'P0001'; end if;
  if v_code = '' then
    update public.tt_students set app_user = null, updated_at = now() where id = st.id;
    perform public.tt_log('app_unlink', st.id, null, jsonb_build_object('was', st.app_user));
    return jsonb_build_object('ok', true, 'linked', false);
  end if;
  select p.id, p.name, p.nickname into v_uid, v_name, v_nick from public.profiles p where upper(p.member_code) = v_code limit 1;
  if v_uid is null then raise exception '그 고유번호의 학생앱 계정이 없어요 — 마이페이지의 고유번호를 다시 확인해 주세요' using errcode = 'P0001'; end if;
  if exists (select 1 from public.tt_students where owner = auth.uid() and app_user = v_uid and id <> st.id) then
    raise exception '그 계정은 이미 다른 학생에 이어져 있어요' using errcode = 'P0001';
  end if;
  update public.tt_students set app_user = v_uid, updated_at = now() where id = st.id;
  perform public.tt_log('app_link', st.id, null, jsonb_build_object('app_user', v_uid));
  return jsonb_build_object('ok', true, 'linked', true, 'name', coalesce(v_name, ''), 'nickname', coalesce(v_nick, ''));
end $$;
revoke all on function public.tt_link_app_user(bigint, text) from public, anon;
grant execute on function public.tt_link_app_user(bigint, text) to authenticated;

-- 이은 계정의 이름 · 닉네임(학생 화면에 보이려고 — 내 학생에 이은 계정만)
create or replace function public.tt_app_user_names(p_ids uuid[])
returns table (id uuid, name text, nickname text) language sql stable security definer set search_path = public as $$
  select p.id, p.name, p.nickname from public.profiles p
   where p.id = any(p_ids) and public.tt_allowed()
     and exists (select 1 from public.tt_students s where s.owner = auth.uid() and s.app_user = p.id)
$$;
revoke all on function public.tt_app_user_names(uuid[]) from public, anon;
grant execute on function public.tt_app_user_names(uuid[]) to authenticated;

-- ── ② 채점 요청 ───────────────────────────────────────────────────────────
create table if not exists public.tt_grade_requests (
  id          bigint generated always as identity primary key,
  owner       uuid not null references auth.users(id) on delete cascade,              -- 선생님
  student_id  bigint not null references public.tt_students(id) on delete cascade,
  print_id    bigint not null references public.tt_prints(id) on delete cascade,
  app_user    uuid not null references auth.users(id) on delete cascade,              -- 보낸 학생앱 계정
  code        text not null,
  status      text not null default 'open' check (status in ('open', 'done', 'failed', 'canceled')),
  plan        jsonb not null default '{}'::jsonb,         -- 이번에 매길 문항 · 찍을 쪽 {kind solve|retry, round, seqs[], pages[]}
  pages       jsonb not null default '[]'::jsonb,         -- 보낸 쪽 [{page, path, at, code, other, reads[{seq, answer, blank, sure, alt}]}]
  results     jsonb not null default '[]'::jsonb,         -- 문항마다 [{seq, label, read, result O|X|U|?, why}]
  grading_id  bigint references public.tt_gradings(id) on delete set null,
  round       integer,
  n_items     integer not null default 0,
  n_ok        integer not null default 0,
  n_check     integer not null default 0,
  error       text not null default '',
  seen_at     timestamptz,                                -- 선생님이 확인함
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  done_at     timestamptz
);
comment on table public.tt_grade_requests is '선생님께 채점 요청 — 학생이 찍어 보낸 프린트를 서버가 읽어 강사도구에 매긴 기록. 선생님 것(owner) · 보낸 학생은 읽기만.';
create index if not exists tt_grade_requests_owner on public.tt_grade_requests (owner, created_at desc);
create index if not exists tt_grade_requests_app on public.tt_grade_requests (app_user, created_at desc);

alter table public.tt_grade_requests enable row level security;
drop policy if exists tt_grade_requests_own on public.tt_grade_requests;
create policy tt_grade_requests_own on public.tt_grade_requests for all to authenticated
  using (owner = (select auth.uid()) and public.tt_allowed()) with check (owner = (select auth.uid()) and public.tt_allowed());
drop policy if exists tt_grade_requests_sender on public.tt_grade_requests;
create policy tt_grade_requests_sender on public.tt_grade_requests for select to authenticated using (app_user = (select auth.uid()));
revoke all on table public.tt_grade_requests from anon;

-- ── ③ 강사도구에 적기 (서버 전용) ─────────────────────────────────────────
-- 이번 요청을 어느 차로 여는지: 채점 기록이 없으면 1차 · 열린 회차가 있으면 그 회차에 이어서 · 다 끝났고 틀린 · 안 푼 문항이 있으면 다음 차(다시 풀기)
--   · 덜 매겨 멈춘 채점이면 같은 차의 다음 회차. p_peek = true 면 적지 않고 그 계획만 돌려준다(학생 화면 「이번에 매길 문항」).
-- p_marks [{seq, result O|X|U, answer}] — 이번 회차에 선생님이 이미 매긴 문항은 건드리지 않는다. 다 매겨지면 채점 완료로 닫는다.
create or replace function public.tt_req_apply(p_request bigint, p_marks jsonb, p_peek boolean default false)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  r public.tt_grade_requests; g public.tt_gradings; s public.tt_sessions; v_purpose text; v_kind text := 'solve'; v_round integer := 1;
  v_targets integer[]; v_gid bigint; v_status text := 'open'; m jsonb; v_seq integer; n_marked integer := 0; n_kept integer := 0; v_left integer;
  pg jsonb; k integer := 0;
begin
  select * into r from public.tt_grade_requests where id = p_request for update;
  if not found then raise exception '그런 채점 요청이 없어요' using errcode = 'P0001'; end if;
  if not p_peek and r.grading_id is not null then
    return jsonb_build_object('grading', r.grading_id, 'round', r.round, 'already', true);
  end if;
  -- 선생님 계정으로(강사도구 함수 · 기본값 owner = auth.uid() 가 선생님이 되게) — 이 트랜잭션 안에서만
  perform set_config('request.jwt.claims', jsonb_build_object('sub', r.owner, 'role', 'authenticated')::text, true);
  perform set_config('request.jwt.claim.sub', r.owner::text, true);

  select * into g from public.tt_gradings where print_id = r.print_id and student_id = r.student_id order by attempt desc limit 1;
  if g.id is null then
    v_purpose := null; v_kind := 'solve'; v_round := 1;
  else
    select * into s from public.tt_sessions where grading_id = g.id order by no desc limit 1;
    if s.id is not null and s.ended_at is null then
      v_purpose := null; v_kind := coalesce(s.kind, 'solve'); v_round := coalesce(s.round, 1); v_targets := s.targets;
    elsif g.status = 'done' then
      select array_agg(c.seq order by c.seq) into v_targets from public.tt_current(g.id) c
       where c.result in ('X', 'U', 'P') and c.seq in (select i.seq from public.tt_print_items i where i.print_id = r.print_id);
      if v_targets is null then raise exception '이미 다 맞혀서 채점이 끝난 프린트예요' using errcode = 'P0001'; end if;
      v_purpose := 'retry'; v_kind := 'retry';
      select coalesce(max(round), 1) + 1 into v_round from public.tt_sessions where grading_id = g.id;
    else
      v_purpose := null; v_kind := coalesce(s.kind, 'solve'); v_round := coalesce(s.round, 1); v_targets := s.targets;
    end if;
  end if;
  if p_peek then
    return jsonb_build_object('kind', v_kind, 'round', v_round, 'targets', to_jsonb(v_targets),
      'done', (select coalesce(jsonb_agg(m2.seq), '[]'::jsonb) from public.tt_marks m2 join public.tt_sessions x2 on x2.grading_id = m2.grading_id and x2.no = m2.session_no
                where g.id is not null and m2.grading_id = g.id and x2.round = v_round));
  end if;

  v_gid := public.tt_open_grading(r.print_id, r.student_id, v_purpose);
  select * into s from public.tt_sessions where grading_id = v_gid order by no desc limit 1;
  for m in select * from jsonb_array_elements(coalesce(p_marks, '[]'::jsonb)) loop
    v_seq := (m->>'seq')::integer;
    if coalesce(m->>'result', '') not in ('O', 'X', 'U') then continue; end if;
    if s.kind = 'retry' and not (v_seq = any(coalesce(s.targets, array[]::integer[]))) then continue; end if;
    if not exists (select 1 from public.tt_print_items i where i.print_id = r.print_id and i.seq = v_seq) then continue; end if;
    if exists (select 1 from public.tt_marks x join public.tt_sessions y on y.grading_id = x.grading_id and y.no = x.session_no
                where x.grading_id = v_gid and x.seq = v_seq and y.round = s.round) then
      n_kept := n_kept + 1; continue;                      -- 선생님이 이 차에 이미 매긴 문항
    end if;
    perform public.tt_mark(v_gid, v_seq, m->>'result', left(coalesce(m->>'answer', ''), 200));
    n_marked := n_marked + 1;
  end loop;
  -- 이번 차에 아직 안 매긴 문항
  if s.kind = 'retry' then
    select count(*) into v_left from unnest(coalesce(s.targets, '{}'::integer[])) t
     where not exists (select 1 from public.tt_marks x join public.tt_sessions y on y.grading_id = x.grading_id and y.no = x.session_no
                        where x.grading_id = v_gid and x.seq = t and y.round = s.round);
  else
    select count(*) into v_left from public.tt_print_items i
     where i.print_id = r.print_id and not exists (select 1 from public.tt_marks x where x.grading_id = v_gid and x.seq = i.seq);
  end if;
  if v_left = 0 then v_status := public.tt_close_grading(v_gid, 'done', false); end if;
  -- 찍어 보낸 쪽 = 스캔본(그 차에 스캔)
  for pg in select * from jsonb_array_elements(coalesce(r.pages, '[]'::jsonb)) loop
    if coalesce(pg->>'path', '') = '' then continue; end if;
    k := k + 1;
    insert into public.tt_scans(grading_id, path, name, size, mime, pages, round)
      values (v_gid, pg->>'path', format('앱 채점 요청 %s · %s쪽.jpg', r.id, pg->>'page'), coalesce((pg->>'size')::bigint, 0), 'image/jpeg', 1, least(s.round, 9));
  end loop;
  update public.tt_grade_requests set grading_id = v_gid, round = s.round, updated_at = now() where id = r.id;
  perform public.tt_log('app_grade_request', r.student_id, r.print_id,
    jsonb_build_object('request', r.id, 'grading', v_gid, 'round', s.round, 'marked', n_marked, 'kept', n_kept, 'left', v_left, 'scans', k, 'status', v_status));
  return jsonb_build_object('grading', v_gid, 'round', s.round, 'kind', s.kind, 'marked', n_marked, 'kept', n_kept, 'left', v_left, 'status', v_status);
end $$;
revoke all on function public.tt_req_apply(bigint, jsonb, boolean) from public, anon, authenticated;
grant execute on function public.tt_req_apply(bigint, jsonb, boolean) to service_role;
