-- ashrain.out — 시록고 강사도구 (2026-12-21) · 「풀어 줌 + 틀림」과 채점 코멘트
-- ① 풀어 줌(번호에 박스)인데 틀린 문항: 매기는 결과 'TX' = 「X + 풀어 줌」(tt_marks.result 'X', taught true).
--    틀림이 먼저다 — 점수 0 · 다시 풀기 · 오답 · 정답률 셈은 틀림과 똑같고, 풀어 줌인지만 따로 적는다.
--    'T'(맞음 + 풀어 줌) · 'S'(틀림 + 별표)는 그대로. 아래 두 함수는 운영 DB의 것에 'TX'만 더한 것.
-- ② tt_gradings.comment — 채점(프린트 한 장 · 학생 한 명)마다 코멘트(강사가 읽는 원본 메모). comment_by 'teacher' | 'claude'
-- 함수는 부른 사람 권한(RLS 그대로 — 본인 것만). 여러 번 실행해도 안전.

alter table public.tt_gradings add column if not exists comment text;
alter table public.tt_gradings add column if not exists comment_at timestamptz;
alter table public.tt_gradings add column if not exists comment_by text;
comment on column public.tt_gradings.comment is '채점 코멘트 — 강사가 읽는 원본 메모(형식 오류 · 풀이 습관 등). 보고서에는 손으로 다듬어 넣음';

create or replace function public.tt_mark(p_grading bigint, p_seq integer, p_result text, p_answer text DEFAULT ''::text)
returns void language plpgsql security invoker set search_path = public as $$
declare s public.tt_sessions;
begin
  select * into s from public.tt_sessions where grading_id = p_grading order by no desc limit 1;
  if not found then raise exception '채점 기록이 없어요' using errcode = 'P0001'; end if;
  if s.kind = 'retry' and not (p_seq = any(coalesce(s.targets, array[p_seq]))) then
    raise exception '이번 차에 다시 풀 문항이 아니에요' using errcode = 'P0001';
  end if;
  if coalesce(p_result, '') = '' then
    delete from public.tt_marks where grading_id = p_grading and session_no = s.no and seq = p_seq;
  else
    insert into public.tt_marks(grading_id, session_no, seq, result, answer, taught, starred)
      values (p_grading, s.no, p_seq, case p_result when 'T' then 'O' when 'S' then 'X' when 'TX' then 'X' else p_result end, coalesce(p_answer, ''),
              p_result in ('T', 'TX'), p_result = 'S');
  end if;
  update public.tt_gradings set status = 'open', updated_at = now() where id = p_grading;
end $$;

create or replace function public.tt_mark_round(p_grading bigint, p_round integer, p_seq integer, p_result text, p_answer text DEFAULT NULL::text)
returns jsonb language plpgsql security invoker set search_path = public as $$
declare
  g public.tt_gradings; last public.tt_sessions; rs public.tt_sessions; rk public.tt_sessions; v_prev public.tt_marks;
  v_before text; v_changed boolean := false; k integer; v_added integer; v_removed integer[] := '{}'::integer[]; v_status text;
  v_res text; v_taught boolean; v_starred boolean;
begin
  select * into g from public.tt_gradings where id = p_grading;
  if not found then raise exception '채점 기록이 없어요' using errcode = 'P0001'; end if;
  if coalesce(p_result, '') not in ('O', 'X', 'U', 'T', 'S', 'TX') then
    raise exception '앞 차 결과는 O · X · 안 풂 · 별표 · 풀어 줌 · 풀어 줌(틀림) 중 하나로 고쳐요' using errcode = 'P0001';
  end if;
  v_res := case p_result when 'T' then 'O' when 'S' then 'X' when 'TX' then 'X' else p_result end;
  v_taught := p_result in ('T', 'TX');
  v_starred := p_result = 'S';
  if not exists (select 1 from public.tt_print_items i where i.print_id = g.print_id and i.seq = p_seq) then
    raise exception '그런 문항이 없어요' using errcode = 'P0001';
  end if;
  select * into last from public.tt_sessions where grading_id = p_grading order by no desc limit 1;
  if last.id is null or p_round is null or p_round < 1 or p_round >= last.round then
    raise exception '앞 차만 여기서 고쳐요 (이번 차는 그대로 매기면 돼요)' using errcode = 'P0001';
  end if;
  select * into rs from public.tt_sessions where grading_id = p_grading and round = p_round order by no desc limit 1;
  if rs.id is null then raise exception '%차 기록이 없어요', p_round using errcode = 'P0001'; end if;
  if rs.kind = 'retry' and not (p_seq = any(coalesce(rs.targets, array[p_seq]))) then
    raise exception '%차에 다시 푼 문항이 아니에요', p_round using errcode = 'P0001';
  end if;

  select m.* into v_prev from public.tt_marks m
    join public.tt_sessions x on x.grading_id = m.grading_id and x.no = m.session_no
   where m.grading_id = p_grading and m.seq = p_seq and x.round = p_round
   order by m.id desc limit 1;
  if v_prev.id is null or v_prev.result is distinct from v_res or coalesce(v_prev.taught, false) is distinct from v_taught
     or coalesce(v_prev.starred, false) is distinct from v_starred
     or (p_answer is not null and v_prev.answer is distinct from p_answer) then
    insert into public.tt_marks(grading_id, session_no, seq, result, answer, taught, starred)
      values (p_grading, rs.no, p_seq, v_res, coalesce(p_answer, v_prev.answer, ''), v_taught, v_starred);
    v_changed := true;
    perform public.tt_log('mark_fix', g.student_id, g.print_id,
      jsonb_build_object('grading', p_grading, 'round', p_round, 'seq', p_seq,
        'from', case when coalesce(v_prev.taught, false) and v_prev.result = 'X' then 'TX' when coalesce(v_prev.taught, false) then 'T' when coalesce(v_prev.starred, false) then 'S' else v_prev.result end, 'to', p_result));
  end if;

  k := p_round + 1;
  while k <= last.round loop
    select * into rk from public.tt_sessions where grading_id = p_grading and round = k order by no desc limit 1;
    exit when rk.id is null or rk.kind <> 'retry';
    select e.result into v_before from public.tt_marks_eff(p_grading) e
     where e.seq = p_seq and e.round < k order by e.round desc, e.id desc limit 1;
    if v_before in ('X', 'U') then
      exit when p_seq = any(coalesce(rk.targets, '{}'::integer[]));
      update public.tt_sessions
         set targets = (select array_agg(distinct t order by t) from unnest(coalesce(targets, '{}'::integer[]) || p_seq) t)
       where grading_id = p_grading and round = k;
      v_added := k;
      perform public.tt_log('retry_target_add', g.student_id, g.print_id,
        jsonb_build_object('grading', p_grading, 'round', k, 'seq', p_seq, 'by', 'fix'));
      exit;
    end if;
    if p_seq = any(coalesce(rk.targets, '{}'::integer[])) then
      update public.tt_sessions set targets = array_remove(targets, p_seq) where grading_id = p_grading and round = k;
      v_removed := v_removed || k;
      perform public.tt_log('retry_target_remove', g.student_id, g.print_id,
        jsonb_build_object('grading', p_grading, 'round', k, 'seq', p_seq, 'by', 'fix'));
    end if;
    k := k + 1;
  end loop;

  if last.ended_at is not null then
    v_status := case when g.status = 'paused_unsolved' then 'paused_unsolved' else 'done' end;
    if v_status = 'done' and public.tt_blank_count(p_grading) > 0 then v_status := 'paused_ungraded'; end if;
    update public.tt_gradings set status = v_status where id = p_grading;
  else
    v_status := g.status;
  end if;
  if v_changed or v_added is not null or cardinality(v_removed) > 0 then
    update public.tt_gradings set updated_at = now() where id = p_grading;
  end if;
  return jsonb_build_object('ok', true, 'changed', v_changed, 'added_round', v_added, 'removed_rounds', to_jsonb(v_removed),
                            'status', v_status, 'blanks', public.tt_blank_count(p_grading));
end $$;
