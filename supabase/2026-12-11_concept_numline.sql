-- 개념 카드 「수직선 세트」 패널 (2026-12-11) — 프린트 「수의 대소관계 5단계 100제」(FUR-XDS) · 「절댓값 5단계 100제」(RP6-NMW)를 개념 화면에
-- 실행: 선생님 승인 뒤, 이 브랜치가 main 에 머지 · 배포된 다음(새 패널 그리기 components/NumLinePanel.jsx 가 먼저 올라가 있어야 한다).
-- 되돌리기: 2026-12-11_concept_numline_rollback.sql (예전 표는 새 패널의 prev 에 그대로 넣어 둔다).
--
-- ① 부등호의 사용(m1-1-14) 단락 b3 「범위를 한 줄로」의 「🧺 번역 50연발 — 말을 기호로」 표(id examples · kind table)
--    → 문장 하나 · 컬러 수직선 하나 · 부등호 하나 60세트(「또는」 12세트 · 절댓값 6세트 포함, kind numline).
-- ② 절댓값(m1-1-12) 단락 b3 「성질 모아 보기」에 「🧭 절댓값 사례 30 — 수직선으로 찾기」(id cases · kind numline)를
--    「|x| 계산 50연발」 바로 다음에 더한다.
-- 카드 내용은 public/concept-numline/m1-1.json(printav/tools/concept_numline.py — 프린트 자료 printav/p/data 에서 만듦).
-- 두 번 돌려도 같다(① 은 표일 때만 바꾸고, ② 는 cases 가 없을 때만 더한다).

begin;

-- ① 부등호의 사용 — 번역 50연발 표 → 60세트
update public.concepts c
set blocks = (
      select jsonb_agg(
               case when b->>'id' = 'b3' then jsonb_set(b, '{panels}', (
                 select jsonb_agg(
                          case when p->>'id' = 'examples' and p->>'kind' = 'table'
                               then $new${
  "id": "examples", "kind": "numline", "tone": "coral", "src": "m1-1-14-sets",
  "title": "🧺 문장 → 수직선 → 부등호 60세트 — 「또는」까지",
  "lines": [
    "문장 하나를 **수직선 하나 · 부등호 하나**로 — 경계마다 **포함 ●**(이상 · 이하 · 크지 않다 · 작지 않다 → ≥ ≤)인지 **빠짐 ○**(초과 · 미만 · 크다 · 작다 → > <)인지부터.",
    "두 범위 중 어느 한쪽이면 되는 말(…거나 · …이 아니다)은 **「또는」**으로 — 수직선에 띠가 두 갈래로 생겨요."
  ]
}$new$::jsonb || jsonb_build_object('prev', p)
                               else p end
                          order by o)
                 from jsonb_array_elements(b->'panels') with ordinality as t(p, o)))
               else b end
             order by bo)
      from jsonb_array_elements(c.blocks) with ordinality as u(b, bo)),
    updated_at = now()
where c.id = 'm1-1-14'
  and exists (select 1 from jsonb_array_elements(c.blocks) b, jsonb_array_elements(b->'panels') p
              where b->>'id' = 'b3' and p->>'id' = 'examples' and p->>'kind' = 'table');

-- ② 절댓값 — 사례 30 패널 더하기(「|x| 계산 50연발」 다음)
update public.concepts c
set blocks = (
      select jsonb_agg(
               case when b->>'id' = 'b3' then jsonb_set(b, '{panels}', (
                 select jsonb_agg(x order by o, k)
                 from (
                   select p as x, o, 0 as k from jsonb_array_elements(b->'panels') with ordinality as t(p, o)
                   union all
                   select $new${
  "id": "cases", "kind": "numline", "tone": "teal", "src": "m1-1-12-cases",
  "title": "🧭 절댓값 사례 30 — 수직선으로 찾기",
  "lines": [
    "절댓값 = **원점에서의 거리** — 거리가 a인 점은 원점의 **왼쪽 · 오른쪽에 하나씩**(거리가 0이면 원점 하나).",
    "조건이 붙으면 **후보 두 개**를 먼저 쓰고 고르기 · 범위는 **원점 둘레**에 생겨요 · **배수 · 약수 · 짝수 · 홀수는 자연수에서** 찾아요."
  ]
}$new$::jsonb, o, 1
                   from jsonb_array_elements(b->'panels') with ordinality as t(p, o)
                   where p->>'id' = 'examples'
                 ) z))
               else b end
             order by bo)
      from jsonb_array_elements(c.blocks) with ordinality as u(b, bo)),
    updated_at = now()
where c.id = 'm1-1-12'
  and exists (select 1 from jsonb_array_elements(c.blocks) b, jsonb_array_elements(b->'panels') p
              where b->>'id' = 'b3' and p->>'id' = 'examples')
  and not exists (select 1 from jsonb_array_elements(c.blocks) b, jsonb_array_elements(coalesce(b->'panels', '[]'::jsonb)) p
                  where p->>'id' = 'cases');

commit;
