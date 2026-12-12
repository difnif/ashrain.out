-- 되돌리기 — 2026-12-11_concept_numline.sql 을 되돌린다(필요할 때만, 선생님 승인 뒤).
-- ① 부등호의 사용(m1-1-14): 60세트 패널 → 그 안에 넣어 둔 예전 표(prev, 「🧺 번역 50연발 — 말을 기호로」) 그대로.
-- ② 절댓값(m1-1-12): 더했던 「🧭 절댓값 사례 30」 패널(id cases · kind numline)을 뺀다.

begin;

update public.concepts c
set blocks = (
      select jsonb_agg(
               case when b->>'id' = 'b3' then jsonb_set(b, '{panels}', (
                 select jsonb_agg(case when p->>'kind' = 'numline' and p ? 'prev' then p->'prev' else p end order by o)
                 from jsonb_array_elements(b->'panels') with ordinality as t(p, o)))
               else b end
             order by bo)
      from jsonb_array_elements(c.blocks) with ordinality as u(b, bo)),
    updated_at = now()
where c.id = 'm1-1-14'
  and exists (select 1 from jsonb_array_elements(c.blocks) b, jsonb_array_elements(b->'panels') p
              where b->>'id' = 'b3' and p->>'kind' = 'numline' and p ? 'prev');

update public.concepts c
set blocks = (
      select jsonb_agg(
               case when b->>'id' = 'b3' then jsonb_set(b, '{panels}', coalesce((
                 select jsonb_agg(p order by o)
                 from jsonb_array_elements(b->'panels') with ordinality as t(p, o)
                 where not (p->>'id' = 'cases' and p->>'kind' = 'numline')), '[]'::jsonb))
               else b end
             order by bo)
      from jsonb_array_elements(c.blocks) with ordinality as u(b, bo)),
    updated_at = now()
where c.id = 'm1-1-12'
  and exists (select 1 from jsonb_array_elements(c.blocks) b, jsonb_array_elements(b->'panels') p
              where b->>'id' = 'b3' and p->>'id' = 'cases' and p->>'kind' = 'numline');

commit;
