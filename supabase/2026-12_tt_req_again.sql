-- 강사도구 — 숙제 화면(QR)의 재응시 (2026-12-24, Park: 오답 복습 프린트의 출처 코드를 QR 로 열어 다시 풀면 강사도구에 재응시로 기록).
-- 요청 plan.again(기준 시각)이 있고 마지막 응시가 그 시각 전에 생긴 것이면, 그 응시는 그대로 두고 다음 응시를 새로 연다(1차 채점부터).
-- 새 응시는 기준 시각 뒤에 생기므로 그다음 요청부터는 그 응시에 이어서(2차 · 3차 채점). plan.again 이 없으면 전과 똑같다. 여러 번 돌려도 안전.
-- ※ tt_req_apply 는 이 파일이 마지막 판 — 2026-12_tt_grade_requests.sql 을 이 파일 뒤에 다시 돌리지 말 것.

create or replace function public.tt_hw_again() returns boolean language sql immutable as $$ select true $$;
revoke all on function public.tt_hw_again() from public, anon, authenticated;
grant execute on function public.tt_hw_again() to service_role;

create or replace function public.tt_req_apply(p_request bigint, p_marks jsonb default null, p_peek boolean default false)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  r public.tt_grade_requests; g public.tt_gradings; s public.tt_sessions; v_purpose text; v_kind text := 'solve'; v_round integer := 1;
  v_targets integer[]; v_gid bigint; v_status text := 'open'; m jsonb; v_seq integer; n_marked integer := 0; n_kept integer := 0; v_left integer;
  v_marks jsonb; pg jsonb; k integer := 0; v_again boolean := false;
begin
  select * into r from public.tt_grade_requests where id = p_request for update;
  if not found then raise exception '그런 채점 요청이 없어요' using errcode = 'P0001'; end if;
  if r.student_id is null then raise exception '학생이 정해지지 않은 요청이에요' using errcode = 'P0001'; end if;
  if not p_peek and r.grading_id is not null then
    return jsonb_build_object('grading', r.grading_id, 'round', r.round, 'already', true);
  end if;
  -- 선생님 계정으로(강사도구 함수 · 기본값 owner = auth.uid() 가 선생님이 되게) — 이 트랜잭션 안에서만
  perform set_config('request.jwt.claims', jsonb_build_object('sub', r.owner, 'role', 'authenticated')::text, true);
  perform set_config('request.jwt.claim.sub', r.owner::text, true);

  select * into g from public.tt_gradings where print_id = r.print_id and student_id = r.student_id order by attempt desc limit 1;
  if g.id is null then
    v_purpose := null; v_kind := 'solve'; v_round := 1;
  elsif coalesce(r.plan->>'again', '') <> '' and g.created_at < (r.plan->>'again')::timestamptz then
    v_again := true; v_purpose := 'reattempt'; v_kind := 'solve'; v_round := 1; v_targets := null;      -- 예전 응시는 두고 새 응시(재응시)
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
    return jsonb_build_object('kind', v_kind, 'round', v_round, 'targets', to_jsonb(v_targets), 'again', v_again,
      'done', (select coalesce(jsonb_agg(m2.seq), '[]'::jsonb) from public.tt_marks m2 join public.tt_sessions x2 on x2.grading_id = m2.grading_id and x2.no = m2.session_no
                where g.id is not null and not v_again and m2.grading_id = g.id and x2.round = v_round));
  end if;

  -- 등록 전(보관함) 등록 정보로 매긴 요청이면 문항 번호(label)로 이어 붙인다 — 등록하면서 하위 문제로 나뉘었으면 그 문항은 남겨 선생님이 매김
  v_marks := coalesce(p_marks, (select coalesce(jsonb_agg(jsonb_build_object('seq',
                                  case when r.plan->>'src' = 'manifest'
                                       then (select i.seq from public.tt_print_items i where i.print_id = r.print_id
                                              and regexp_replace(i.label, '\s', '', 'g') = regexp_replace(e->>'label', '\s', '', 'g') limit 1)
                                       else (e->>'seq')::integer end,
                                  'result', e->>'result', 'answer', coalesce(e->>'read', ''))), '[]'::jsonb)
                                  from jsonb_array_elements(r.results) e where e->>'result' in ('O', 'X', 'U')));
  v_gid := public.tt_open_grading(r.print_id, r.student_id, v_purpose);
  select * into s from public.tt_sessions where grading_id = v_gid order by no desc limit 1;
  for m in select * from jsonb_array_elements(v_marks) loop
    if m->>'seq' is null then continue; end if;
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
      values (v_gid, pg->>'path', format('채점 요청 %s · %s쪽.jpg', r.id, pg->>'page'), coalesce((pg->>'size')::bigint, 0), 'image/jpeg', 1, least(s.round, 9));
  end loop;
  update public.tt_grade_requests set grading_id = v_gid, round = s.round, status = 'done', done_at = coalesce(done_at, now()), updated_at = now() where id = r.id;
  perform public.tt_log('app_grade_request', r.student_id, r.print_id,
    jsonb_build_object('request', r.id, 'grading', v_gid, 'round', s.round, 'marked', n_marked, 'kept', n_kept, 'left', v_left, 'scans', k, 'status', v_status));
  return jsonb_build_object('grading', v_gid, 'round', s.round, 'kind', s.kind, 'marked', n_marked, 'kept', n_kept, 'left', v_left, 'status', v_status);
end $$;
revoke all on function public.tt_req_apply(bigint, jsonb, boolean) from public, anon, authenticated;
grant execute on function public.tt_req_apply(bigint, jsonb, boolean) to service_role;
