// ⛏ 함께 캐낸 문항 — 연습문제 위 카운터 (mine_stats). 전체 문항 수(분모)는 보여 주지 않는다.
// 함수가 없거나(마이그레이션 전) 읽기에 실패하면 아무것도 그리지 않는다(오류보다 침묵).
import { useEffect, useState } from "react";
import { mineStats } from "../lib/practiceData";

const fmt = (n) => Number(n || 0).toLocaleString("ko-KR");
const ago = (t) => {
  const m = Math.max(0, Math.round((Date.now() - new Date(t).getTime()) / 60000));
  return m < 1 ? "방금" : m < 60 ? `${m}분 전` : m < 1440 ? `${Math.round(m / 60)}시간 전` : `${Math.round(m / 1440)}일 전`;
};

export default function MineCounter() {
  const [s, setS] = useState(null);
  useEffect(() => {
    let alive = true;
    mineStats().then((v) => { if (alive) setS(v); });
    return () => { alive = false; };
  }, []);
  if (!s) return null;
  return (
    <div className="mine-card" style={{ marginBottom: 12 }}>
      <div style={{ fontSize: 12, fontWeight: 800, color: "var(--muted)" }}>⛏ 함께 캐낸 문항</div>
      <div className="mine-big">{fmt(s.dug)}</div>
      <div className="mine-row">
        <span>지금 열린 문항 {fmt(s.open)}</span>
        <span>오늘 곡괭이 든 사람 {fmt(s.today)}명{s.mine ? " · 나도 그중 하나" : ""}</span>
        {s.mine > 0 && <span>내가 연 문항 {fmt(s.mine)}</span>}
      </div>
      {Array.isArray(s.recent) && s.recent.length > 0 && (
        <ul className="mine-news">
          {s.recent.map((r, i) => <li key={i}>「{r.title || r.concept_id}」 광맥 +{r.opened} <span style={{ color: "var(--muted)" }}>· {ago(r.created_at)}</span></li>)}
        </ul>
      )}
      <div style={{ fontSize: 12, color: "var(--muted)", marginTop: 6, lineHeight: 1.55 }}>
        한 개념에서 5문제 이상 풀고 90 % 이상 맞히면, 그 개념의 묻힌 문항 10개가 모두에게 열려요. 깊이는 아무도 몰라요 — 함께 파 내려가요.
      </div>
    </div>
  );
}
