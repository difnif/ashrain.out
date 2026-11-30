// ashrain.out — 컨셉 문제 초등부: 문항 · 3단 해설(방침 · 전개 · 확인)을 시청각 해설 꼴(av — printav)로 그리기
//   문항 글은 무대 수식 글자(frames/avprint 의 mathHtml), 그림은 해설 액자와 같은 그림 DSL(frames/figdsl.jsx — 판서 박자 lin10.l10Plan).
//   전개 = 판서 줄이 한 줄씩 나오며 그림이 그 줄에 맞춰 움직인다(해설 영상의 한 장면과 같은 박자) — 화면에 반쯤 들어오면 저절로,
//   그림을 누르면 멈춤 · 다시 누르면 이어서 · 「↺ 처음부터」. 그림은 그림이 차지하는 네모만 잘라 보여 준다(dslBox).
import { useEffect, useMemo, useRef, useState } from "react";
import { FigDsl, dslBox } from "../../features/display/frames/figdsl.jsx";
import { l10Plan, lineAt } from "../../features/display/lin10.js";
import { PALETTE } from "../../features/display/draw.jsx";
import { mathHtml } from "../../features/display/frames/avprint.js";

/** 앱 테마 → 그림 팔레트(어두운 테마면 밝은 선) */
export function figPalette(theme) {
  const dark = theme ? theme === "dark"
    : typeof document !== "undefined" && /\bdark\b/.test(`${document.documentElement.className} ${document.body?.className || ""} ${document.documentElement.dataset?.theme || ""}`);
  return dark ? PALETTE.dark : PALETTE.light;
}

/** 그림 한 장(그 시각 t 의 모습) — 그림이 차지하는 네모만 */
export function DslFig({ av, t, C, uid = "q", className = "" }) {
  const box = useMemo(() => {
    const b = dslBox(av.fig), p = 8;
    return { x: Math.floor(b.x0 - p), y: Math.floor(b.y0 - p), w: Math.ceil(b.x1 - b.x0 + 2 * p), h: Math.ceil(b.y1 - b.y0 + 2 * p) };
  }, [av]);
  return (
    <svg className={"cs-dsl " + className} viewBox={`${box.x} ${box.y} ${box.w} ${box.h}`} role="img" aria-label={`${av.lab ?? av.no}번 그림`}
      style={{ aspectRatio: `${box.w} / ${box.h}`, maxWidth: `${Math.min(100, Math.max(46, box.w / 6.6))}%` }}>
      <FigDsl it={av} t={t} C={C} uid={uid} />
    </svg>
  );
}

/** 문항: 발문(보기는 답 칸이 그린다) + 문제 때 그림 — 문제 그림은 다른 컨셉 문제처럼 늘 흰 종이 칸(.fig-stage)이라
 *  어두운 테마에서도 밝은 테마 선(검은 선)으로 그린다(어두운 테마 선은 흰 종이 위에서 거의 안 보임). 전개(DslPlayer)는 테마 그대로. */
export function ElemQuestion({ it }) {
  const av = it.av;
  const t0 = useMemo(() => Math.max(0, l10Plan(av).plan[0] - 1), [av]);
  return (
    <>
      <div className="cs-qt" dangerouslySetInnerHTML={{ __html: mathHtml(it.stem || av.q) }} />
      {av.fig && <div className="fig-stage cs-qfig cs-elfig"><DslFig av={av} t={t0} C={PALETTE.light} uid={`q${it.id}`} /></div>}
    </>
  );
}

/** 전개 — 판서 줄 + 움직이는 그림(해설 영상의 박자) */
export function DslPlayer({ av, C, autoplay = true }) {
  const P = useMemo(() => l10Plan(av), [av]);
  const end = P.ans + 1600;
  const start = P.plan[1];                                    // 문제 · 방침 읽는 시간은 건너뛰고 판서부터
  const [t, setTs] = useState(autoplay ? start : end);
  const tRef = useRef(t);
  const setT = (v) => { tRef.current = v; setTs(v); };
  const [play, setPlay] = useState(false);
  const ref = useRef(null), raf = useRef(0), last = useRef(0), seen = useRef(false);
  useEffect(() => {
    if (!play) return undefined;
    last.current = performance.now();
    const step = (now) => {
      const dt = Math.min(100, now - last.current);
      last.current = now;
      const n = Math.min(end, tRef.current + dt);
      setT(n);
      if (n >= end) { setPlay(false); return; }
      raf.current = requestAnimationFrame(step);
    };
    raf.current = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf.current);
  }, [play, end]); // eslint-disable-line react-hooks/exhaustive-deps
  // 화면에 반쯤 들어오면 저절로(한 번), 벗어나면 멈춤
  useEffect(() => {
    const el = ref.current;
    if (!el || !autoplay || typeof IntersectionObserver === "undefined") return undefined;
    const io = new IntersectionObserver((ents) => ents.forEach((e) => {
      if (e.isIntersecting && !seen.current) { seen.current = true; setPlay(true); }
      if (!e.isIntersecting) setPlay(false);
    }), { threshold: 0.45 });
    io.observe(el);
    return () => io.disconnect();
  }, [autoplay]);
  const cur = lineAt(P, t);
  const toggle = () => { if (t >= end) { setT(start); setPlay(true); } else setPlay((v) => !v); };
  const restart = (e) => { e.stopPropagation(); setT(start); setPlay(true); };
  return (
    <div ref={ref} className={"cs-dslplay" + (play ? " on" : "")} onClick={toggle} role="button" tabIndex={0} aria-label="해설 움직임 — 누르면 멈추거나 이어서"
      onKeyDown={(e) => { if (e.key === " " || e.key === "Enter") { e.preventDefault(); toggle(); } }}>
      <ol className="fig-steps cs-board cs-elboard">
        {av.lines.map((ln, i) => {
          const on = t >= P.lines[i].a;
          return (
            <li key={i} className={"fig-line" + (on ? " on" : "") + (cur === i ? " now" : "")} style={{ opacity: on ? 1 : 0.12 }}>
              <span className="cs-bt" dangerouslySetInnerHTML={{ __html: mathHtml(ln.s) }} />
              {ln.memo && <span className="fig-hint cs-elmemo" dangerouslySetInnerHTML={{ __html: mathHtml(ln.memo) }} />}
            </li>
          );
        })}
      </ol>
      {av.fig && <div className="cs-dg cs-elfig"><DslFig av={av} t={t} C={C} uid={`p${av.no}`} /></div>}
      <div className={"cs-elans" + (t >= P.ans ? " on" : "")}><span className="lb">답</span><span dangerouslySetInnerHTML={{ __html: mathHtml(av.ans) }} /></div>
      <div className="cs-elctl">
        <span className="cs-elbar"><i style={{ width: `${Math.round(((t - start) / (end - start)) * 100)}%` }} /></span>
        <button type="button" className="cs-elbtn" onClick={restart}>↺ 처음부터</button>
        <span className="cs-elst">{play ? "⏸ 누르면 멈춤" : t >= end ? "다 봤어요" : "▶ 누르면 이어서"}</span>
      </div>
    </div>
  );
}

/** 3단 해설 — 방침 · 전개(움직이는 판서 + 그림) · 확인 → 답 */
export function ElemSolution({ it, C }) {
  const av = it.av;
  return (
    <div className="isol cs-sol cs-elsol">
      <div className="lv cs-st">
        <div className="lv-title"><span className="cs-tg t1">방침</span><span className="cs-tgs">무엇을 구하는지 보고 길을 정해요</span></div>
        {it.given && <p><span className="cs-pn">주어진 것</span> <span dangerouslySetInnerHTML={{ __html: mathHtml(it.given) }} /></p>}
        {it.find && <p><span className="cs-ng">구할 것</span> <span dangerouslySetInnerHTML={{ __html: mathHtml(it.find) }} /></p>}
        <p className="cs-plan" dangerouslySetInnerHTML={{ __html: `→ ${mathHtml(av.plan)}` }} />
      </div>
      <div className="lv cs-st">
        <div className="lv-title"><span className="cs-tg t2">전개</span><span className="cs-tgs">그림을 누르면 멈추고, 다시 누르면 이어서 움직여요</span></div>
        <DslPlayer av={av} C={C} />
      </div>
      {it.check && (
        <div className="lv cs-st">
          <div className="lv-title"><span className="cs-tg t3">확인</span><span className="cs-tgs">다시 보며 확인해요</span></div>
          <p dangerouslySetInnerHTML={{ __html: mathHtml(it.check) }} />
        </div>
      )}
      <div className="ma cs-ma"><b>답</b><span dangerouslySetInnerHTML={{ __html: mathHtml(av.ans) }} /></div>
    </div>
  );
}

/** 정답 HTML(무대 수식 글자) */
export const elemAnsHtml = (it) => mathHtml(it?.av?.ans ?? "");
