// ashrain.out — 개념 장면(움직이는 그림) 재생 카드 (components/SceneAv.jsx)
// 개념 단락의 「[[fig:씬]]」 자리 — 예전 무대(StageFigure: 그림 파일 컷을 움직이고 자막 띠를 얹던 것) 대신,
//   시청각 콘텐츠와 같은 방식으로 그린 장면(features/concept-scenes — 장면 = 시간 t → 그림의 순수 함수)을 돌린다.
// 그림체는 테마에 귀속(09-16 결정 그대로): 다크 = 강사도구 카드 그림체(감지 · 금니 붓), 라이트 = 시청각 콘텐츠 렌더러(한지 · 먹선 · 수식).
// 재생 약속은 「움직이는 예시」(ConceptAv)와 같다 — 화면에 반쯤 들어오면 한 번 저절로 · 화면 밖이면 멈췄다가 돌아오면 잇는다 ·
//   그림을 누르면 멈춤/이어 보기 · 막대(자막 눈금)를 누르거나 끌면 그때로 · ↺ 처음부터 · 1× / 1.5× · 움직임 줄이기 설정이면 다 그린 모습만.
// 자막은 무대 밖 아래 한 줄(HTML)이라 그림을 가리지 않는다 — art 는 새론체, math 는 본문 글꼴, 홀로 선 변수 글자(x · y …)는 기울임.
// ⤢ 크게 보기: 화면 전체를 덮는 판으로 — 세로로 든 휴대폰이면 판을 옆으로 눕혀(90°) 긴 변을 무대 폭으로 쓴다(Esc · ✕ 로 닫음).
//   개념 화면을 「🖥 화면 › 눕히기」로 돌려 둔 세운 모니터면 그 방향(↻ · ↺)을 그대로 따른다(lib/screenView.js).
import { useEffect, useMemo, useRef, useState, useCallback } from "react";
import { createPortal } from "react-dom";
import { kit, PALETTE, Paper, SW, SH } from "../features/concept-scenes/kit.jsx";
import { loadSceneUnit, sceneUnitNow, sceneUnitOf } from "../features/concept-scenes/index.js";
import { useFontEpoch } from "../features/display/fontEpoch.js";
import { loadView } from "../lib/screenView";

const SPEEDS = [1, 1.5];
const CSS = `
@font-face { font-family: "EBS Hunminjeongeum Saeron"; font-weight: 400; font-display: swap;
  src: url("/fonts/EBSHunminjeongeumSaeronR.woff2") format("woff2"), url("/fonts/EBSHunminjeongeumSaeronR.ttf") format("truetype"); }
.csv { margin: 14px 0 2px; border-radius: 14px; overflow: hidden; border: 1px solid var(--csv-bd); background: var(--csv-bg);
  container: csv / inline-size; }
.csv-wait { aspect-ratio: 3 / 2; }
.csv-head { display: flex; align-items: baseline; gap: 8px; padding: 9px 12px 6px; }
.csv-tag { font-size: 11.5px; font-weight: 800; letter-spacing: .4px; color: var(--csv-ac); white-space: nowrap; }
.csv-title { font-size: 12.5px; font-weight: 700; color: var(--csv-ink); min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; flex: 1; }
.csv-old { flex-shrink: 0; border: 1px dashed var(--csv-bd); background: transparent; color: var(--csv-mut); border-radius: 999px;
  font-size: 11px; font-weight: 700; padding: 3px 9px; cursor: pointer; font-family: inherit; }
.csv-stage { position: relative; cursor: pointer; touch-action: manipulation; -webkit-user-select: none; user-select: none; }
.csv-stage svg { display: block; width: 100%; height: auto; }
.csv-hint { position: absolute; left: 50%; bottom: 10px; transform: translateX(-50%); padding: 6px 13px; border-radius: 999px; font-size: 12px; font-weight: 800;
  background: var(--csv-hintbg); color: var(--csv-hint); pointer-events: none; white-space: nowrap; animation: csvhint 2.6s ease forwards;
  max-width: calc(100% - 16px); overflow: hidden; text-overflow: ellipsis; box-sizing: border-box; }
@keyframes csvhint { 0% { opacity: 0; } 12% { opacity: 1; } 75% { opacity: 1; } 100% { opacity: 0; } }
.csv-cap { padding: 10px 16px 2px; text-align: center; color: var(--csv-ink); font-size: 15.5px; line-height: 1.55; word-break: keep-all;
  animation: csvcap .35s ease; }
.csv.art .csv-cap { font-family: "EBS Hunminjeongeum Saeron", "Gowun Batang", serif; font-size: 16.5px; letter-spacing: .01em; }
.csv.math .csv-cap { font-family: 'Pretendard Variable', Pretendard, 'Malgun Gothic', system-ui, sans-serif; font-weight: 600; }
.csv-cap i { font-family: 'Times New Roman', 'Liberation Serif', 'Noto Serif', serif; font-style: italic; font-weight: 500; font-size: 1.1em; padding: 0 .05em; }
.csv-cap i.vec { position: relative; display: inline-block; }
.csv-cap i.vec::after { content: "→"; position: absolute; left: 0; right: 0; top: -.46em; font-size: .62em; font-style: normal; text-align: center; line-height: 1; }
@keyframes csvcap { from { opacity: 0; transform: translateY(3px); } to { opacity: 1; transform: none; } }
.csv-ghost { aspect-ratio: 3 / 2; display: flex; align-items: center; justify-content: center; color: var(--csv-mut); font-size: 13px; font-weight: 700; }
.csv-big { position: fixed; inset: 0; z-index: 2147483000; background: var(--csv-bg); overflow: hidden; touch-action: none; overscroll-behavior: contain; }
.csv-in { position: absolute; left: 0; top: 0; margin: 0; border: 0; border-radius: 0; display: flex; flex-direction: column; transform-origin: 0 0; }
.csv-in .csv-stage { flex: 1 1 auto; min-height: 0; display: flex; align-items: center; justify-content: center; }
.csv-in .csv-cap { font-size: 18px; min-height: 0; }
.csv.art.csv-in .csv-cap { font-size: 19px; }
.csv-x { position: absolute; top: 10px; right: 12px; z-index: 3; border: 1px solid var(--csv-bd); background: var(--csv-bg); color: var(--csv-ink); border-radius: 999px;
  font-size: 12.5px; font-weight: 800; padding: 6px 13px; cursor: pointer; font-family: inherit; }
.csv-in .csv-head { padding-right: 96px; }
/* 옆 칸 배치(가로로 긴 판) — 무대는 왼쪽 가득, 제목 · 자막 · 조작은 오른쪽 칸에 */
.csv-in.side { flex-direction: row; }
.csv-side { flex: 0 0 auto; display: flex; flex-direction: column; justify-content: center; gap: 12px; padding: 50px 14px 14px 4px; box-sizing: border-box; min-width: 0; }
.csv-in.side .csv-head { flex-direction: column; align-items: flex-start; gap: 4px; padding: 0; }
.csv-in.side .csv-title { white-space: normal; font-size: 14px; }
.csv-in.side .csv-cap { text-align: left; padding: 0; font-size: 17px; }
.csv.art.csv-in.side .csv-cap { font-size: 18px; }
.csv-in.side .csv-ctl { flex-wrap: wrap; padding: 0; gap: 8px; }
.csv-in.side .csv-bar { order: -1; flex: 1 1 100%; }
.csv-ctl { display: flex; align-items: center; gap: 8px; padding: 7px 10px 9px; }
.csv-btn { flex-shrink: 0; width: 32px; height: 32px; border-radius: 999px; border: 1px solid var(--csv-bd); background: transparent; color: var(--csv-ink);
  display: flex; align-items: center; justify-content: center; cursor: pointer; padding: 0; }
.csv-btn svg { width: 15px; height: 15px; }
.csv-bar { flex: 1; position: relative; height: 26px; cursor: pointer; touch-action: none; min-width: 60px; }
.csv-bar .tr { position: absolute; left: 0; right: 0; top: 11px; height: 4px; border-radius: 999px; background: var(--csv-track); }
.csv-bar .fill { position: absolute; left: 0; top: 11px; height: 4px; border-radius: 999px; background: var(--csv-ac); }
.csv-bar .tick { position: absolute; top: 8px; width: 2px; height: 10px; margin-left: -1px; border-radius: 1px; background: var(--csv-mut); opacity: .55; }
.csv-bar .knob { position: absolute; top: 6px; width: 14px; height: 14px; margin-left: -7px; border-radius: 50%; background: var(--csv-ac); box-shadow: 0 0 0 3px var(--csv-acbg); }
.csv-sp { flex-shrink: 0; border: 1px solid var(--csv-bd); background: transparent; color: var(--csv-mut); border-radius: 999px; font-size: 11.5px; font-weight: 800;
  padding: 6px 9px; cursor: pointer; font-family: inherit; min-width: 42px; white-space: nowrap; }
.csv-sp.on { color: var(--csv-ac); border-color: var(--csv-ac); }
/* 좁은 카드(휴대폰 세로)에서는 자막이 두 줄이 되어도 카드 높이가 흔들리지 않게, 막대는 윗줄 전체로 */
@container csv (max-width: 520px) { .csv-cap { min-height: 3.1em; font-size: 14.5px; } .csv.art .csv-cap { font-size: 15.5px; } }
@container csv (max-width: 290px) {
  .csv-ctl { flex-wrap: wrap; gap: 4px 6px; padding-top: 4px; }
  .csv-bar { order: -1; flex: 1 1 100%; min-width: 0; }
  .csv-sp { min-width: 0; padding: 6px 8px; }
}
`;
const VARS = {
  math: { "--csv-bg": "#fbf6ea", "--csv-bd": "#e3d6b8", "--csv-ink": "#3B3021", "--csv-mut": "#7B6C55", "--csv-ac": "#9a6a0c", "--csv-acbg": "rgba(179,122,14,.13)",
    "--csv-track": "rgba(59,48,33,.14)", "--csv-hintbg": "rgba(59,48,33,.78)", "--csv-hint": "#fff8e8" },
  art: { "--csv-bg": "#151c33", "--csv-bd": "#2c3a66", "--csv-ink": "#F2E8D0", "--csv-mut": "#B8B0A0", "--csv-ac": "#F0CB62", "--csv-acbg": "rgba(240,203,98,.14)",
    "--csv-track": "rgba(242,232,208,.16)", "--csv-hintbg": "rgba(8,12,27,.72)", "--csv-hint": "#F5ECD5" },
};
const ICON = {
  play: <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4.5 2.8v10.4L13 8z" fill="currentColor" /></svg>,
  pause: <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 2.8h2.8v10.4H4zM9.2 2.8H12v10.4H9.2z" fill="currentColor" /></svg>,
  again: <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 2.5a5.5 5.5 0 1 1-5.2 3.7" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /><path d="M2.2 2.4v4h4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>,
  big: <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M2.5 6V2.5H6M10 2.5h3.5V6M13.5 10v3.5H10M6 13.5H2.5V10" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>,
};
/**
 * 크게 보기 판 크기 — pref: 개념 화면의 눕히기(0 · 90 · −90). 돌려 두지 않았으면 세로 화면일 때 시계 방향(90)으로 눕힌다(긴 변이 무대 폭).
 * 가로로 긴 판이면 자막 · 조작을 옆 칸으로(무대가 더 커지는 쪽).
 */
export function bigBox(vw, vh, pref = 0) {
  const rot = pref === 90 || pref === -90 ? pref : vh > vw * 1.1 ? 90 : 0;
  const W = rot ? vh : vw, H = rot ? vw : vh;
  const sideW = Math.round(Math.max(190, Math.min(300, W * 0.22)));
  const swSide = Math.min(W - sideW - 16, (H - 16) * (SW / SH));
  const swStack = Math.min(W - 24, (H - 160) * (SW / SH));
  const side = swSide > swStack;
  const sw = Math.max(200, side ? swSide : swStack);
  return { rot, W, H, side, sideW, sw, sh: sw * (SH / SW) };
}
const reducedMotion = () => typeof matchMedia !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches;

/** 자막 한 줄 — 변수 글자 덩이(x · y · ax · f …)만 기울인다(cm · mm · km · g 같은 단위는 그대로) */
const MARKS = /[\u0300-\u036f\u20d0-\u20ff]/g;
const UNIT = /^(mm|cm|km|m|g|kg|mg|L|mL|s|h)$/;
const FN = /^(sin|cos|tan|log|lim|ln|max|min)$/;
/** 자막 한 줄 → [글자 | { v: 기울일 변수 }] — 짧은 변수 덩이(x · ax · f)와 낱글자 변수(l · m · z · t, 벡터 a⃗ 의 화살 포함)만 기울인다.
 *  함수 이름(sin · cos …)과 숫자 바로 뒤 단위(3 m · 60km · 10g)는 그대로 둔다. */
export function capRuns(s) {
  const str = String(s), out = [];
  let last = 0;
  for (const m of str.matchAll(/[A-Za-z]+[\u0300-\u036f\u20d0-\u20ff]*/g)) {
    const w = m[0].replace(MARKS, "");
    const unit = UNIT.test(w) && /\d\s?$/.test(str.slice(0, m.index));
    const ok = !unit && !FN.test(w) && ((w.length <= 3 && /^[abfknpqrxy]+$/.test(w)) || /^[a-z]$/.test(w));
    if (!ok) continue;
    if (m.index > last) out.push(str.slice(last, m.index));
    out.push({ v: m[0] });
    last = m.index + m[0].length;
  }
  if (last < str.length) out.push(str.slice(last));
  return out;
}

/** 재생기 — pack = { art, math } 중 look 판을 돌린다 */
function Player({ pack, look, sceneKey, onOld }) {
  const sc = pack[look] || pack.art || pack.math;
  const C = PALETTE[look] || PALETTE.art;
  const d = useMemo(() => kit(look, C), [look, C]);
  const ep = useFontEpoch();
  const dur = sc.dur;
  const caps = useMemo(() => [...sc.caps].sort((a, b) => a[0] - b[0]), [sc]);
  const reduce = useMemo(reducedMotion, []);
  const [t, setT] = useState(() => (reduce ? dur : 0));
  const tRef = useRef(t);
  const [want, setWant] = useState(false);
  const [vis, setVis] = useState(false);
  const [sp, setSp] = useState(1);
  const auto = useRef(false);
  const wrap = useRef(null);
  const seek = useCallback((v) => { tRef.current = v; setT(v); }, []);

  // 화면에 반쯤 들어오면 한 번 저절로
  useEffect(() => {
    const el = wrap.current;
    if (!el || typeof IntersectionObserver === "undefined") { setVis(true); if (!reduce) setWant(true); return undefined; }
    const ob = new IntersectionObserver(([e]) => {
      const v = e.isIntersecting && (e.intersectionRatio >= 0.5 || e.intersectionRect.height >= (window.innerHeight || 800) * 0.45);
      setVis(v);
      if (v && !auto.current && !reduce) { auto.current = true; setWant(true); }
    }, { threshold: [0, 0.5, 1] });
    ob.observe(el);
    return () => ob.disconnect();
  }, [reduce]);
  // 돌리기
  useEffect(() => {
    if (!want || !vis) return undefined;
    let raf = 0, last = performance.now();
    if (tRef.current >= dur - 1) seek(0);
    const tick = (now) => {
      const dt = Math.min(64, now - last);
      last = now;
      const nt = tRef.current + dt * sp;
      if (nt >= dur) { seek(dur); setWant(false); return; }
      seek(nt);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [want, vis, sp, dur, seek]);

  // 막대 — 누르거나 끌면 그때로
  const bar = useRef(null);
  const drag = useRef(false);
  const [big, setBig] = useState(false);
  const [vp, setVp] = useState({ vw: 1280, vh: 800, pref: 0 });
  const box = bigBox(vp.vw, vp.vh, vp.pref);
  const posT = (e) => {
    const r = bar.current.getBoundingClientRect();
    const rot = big ? box.rot : 0;      // 눕힌 판: 막대의 처음이 시계 방향이면 위, 반시계 방향이면 아래
    const len = Math.max(1, rot ? r.height : r.width);
    const at = rot === 90 ? e.clientY - r.top : rot === -90 ? r.bottom - e.clientY : e.clientX - r.left;
    return at <= 6 ? 0 : at >= len - 6 ? dur : dur * (at / len);   // 끝 · 처음 6px 안은 붙여 준다
  };
  const onBarDown = (e) => {
    e.preventDefault();
    drag.current = true;
    setWant(false);
    seek(posT(e));
    try { e.currentTarget.setPointerCapture?.(e.pointerId); } catch { /* 무시 */ }
  };
  const onBarMove = (e) => { if (drag.current) seek(posT(e)); };
  const onBarUp = () => { drag.current = false; };

  useEffect(() => {
    if (!big) return undefined;
    const pref = loadView().rot || 0;
    const fit = () => setVp({ vw: window.innerWidth, vh: window.innerHeight, pref });
    fit();
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e) => { if (e.key === "Escape") setBig(false); };
    window.addEventListener("resize", fit);
    window.addEventListener("keydown", onKey);
    return () => { document.body.style.overflow = prev; window.removeEventListener("resize", fit); window.removeEventListener("keydown", onKey); };
  }, [big]);

  const ended = t >= dur - 1;
  const playing = want && !ended;
  const toggle = () => {
    if (ended) { seek(0); setWant(true); return; }
    setWant((v) => !v);
  };
  const again = () => { seek(0); setWant(true); };
  let ci = 0;
  for (let i = 0; i < caps.length; i++) if (caps[i][0] <= t) ci = i;
  const cap = caps[ci]?.[1] || "";
  const pct = (v) => `${(Math.max(0, Math.min(1, v)) * 100).toFixed(2)}%`;
  const hint = ended ? "↺ 누르면 다시 봐요" : !playing && t > 50 ? "▶ 누르면 이어서 봐요" : null;
  const uid = `${sceneKey.replace(/[^a-z0-9]/gi, "")}${look}`;
  const art = sc.draw(t, d);

  const head = (inBig) => (
    <div className="csv-head">
      <span className="csv-tag">▶ 움직이는 그림</span>
      <span className="csv-title">{sc.title}</span>
      {!inBig && onOld && <button type="button" className="csv-old" onClick={onOld} title="관리자: 예전 무대(그림 파일)로 보기">예전 무대</button>}
    </div>
  );
  const stage = (inBig) => (
    <div className="csv-stage" onClick={toggle} role="img" aria-label={`움직이는 그림: ${sc.title}`}>
      <svg viewBox={`0 0 ${SW} ${SH}`} preserveAspectRatio="xMidYMid meet" style={inBig ? { width: box.sw, height: box.sh } : undefined}>
        <Paper C={C} uid={uid} />
        {art}
      </svg>
      {hint && <span key={hint} className="csv-hint">{hint}</span>}
    </div>
  );
  // 벡터 화살(⃗ U+20D7)은 글꼴마다 없을 수 있어 글자 위에 CSS 화살로 얹는다
  const capLine = <div className="csv-cap" key={ci}>{capRuns(cap).map((r, i) => (typeof r === "string" ? r : r.v.includes("\u20D7") ? <i key={i} className="vec">{r.v.replace(/\u20D7/g, "")}</i> : <i key={i}>{r.v}</i>))}</div>;
  const ctl = (
    <div className="csv-ctl">
      <button type="button" className="csv-btn" onClick={toggle} aria-label={playing ? "멈춤" : "재생"} title={playing ? "멈춤" : "재생"}>{playing ? ICON.pause : ICON.play}</button>
      <div className="csv-bar" ref={bar} onPointerDown={onBarDown} onPointerMove={onBarMove} onPointerUp={onBarUp} onPointerCancel={onBarUp}
        role="slider" aria-label="장면 진행" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round((t / dur) * 100)}>
        <div className="tr" />
        <div className="fill" style={{ width: pct(t / dur) }} />
        {caps.filter((c) => c[0] > 0).map((c, i) => <div key={i} className="tick" title={c[1]} style={{ left: pct(c[0] / dur) }} />)}
        <div className="knob" style={{ left: pct(t / dur) }} />
      </div>
      <button type="button" className="csv-btn" onClick={again} aria-label="처음부터" title="처음부터">{ICON.again}</button>
      {!big && <button type="button" className="csv-btn csv-bigbtn" onClick={() => setBig(true)} aria-label="크게 보기" title="크게 보기">{ICON.big}</button>}
      {SPEEDS.map((v) => (
        <button key={v} type="button" className={"csv-sp" + (sp === v ? " on" : "")} onClick={() => setSp(v)} aria-pressed={sp === v}>{v}×</button>
      ))}
    </div>
  );

  return (
    <div className={`csv ${look}`} ref={wrap} style={VARS[look] || VARS.art} data-fe={ep}>
      <style>{CSS}</style>
      {head(false)}
      {big ? <div className="csv-ghost">크게 보는 중 — 닫으면 여기로 돌아와요</div> : <>{stage(false)}{capLine}{ctl}</>}
      {big && typeof document !== "undefined" && createPortal(
        <div className={`csv-big ${look}`} style={VARS[look] || VARS.art}>
          <style>{CSS}</style>
          <div className={`csv csv-in ${look}${box.rot ? " rot" : ""}${box.side ? " side" : ""}`}
            style={{ width: box.W, height: box.H,
              transform: box.rot === 90 ? `translate(${vp.vw}px, 0) rotate(90deg)` : box.rot === -90 ? `translate(0, ${vp.vh}px) rotate(-90deg)` : undefined }}>
            <button type="button" className="csv-x" onClick={() => setBig(false)} aria-label="크게 보기 닫기">✕ 닫기</button>
            {box.side
              ? <>{stage(true)}<div className="csv-side" style={{ width: box.sideW }}>{head(true)}{capLine}{ctl}</div></>
              : <>{head(true)}{stage(true)}{capLine}{ctl}</>}
          </div>
        </div>, document.body)}
    </div>
  );
}

/**
 * 개념 장면 카드 — sceneKey 「개념 id:씬 id」, look "art"(다크) · "math"(라이트).
 * 학기 장면 파일을 처음이면 받아 온다(받는 동안은 같은 크기 자리만). 못 받으면 오류를 던져 바깥(AnimFigure)이 예전 무대로 돌린다.
 */
export default function SceneAv({ sceneKey, look = "art", onOld }) {
  const unit = sceneUnitOf(sceneKey);
  const [scenes, setScenes] = useState(() => sceneUnitNow(unit));
  const [fail, setFail] = useState(null);
  useEffect(() => {
    if (scenes) return undefined;
    let live = true;
    loadSceneUnit(unit).then((S) => { if (live) setScenes(S); }, (e) => { if (live) setFail(e); });
    return () => { live = false; };
  }, [unit, scenes]);
  if (fail) throw fail;
  const pack = scenes?.[sceneKey];
  if (scenes && !pack) throw new Error(`개념 장면 없음: ${sceneKey}`);
  if (!pack) return <div className="csv csv-wait" style={VARS[look] || VARS.art}><style>{CSS}</style></div>;
  return <Player key={`${sceneKey}|${look}`} pack={pack} look={look} sceneKey={sceneKey} onOld={onOld} />;
}
