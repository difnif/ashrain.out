-- ashrain.out — 시록고 강사도구 (2026-12) · 응시 차례 바꾸기
-- 재응시로 생긴 응시들(1차 응시 · 2차 응시 …)의 번호를 나중에 고친다 — 나중에 푼 것을 먼저 매겼거나, 순서를 잘못 골랐을 때.
-- p_order = 그 학생 · 프린트의 채점 기록 id 를 「1차 응시부터」 차례로 모두. 번호만 바뀌고 채점 기록 · 차 · 스캔본 · 넣은 달은 그대로 따라간다.
-- 마지막 응시(가장 큰 번호)가 「지금 응시」가 되므로 목록 · 재응시 · 보고서도 바뀐 차례를 따른다.
-- (print_id, student_id, attempt) 가 겹치면 안 되므로 잠시 큰 수로 옮겼다가 1부터 다시 매긴다.
-- 함수는 부른 사람 권한(RLS 그대로 — 본인 것만). 여러 번 실행해도 안전.
create or replace function public.tt_reorder_attempts(p_print bigint, p_student bigint, p_order bigint[])
returns jsonb language plpgsql security invoker set search_path = public as $$
declare v_ids bigint[]; v_old jsonb; i integer;
begin
  select array_agg(id order by attempt) into v_ids from public.tt_gradings where print_id = p_print and student_id = p_student;
  if v_ids is null then raise exception '채점 기록이 없어요' using errcode = 'P0001'; end if;
  if p_order is null or cardinality(p_order) <> cardinality(v_ids)
     or (select count(distinct x) from unnest(p_order) x) <> cardinality(v_ids)
     or exists (select 1 from unnest(p_order) x where x <> all(v_ids)) then
    raise exception '응시 목록이 바뀌었어요 — 화면을 새로 고친 뒤 다시 해 주세요' using errcode = 'P0001';
  end if;
  if p_order = v_ids then
    return jsonb_build_object('ok', true, 'changed', false);
  end if;
  select jsonb_object_agg(id::text, attempt) into v_old from public.tt_gradings where id = any(v_ids);
  update public.tt_gradings set attempt = attempt + 100000 where id = any(v_ids);
  for i in 1 .. cardinality(p_order) loop
    update public.tt_gradings set attempt = i where id = p_order[i];
  end loop;
  perform public.tt_log('attempt_reorder', p_student, p_print, jsonb_build_object('old', v_old, 'order', to_jsonb(p_order)));
  return jsonb_build_object('ok', true, 'changed', true);
end $$;
revoke all on function public.tt_reorder_attempts(bigint, bigint, bigint[]) from anon;
