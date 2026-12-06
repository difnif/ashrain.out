-- 2026-12-06 · 강사도구 보관함에서 「2학년 표와 그래프 — 낱말 분류 11문제」(4K7-TE2) 지우기
-- 같은 단원의 12문제 판 XMU-3G4 가 최종본이다. 11문제 판은 채점 · 수업 기록 · 목표 · 책 묶음 어디에도 쓰이지 않았다
-- (tt_gradings · tt_class_records · tt_targets · tt_book_* · tt_events · tt_questions · tt_print_items · tt_transcripts · tt_reports 모두 0줄, 2026-12-06 확인).
--
-- 파일(스토리지)은 SQL 로 지울 수 없어 Storage API 로 지운다:
--   teacher-tool  : <owner>/tt/4K7TE2/{sheet.pdf, answer.pdf, extras/x1.pdf, sols/001 ~ 011.png}
--   concept-sets  : av/sig/4K7TE2/{problems.pdf, answers.pdf}

begin;

-- 혹시 뒤늦게 붙은 기록이 있으면 지우지 않고 멈춘다
do $$
declare n int;
begin
  select (select count(*) from tt_gradings       where print_id in (select id from tt_prints where code = '4K7TE2'))
       + (select count(*) from tt_class_records  where print_id in (select id from tt_prints where code = '4K7TE2'))
       + (select count(*) from tt_targets        where print_id in (select id from tt_prints where code = '4K7TE2'))
       + (select count(*) from tt_book_items     where print_id in (select id from tt_prints where code = '4K7TE2'))
    into n;
  if n > 0 then raise exception '4K7TE2 를 쓰는 기록이 % 줄 있어 멈춤', n; end if;
end $$;

delete from tt_prints where code = '4K7TE2';

commit;
