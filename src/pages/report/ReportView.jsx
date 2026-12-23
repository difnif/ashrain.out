// ashrain.out — 학부모 「상세 보고서」 (경로 /r#<표> · 로그인 없이 — Park 2026-12-22)
// 종이 보고서 3쪽의 QR이 여는 화면. 강사가 게시한 것(강사도구 › 보고서 › 상세 보고서 게시)만 서버가 읽어 준다(api/_lib/reportpub.js, task:"report").
//   · 휴대폰 화면이 기준: 장(章)을 탭으로 한 장씩 보거나(기본) 이어서 보고, 차례 창에서 볼 장만 고른다. 다크/라이트 · 글자 크기 · 맨 위로 단추.
//   · 「그림 해설」: 시록고 강의실 모니터의 움직이는 그림(원이 달마다 자라는 모습 · 붓으로 그리는 고사)과 원 읽는 법 — RvGy.jsx
//   · 종이(20쪽)보다 많이 싣는다: 풀이 발췌 전부 · 단원별 기록 전체 · 오답이 모인 단원 · 함께 읽어 볼 연구.
//   · 1월 보고서부터는 로그인한 뒤에 열 예정(안내만 — 지금은 주소의 표로 연다). /r#demo = 본보기(지어낸 자료).
//   · 종이를 나눠 준 뒤 달라진 것(Park 2026-12-23): 게시본에 opinion(선생님 종합 의견 · 두 글이 다른 까닭) · corrections(수정 안내)가 있으면
//     열 때 본문보다 먼저 「종이 보고서에서 달라진 점」을 짧게 알리고(기기마다 한 번), 첫 화면에도 늘 남긴다(수정 안내는 닫을 수 없다). 고친 숫자 옆에는 「수정」.
// 게시본 모양 · 표: src/apps/seirocco/tt/reportpub.js · 화면용 순수 함수: rvDoc.js · 꾸밈: rvCss.js
import { lazy, Suspense, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useTheme, useThemeHost } from "../../lib/theme";
import { unitRows, bandUnits, corrOf } from "../../apps/seirocco/tt/reportdoc";
import { RV_CSS } from "./rvCss";
import { parseHash, withImages, chaptersOf, guideItems, res2Of, md, pct, gradeKo, linksStale, groupByShape, splitCols, zoomStep, zoomSize, ZOOMS,
  parasOf, dateKo, glue, opinionOf, correctionsOf, fixedMarks, briefingOf, briefingStamp } from "./rvDoc";

const HeroPic = lazy(() => import("./RvGy").then((m) => ({ default: m.HeroPic })));
const GyExplain = lazy(() => import("./RvGy").then((m) => ({ default: m.GyExplain })));

const UNIT_C = ["#0f766e", "#2563eb", "#d97706", "#9333ea", "#dc2626", "#0891b2", "#65a30d", "#db2777", "#475569", "#ca8a04", "#4f46e5", "#16a34a"];
const GRADE_C = ["#8fd9cf", "#45bfb0", "#17998c", "#0f766e", "#0b5a54", "#083f3b"];
const REASON_C = { fixed: "#16a34a", still: "#d97706", repeat: "#dc2626", taught: "#2563eb", praise: "#0f766e" };
const PREF_KEY = "ash.rv.prefs";
// 넓은 화면인가(태블릿 · PC) — 발췌를 두 단으로 늘어놓을 때 쓴다
function useWide(q = "(min-width: 640px)") {
  const [m, setM] = useState(() => typeof matchMedia === "function" && matchMedia(q).matches);
  useEffect(() => {
    if (typeof matchMedia !== "function") return undefined;
    const mm = matchMedia(q), h = () => setM(mm.matches);
    h(); mm.addEventListener?.("change", h);
    return () => mm.removeEventListener?.("change", h);
  }, [q]);
  return m;
}
const loadPrefs = () => { try { const p = JSON.parse(localStorage.getItem(PREF_KEY) || "null"); if (p && typeof p === "object") return { mode: p.mode === "all" ? "all" : "tab", off: Array.isArray(p.off) ? p.off.filter((x) => typeof x === "string") : [], fs: [1, 2, 3].includes(p.fs) ? p.fs : 1 }; } catch { /* 저장 공간을 못 쓰는 창 */ } return { mode: "tab", off: [], fs: 1 }; };
const savePrefs = (p) => { try { localStorage.setItem(PREF_KEY, JSON.stringify(p)); } catch { /* 이 창에서만 */ } };
let themeChecked = false;
// 「달라진 점」 알림을 이 기기에서 이미 보았는지 — 주소의 표는 적지 않고 짧게 줄인 값으로 기억한다
const BRIEF_KEY = "ash.rv.brief";
const shortKey = (t) => { let h = 5381; for (const ch of String(t || "")) h = ((h * 33) ^ ch.codePointAt(0)) >>> 0; return h.toString(36); };
const readBrief = (k) => { try { const o = JSON.parse(localStorage.getItem(BRIEF_KEY) || "null"); return o && typeof o === "object" && typeof o[k] === "string" ? o[k] : ""; } catch { return ""; } };
const writeBrief = (k, v) => { try { const o = JSON.parse(localStorage.getItem(BRIEF_KEY) || "null"); localStorage.setItem(BRIEF_KEY, JSON.stringify({ ...(o && typeof o === "object" ? o : {}), [k]: v })); } catch { /* 이 창에서만 */ } };

async function fetchReport(token) {
  let r;
  try { r = await fetch("/api/photo", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ task: "report", token }) }); }
  catch { throw Object.assign(new Error("인터넷 연결을 확인해 주세요"), { status: 0 }); }
  let j = null;
  try { j = await r.json(); } catch { /* */ }
  if (!r.ok || !j?.doc) throw Object.assign(new Error((j && j.error) || `보고서를 불러오지 못했어요 (${r.status})`), { status: r.status });
  return j;
}

// ───────────────────────────── 작은 조각
function useSeen(margin = "0px 0px -8% 0px") {
  const ref = useRef(null), [seen, setSeen] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || seen) return undefined;
    if (typeof IntersectionObserver === "undefined") { setSeen(true); return undefined; }
    const ob = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { setSeen(true); ob.disconnect(); } }, { rootMargin: margin });
    ob.observe(el);
    return () => ob.disconnect();
  }, [seen, margin]);
  return [ref, seen];
}
function Rise({ children, className = "", as: Tag = "div", ...rest }) {
  const [ref, seen] = useSeen();
  return <Tag ref={ref} className={`rv-rise${seen ? " in" : ""} ${className}`} {...rest}>{children}</Tag>;
}
/** 숫자가 0부터 올라간다(보일 때 한 번) */
function Num({ value, suffix = "" }) {
  const [ref, seen] = useSeen(), [v, setV] = useState(0);
  useEffect(() => {
    if (!seen) return undefined;
    let raf = 0; const t0 = performance.now(), dur = 900;
    const tick = (t) => { const u = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - u, 3); setV(Math.round(value * e)); if (u < 1) raf = requestAnimationFrame(tick); };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [seen, value]);
  return <b ref={ref}>{(seen ? v : 0).toLocaleString("ko-KR")}{suffix}</b>;
}
function Bar({ value, bad = false }) {
  const [ref, seen] = useSeen();
  return <div ref={ref} className={"rv-bar2" + (bad ? " bad" : "")}><i style={{ width: seen ? `${Math.max(0, Math.min(100, value))}%` : 0 }} /></div>;
}
/** 문단들 — 줄바꿈은 그대로 */
const Paras = ({ list, className = "rv-p" }) => list.map((p, i) => <p key={i} className={className}>{p.split("\n").map((l, k) => <span key={k}>{k > 0 && <br />}{glue(l)}</span>)}</p>);
/** 고친 숫자 옆의 작은 표시 */
const Fix = () => <em className="rv-fix" title="종이 보고서의 값을 바로잡았어요">수정</em>;
const Sun = () => (<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><circle cx="12" cy="12" r="4.3" fill="currentColor" /><g stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M12 2.6v2.3M12 19.1v2.3M2.6 12h2.3M19.1 12h2.3M5.35 5.35l1.6 1.6M17.05 17.05l1.6 1.6M5.35 18.65l1.6-1.6M17.05 6.95l1.6-1.6" /></g></svg>);
const Moon = () => (<svg viewBox="0 0 24 24" width="17" height="17" aria-hidden="true"><path d="M20.6 14.7A8.7 8.7 0 0 1 9.3 3.4a8.7 8.7 0 1 0 11.3 11.3z" fill="currentColor" /></svg>);
const Menu = () => (<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M4 6.5h16M4 12h16M4 17.5h10" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" fill="none" /></svg>);
const Up = () => (<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M12 19V6M6 11.5l6-6 6 6" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" fill="none" /></svg>);

// ───────────────────────────── 그림(SVG · 화면 색을 따른다)
function MonthChart({ months }) {
  const W = 340, H = 190, vals = months.map((m) => m.n || 0), max = Math.max(1, ...vals);
  const X = (i) => 20 + (i + 0.5) * ((W - 30) / months.length), Y = (v) => 30 + (1 - v / max) * (H - 66);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="달마다 푼 문항 수">
      <line x1="14" x2={W - 6} y1={Y(0)} y2={Y(0)} stroke="var(--bd)" />
      {months.length > 1 && <polyline points={vals.map((v, i) => `${X(i).toFixed(1)},${Y(v).toFixed(1)}`).join(" ")} fill="none" stroke="var(--ac)" strokeWidth="2.4" strokeLinejoin="round" />}
      {vals.map((v, i) => { const cur = months[i].cur !== false; return (
        <g key={i}>
          <circle cx={X(i)} cy={Y(v)} r={cur ? 5 : 4} fill={cur ? "var(--ac)" : "var(--card)"} stroke="var(--ac)" strokeWidth="2.2" />
          <text x={X(i)} y={Y(v) - 10} fontSize={cur ? 12.5 : 11} fontWeight="700" textAnchor="middle" fill="var(--ink)">{v.toLocaleString("ko-KR")}</text>
          <text x={X(i)} y={H - 14} fontSize="12" fontWeight={cur ? 800 : 500} textAnchor="middle" fill={cur ? "var(--ink)" : "var(--mut)"}>{+months[i].month.slice(5, 7)}월</text>
        </g>); })}
    </svg>
  );
}
function CorrChart({ c }) {
  const W = 340, H = 250, L = 40, B = H - 38, T = 12, R = W - 10;
  const nice = (v) => { for (const s of [5, 10, 15, 20, 25]) if (v <= s * 4) return s * 4; return 100; };
  const maxX = nice(Math.max(...c.pts.map((p) => p.x), 0)), maxY = nice(Math.max(...c.pts.map((p) => p.y), 0));
  const X = (x) => L + (x / maxX) * (R - L), Y = (y) => B - (y / maxY) * (B - T);
  const yAt = (x) => c.icpt + c.slope * x;
  let x0 = 0, x1 = maxX;
  if (c.slope) { const xa = (0 - c.icpt) / c.slope, xb = (maxY - c.icpt) / c.slope; x0 = Math.max(0, Math.min(xa, xb)); x1 = Math.min(maxX, Math.max(xa, xb)); }
  return (
    <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="오답률과 출제 비중">
      {[0, 1, 2, 3, 4].map((i) => { const xv = (maxX / 4) * i, yv = (maxY / 4) * i; return (
        <g key={i}>
          <line x1={X(xv)} x2={X(xv)} y1={T} y2={B} stroke="var(--bd)" strokeOpacity=".55" /><text x={X(xv)} y={B + 14} fontSize="10" textAnchor="middle" fill="var(--mut)">{Math.round(xv)}%</text>
          <line x1={L} x2={R} y1={Y(yv)} y2={Y(yv)} stroke="var(--bd)" strokeOpacity=".55" /><text x={L - 5} y={Y(yv) + 3.5} fontSize="10" textAnchor="end" fill="var(--mut)">{Math.round(yv)}%</text>
        </g>); })}
      {c.mx != null && <><line x1={X(c.mx)} x2={X(c.mx)} y1={T} y2={B} stroke="var(--mut)" strokeDasharray="3 3" /><line x1={L} x2={R} y1={Y(c.my)} y2={Y(c.my)} stroke="var(--mut)" strokeDasharray="3 3" /></>}
      {c.r != null && x1 > x0 && <line x1={X(x0)} y1={Y(yAt(x0))} x2={X(x1)} y2={Y(yAt(x1))} stroke="var(--ok)" strokeWidth="2.4" opacity=".85" />}
      {c.pts.map((p, i) => <circle key={i} cx={X(p.x)} cy={Y(p.y)} r="6.5" fill="var(--bad)" fillOpacity=".45" stroke="var(--bad)" strokeWidth="1.4" />)}
      <text x={(L + R) / 2} y={H - 5} fontSize="10.5" textAnchor="middle" fill="var(--ink)">처음 풀 때 오답률 →</text>
      <text x="11" y={(T + B) / 2} fontSize="10.5" textAnchor="middle" fill="var(--ink)" transform={`rotate(-90 11 ${(T + B) / 2})`}>출제 비중 →</text>
    </svg>
  );
}
const Strip = ({ segs }) => <div className="rv-strip">{segs.map((s, i) => s.pct > 0 && <i key={i} style={{ width: `${s.pct}%`, background: s.color, color: s.ink || "#fff" }}>{s.pct >= 11 ? s.text : ""}</i>)}</div>;

// ───────────────────────────── 장(章)
/** 첫 화면의 「종이 보고서에서 달라진 점」 — 더한 글은 한 줄로 알리고, 수정 안내는 통째로 적는다(닫을 수 없다) */
function Changes({ d, go }) {
  const op = opinionOf(d), cs = correctionsOf(d);
  if (!op && !cs.length) return null;
  return (
    <div className="rv-chg" id="rv-changes">
      <h3 className="rv-h3">종이 보고서에서 달라진 점</h3>
      {op && (
        <button type="button" className="rv-chgi" onClick={() => go("comment")}>
          <span className="hd"><span className="rv-tag add">더한 글</span><b>선생님 종합 의견</b>{op.date && <small>{dateKo(op.date)}</small>}</span>
          <span className="tx">{op.brief || "수업에서 직접 지켜본 모습을 더해 쓴 글이에요. 채점 기록으로 쓴 글과 다르게 읽히는 까닭도 함께 적었어요."}</span>
          <em>선생님 코멘트에서 보기 ›</em>
        </button>)}
      {cs.map((c, i) => (
        <div className="rv-fixbox" key={i} role="note" aria-label="수정 안내">
          <p className="hd"><span className="rv-tag fix">수정 안내</span>{c.date && <small>{dateKo(c.date)}</small>}</p>
          {c.title && <p className="tt">{c.title}</p>}
          <Paras list={c.paras} className="tx" />
          {c.rows.length > 0 && (
            <div className="rv-fixrows" role="table" aria-label="바로잡은 수치">
              <div className="h" role="row"><span role="columnheader" /><span role="columnheader">종이 보고서</span><span role="columnheader">바로잡은 값</span></div>
              {c.rows.map((r, k) => <div key={k} role="row"><span role="rowheader">{r.label}</span><span role="cell" className="b">{r.before}</span><b role="cell">{r.after}</b></div>)}
            </div>)}
        </div>))}
    </div>
  );
}

function ChTop({ d, theme, chs, go }) {
  const s = d.summary, r = s.rates || {}, res = res2Of(r), g = d.gy, e = g?.entry, st = d.student, fx = fixedMarks(d);
  return (
    <>
      <div className="rv-hero">
        <p className="t">{d.title}</p>
        <p className="n">{st.name}<small>{gradeKo(st.grade)}</small></p>
        <p className="p">{md(d.period.start)} ~ {md(d.period.end)}{d.teacher ? ` · 담당 ${d.teacher}` : ""}</p>
        {e && <Suspense fallback={<div className="rv-pic rv-skel">그림을 그리는 중…</div>}><HeroPic gy={g} theme={theme} onOpen={() => go("pic")} /></Suspense>}
        <div className={"rv-nums" + (res != null ? " n3" : "")}>
          <div className="rv-num"><Num value={s.vol.total} /><span>두 달 동안<br />푼 문항{fx.has("total") && <Fix />}</span></div>
          <div className="rv-num"><Num value={r.all ?? r.first ?? 0} suffix="%" /><span>처음 풀 때<br />맞힌 비율{fx.has("first") && <Fix />}</span></div>
          {res != null && <div className="rv-num"><Num value={res} suffix="%" /><span>2차 채점<br />정답률</span></div>}
        </div>
        {e && <div className="rv-quote"><b className="rv-serif">{e.label}</b> <small>{e.label_eum} · {e.src}</small>{g.report && <p>{g.report}</p>}</div>}
      </div>
      <Changes d={d} go={go} />
      <h3 className="rv-h3">차례</h3>
      <div className="rv-toc">{chs.filter((c) => c.id !== "top").map((c, i) => (
        <button type="button" key={c.id} onClick={() => go(c.id)}><i>{i + 1}</i><span><b>{c.t}</b><small>{c.s}</small></span><em>›</em></button>))}</div>
      <div className="rv-notice"><b>안내</b> · 수업과 숙제에서 실제로 푼 문항의 기록으로 만든 과정 보고서예요. 등급이나 석차를 매기는 성적표가 아닙니다.<br />
        <b>1월 보고서부터는 로그인한 뒤에</b> 상세 보고서를 볼 수 있게 바뀔 예정이에요. 이 주소는 댁에만 드린 것이니 다른 곳에 올리지 말아 주세요.</div>
    </>
  );
}

function ChComment({ d }) {
  const paras = parasOf(d.comment), op = opinionOf(d);
  const sign = (d.academy || d.teacher) && <p className="rv-sign">{[d.academy, d.teacher].filter(Boolean).join(" · ")}</p>;
  if (!op) return (
    <>
      <p className="rv-kick">선생님 코멘트</p><h2 className="rv-h2">두 달을 돌아보며</h2>
      <div className="rv-card"><Paras list={paras} />{sign}</div>
    </>
  );
  // 종이를 나눠 준 뒤 더한 글이 있을 때 — 먼저 실린 글(채점 기록 분석) → 선생님 종합 의견 → 두 글이 다른 까닭
  return (
    <>
      <p className="rv-kick">선생님 코멘트</p><h2 className="rv-h2">두 달을 돌아보며</h2>
      <p className="rv-lead">종이 보고서에 실린 글에 <b>선생님 종합 의견</b>을 더했어요. 두 글이 다르게 읽히는 곳이 있어, 그 까닭도 함께 적었어요.</p>
      <div className="rv-card rv-op">
        <p className="hd"><span className="rv-tag">기록 분석</span><b>채점 기록으로 본 두 달</b></p>
        <p className="sb">종이 보고서에 실린 글이에요. 두 달 동안의 채점 기록을 분석해 썼어요.</p>
        <Paras list={paras} />
      </div>
      <div className="rv-card rv-op tch" id="rv-opinion">
        <p className="hd"><span className="rv-tag add">더한 글</span><b>선생님 종합 의견</b></p>
        <p className="sb">수업에서 직접 지켜본 모습을 더해 쓴 글이에요.{op.date && <span className="dt"> {dateKo(op.date)}에 더했어요.</span>}</p>
        {op.parts.length > 0
          ? op.parts.map((x, i) => <div className={"rv-opp" + (x.main ? " main" : "")} key={i}>{x.t && <b className="lb">{x.t}</b>}<Paras list={x.paras} /></div>)
          : <Paras list={op.paras} />}
        {sign}
      </div>
      {op.why && (
        <div className="rv-card rv-op why">
          <p className="hd"><b>두 글이 다른 까닭</b></p>
          <Paras list={op.why.lead} />
          {op.why.items.length > 0 && <ol className="rv-why">{op.why.items.map((x, i) => <li key={i}><span className="rv-en">{i + 1}</span><div>{x.t && <b>{glue(x.t)}</b>}{x.b && <p>{glue(x.b)}</p>}</div></li>)}</ol>}
          {op.why.tail && <p className="rv-p tl">{glue(op.why.tail)}</p>}
        </div>)}
    </>
  );
}

function ChChange({ d }) {
  const c = d.analysis?.change, ms = (d.months || []).filter((m) => m.month), fx = fixedMarks(d);
  return (
    <>
      <p className="rv-kick">두 달의 변화</p><h2 className="rv-h2">달마다 무엇을, 얼마나</h2>
      {c && c.rows.map((r, i) => (
        <Rise className="rv-card" key={i}><div className="rv-mcard"><span className="m">{r[0]}</span><span className="v"><b>{r[1]}</b><span>처음 맞힌 비율 {r[2]}</span>{fx.has(`month:${r[0]}`) && <Fix />}</span><span className="w">{r[3]}</span></div></Rise>))}
      {c?.text && <div className="rv-card"><p className="rv-p">{c.text}</p></div>}
      {ms.filter((m) => (m.n || 0) > 0).length > 1 && (
        <>
          <h3 className="rv-h3">달마다 푼 문항</h3>
          <div className="rv-card"><div className="rv-chart"><MonthChart months={ms} /></div><p className="rv-note">색이 채워진 점이 이번 보고서의 달이에요. 숙제를 늦게 채점해도 푼 달에 들어가도록 맞췄어요.</p></div>
        </>)}
    </>
  );
}

function ChUnits({ d }) {
  const U = d.analysis?.units || [], s = d.summary, units = unitRows(s), band = s.grades?.band || [];
  const [all, setAll] = useState(false);
  const known = band.filter((b) => b.g);
  const gsegs = band.map((b) => { const i = known.indexOf(b), ci = b.g ? Math.min(GRADE_C.length - 1, Math.round((i * (GRADE_C.length - 1)) / Math.max(1, known.length - 1))) : -1;
    return { label: b.g ? b.label || b.g : "그 밖", pct: b.pct, color: ci < 0 ? "#94a3b8" : GRADE_C[known.length === 1 ? 3 : ci], ink: ci >= 0 && ci < 2 && known.length > 1 ? "#083f3b" : "#fff", text: `${b.g || "그 밖"} ${Math.round(b.pct)}%` }; });
  const bu = bandUnits(units), nTot = bu.reduce((a, u) => a + u.n, 0), wTot = bu.reduce((a, u) => a + u.wrong, 0);
  const col = (u, i) => (u.rest ? "#94a3b8" : UNIT_C[i % UNIT_C.length]);
  const pn = (u) => (nTot ? Math.round((100 * u.n) / nTot) : 0), pw = (u) => (wTot ? Math.round((100 * u.wrong) / wTot) : 0);
  const sorted = [...units].sort((a, b) => b.n - a.n), shown = all ? sorted : sorted.slice(0, 10);
  return (
    <>
      <p className="rv-kick">단원별 분석</p><h2 className="rv-h2">단원마다 살펴보기</h2>
      {U.length > 0 && <p className="rv-lead">이번 기간에 공부한 단원을 하나씩 살펴봤어요. 비율은 처음 풀 때 맞힌 비율이에요.</p>}
      {U.map((u, i) => (
        <Rise className="rv-card rv-ucard" key={i}><h4>{u.title}</h4><p className="meta">{u.meta}</p>
          <dl className="rv-dl"><div className="good"><dt>잘한 점</dt><dd>{u.good}</dd></div><div className="fix"><dt>짚을 점</dt><dd>{u.fix}</dd></div><div className="next"><dt>다음 수업</dt><dd>{u.next}</dd></div></dl></Rise>))}
      {band.length > 0 && (
        <>
          <h3 className="rv-h3">어느 학년 · 학기 문제를 풀었나</h3>
          <div className="rv-card"><Strip segs={gsegs} />
            <div className="rv-lg">{gsegs.map((g, i) => <span key={i}><i style={{ background: g.color }} /><em>{g.label}</em><b>{Math.round(g.pct)}%</b></span>)}</div>
            <p className="rv-note">푼 문항을 단원이 속한 학년 · 학기로 나눈 비율이에요.</p></div>
        </>)}
      {bu.length > 1 && nTot > 0 && (
        <>
          <h3 className="rv-h3">단원별 출제 비중과 오답 비중</h3>
          <div className="rv-card">
            <div className="rv-srow"><span>출제 비중</span><Strip segs={bu.map((u, i) => ({ pct: (100 * u.n) / nTot, color: col(u, i), text: `${pn(u)}%` }))} /></div>
            {wTot > 0 && <div className="rv-srow"><span>오답 비중</span><Strip segs={bu.map((u, i) => ({ pct: (100 * u.wrong) / wTot, color: col(u, i), text: `${pw(u)}%` }))} /></div>}
            <div className="rv-lg" style={{ gridTemplateColumns: "1fr" }}>{bu.map((u, i) => <span key={u.key}><i style={{ background: col(u, i) }} /><em>{u.label}</em><b>{pn(u)}%</b>{wTot > 0 && <b className={pw(u) > pn(u) + 4 ? "up" : ""} style={{ width: "3em", textAlign: "right" }}>{pw(u)}%</b>}</span>)}</div>
            <p className="rv-note">같은 색이 같은 단원이에요. 이름 옆 숫자는 출제 비중 · 오답 비중 차례예요. 오답 비중이 출제 비중보다 눈에 띄게 큰 단원(붉은 숫자)은 낸 것에 비해 많이 틀린 단원이에요.</p>
          </div>
        </>)}
      {sorted.length > 0 && (
        <>
          <h3 className="rv-h3">단원별 기록 전체</h3>
          <div className="rv-card"><div className="rv-list">{shown.map((u) => (
            <div className="rv-li" key={u.key}><div className="top"><b>{u.label}</b><span>{Math.round(100 - u.rate)}%<small>{u.n.toLocaleString("ko-KR")}문항</small></span></div><Bar value={100 - u.rate} /></div>))}</div>
            {sorted.length > 10 && <div style={{ textAlign: "center", marginTop: 10 }}><button type="button" className="rv-btn" onClick={() => setAll((v) => !v)}>{all ? "접기" : `나머지 ${sorted.length - 10}개 더 보기`}</button></div>}
            <p className="rv-note">막대와 숫자는 처음 풀 때 맞힌 비율이에요. 문항이 많은 단원부터 적었어요. 단원을 찾지 못한 프린트는 프린트 이름으로 적혀 있어요.</p></div>
        </>)}
    </>
  );
}

function ChErrors({ d }) {
  const E = d.analysis?.errors || [], us = unitRows(d.summary).filter((u) => u.wrong).sort((a, b) => b.wrong - a.wrong).slice(0, 8), max = Math.max(1, ...us.map((u) => u.wrong));
  return (
    <>
      <p className="rv-kick">틀린 문제의 모양</p><h2 className="rv-h2">어디서, 어떻게 틀렸을까</h2>
      <p className="rv-lead">틀린 문항을 모아 보면 몇 가지 모양으로 묶여요. 어디서 보였는지와 수업에서 어떻게 잡아 가는지 적었어요.</p>
      {E.map((e, i) => (
        <Rise className="rv-card rv-ucard" key={i}><h4 style={{ display: "flex", alignItems: "center" }}><span className="rv-en">{i + 1}</span>{e.title}</h4>
          <dl className="rv-dl"><div className="fix"><dt>어디서</dt><dd>{e.where}</dd></div><div className="next"><dt>이렇게 잡아요</dt><dd>{e.how}</dd></div></dl></Rise>))}
      {us.length > 1 && (
        <>
          <h3 className="rv-h3">오답이 모인 단원</h3>
          <div className="rv-card"><div className="rv-list">{us.map((u) => (
            <div className="rv-li" key={u.key}><div className="top"><b>{u.label}</b><span>{u.wrong}<small>문항</small></span></div><Bar value={(100 * u.wrong) / max} bad /></div>))}</div>
            <p className="rv-note">처음 풀 때 틀린 문항이 많았던 단원 차례예요. 많이 낸 단원일수록 숫자가 커질 수 있어요.</p></div>
        </>)}
    </>
  );
}

function ChExcerpts({ d, zoom }) {
  const ex = d.excerpts || [], [f, setF] = useState("");
  const kinds = [...new Set(ex.map((e) => e.reason_ko).filter(Boolean))];
  const list = f ? ex.filter((e) => e.reason_ko === f) : ex;
  // 넓은 화면에서는 그림 모양에 맞춰(가로로 긴 것은 한 줄 · 세로로 긴 것은 두 단) 늘어놓는다. 「선생님 분석」은 같은 프린트의 첫 발췌에만.
  const groups = useMemo(() => groupByShape(list), [list]), wide = useWide();
  const notes = useMemo(() => { const seen = new Set(), m = new Map(); list.forEach((e, i) => { if (e.note && !seen.has(e.title)) { seen.add(e.title); m.set(i, e.note); } }); return m; }, [list]);
  return (
    <>
      <p className="rv-kick">풀이 발췌</p><h2 className="rv-h2">아이의 풀이에서</h2>
      <p className="rv-lead">아이가 직접 쓴 풀이에서 골라 왔어요. 맞힌 답보다 <b>어떻게 생각했는지</b>를 봐 주세요. 그림을 누르면 크게 볼 수 있어요.</p>
      {kinds.length > 1 && <div className="rv-filter">
        <button type="button" className="rv-chip" aria-current={!f} onClick={() => setF("")}>전체 {ex.length}</button>
        {kinds.map((k) => <button type="button" key={k} className="rv-chip" aria-current={f === k} onClick={() => setF(k)}>{k} {ex.filter((e) => e.reason_ko === k).length}</button>)}</div>}
      <div className="rv-exs">{groups.map((g, gi) => {
        const card = ({ e, i }) => (
          <figure className={"rv-ex " + g.kind} key={`${f}-${i}`}>
            <figcaption><span className="no">{i + 1}</span><span className="rv-ty" style={{ background: REASON_C[e.reason] || "#64748b" }}>{e.reason_ko}</span><span className="src"><span className="t">{e.title}</span><span className="lb">{e.label}번</span></span></figcaption>
            <button type="button" className="im" onClick={() => zoom({ src: e.img, cap: e.cap, sub: `${e.title} ${e.label}번` })} aria-label="풀이 그림 크게 보기"><img src={e.img} alt={`${e.title} ${e.label}번 풀이`} loading="lazy" decoding="async" width={e.w || undefined} height={e.h || undefined} style={e.w && e.h ? { aspectRatio: `${e.w} / ${e.h}` } : undefined} /><span className="zoom">크게 보기</span></button>
            <p className="cap">{e.cap}</p>
            {notes.get(i) && <p className="tn"><i>선생님 분석</i>{notes.get(i)}</p>}
          </figure>);
        if (g.kind !== "cols" || !wide) return g.items.map(card);
        return <div className="rv-excols" key={gi}>{splitCols(g.items.map((x) => ({ ...x, note: notes.get(x.i) }))).map((col, ci) => <div className="rv-excol" key={ci}>{col.map(card)}</div>)}</div>;
      })}</div>
    </>
  );
}

function ChPrints({ d, zoom }) {
  const mp = d.mainPrints || [], L = d.printLog || [], fx = fixedMarks(d);
  return (
    <>
      <p className="rv-kick">프린트 기록</p><h2 className="rv-h2">프린트 · 교재마다의 기록</h2>
      {mp.length > 0 && (
        <>
          <h3 className="rv-h3">주요 출제 프린트</h3>
          <div className="rv-mps">{mp.map((p, i) => (
            <button type="button" className="rv-mp" key={i} onClick={() => p.thumb && zoom({ src: p.thumb, cap: p.title, sub: `${p.n}문항${p.day ? ` · ${md(p.day)}` : ""}` })}>
              <span className="ph">{p.thumb ? <img src={p.thumb} alt={`${p.title} 첫 쪽`} loading="lazy" /> : null}</span>
              <span className="tx"><b>{p.title}</b><small>{p.n}문항{p.day ? ` · ${md(p.day)}` : ""}</small><small>처음 {pct(p.first)}{p.final != null && p.final !== p.first ? ` → 마지막 ${pct(p.final)}` : ""}</small></span>
            </button>))}</div>
          <p className="rv-note">{d.method || "새 단원 문제와 지난 오답을 섞어 내고, 틀린 문제는 다음 시간에 다시 풀게 해요. 다시 틀리면 따로 모아 오답 프린트로 냅니다."} 프린트 첫 쪽이에요 — 옆으로 밀어 보세요.</p>
        </>)}
      {L.length > 0 && (
        <>
          <h3 className="rv-h3">프린트별 기록과 선생님 분석</h3>
          <p className="rv-lead">이번 기간에 푼 프린트와 교재를 하나씩 적었어요. 큰 숫자는 처음 풀 때 맞힌 비율, 「→」 뒤는 다시 풀기를 마친 뒤의 비율이에요.</p>
          {L.map((r, i) => (
            <Rise className="rv-card rv-pl" key={i}>
              <div className="top"><div><b>{r.title}{fx.has(`print:${r.title}`) && <Fix />}</b>{r.sub && <small>{r.sub}</small>}</div>
                <div className="rt"><b>{pct(r.first)}</b>{r.final != null && r.final !== r.first && <em>→ {pct(r.final)}</em>}<small>{Number(r.n).toLocaleString("ko-KR")}문항</small></div></div>
              {r.note && <p className="nt">{r.note}</p>}
            </Rise>))}
        </>)}
    </>
  );
}

function ChClass({ d }) {
  const parts = String(d.teacherNote || "").trim().split(/\n{2,}/).map((p) => p.trim()).filter(Boolean);
  const s = d.summary, r = s.rates || {}, sh = s.sheets || {}, res = res2Of(r), c = corrOf(unitRows(s)), T = (s.types || []).slice(0, 10), nTot = (s.types || []).reduce((a, t) => a + t.n, 0) || 1;
  return (
    <>
      <p className="rv-kick">수업 이야기</p><h2 className="rv-h2">선생님의 고민 · 프린트를 내는 방식</h2>
      {parts.length > 0 && <div className="rv-card">{parts.map((p, i) => { const h = p.match(/^##\s*(.+?)(?:\n|$)([\s\S]*)$/), body = h ? h[2].trim() : p; return (
        <div key={i}>{h && <h4 className="rv-th" style={i === 0 ? { marginTop: 0 } : undefined}>{h[1]}</h4>}{body && <p className="rv-p">{body.split("\n").map((l, k) => <span key={k}>{k > 0 && <br />}{l}</span>)}</p>}</div>); })}</div>}
      {sh.n > 0 && (
        <>
          <h3 className="rv-h3">이번 기간 수업 흐름</h3>
          <div className="rv-card"><div className="rv-flow">
            <div><i>1</i><b>{sh.n}장</b><span>프린트를 풀었어요</span></div>
            {res != null && <div><i>2</i><b>{res}%</b><span>2차 채점 정답률 — 틀린 문제를 다시 풀어 맞힌 비율</span></div>}
            <div><i>{res != null ? 3 : 2}</i><b>{sh.wrong || 0}장</b><span>남은 문제는 오답 프린트로</span></div></div>
            <p className="rv-note">틀린 문제는 바로 답을 알려 주지 않고 다음 시간에 다시 풀게 해요.{r.taught ? ` 선생님과 함께 푼 ${r.taught}문항은 방법을 익힌 뒤 다음 프린트에 다시 섞어 냅니다.` : ""}</p></div>
        </>)}
      {(s.focus || []).length > 0 && (
        <>
          <h3 className="rv-h3">집중 학습</h3>
          <div className="rv-two">{s.focus.map((f, i) => (
            <div className="rv-fc" key={i}><b>{f.name}</b><small>{f.n}문항 연습</small><div className="ar"><em>{pct(f.first)}</em><small>처음</small>{f.final != null && f.final !== f.first && <><span>→</span><em className="up">{pct(f.final)}</em><small>마지막</small></>}</div></div>))}</div>
          <p className="rv-note">이번 기간 가장 많이 낸 두 유형이에요. 「처음」은 처음 풀 때 맞힌 비율이에요.</p>
        </>)}
      {c.r != null && (
        <>
          <h3 className="rv-h3">오답률이 높은 단원을 더 많이 냈을까?</h3>
          <div className="rv-card"><div className="rv-chart"><CorrChart c={c} /></div>
            <p className="rv-p" style={{ fontWeight: 700, marginTop: 8 }}>{c.verdict}</p>
            <p className="rv-note">점 하나가 단원 하나예요. 오른쪽일수록 처음 풀 때 많이 틀린 단원, 위쪽일수록 많이 낸 단원이에요. 초록 선이 오른쪽 위로 올라가면 많이 틀린 단원을 더 많이 낸 것이에요. 점선은 평균이에요{c.few ? " · 단원이 적어 참고만 해 주세요" : ""}.</p></div>
        </>)}
      {T.length > 1 && (
        <>
          <h3 className="rv-h3">단원 · 유형별 출제 비중과 오답률</h3>
          <div className="rv-card"><div className="rv-list">{T.map((t, i) => (
            <div className="rv-li" key={i}><div className="top"><b>{t.name}</b><span>{Math.round((100 * t.n) / nTot)}%<small>{t.n}문항 · 오답률 {t.rate}%</small></span></div><Bar value={(100 * t.n) / Math.max(...T.map((x) => x.n))} /></div>))}</div>
            <p className="rv-note">막대는 전체 문항 가운데 그 단원 · 유형을 낸 비중이에요.</p></div>
        </>)}
      {(d.research || []).length > 0 && (
        <>
          <h3 className="rv-h3">함께 읽어 볼 연구</h3>
          <p className="rv-lead">연구 결과는 평균의 이야기라 모든 아이에게 똑같이 들어맞지는 않아요. 요약은 선생님이 우리말로 줄인 것이에요.</p>
          {d.research.map((x, i) => <div className="rv-card rv-rs" key={i}><b>{x.title}</b><p>{x.gist}</p><p className="ap">수업에서는 — {x.apply}</p><p className="ct">{x.cite}{x.doi ? ` https://doi.org/${x.doi}` : ""}</p></div>)}
        </>)}
    </>
  );
}

function ChGuide({ d }) {
  return (
    <>
      <p className="rv-kick">읽는 법</p><h2 className="rv-h2">이 보고서를 읽는 방법</h2>
      {guideItems(d).map(([t, b], i) => <div className="rv-card rv-gd" key={i}><b><span className="rv-en" style={{ marginRight: 0 }}>{i + 1}</span>{t}</b><p>{b}</p></div>)}
    </>
  );
}

// ───────────────────────────── 차례 창 · 그림 크게 보기
function TocSheet({ chs, prefs, setPrefs, cur, go, close, theme, toggle }) {
  const flip = (id) => setPrefs((p) => ({ ...p, off: p.off.includes(id) ? p.off.filter((x) => x !== id) : [...p.off, id] }));
  return (
    <div className="rv-ov" onClick={close} role="dialog" aria-modal="true" aria-label="차례">
      <div className="rv-sheet" onClick={(e) => e.stopPropagation()}>
        <div className="grip" />
        <h3>차례 · 보기 설정<button type="button" className="rv-ib" onClick={close} aria-label="닫기">✕</button></h3>
        <p className="rv-set">보는 방법</p>
        <div className="rv-seg"><button type="button" aria-pressed={prefs.mode === "tab"} onClick={() => setPrefs((p) => ({ ...p, mode: "tab" }))}>한 장씩 넘겨 보기</button><button type="button" aria-pressed={prefs.mode === "all"} onClick={() => setPrefs((p) => ({ ...p, mode: "all" }))}>이어서 보기</button></div>
        <p className="rv-set">볼 장 고르기 <span style={{ fontWeight: 500 }}>— 체크를 끄면 그 장은 건너뛰어요</span></p>
        <div className="rv-tocl">{chs.map((c) => (
          <div className="it" key={c.id} data-off={prefs.off.includes(c.id) ? 1 : 0}>
            <button type="button" onClick={() => { if (prefs.off.includes(c.id)) flip(c.id); go(c.id); close(); }} aria-current={cur === c.id}>{c.t}<small>{c.s}</small></button>
            {c.id !== "top" && <label><input type="checkbox" checked={!prefs.off.includes(c.id)} onChange={() => flip(c.id)} />보기</label>}
          </div>))}</div>
        <p className="rv-set">글자 크기</p>
        <div className="rv-seg">{[[1, "보통"], [2, "크게"], [3, "아주 크게"]].map(([v, l]) => <button type="button" key={v} aria-pressed={prefs.fs === v} onClick={() => setPrefs((p) => ({ ...p, fs: v }))}>{l}</button>)}</div>
        <p className="rv-set">화면 밝기</p>
        <div className="rv-seg"><button type="button" aria-pressed={theme === "light"} onClick={() => theme !== "light" && toggle()}>밝게(한지)</button><button type="button" aria-pressed={theme === "dark"} onClick={() => theme !== "dark" && toggle()}>어둡게(감지)</button></div>
      </div>
    </div>
  );
}
function Lightbox({ it, close }) {
  const sc = useRef(null), pend = useRef(null);
  const [nat, setNat] = useState(null), [box, setBox] = useState(null), [z, setZ] = useState(1);
  const zoomTo = useCallback((nz, at) => { pend.current = at || { fx: 0.5, fy: 0.5 }; setZ(nz); }, []);
  useEffect(() => {
    const k = (e) => { if (e.key === "Escape") close(); else if (e.key === "+" || e.key === "=") setZ((v) => zoomStep(v, 1)); else if (e.key === "-") setZ((v) => zoomStep(v, -1)); };
    window.addEventListener("keydown", k);
    const ov = document.body.style.overflow; document.body.style.overflow = "hidden";
    return () => { window.removeEventListener("keydown", k); document.body.style.overflow = ov; };
  }, [close]);
  useEffect(() => {
    const el = sc.current; if (!el) return undefined;
    const m = () => setBox({ w: el.clientWidth, h: el.clientHeight });
    m(); window.addEventListener("resize", m);
    return () => window.removeEventListener("resize", m);
  }, []);
  const size = zoomSize(nat, box, z);
  // 키운 뒤에는 누른 자리가 가운데 오게 맞춘다(단추로 키우면 한가운데)
  useLayoutEffect(() => {
    const el = sc.current, p = pend.current || { fx: 0.5, fy: 0.5 };
    pend.current = null;
    if (!el || !size) return;
    el.scrollLeft = Math.max(0, size.w * p.fx - el.clientWidth / 2); el.scrollTop = Math.max(0, size.h * p.fy - el.clientHeight / 2);
  }, [z, size?.w, size?.h]);                                            // eslint-disable-line react-hooks/exhaustive-deps
  const onImg = (e) => { e.stopPropagation(); const r = e.currentTarget.getBoundingClientRect(); zoomTo(zoomStep(z, 0), { fx: (e.clientX - r.left) / Math.max(1, r.width), fy: (e.clientY - r.top) / Math.max(1, r.height) }); };
  const last = z >= ZOOMS[ZOOMS.length - 1];
  return (
    <div className="rv-lb" role="dialog" aria-modal="true" aria-label="그림 크게 보기">
      <div className="tb"><span className="tt">{it.sub || ""}</span>
        <button type="button" onClick={() => zoomTo(zoomStep(z, -1))} disabled={z <= 1} aria-label="작게">−</button><span className="pc" aria-live="polite">{Math.round(z * 100)}%</span>
        <button type="button" onClick={() => zoomTo(zoomStep(z, 1))} disabled={last} aria-label="더 크게">＋</button>
        <button type="button" className="x" onClick={close} aria-label="닫기">✕</button></div>
      <div className="sc" ref={sc} onClick={(e) => { if (e.target === e.currentTarget) close(); }}>
        <img src={it.src} alt={it.sub || ""} className={size ? (last ? "out" : "in") : "pre"} style={size ? { width: size.w, height: size.h } : undefined}
          onLoad={(e) => setNat({ w: e.currentTarget.naturalWidth, h: e.currentTarget.naturalHeight })} onClick={onImg} draggable={false} /></div>
      <div className="cp"><small>그림을 누르면 {last ? "처음 크기로 돌아가요" : "더 크게 보여요"} · 두 손가락으로 벌려도 돼요</small>{it.cap}</div>
    </div>
  );
}

/** 열 때 먼저 뜨는 알림 — 종이 보고서를 받은 뒤 더해진 글 · 바로잡은 수치를 짧게(Park 2026-12-23). 누르면 그 자리로, 「보고서 보기」는 처음부터 */
function Briefing({ d, items, enter }) {
  return (
    <div className="rv-brief" role="dialog" aria-modal="true" aria-labelledby="rv-brief-h">
      <div className="in">
        <p className="who">{d.student.name}<small>{d.title}</small></p>
        <h2 id="rv-brief-h">종이 보고서에서<br />달라진 점이 있어요</h2>
        <p className="sub">보고서를 펼치기 전에 짧게 알려 드려요.</p>
        <div className="list">{items.map((x, i) => (
          <button type="button" className={"it " + x.kind} key={i} onClick={() => enter(x.go)}>
            <span className="hd"><span className={"rv-tag " + x.kind}>{x.tag}</span><b>{x.title}</b></span>
            <span className="tx">{x.text}</span>
            <em>{x.kind === "fix" ? "수정 안내 보기 ›" : "바로 보기 ›"}</em>
          </button>))}</div>
        <button type="button" className="rv-btn main go" onClick={() => enter("")}>보고서 보기</button>
        <p className="ft">이 내용은 보고서 첫 화면에도 적혀 있어요.</p>
      </div>
    </div>
  );
}

// ───────────────────────────── 화면
export default function ReportView() {
  const { theme, toggle } = useTheme();
  useThemeHost();
  const h0 = useMemo(() => parseHash(typeof location !== "undefined" ? location.hash : ""), []);
  const [st, setSt] = useState({ s: "load" });
  const [prefs, setPrefsRaw] = useState(loadPrefs);
  const setPrefs = useCallback((fn) => setPrefsRaw((p) => { const n = typeof fn === "function" ? fn(p) : fn; savePrefs(n); return n; }), []);
  const [cur, setCur] = useState(h0.chap || "top");
  const [toc, setToc] = useState(false), [lb, setLb] = useState(null), [fab, setFab] = useState(false);
  const progRef = useRef(null), chipsRef = useRef(null), got = useRef({ at: 0, ttl: 0 });

  // 처음 온 기기: 휴대폰이 밝은 화면이면 밝게(앱 기본은 어둡게)
  useEffect(() => {
    if (themeChecked) return;
    themeChecked = true;
    try { if (!localStorage.getItem("ashrain-theme") && theme === "dark" && window.matchMedia("(prefers-color-scheme: light)").matches) toggle(); } catch { /* */ }
  }, []);                                                               // eslint-disable-line react-hooks/exhaustive-deps

  const load = useCallback(async () => {
    setSt({ s: "load" });
    if (h0.demo) { const { demoReport } = await import("./demoDoc"); setSt({ s: "ok", doc: demoReport(), img: {}, demo: true }); return; }
    if (!h0.token) { setSt({ s: "err", msg: "주소가 올바르지 않아요", sub: "보고서 3쪽의 QR을 휴대폰 카메라로 다시 비춰 주세요." }); return; }
    try { const j = await fetchReport(h0.token); got.current = { at: Date.now(), ttl: j.ttl || 0 }; setSt({ s: "ok", doc: j.doc, img: j.img || {} }); }
    catch (e) { setSt({ s: "err", msg: e.message, sub: e.status === 404 ? "QR을 다시 비춰 보시고, 그래도 열리지 않으면 선생님께 알려 주세요." : "잠시 뒤 다시 시도해 주세요.", retry: e.status !== 404 && e.status !== 400 }); }
  }, [h0]);
  useEffect(() => { load(); }, [load]);
  // 그림 주소는 몇 시간만 산다 — 화면을 오래 열어 두었다가 돌아오면 조용히 새로 받는다(못 받으면 보던 그대로)
  useEffect(() => {
    if (!h0.token) return undefined;
    const onVis = async () => {
      if (document.visibilityState !== "visible" || !linksStale(got.current.at, got.current.ttl)) return;
      try { const j = await fetchReport(h0.token); got.current = { at: Date.now(), ttl: j.ttl || 0 }; setSt({ s: "ok", doc: j.doc, img: j.img || {} }); } catch { /* 그대로 둔다 */ }
    };
    document.addEventListener("visibilitychange", onVis);
    return () => document.removeEventListener("visibilitychange", onVis);
  }, [h0]);

  const d = useMemo(() => (st.s === "ok" ? withImages(st.doc, st.img) : null), [st]);
  const chs = useMemo(() => (d ? chaptersOf(d) : []), [d]);
  const vis = useMemo(() => chs.filter((c) => c.id === "top" || !prefs.off.includes(c.id)), [chs, prefs.off]);
  const active = vis.some((c) => c.id === cur) ? cur : vis[0]?.id || "top";
  // 「달라진 점」 알림 — 알릴 것이 있고 이 기기에서 아직 보지 않았으면 본문보다 먼저 보여 준다
  const brief = useMemo(() => (d ? briefingOf(d) : []), [d]);
  const stamp = useMemo(() => (d ? briefingStamp(d) : ""), [d]);
  const bkey = h0.demo ? "demo" : shortKey(h0.token);
  const seen = useMemo(() => (stamp ? readBrief(bkey) : ""), [stamp, bkey]);
  const [ack, setAck] = useState("");
  const gate = !!stamp && seen !== stamp && ack !== stamp;

  // 문서 머리 — 제목 · 검색 로봇 막기 · 주소창 색
  useEffect(() => {
    const t0 = document.title, m = document.createElement("meta");
    m.name = "robots"; m.content = "noindex,nofollow"; document.head.appendChild(m);
    return () => { document.title = t0; m.remove(); };
  }, []);
  useEffect(() => { if (d) document.title = `${d.student.name} · ${d.title}`; }, [d]);
  useEffect(() => { const m = document.querySelector('meta[name="theme-color"]'); if (!m) return undefined; const old = m.content; m.content = theme === "dark" ? "#12172B" : "#F3EDE0"; return () => { m.content = old; }; }, [theme]);

  const go = useCallback((id) => {
    setCur(id);
    try { history.replaceState(null, "", `#${h0.demo ? "demo" : h0.token}${id === "top" ? "" : `/${id}`}`); } catch { /* */ }
    if (prefs.mode === "all") requestAnimationFrame(() => document.getElementById(`rv-ch-${id}`)?.scrollIntoView({ behavior: "smooth", block: "start" }));
    else window.scrollTo({ top: 0, behavior: "auto" });
  }, [h0, prefs.mode]);

  const enter = useCallback((id) => {
    writeBrief(bkey, stamp); setAck(stamp);
    if (!id) { window.scrollTo({ top: 0, behavior: "auto" }); return; }
    go(id);
    const anchor = id === "comment" ? "rv-opinion" : id === "top" ? "rv-changes" : "";    // 더한 글 · 수정 안내가 있는 자리로
    if (anchor) setTimeout(() => document.getElementById(anchor)?.scrollIntoView({ behavior: "smooth", block: "start" }), 120);
  }, [bkey, stamp, go]);

  // 내린 만큼 · 맨 위로 단추
  useEffect(() => {
    const on = () => {
      const el = document.documentElement, max = el.scrollHeight - window.innerHeight;
      if (progRef.current) progRef.current.style.width = `${max > 0 ? Math.min(100, (100 * window.scrollY) / max) : 0}%`;
      setFab(window.scrollY > 500);
    };
    on(); window.addEventListener("scroll", on, { passive: true }); window.addEventListener("resize", on);
    return () => { window.removeEventListener("scroll", on); window.removeEventListener("resize", on); };
  }, [active, prefs.mode, st.s, gate]);
  // 이어서 보기: 지금 보는 장을 따라 탭이 바뀐다
  useEffect(() => {
    if (prefs.mode !== "all" || !d || typeof IntersectionObserver === "undefined") return undefined;
    const ob = new IntersectionObserver((es) => { const e = es.filter((x) => x.isIntersecting).pop(); if (e) setCur(e.target.dataset.ch); }, { rootMargin: "-35% 0px -60% 0px" });
    document.querySelectorAll(".rv-ch[data-ch]").forEach((el) => ob.observe(el));
    return () => ob.disconnect();
  }, [prefs.mode, d, vis, gate]);
  useEffect(() => { chipsRef.current?.querySelector('[aria-current="true"]')?.scrollIntoView({ inline: "center", block: "nearest", behavior: "smooth" }); }, [active]);

  const render = (id) => {
    switch (id) {
      case "top": return <ChTop d={d} theme={theme} chs={vis} go={go} />;
      case "pic": return (<><p className="rv-kick">그림 해설</p><h2 className="rv-h2">이번 기간의 격언 그림</h2><p className="rv-lead">가운데 원은 {d.gy.short || d.gy.name}의 학습 기록이에요. 원이 어떻게 자라 왔는지, 그림이 어떤 이야기인지 아이와 함께 보세요.</p>
        <Suspense fallback={<div className="rv-stage rv-skel">그림을 그리는 중…</div>}><GyExplain gy={d.gy} theme={theme} report={d.gy.report} short={d.gy.short} /></Suspense></>);
      case "comment": return <ChComment d={d} />;
      case "change": return <ChChange d={d} />;
      case "units": return <ChUnits d={d} />;
      case "errors": return <ChErrors d={d} />;
      case "excerpts": return <ChExcerpts d={d} zoom={setLb} />;
      case "prints": return <ChPrints d={d} zoom={setLb} />;
      case "class": return <ChClass d={d} />;
      case "guide": return <ChGuide d={d} />;
      default: return null;
    }
  };
  const idx = vis.findIndex((c) => c.id === active), prev = vis[idx - 1], next = vis[idx + 1];

  return (
    <div className={`rv rv-${theme === "dark" ? "dark" : "light"}`} data-fs={prefs.fs}>
      <style>{RV_CSS}</style>
      {st.s === "load" && <div className="rv-state"><div className="rv-spin" /><p>보고서를 펼치는 중이에요…</p></div>}
      {st.s === "err" && <div className="rv-state"><b>{st.msg}</b><p>{st.sub}</p>{st.retry && <button type="button" className="rv-btn main" onClick={load}>다시 시도</button>}</div>}
      {st.s === "ok" && d && gate && <Briefing d={d} items={brief} enter={enter} />}
      {st.s === "ok" && d && !gate && (
        <>
          <header className="rv-head">
            <div className="rv-wrap">
              <div className="rv-bar">
                <button type="button" className="rv-ib" onClick={() => setToc(true)} aria-label="차례와 보기 설정 열기"><Menu /></button>
                <h1>{d.student.name}<small>{st.demo ? "본보기 화면" : d.title}</small></h1>
                <button type="button" className="rv-ib" onClick={() => setPrefs((p) => ({ ...p, fs: p.fs >= 3 ? 1 : p.fs + 1 }))} aria-label="글자 크기 바꾸기" title="글자 크기">가<sup style={{ fontSize: 9 }}>{["", "", "+", "++"][prefs.fs]}</sup></button>
                <button type="button" className="rv-ib" onClick={toggle} aria-label={theme === "dark" ? "밝은 화면으로 바꾸기" : "어두운 화면으로 바꾸기"}>{theme === "dark" ? <Sun /> : <Moon />}</button>
              </div>
              <nav className="rv-chips" ref={chipsRef} aria-label="장 고르기">{vis.map((c) => <button type="button" key={c.id} className="rv-chip" aria-current={active === c.id} onClick={() => go(c.id)}>{c.t}</button>)}</nav>
            </div>
            <div className="rv-prog"><i ref={progRef} /></div>
          </header>
          <main className="rv-wrap rv-main">
            {(prefs.mode === "all" ? vis : vis.filter((c) => c.id === active)).map((c) => <section key={c.id} id={`rv-ch-${c.id}`} className="rv-ch" data-ch={c.id}>{render(c.id)}</section>)}
            {prefs.mode === "tab" && (
              <nav className="rv-nav" aria-label="장 넘기기">
                {prev ? <button type="button" onClick={() => go(prev.id)}><small>◂ 앞 장</small><b>{prev.t}</b></button> : <span />}
                {next ? <button type="button" className="next" onClick={() => go(next.id)}><small>다음 장 ▸</small><b>{next.t}</b></button> : <button type="button" onClick={() => go("top")}><small>끝까지 보셨어요</small><b>처음으로 ↺</b></button>}
              </nav>)}
            <footer className="rv-foot">수업 중 연습 기록으로 만든 보고서예요 · 성적표가 아닙니다<br />{[d.academy, "@ashrain.out"].filter(Boolean).join(" · ")}<br />1월 보고서부터는 로그인한 뒤에 상세 보고서를 볼 수 있게 바뀔 예정이에요.</footer>
          </main>
          <button type="button" className={"rv-fab" + (fab ? " on" : "")} onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })} aria-label="맨 위로"><Up /></button>
          {toc && <TocSheet chs={chs} prefs={prefs} setPrefs={setPrefs} cur={active} go={go} close={() => setToc(false)} theme={theme} toggle={toggle} />}
          {lb && <Lightbox it={lb} close={() => setLb(null)} />}
        </>)}
    </div>
  );
}
