// 대시보드 맨 아래 — ⛏ 채굴 현황 (모든 유저 공통 · mine_stats). 2026-11-30
// 전체 문항 수(분모)는 보여 주지 않는다: 함께 캐낸 문항 · 지금 열린 문항 · 오늘 곡괭이 든 사람 · 광맥 소식만.
// HomeDash 의 hd-* 클래스(카드 · 줄 · 버튼)를 그대로 쓴다 — HomeDash 안에서만 그린다.
// 함수를 못 읽으면(마이그레이션 전 · 오류) 카드를 그리지 않는다(오류보다 침묵).
import { useEffect, useState } from "react";
import { mineStats } from "../lib/practiceData";

const fmt = (n) => Number(n || 0).toLocaleString("ko-KR");
const ago = (t) => {
  const m = Math.max(0, Math.round((Date.now() - new Date(t).getTime()) / 60000));
  return m < 1 ? "방금" : m < 60 ? `${m}분 전` : m < 1440 ? `${Math.round(m / 60)}시간 전` : `${Math.round(m / 1440)}일 전`;
};

export default function MineDashCard() {
  const [s, setS] = useState(undefined);       // undefined 로딩 · null 못 읽음
  useEffect(() => {
    let alive = true;
    mineStats().then((v) => { if (alive) setS(v || null); });
    return () => { alive = false; };
  }, []);
  if (s === null) return null;

  const recent = Array.isArray(s?.recent) ? s.recent : [];
  const veins = s?.veins || {};
  return (
    <div className="hd-card wide">
      <div className="hd-thead" style={{ display: "flex", alignItems: "baseline", gap: 8 }}>
        <p className="hd-t">⛏ 함께 캐낸 문항</p>
        <span className="hd-tsub">모두의 채굴 현황</span>
      </div>
      {s === undefined ? <p className="hd-sub" style={{ margin: 0 }}>불러오는 중…</p> : (
        <>
          <p className="hd-big" style={{ fontSize: 28, letterSpacing: "-.5px", fontVariantNumeric: "tabular-nums" }}>{fmt(s.dug)}<span style={{ fontSize: 14, fontWeight: 700, color: "var(--mut)" }}> 문항</span></p>
          <p className="hd-sub">
            지금 열린 문항 <b style={{ color: "var(--ink)" }}>{fmt(s.open)}</b>
            {" · "}오늘 곡괭이 든 사람 <b style={{ color: "var(--ink)" }}>{fmt(s.today)}명</b>
            {veins.n ? <>{" · "}끝까지 캔 광맥 <b style={{ color: "var(--ink)" }}>{fmt(veins.done)}곳</b></> : null}
            {s.mine > 0 ? <>{" · "}내가 연 문항 <b style={{ color: "var(--ac)" }}>{fmt(s.mine)}</b></> : null}
          </p>
          {recent.length > 0 ? (
            <div className="hd-rows" style={{ marginTop: 10 }}>
              {recent.map((r, i) => (
                <div key={i} className="hd-row">
                  <span className="ic">⛏</span>
                  <span className="tx"><b>「{r.title || r.concept_id}」 광맥 +{r.opened}</b></span>
                  <span className="rt">{ago(r.created_at)}</span>
                </div>
              ))}
            </div>
          ) : (
            <div className="hd-empty" style={{ marginTop: 10 }}>아직 아무도 캐지 않았어요.<br />첫 곡괭이를 들어 볼까요?</div>
          )}
          <p className="hd-sub" style={{ marginTop: 10 }}>
            한 개념에서 5문제 이상 풀고 90 % 이상 맞히면, 그 개념에 묻힌 문항 10개가 모두에게 열려요. 산이 얼마나 깊은지는 아무도 몰라요 — 함께 파 내려가요.
          </p>
          <div className="hd-act"><button className="hd-go" onClick={() => (location.hash = "#/study/practice")}>연습문제에서 캐러 가기 →</button></div>
        </>
      )}
    </div>
  );
}
