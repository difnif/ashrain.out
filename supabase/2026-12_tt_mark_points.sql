-- ashrain.out — 시록고 강사도구 (2026-12) · 배점 점수: 부분점수 · 감점
-- 모의고사처럼 문항 배점(tt_print_items.points)이 있는 프린트는 화면이 점수로 환산한다(맞음 = 배점, 틀림 · 안 풂 = 0).
-- 여기에 문항마다 선생님이 적는 부분점수 · 감점을 둔다 — 그 차의 그 문항 기록(맞음 · 틀림) 한 줄에 붙는다.
--   score  = 부분점수(비면 맞음 = 배점, 틀림 = 0). 맞음 · 틀림과 상관없이 이 점수로 센다.
--   deduct = 감점(비면 0). 점수에서 빼고 0 아래로는 내려가지 않는다(화면 계산).
-- 결과를 바꿔 다시 매기면(새 기록 줄) 부분점수 · 감점은 비어 다시 적는다.
-- ① tt_marks.score · deduct ② tt_mark_points: 한 차의 그 문항 기록(마지막 것)에 부분점수 · 감점을 적음
-- ③ tt_relayout_items(하위 문제 나누기)가 부분점수 · 감점도 옮김(풀어 줌 · 별표 칸도 함께 — supabase/2026-11_tt_taught.sql ·
--   2026-12_tt_star.sql 과 함수가 똑같아 순서 상관없음)
-- 함수는 부른 사람 권한(RLS 그대로 — 본인 것만). 여러 번 실행해도 안전.

alter table public.tt_marks add column if not exists taught boolean not null default false;
alter table public.tt_marks add column if not exists starred boolean not null default false;
alter table public.tt_marks add column if not exists score numeric;
alter table public.tt_marks add column if not exists deduct numeric;
alter table public.tt_marks drop constraint if exists tt_marks_score_check;
alter table public.tt_marks add constraint tt_marks_score_check check (score is null or score >= 0);
alter table public.tt_marks drop constraint if exists tt_marks_deduct_check;
alter table public.tt_marks add constraint tt_marks_deduct_check check (deduct is null or deduct >= 0);

-- 부분점수 · 감점 적기 — p_round 차의 p_seq 문항 기록 중 마지막 것(그 차의 결과)에. null = 지우기
create or replace function public.tt_mark_points(p_grading bigint, p_round integer, p_seq integer, p_score numeric, p_deduct numeric)
returns jsonb language plpgsql security invoker set search_path = public as $$
declare v_id bigint; v_res text;
begin
  if not exists (select 1 from public.tt_gradings where id = p_grading) then
    raise exception '채점 기록이 없어요' using errcode = 'P0001';
  end if;
  if (p_score is not null and p_score < 0) or (p_deduct is not null and p_deduct < 0) then
    raise exception '부분점수 · 감점은 0 이상으로 적어요' using errcode = 'P0001';
  end if;
  select e.id, e.result into v_id, v_res from public.tt_marks_eff(p_grading) e
   where e.seq = p_seq and e.round = coalesce(p_round, 1)
   order by e.id desc limit 1;
  if v_id is null then raise exception '먼저 맞음 · 틀림으로 매겨 주세요' using errcode = 'P0001'; end if;
  if v_res not in ('O', 'X') then raise exception '맞음 · 틀림으로 매긴 문항에만 점수를 적어요' using errcode = 'P0001'; end if;
  update public.tt_marks set score = p_score, deduct = nullif(p_deduct, 0) where id = v_id;
  update public.tt_gradings set updated_at = now() where id = p_grading;
  return jsonb_build_object('ok', true, 'mark', v_id);
end $$;

-- 하위 문제 나누기 — 풀어 줌 · 별표 · 부분점수 · 감점도 옮김(supabase/2026-11_tt_taught.sql · 2026-12_tt_star.sql 의 것과 똑같음)
create or replace function public.tt_relayout_items(p_print bigint, p_layout jsonb)
returns jsonb language plpgsql security invoker set search_path = public as $$
declare
  n int; n_marks int := 0; gids bigint[]; v_items jsonb; v_marks jsonb;
begin
  if not exists (select 1 from public.tt_prints where id = p_print) then
    raise exception '그런 프린트가 없어요' using errcode = 'P0001';
  end if;
  if jsonb_typeof(p_layout) is distinct from 'array' then
    raise exception '새 배치가 없어요' using errcode = 'P0001';
  end if;
  n := jsonb_array_length(p_layout);
  if n = 0 then raise exception '문항이 하나도 없어요' using errcode = 'P0001'; end if;
  if (select count(distinct (e->>'seq')::int) from jsonb_array_elements(p_layout) e) <> n
     or (select min((e->>'seq')::int) from jsonb_array_elements(p_layout) e) <> 1
     or (select max((e->>'seq')::int) from jsonb_array_elements(p_layout) e) <> n then
    raise exception '새 번호가 1부터 차례가 아니에요' using errcode = 'P0001';
  end if;
  select coalesce(jsonb_agg(to_jsonb(i)), '[]'::jsonb) into v_items from public.tt_print_items i where i.print_id = p_print;
  if exists (select 1 from jsonb_array_elements(p_layout) e
             where not exists (select 1 from jsonb_array_elements(v_items) x where (x->>'seq')::int = (e->>'from')::int)) then
    raise exception '없는 문항에서 물려받으려 해요' using errcode = 'P0001';
  end if;

  -- ① 문항 줄
  delete from public.tt_print_items where print_id = p_print;
  insert into public.tt_print_items (print_id, owner, seq, label, src, src_no, choice, hash, answer, points, topic, tag, rate, png, answer_png, sol_png, scale, origin, page, bbox)
  select p_print, i.owner, (e->>'seq')::int, coalesce(e->>'label', i.label), i.src, i.src_no, coalesce((e->>'choice')::boolean, i.choice),
         case when e ? 'hash' then e->>'hash' else i.hash end, coalesce(e->>'answer', i.answer),
         case when e ? 'points' then nullif(e->>'points', '')::numeric else i.points end,
         i.topic, i.tag, i.rate, i.png, i.answer_png, i.sol_png, i.scale, i.origin, i.page, i.bbox
    from jsonb_array_elements(p_layout) e
    join jsonb_populate_recordset(null::public.tt_print_items, v_items) i on i.seq = (e->>'from')::int
   order by (e->>'seq')::int;

  -- ② 채점 기록 · ③ 다시 풀기 대상
  select array_agg(id) into gids from public.tt_gradings where print_id = p_print;
  if gids is not null then
    select coalesce(jsonb_agg(to_jsonb(m) order by m.id), '[]'::jsonb) into v_marks from public.tt_marks m where m.grading_id = any(gids);
    delete from public.tt_marks where grading_id = any(gids);
    insert into public.tt_marks (owner, grading_id, session_no, seq, result, answer, at, taught, starred, score, deduct)
    select m.owner, m.grading_id, m.session_no, (e->>'seq')::int, m.result, m.answer, m.at, coalesce(m.taught, false), coalesce(m.starred, false), m.score, m.deduct
      from jsonb_populate_recordset(null::public.tt_marks, v_marks) m
      join jsonb_array_elements(p_layout) e on (e->>'from')::int = m.seq
     order by m.id, (e->>'seq')::int;
    get diagnostics n_marks = row_count;
    update public.tt_sessions s
       set targets = (select coalesce(array_agg(distinct (e->>'seq')::int order by (e->>'seq')::int), '{}'::integer[])
                        from unnest(s.targets) t join jsonb_array_elements(p_layout) e on (e->>'from')::int = t)
     where s.grading_id = any(gids) and s.targets is not null;
  end if;

  -- ④ 프린트 문항 수
  update public.tt_prints
     set n_items = n, n_choice = (select count(*) from jsonb_array_elements(p_layout) e
                                   join jsonb_populate_recordset(null::public.tt_print_items, v_items) i on i.seq = (e->>'from')::int
                                  where coalesce((e->>'choice')::boolean, i.choice)),
         updated_at = now()
   where id = p_print;
  perform public.tt_log('items_relayout', null, p_print, jsonb_build_object('items', n, 'marks', n_marks));
  return jsonb_build_object('ok', true, 'items', n, 'marks', n_marks);
end $$;

revoke all on function public.tt_mark_points(bigint, integer, integer, numeric, numeric) from anon;
revoke all on function public.tt_relayout_items(bigint, jsonb) from anon;
