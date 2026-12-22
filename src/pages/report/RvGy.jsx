// 학부모 상세 보고서(/r) — 격언 그림: 「한눈에」의 그림 · 「그림 해설」 장.
// 시록고 강의실 모니터의 움직이는 그림을 그대로 쓴다 — 붓으로 칠해지는 그림(monitor/parts Painted) · 달마다 자라는 원(gyScene drawRing upto).
// 그림은 게시본의 격언 항목 + 달 기록(gy = {entry, months, name}, tt/reportgy.js pub)으로 그 자리에서 다시 그린다(같은 자료면 종이 보고서와 같은 그림).
// 정답률은 그림에도 문장에도 넣지 않는다.
import { useEffect, useMemo, useRef, useState } from "react";
import { sceneLayers, drawRing, ringGeom, ringRadius } from "../../apps/seirocco/gyeokeon/gyScene";
import { TY, TY_DESC } from "../../apps/seirocco/gyeokeon/data";
import { Painted } from "../../apps/seirocco/monitor/parts";
import { splitSubs } from "../../apps/seirocco/monitor/gyVideo";
import { pubSceneOpts, pubMonths } from "../../apps/seirocco/tt/reportgy";
import { ymKo, josa } from "./rvDoc";

const WHO_KO = { P: ["실선", "선생님이 코멘트를 쓴 달"], O: ["끊은 선", "다른 선생님이 본 달"], AI: ["끊은 선", "참고 기록으로 본 달"], E: ["점선", "코멘트 없이 넘어간 달"] };
const reduced = () => { try { return window.matchMedia("(prefers-reduced-motion: reduce)").matches; } catch { return false; } };

/** 화면에 들어오면 한 번 true */
function useSeen(ref, margin = "0px 0px -20% 0px") {
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || seen) return undefined;
    if (typeof IntersectionObserver === "undefined") { setSeen(true); return undefined; }
    const ob = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { setSeen(true); ob.disconnect(); } }, { rootMargin: margin });
    ob.observe(el);
    return () => ob.disconnect();
  }, [ref, seen, margin]);
  return seen;
}

function TypeChip({ k }) {
  const [l, c] = TY[k || "none"];
  return <span className="rv-ty" style={{ background: c }}>{l}</span>;
}
function LineSample({ who }) {
  const dash = who === "P" ? undefined : who === "E" ? "0.6 5" : "7 4";
  return <svg className="rv-line" viewBox="0 0 64 12" aria-hidden="true"><path d="M3 6 Q 20 1 32 6 T 61 6" strokeWidth={who === "P" ? 3 : 2.5} strokeDasharray={dash} /></svg>;
}

function AccBox({ i, t, h, open, tog, children }) {
  return (
    <div className="rv-acc" data-open={open === i ? 1 : 0}>
      <button type="button" onClick={() => tog(i, h)} aria-expanded={open === i}><i>{i + 1}</i>{t}<em>▾</em></button>
      {open === i && <div className="body">{children}</div>}
    </div>
  );
}

/** 「한눈에」의 그림 — 처음 열면 붓으로 한 번 칠해진다 */
export function HeroPic({ gy, theme, onOpen }) {
  const layers = useMemo(() => sceneLayers(gy.entry, pubSceneOpts(gy, theme)), [gy, theme]);
  const [still] = useState(reduced);
  return (
    <div className="rv-pic">
      <Painted layers={layers} span={4200} still={still} />
      {onOpen && <button type="button" className="go" onClick={onOpen}>그림 해설 보기 ▸</button>}
    </div>
  );
}

/** 「그림 해설」 장 */
export function GyExplain({ gy, theme, report, short }) {
  const e = gy.entry, months = useMemo(() => pubMonths(gy.months), [gy]), n = months.length, last = months[n - 1];
  const ro = useMemo(() => ({ months, name: gy.name, label: last.label, entryId: e.id }), [months, gy.name, last.label, e.id]);
  const layers = useMemo(() => sceneLayers(e, pubSceneOpts(gy, theme)), [e, gy, theme]);
  const geom = useMemo(() => ringGeom(ro), [ro]);
  const V = geom.R + 9;
  const rings = useMemo(() => months.map((_, k) => drawRing({ ...ro, upto: k + 1, view: V, wash: layers.wash, theme })), [months, ro, V, layers.wash, theme]);

  // ── ① 원이 자라는 모습
  const [k, setK] = useState(1), [play, setPlay] = useState(false);
  const growRef = useRef(null), seenGrow = useSeen(growRef);
  useEffect(() => { if (seenGrow) { if (reduced()) setK(n); else setPlay(true); } }, [seenGrow, n]);
  useEffect(() => {
    if (!play) return undefined;
    if (k >= n) { setPlay(false); return undefined; }
    const id = setTimeout(() => setK((x) => Math.min(n, x + 1)), Math.max(520, Math.min(1300, 9000 / n)));
    return () => clearTimeout(id);
  }, [play, k, n]);
  const m = months[k - 1];

  // ── ② 원 읽는 법 — 고른 것을 원 위에 짚는다
  const [open, setOpen] = useState(-1), [hl, setHl] = useState(null), [wob, setWob] = useState(0);
  const pick = (h) => { setPlay(false); setK(n); setHl(h); growRef.current?.scrollIntoView({ block: "nearest", behavior: "smooth" }); };
  const tog = (i, h = null) => { const on = open !== i; setOpen(on ? i : -1); if (on) { setPlay(false); setK(n); setHl(h); } else setHl(null); };
  const whos = ["P", "O", "AI", "E"].filter((w) => months.some((x) => x.who === w));
  const types = [...new Set(months.map((x) => x.type || "none"))];
  const R0 = ringRadius(months[0].cum, true);
  const over = k === n && hl ? (
    <svg viewBox={`${-V} ${-V} ${V * 2} ${V * 2}`} aria-hidden="true">
      {hl.ring != null && <circle className="rv-hl" cx={geom.rings[hl.ring].ox} cy={geom.rings[hl.ring].oy} r={geom.rings[hl.ring].q} />}
      {hl.who && geom.rings.map((r, j) => months[j].who === hl.who && <circle key={j} className="rv-hl soft" cx={r.ox} cy={r.oy} r={r.q} />)}
      {hl.type && geom.rings.map((r, j) => (months[j].type || "none") === hl.type && <circle key={j} className="rv-hl soft" cx={r.ox} cy={r.oy} r={r.q} />)}
      {hl.size && <><circle className="rv-hl soft" cx="0" cy="0" r={R0 + 2.4} /><circle className="rv-hl" cx="0" cy="0" r={geom.R + 3.6} /></>}
    </svg>
  ) : null;

  // ── ③ 붓으로 그리는 고사 — 그림이 칠해지는 동안 이야기가 한 문장씩
  const paintRef = useRef(null), seenPaint = useSeen(paintRef);
  const [run, setRun] = useState(0), [step, setStep] = useState(0);
  const subs = useMemo(() => [`${e.label} · ${e.label_eum}`, ...splitSubs(e.story, 46), e.kid].filter(Boolean), [e]);
  useEffect(() => { if (seenPaint && !run) setRun(1); }, [seenPaint, run]);
  useEffect(() => {
    if (!run || reduced()) return undefined;
    if (step >= subs.length - 1) return undefined;
    const id = setTimeout(() => setStep((s) => s + 1), step === 0 ? 2600 : Math.max(3200, Math.min(7000, 2200 + [...subs[step]].length * 90)));
    return () => clearTimeout(id);
  }, [run, step, subs]);
  const replay = () => { setStep(0); setRun((r) => r + 1); };

  const circle = e.scene?.circle, grows = e.scene?.grows;

  return (
    <>
      <h3 className="rv-h3">원이 자라는 모습</h3>
      <div ref={growRef} style={{ scrollMarginTop: 130 }}>
        <div className="rv-stage">
          {k > 1 && <div dangerouslySetInnerHTML={{ __html: rings[k - 2] }} />}
          <div key={`${k}-${wob}`} className={wob && k === n ? "rv-wob" : "rv-grow"} dangerouslySetInnerHTML={{ __html: rings[k - 1] }} />
          {over}
        </div>
        <div className="rv-mline" key={k}><span>{k}번째 겹</span><small>{ymKo(m.label, true)}</small><TypeChip k={m.type} /></div>
        <div className="rv-ctl">
          <button type="button" className="rv-btn main" onClick={() => { setHl(null); if (k >= n) { setK(1); setPlay(true); } else setPlay((p) => !p); }}>{play ? "잠깐 멈춤" : k >= n ? "↺ 처음부터" : "▶ 이어 보기"}</button>
          <input type="range" min="1" max={n} step="1" value={k} aria-label="몇 번째 달까지 볼지" onChange={(ev) => { setPlay(false); setHl(null); setK(+ev.target.value); }} />
        </div>
        <p className="rv-note">한 달에 한 겹씩, {ymKo(months[0].label, true)}부터 {ymKo(last.label)}까지 {n}겹이 쌓였어요. 막대를 밀면 달마다의 모습을 볼 수 있어요.</p>
      </div>

      <h3 className="rv-h3">가운데 원 읽는 법</h3>
      <AccBox open={open} tog={tog} i={0} t="한 겹이 한 달" h={{ ring: n - 1 }}>
        가장 안쪽이 첫 달({ymKo(months[0].label, true)}), 가장 바깥이 이번 달({ymKo(last.label)})이에요. 달을 누르면 위의 원에서 그 겹을 짚어 드려요.
        <div className="rv-rows">{months.map((x, j) => (
          <button type="button" key={j} className="rv-row" aria-pressed={hl?.ring === j} onClick={() => pick({ ring: j })}>
            <span className="k">{ymKo(x.label)}</span><LineSample who={x.who} /><TypeChip k={x.type} /><span className="d">{TY_DESC[x.type || "none"]}</span>
          </button>))}</div>
      </AccBox>
      <AccBox open={open} tog={tog} i={1} t="원의 크기" h={{ size: 1 }}>
        푼 문항이 쌓일수록 원이 커지고, 줄어들지 않아요. 첫 달부터 지금까지 약 <b>{Math.round(last.cum).toLocaleString("ko-KR")}문항</b>이 쌓였어요.
        위 그림에서 안쪽 점선이 첫 달의 크기, 바깥 점선이 지금의 크기예요.
      </AccBox>
      <AccBox open={open} tog={tog} i={2} t="선의 모양" h={{ who: whos[0] }}>
        그달을 누가 어떻게 살폈는지에 따라 선이 달라요. 눌러서 원에서 찾아보세요.
        <div className="rv-rows">{whos.map((w) => (
          <button type="button" key={w} className="rv-row" aria-pressed={hl?.who === w} onClick={() => pick({ who: w })}>
            <LineSample who={w} /><span className="k" style={{ width: "auto" }}>{WHO_KO[w][0]}</span><span className="d">{WHO_KO[w][1]} · {months.filter((x) => x.who === w).length}겹</span>
          </button>))}</div>
      </AccBox>
      <AccBox open={open} tog={tog} i={3} t="선의 색" h={{ type: types[types.length - 1] }}>
        색은 그달 공부의 결이에요. 좋고 나쁨이 아니라, 그달에 어떤 모습이 두드러졌는지를 나타내요.
        <div className="rv-rows">{types.map((t) => (
          <button type="button" key={t} className="rv-row" aria-pressed={hl?.type === t} onClick={() => pick({ type: t })}>
            <TypeChip k={t === "none" ? null : t} /><span className="d">{TY_DESC[t]} · {months.filter((x) => (x.type || "none") === t).length}겹</span>
          </button>))}</div>
      </AccBox>
      <AccBox open={open} tog={tog} i={4} t="일렁이는 모양">
        겹은 반듯한 동그라미가 아니라 조금씩 일렁여요. 이름과 그달의 격언으로 정해져서 같은 무늬는 하나도 없어요 — 나이테나 지문 같은, {short || gy.name}만의 무늬예요.
        <div style={{ marginTop: 10 }}><button type="button" className="rv-btn" onClick={() => { setPlay(false); setK(n); setHl(null); setWob((w) => w + 1); growRef.current?.scrollIntoView({ block: "nearest", behavior: "smooth" }); }}>원 살짝 흔들어 보기</button></div>
      </AccBox>
      {circle && (
        <AccBox open={open} tog={tog} i={5} t="그림 속 원">
          이 격언 그림에서 원은 「{circle}」{josa(circle, "이에요", "예요")}.
          {grows ? <> 「{grows}」{josa(grows, "은", "는")} 이번 달 공부한 양이 평소보다 많을수록 늘어나요.</> : null} 아래 그림에서 찾아보세요. 정답률은 그림 어디에도 넣지 않았어요.
        </AccBox>
      )}

      <h3 className="rv-h3">붓으로 그리는 고사</h3>
      <div ref={paintRef}>
        <div className="rv-stage">{run > 0 && <Painted key={`${run}-${theme}`} layers={layers} span={6500} still={reduced()} />}</div>
        <div className="rv-sub" aria-live="polite"><span key={`${run}-${step}`} className={step === 0 ? "rv-serif" : ""} style={step === 0 ? { fontSize: "1.25em", letterSpacing: ".08em", fontWeight: 700 } : undefined}>{subs[Math.min(step, subs.length - 1)]}</span></div>
        <div className="rv-ctl" style={{ justifyContent: "center" }}><button type="button" className="rv-btn" onClick={replay}>↺ 다시 그리기</button></div>
      </div>

      <h3 className="rv-h3">격언</h3>
      <div className="rv-card">
        <p className="rv-han rv-serif">{e.label}</p>
        <p style={{ color: "var(--mut)", fontSize: ".92em" }}>{e.label_eum} · {e.src}{e.label_kind === "후대 줄임" ? " · 표제는 후대의 줄임말" : ""}</p>
        <div className="rv-orig">
          <p className="h rv-serif">{e.text}</p><p className="e">{e.eum}</p><p className="m">{e.meaning}</p>
        </div>
        <p className="rv-p" style={{ marginTop: 14 }}><span className="rv-lab">그림 속 이야기</span>{e.story}</p>
        <p className="rv-p"><span className="rv-lab">{short || gy.name}에게</span>{e.kid}</p>
        {report && <p className="rv-p"><span className="rv-lab">선생님의 한 줄</span>{report}</p>}
      </div>
      <p className="rv-note">등급이나 점수가 아니에요. 격언은 이번 기간의 학습 모습에 맞춰 옛 책에서 골랐고, 그림은 그 고사를 붓으로 그린 것이에요.</p>
    </>
  );
}
