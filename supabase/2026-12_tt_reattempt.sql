-- 강사도구 — 재응시 (2026-12). 한 프린트를 여러 번 다시 풀 때: 2차 응시 · 3차 응시 … 응시마다 채점 기록 하나(1차 채점부터 다시).
-- 「학생 + 프린트당 채점 하나」 → 「학생 + 프린트 + 응시 번호당 하나」. 있던 기록은 모두 1차 응시. 여러 번 돌려도 안전.
-- ※ tt_open_grading 은 이 파일이 마지막 판(응시를 고름) — 2026-11_teacher_tool.sql · 2026-11_tt_round_follow.sql 을 이 파일 뒤에 다시 돌리지 말 것.

alter table public.tt_gradings add column if not exists attempt integer not null default 1;

do $$
begin
  if exists (select 1 from pg_constraint where conname = 'tt_gradings_print_id_student_id_key' and conrelid = 'public.tt_gradings'::regclass) then
    alter table public.tt_gradings drop constraint tt_gradings_print_id_student_id_key;
  end if;
  if not exists (select 1 from pg_constraint where conname = 'tt_gradings_print_student_attempt_key' and conrelid = 'public.tt_gradings'::regclass) then
    alter table public.tt_gradings add constraint tt_gradings_print_student_attempt_key unique (print_id, student_id, attempt);
  end if;
  if not exists (select 1 from pg_constraint where conname = 'tt_gradings_attempt_check' and conrelid = 'public.tt_gradings'::regclass) then
    alter table public.tt_gradings add constraint tt_gradings_attempt_check check (attempt >= 1);
  end if;
end $$;
comment on column public.tt_gradings.attempt is '응시 번호 — 같은 프린트를 다시 풀면 2 · 3 … (응시마다 1차 채점부터 따로)';

-- 채점 열기: p_purpose
--   null       마지막 응시를 연다(없으면 1차 응시를 만든다) · 'retry' 다음 차(다시 풀기)
--   'reattempt' 다음 응시를 새로 만든다(1차 채점부터). 마지막 응시를 다 매기지 못했어도 그대로 둔다(채점 완료로 만들지 않음)
--   'a<n>'      n차 응시를 연다(앞 응시 고치기) · 'a<n>:retry' 그 응시의 다음 차
create or replace function public.tt_open_grading(p_print bigint, p_student bigint, p_purpose text default null)
returns bigint language plpgsql security invoker set search_path = public as $$
declare g public.tt_gradings; s public.tt_sessions; v_targets integer[]; v_round integer; v_att integer; v_purpose text := p_purpose; v_max integer; v_prev text;
begin
  if p_purpose ~ '^a[0-9]+' then
    v_att := substring(p_purpose from '^a([0-9]+)')::integer;
    v_purpose := nullif(regexp_replace(p_purpose, '^a[0-9]+:?', ''), '');
  end if;
  select coalesce(max(attempt), 0) into v_max from public.tt_gradings where print_id = p_print and student_id = p_student;
  if v_purpose = 'reattempt' then
    if v_max = 0 then raise exception '아직 1차 응시 채점이 없어요' using errcode = 'P0001'; end if;
    select * into g from public.tt_gradings where print_id = p_print and student_id = p_student and attempt = v_max;
    v_prev := g.status;
    -- 앞 응시를 다 매기지 못했어도(프린트를 잃어버렸거나 안 가져온 날) 그대로 두고 다음 응시를 연다 — 앞 응시는 채점 완료로 만들지 않는다.
    -- 열린 회차가 있으면 「채점을 덜 함」으로 닫는다(이번에 연 회차에 매긴 것이 없으면 연 전 상태로 · 아무 기록 없는 응시면 그 응시를 없앤다)
    if exists (select 1 from public.tt_sessions where grading_id = g.id and ended_at is null) then
      v_prev := public.tt_close_grading(g.id, 'ungraded', true);
      select coalesce(max(attempt), 0) into v_max from public.tt_gradings where print_id = p_print and student_id = p_student;
      select * into g from public.tt_gradings where print_id = p_print and student_id = p_student and attempt = v_max;
    end if;
    insert into public.tt_gradings(print_id, student_id, attempt, mode) values (p_print, p_student, v_max + 1, coalesce(g.mode, 'ox')) returning * into g;
    insert into public.tt_targets(print_id, student_id) values (p_print, p_student) on conflict do nothing;
    insert into public.tt_sessions(grading_id, no, round, kind) values (g.id, 1, 1, 'solve');
    perform public.tt_log('reattempt_start', p_student, p_print, jsonb_build_object('grading', g.id, 'attempt', g.attempt, 'prev_status', v_prev));
    return g.id;
  end if;
  if v_att is not null then
    select * into g from public.tt_gradings where print_id = p_print and student_id = p_student and attempt = v_att;
    if not found then raise exception '%차 응시 채점 기록이 없어요', v_att using errcode = 'P0001'; end if;
  elsif v_max > 0 then
    select * into g from public.tt_gradings where print_id = p_print and student_id = p_student and attempt = v_max;
  else
    insert into public.tt_gradings(print_id, student_id) values (p_print, p_student) returning * into g;
    insert into public.tt_targets(print_id, student_id) values (p_print, p_student) on conflict do nothing;
    insert into public.tt_sessions(grading_id, no, round, kind) values (g.id, 1, 1, 'solve');
    perform public.tt_log('grading_start', p_student, p_print, jsonb_build_object('grading', g.id));
    return g.id;
  end if;
  select * into s from public.tt_sessions where grading_id = g.id order by no desc limit 1;
  if v_purpose = 'retry' then
    select array_agg(c.seq order by c.seq) into v_targets
      from public.tt_current(g.id) c where c.result in ('X', 'U')
       and c.seq in (select i.seq from public.tt_print_items i where i.print_id = p_print);
    if v_targets is null then
      raise exception '다시 매길 문항(틀리거나 안 푼 문항)이 없어요' using errcode = 'P0001';
    end if;
    if s.id is not null and s.ended_at is null then
      update public.tt_sessions set ended_at = now(), end_reason = coalesce(end_reason, 'done') where id = s.id;
    end if;
    select coalesce(max(round), 1) + 1 into v_round from public.tt_sessions where grading_id = g.id;
    insert into public.tt_sessions(grading_id, no, round, kind, targets)
      values (g.id, coalesce(s.no, 0) + 1, v_round, 'retry', v_targets);
    update public.tt_gradings set status = 'open', updated_at = now() where id = g.id;
    perform public.tt_log('retry_start', p_student, p_print, jsonb_build_object('grading', g.id, 'round', v_round, 'targets', cardinality(v_targets), 'attempt', g.attempt));
  elsif s.id is not null and s.ended_at is null then
    null;                                               -- 열려 있던 회차를 그대로 이어 감
  elsif g.status = 'done' and s.id is not null then     -- 다 끝난 채점을 다시 열면 = 고치기: 같은 차의 새 회차
    insert into public.tt_sessions(grading_id, no, round, kind, targets)
      values (g.id, s.no + 1, coalesce(s.round, 1), coalesce(s.kind, 'solve'), s.targets);
    update public.tt_gradings set status = 'open', updated_at = now() where id = g.id;
    perform public.tt_log('grading_reopen', p_student, p_print, jsonb_build_object('grading', g.id, 'round', s.round, 'session', s.no + 1, 'attempt', g.attempt));
  else                                                  -- 덜 풀었거나 덜 매겨 멈춘 채점 → 같은 차의 다음 회차
    insert into public.tt_sessions(grading_id, no, round, kind, targets)
      values (g.id, coalesce(s.no, 0) + 1, coalesce(s.round, 1), coalesce(s.kind, 'solve'), s.targets);
    update public.tt_gradings set status = 'open', updated_at = now() where id = g.id;
    perform public.tt_log('grading_resume', p_student, p_print, jsonb_build_object('grading', g.id, 'was', g.status, 'attempt', g.attempt));
  end if;
  return g.id;
end $$;
