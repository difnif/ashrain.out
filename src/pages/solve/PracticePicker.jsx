// 연습문제 개념 고르기 — ItemPicker 에 「꾹 눌러 여러 개 · 추천 조합」을 켠 것 (공부하기 › 연습문제 · #/solve/set)
//   짧게 누르기 = 그 개념 하나로 출제 설정 → #/solve/set/<id>
//   꾹 누르기   = 여러 개념 직접 고르기 / 추천 조합(practiceMix.recommendCombo) → 「선택해서 출제하기」 → #/solve/set/<id+id+…>
// 추천 조합: 푼 기록이 넉넉하면 약한 개념만(고른 학기와 그 앞 두 학기에서 숙달도 < 60 %, 약한 순 5 ~ 10개), 아니면 관련 개념(같은 학기에서 차례가 가까운 6개).
import { useEffect, useState } from "react";
import ItemPicker from "./ItemPicker";
import { supabase } from "../../supabaseClient";
import { CONCEPT_UNIT_ORDER } from "../../lib/items";
import { swrConcepts, swrCounts } from "../../lib/studyCache";
import { recommendCombo } from "../../lib/practiceMix";
import { loadHistory } from "../../lib/practiceData";

const FILTER = { qtypes: ["choice", "short"] };

export default function PracticePicker({ hint }) {
  const [uid, setUid] = useState(null);
  useEffect(() => {
    let alive = true;
    supabase.auth.getSession().then(({ data }) => { if (alive) setUid(data?.session?.user?.id || null); }).catch(() => {});
    return () => { alive = false; };
  }, []);

  const recommend = async (base) => {
    const [concepts, counts, digest] = await Promise.all([
      new Promise((res) => swrConcepts((v) => res(v || []))),
      new Promise((res) => swrCounts(FILTER, (v) => res(v))),
      loadHistory(uid),
    ]);
    const i = CONCEPT_UNIT_ORDER.indexOf(base.unit_id);
    const near = CONCEPT_UNIT_ORDER.slice(Math.max(0, i - 2), i + 1);
    const hasOpen = (id) => !counts || (counts.concept?.[id] || 0) > 0;
    return recommendCombo(base, concepts, digest.concept, hasOpen, near);
  };

  return (
    <ItemPicker mode="concept" filter={FILTER} multi hint={hint} recommend={recommend}
      onPickConcept={(c) => { location.hash = `#/solve/set/${encodeURIComponent(c.id)}`; }}
      onPickMany={(ids) => { location.hash = `#/solve/set/${ids.map(encodeURIComponent).join("+")}`; }} />
  );
}
