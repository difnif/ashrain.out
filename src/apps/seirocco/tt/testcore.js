// 강사도구 월별 테스트 — 석차 · 추이 계산(순수 함수). 표: supabase/2026-12_tt_month_tests.sql · 화면: tests.js · 시험: tests/ttreport.test.mjs

// 그 테스트 안 자동 석차 — 점수가 있고 결시가 아닌 학생끼리, 같은 점수는 같은 등수(1, 2, 2, 4)
export function autoRanks(scores) {
  const ok = scores.filter((s) => !s.absent && s.score != null && s.score !== "" && Number.isFinite(Number(s.score)));
  const out = new Map();
  for (const s of ok) out.set(s.student_id, { rank: 1 + ok.filter((o) => Number(o.score) > Number(s.score)).length, total: ok.length });
  return out;
}
// 보여 줄 석차 — 직접 넣은 값이 있으면 그것
export function rankOf(s, autos) {
  const a = autos.get(s.student_id) || { rank: null, total: null };
  return { rank: s.rank ?? a.rank, total: s.total ?? a.total, manual: s.rank != null || s.total != null };
}
export const monthKey = (d) => String(d || "").slice(0, 7);
export function monthsBack(end, n = 6) {
  const [y, m] = end.split("-").map(Number);
  return Array.from({ length: n }, (_, i) => { const t = new Date(Date.UTC(y, m - 1 - (n - 1 - i), 1)); return t.toISOString().slice(0, 7); });
}
// 한 학생의 최근 n개월 — 달마다 그 학생이 본 테스트(대개 하나)
// tests: [{id, month, name, max_score, hide_rank}], scores: 그 테스트들의 점수 전부(석차 계산용)
export function studentTrend(tests, scores, sid, endMonth, n = 6) {
  const months = monthsBack(endMonth, n);
  const byTest = new Map();
  for (const s of scores) { if (!byTest.has(s.test_id)) byTest.set(s.test_id, []); byTest.get(s.test_id).push(s); }
  return months.map((month) => {
    const items = [];
    for (const t of tests.filter((x) => monthKey(x.month) === month)) {
      const all = byTest.get(t.id) || [];
      const mine = all.find((s) => s.student_id === sid);
      if (!mine) continue;
      const r = rankOf(mine, autoRanks(all));
      const max = Number(t.max_score) || 100;
      const score = mine.absent || mine.score == null ? null : Number(mine.score);
      items.push({ test_id: t.id, name: t.name, max, score, absent: !!mine.absent, pct: score == null ? null : Math.round((1000 * score) / max) / 10,
        rank: mine.absent ? null : r.rank, total: r.total, hideRank: !!(t.hide_rank || mine.hide_rank) });
    }
    return { month, items };
  });
}
export const hasTrend = (tr) => tr.some((m) => m.items.length);
