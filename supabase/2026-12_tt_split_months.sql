-- ashrain.out — 시록고 강사도구 (2026-12) · 「거기까지 기록」 · 나눠 이어 채점
-- 1) 아이가 덜 푼 채로 채점을 마칠 때, 거기까지 매긴 것을 몇 월 데이터로 먼저 넣는다(나머지는 다음 달에 마저 풀 수 있게).
--    한 차(1차 …) 안에서도 회차(tt_sessions)마다 달이 다를 수 있다 — tt_sessions.month. 비어 있으면 그 차의 달(tt_round_months)을 따른다.
--    문항이 어느 회차 몫인지는 그 차에서 처음 '안 풂' · '넘어감'이 아닌 결과를 매긴 회차(없으면 처음 매긴 회차)로 본다.
-- 2) 「거기까지 기록」한 채점을 다시 열 때 「나눠 이어 채점」: 이미 넘긴 분량에서 틀린 문항은 다음 차(다시 풀기)로 바로 매기고,
--    남은 문항은 이번 차를 마저 매긴다(tt_open_split). 이번 차를 다 매기면 그 차의 달을 정하고, 다음 차는 이미 매긴 것을 안고 이어진다.
--    (마저 매긴 이번 차 결과가 틀림이면 다음 차 다시 풀 문항에 저절로 들어간다 — tt_mark_round 의 「다음 차는 앞 차를 따른다」)
-- 본인 것만(RLS — tt_sessions 정책 그대로). 여러 번 실행해도 안전.

alter table public.tt_sessions add column if not exists month text;
do $$ begin
  alter table public.tt_sessions add constraint tt_sessions_month_ck check (month is null or month ~ '^\d{4}-(0[1-9]|1[0-2])$');
exception when duplicate_object then null; end $$;
comment on column public.tt_sessions.month is '「거기까지 기록」 — 이 회차에 매긴 몫을 몇 월 데이터로 넣었는지(YYYY-MM). 비면 그 차의 달(tt_round_months)';

-- 나눠 이어 채점 — 아이가 덜 풀어 멈춘 차(k)를 이어 가되, 이미 매긴 몫의 틀린 문항은 k+1차(다시 풀기)로 지금 함께 매긴다.
-- k차 회차 하나를 새로 두고 바로 닫아(end_reason 'split') 마저 매기는 k차 결과가 그 회차에 들어가게 하고(앞 차 고치기 — tt_mark_round),
-- k+1차 회차를 연다. 돌려주는 것: 채점 id
create or replace function public.tt_open_split(p_grading bigint)
returns bigint language plpgsql security invoker set search_path = public as $$
declare g public.tt_gradings; s public.tt_sessions; v_targets integer[]; v_left integer;
begin
  select * into g from public.tt_gradings where id = p_grading;
  if not found then raise exception '채점 기록이 없어요' using errcode = 'P0001'; end if;
  select * into s from public.tt_sessions where grading_id = p_grading order by no desc limit 1;
  if s.id is null then raise exception '채점 기록이 없어요' using errcode = 'P0001'; end if;
  if s.ended_at is null or g.status <> 'paused_unsolved' then
    raise exception '아이가 덜 풀어 멈춘 채점만 나눠 이어 갈 수 있어요' using errcode = 'P0001';
  end if;
  -- k차 문항마다 그 차의 마지막 기록
  with last_k as (
    select distinct on (e.seq) e.seq, e.result from public.tt_marks_eff(p_grading) e
     where e.round = s.round order by e.seq, e.id desc)
  select array_agg(seq order by seq) filter (where result = 'X' or (s.kind = 'retry' and result = 'U')),
         count(*) filter (where result = 'U' and s.kind <> 'retry')
    into v_targets, v_left from last_k;
  if s.kind = 'retry' then
    select count(*) into v_left from unnest(coalesce(s.targets, '{}'::integer[])) t
     where not exists (select 1 from public.tt_marks_eff(p_grading) e where e.round = s.round and e.seq = t);
  else
    v_left := v_left + (select count(*) from public.tt_print_items i where i.print_id = g.print_id
                         and not exists (select 1 from public.tt_marks m where m.grading_id = p_grading and m.seq = i.seq));
  end if;
  if v_targets is null then raise exception '이미 매긴 몫에 틀린 문항이 없어요 — 그냥 이어서 채점하세요' using errcode = 'P0001'; end if;
  if v_left = 0 then raise exception '%차에 남은 문항이 없어요 — 다음 차(다시 풀기)를 시작하세요', s.round using errcode = 'P0001'; end if;
  insert into public.tt_sessions(grading_id, no, round, kind, targets, started_at, ended_at, end_reason)
    values (p_grading, s.no + 1, s.round, s.kind, s.targets, now(), now(), 'split');
  insert into public.tt_sessions(grading_id, no, round, kind, targets)
    values (p_grading, s.no + 2, s.round + 1, 'retry', v_targets);
  update public.tt_gradings set status = 'open', updated_at = now() where id = p_grading;
  perform public.tt_log('grading_split', g.student_id, g.print_id,
    jsonb_build_object('grading', p_grading, 'round', s.round, 'left', v_left, 'targets', cardinality(v_targets), 'attempt', g.attempt));
  return p_grading;
end $$;
revoke all on function public.tt_open_split(bigint) from anon;
grant execute on function public.tt_open_split(bigint) to authenticated;
