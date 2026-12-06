-- ashrain.out — 시록고 강사도구 (2026-12) · 넘어감 = 다음 차에 풀 문제
-- 「푼 데까지만 채점 완료」(넘어가기)로 남긴 문항은 버리는 것이 아니라 다음 번에 풀 문제다. 다음 차(다시 풀기)를 열 때
-- 틀리거나 안 푼 문항과 함께 넘어간 문항도 다시 풀 문항에 넣는다(지금까지는 빼 두었음).
-- 넘어갔다가 나중에 처음 푼 문항인지, 틀렸다가 고친 문항인지는 몇 차 기록이냐가 아니라 넘어감을 빼고 몇 번 매겼느냐로 본다(보고서).
-- tt_open_grading 은 2026-12_tt_reattempt.sql 것 그대로에서 다시 풀 문항 고르기만 바꿨다. 여러 번 실행해도 안전.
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
      from public.tt_current(g.id) c where c.result in ('X', 'U', 'P')     -- 넘어간 문항도 다음 차에 풀 문제
       and c.seq in (select i.seq from public.tt_print_items i where i.print_id = p_print);
    if v_targets is null then
      raise exception '다시 매길 문항(틀리거나 안 푼 · 넘어간 문항)이 없어요' using errcode = 'P0001';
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
revoke all on function public.tt_open_grading(bigint, bigint, text) from anon;

-- 다시 풀기 차의 「푼 데까지만 채점 완료」를 되돌릴 때 — 앞 차 결과가 넘어감인 문항도 다시 그 차에 넣는다(2026-11_tt_pass.sql 것에서 이것만 바꿈)
create or replace function public.tt_unpass_grading(p_event bigint)
returns jsonb language plpgsql security invoker set search_path = public as $$
declare
  ev public.tt_events; d jsonb; g public.tt_gradings; s public.tt_sessions;
  v_seqs integer[]; v_add integer[]; v_round integer; v_id bigint; v_status text; n integer := 0; t integer;
begin
  select * into ev from public.tt_events where id = p_event and kind = 'grading_pass';
  if not found then raise exception '그런 기록이 없어요' using errcode = 'P0001'; end if;
  d := ev.detail;
  if d ? 'undone_by' then raise exception '이미 되돌린 기록이에요' using errcode = 'P0001'; end if;
  select * into g from public.tt_gradings where id = (d->>'grading')::bigint;
  if not found then raise exception '그 채점 기록이 지워져서 되돌릴 수 없어요' using errcode = 'P0001'; end if;
  select * into s from public.tt_sessions where grading_id = g.id order by no desc limit 1;
  if s.no is distinct from (d->>'session')::integer or s.ended_at is null then
    raise exception '넘긴 뒤에 채점을 다시 열어서 되돌릴 수 없어요 — 채점 화면에서 고쳐 주세요' using errcode = 'P0001';
  end if;
  v_round := (d->>'round')::integer;
  select array_agg(x::integer) into v_seqs from jsonb_array_elements_text(coalesce(d->'seqs', '[]'::jsonb)) x;
  if d->>'kind' = 'retry' then
    -- 앞 차 결과가 아직 틀림 · 안 풂인 문항만 다시 이번 차에 넣는다
    select array_agg(x order by x) into v_add from unnest(coalesce(v_seqs, '{}'::integer[])) x
     where (select e.result from public.tt_marks_eff(g.id) e where e.seq = x and e.round < v_round
             order by e.round desc, e.id desc limit 1) in ('X', 'U', 'P');
    if v_add is not null then
      update public.tt_sessions
         set targets = (select array_agg(distinct y order by y) from unnest(coalesce(targets, '{}'::integer[]) || v_add) y)
       where grading_id = g.id and round = v_round;
      foreach t in array v_add loop
        perform public.tt_log('retry_target_add', g.student_id, g.print_id,
          jsonb_build_object('grading', g.id, 'round', v_round, 'seq', t, 'by', 'unpass'));
      end loop;
      n := cardinality(v_add);
    end if;
  else
    if exists (select 1 from public.tt_current(g.id) c where c.seq = any(coalesce(v_seqs, '{}'::integer[])) and c.result <> 'P') then
      raise exception '넘긴 뒤에 매긴 문항이 있어서 되돌릴 수 없어요 — 채점 화면에서 고쳐 주세요' using errcode = 'P0001';
    end if;
    delete from public.tt_marks
     where grading_id = g.id and session_no = (d->>'session')::integer and seq = any(coalesce(v_seqs, '{}'::integer[])) and result = 'P';
    get diagnostics n = row_count;
  end if;
  update public.tt_sessions set ended_at = (d->>'was_ended')::timestamptz, end_reason = d->>'was_reason' where id = s.id;
  v_status := coalesce(d->>'was', 'paused_ungraded');
  update public.tt_gradings set status = v_status, updated_at = now() where id = g.id;
  insert into public.tt_events(kind, student_id, print_id, detail)
    values ('grading_unpass', g.student_id, g.print_id, jsonb_build_object('grading', g.id, 'round', v_round, 'n', n, 'undo_of', p_event))
    returning id into v_id;
  update public.tt_events set detail = detail || jsonb_build_object('undone_by', v_id, 'undone_at', now()) where id = p_event;
  return jsonb_build_object('ok', true, 'status', v_status, 'n', n, 'event', v_id);
end $$;
