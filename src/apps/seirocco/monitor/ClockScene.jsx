// 시록고 · 강의실 모니터 — 시계 모드(모드 4): 큰 시계 둘레에 격언 그림을 풀어 놓는다 (짜임: clockLayout.js)
//   숫자(12시간제, 시:분)를 아주 크게, 그 아래 한 줄로 작게 「오후 · 12월 3일 목요일」.
//   격언이 바뀌면 그림이 붓으로 다시 칠해진다: 먼 풍경 · 땅 → 원(숫자 뒤) → 사람 · 동물(구석에 크게) → 땅 위 표시, 그다음 표제 · 음 · 뜻.
import { useLayoutEffect, useMemo, useRef } from "react";
import { sceneLayers } from "../gyeokeon/gyScene";
import { fmt12, useNow } from "./clock";
import { useSteps } from "./parts";
import { clockLayout, fitTransform, ringTransform, panoTransform, VW, VH } from "./clockLayout";

/** 숫자 · 아래 한 줄(오전/오후 · 날짜 · 요일) */
export function ClockDigits({ size }) {
  const now = useNow(), t = fmt12(now);
  return (
    <div className="mv-cdig" style={{ "--dig": size }}>
      <p className="mv-hm">{t.h}<span className={"mv-colon" + (now.getSeconds() % 2 ? " dim" : "")}>:</span>{t.mm}</p>
      <p className="mv-cinfo">{t.ampm} · {t.date}</p>
    </div>
  );
}

/** 그림 조각을 화면에 배치한 SVG 한 장 */
function buildSvg(e, lay) {
  const L = sceneLayers(e, { tag: true });
  const open = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${VW} ${VH}" preserveAspectRatio="xMidYMid slice" aria-hidden="true">`;
  if (lay.kind === "W") {
    // 손그림 장면: 통째로(종이 · 표제 글자 빼고) — 크기는 그린 뒤 재서 맞춘다
    return { L, svg: open + `<g data-fit="whole"><g data-anim="a">${L.back}</g><g data-anim="r">${L.ring}${L.front}</g><g data-anim="f">${L.ground}</g></g></svg>` };
  }
  // 조각 꺼내기(태그가 붙은 g 하나씩)
  const part = (str, name) => { const m = str.match(new RegExp(`<g data-part="${name}"[^>]*>([\\s\\S]*?)</g>(?=<g data-part=|<g data-fig=|$)`)); return m ? m[1] : ""; };
  const far = part(L.back, "far"), ringback = part(L.back, "ringback");
  const gnd = part(L.ground, "gnd");
  const mm = L.ground.match(/<g data-part="marks" data-ground="(\d)">([\s\S]*)<\/g>$/);
  const marks = mm ? mm[2] : "", marksGround = mm ? mm[1] === "1" : false;
  const figs = [...L.ground.matchAll(/<g data-fig="(-?\d)"(?: data-raised="1")?>([\s\S]*?)<\/g>(?=<g data-fig=|<g data-part=)/g)].map((m) => ({ side: +m[1], svg: m[2] }));
  const pano = panoTransform(L.R), ringT = ringTransform(L.R, lay.ring);
  let out = open;
  out += `<g transform="${pano}"><g data-anim="a" opacity=".5">${far}</g><g data-anim="a" opacity=".75">${gnd}</g>${marksGround ? `<g data-anim="m">${marks}</g>` : ""}</g>`;
  out += `<g transform="${ringT}"><g data-anim="r">${ringback}${L.ring}${L.front}</g>${marksGround ? "" : `<g data-anim="m">${marks}</g>`}</g>`;
  lay.clusters.forEach((c, j) => {
    const mine = figs.filter((f) => c.sides.includes(f.side));
    if (!mine.length) return;
    out += `<g data-fit="cl${j}"><g${c.mirror ? ' transform="scale(-1 1)"' : ""}>${mine.map((f) => `<g data-anim="f">${f.svg}</g>`).join("")}</g></g>`;
  });
  return { L, svg: out + "</svg>" };
}

/** 칠하는 차례(칠하기 시간 안의 몫): 먼 풍경 · 땅 → 원 → 사람 → 표시 */
const WIN = { a: [0, 0.35], r: [0.15, 0.5], f: [0.45, 0.92], m: [0.85, 1] };

function ClockArt({ e, lay, span }) {
  const { svg } = useMemo(() => buildSvg(e, lay), [e, lay]);
  const ref = useRef(null);
  useLayoutEffect(() => {
    const root = ref.current;
    if (!root) return;
    // 1) 사람 무리 · 손그림 장면을 상자에 맞춰 키운다(그린 다음 재서)
    for (const g of root.querySelectorAll("g[data-fit]")) {
      const key = g.dataset.fit;
      const box = key === "whole" ? lay.whole : lay.clusters[+key.slice(2)]?.box;
      const anchor = key === "whole" ? lay.whole.anchor : lay.clusters[+key.slice(2)]?.anchor;
      try { const bb = g.getBBox(); g.setAttribute("transform", fitTransform(bb, box, anchor, key === "whole" ? 3.2 : 6)); } catch { /* 숨은 화면 */ }
    }
    // 2) 붓으로 칠하듯 하나씩
    const dur = Math.round(Math.min(700, Math.max(260, span * 0.11)));
    for (const k of Object.keys(WIN)) {
      const kids = [...root.querySelectorAll(`g[data-anim="${k}"]`)].flatMap((g) => [...g.children]);
      const [a, b] = WIN[k], n = kids.length;
      kids.forEach((el, j) => { el.style.animation = `mvInk ${dur}ms ease-out ${Math.round(span * (a + (b - a) * (n > 1 ? j / (n - 1) : 0)))}ms both`; });
    }
  }, [svg, lay, span]);
  return <div ref={ref} className="mv-cart" dangerouslySetInnerHTML={{ __html: svg }} />;
}

/** 격언 하나: 칠하기 → 표제 · 음 · 뜻 */
export function ClockGy({ e, speed, paused, onDone }) {
  const lay = useMemo(() => {
    const L = sceneLayers(e, { tag: true });
    const sides = [...L.ground.matchAll(/data-fig="(-?\d)"/g)].map((m) => +m[1]);
    return clockLayout(e.id, sides, L.bespoke);
  }, [e]);
  const paint = Math.round(6500 / speed);
  const hold = Math.round(Math.min(18000, Math.max(10000, 6000 + [...String(e.meaning || "")].length * 85)) / speed);
  const durs = useMemo(() => [paint, hold], [paint, hold]);
  const i = useSteps(durs, paused, onDone);
  const t = lay.text;
  const n = [...String(e.meaning || "")].length, len = n > 110 ? "l" : n > 70 ? "m" : "s";   // 긴 뜻은 글자를 줄이고 칸을 넓힌다(위로 번져 시계를 덮지 않게)
  const pos = { width: `${(t.width + (len === "l" ? 0.05 : len === "m" ? 0.02 : 0)) * 100}%`, bottom: `${t.bottom * 100}%`, textAlign: t.align };
  if (t.left != null) pos.left = `${t.left * 100}%`; else pos.right = `${t.right * 100}%`;
  return (
    <div className={"mv-fade mv-clockgy k" + lay.kind}>
      <ClockArt e={e} lay={lay} span={paint} />
      <div className={"mv-ktext" + (i >= 1 ? " on" : "")} style={pos} data-len={len}>
        <p className="mv-ktitle"><b>{e.label}</b><span>{e.label_eum}</span></p>
        <p className="mv-kmean">{e.meaning}</p>
      </div>
    </div>
  );
}

/** 시계 모드 한 화면: 격언 그림(바뀜) 위에 숫자(그대로) */
export function ClockStage({ e, idx, speed, paused, onDone }) {
  const lay = useMemo(() => {
    const L = sceneLayers(e, { tag: true });
    return clockLayout(e.id, [...L.ground.matchAll(/data-fig="(-?\d)"/g)].map((m) => +m[1]), L.bespoke);
  }, [e]);
  return (
    <div className="mv-clockshow" style={{ "--dcy": `${lay.digits.cy * 100}%` }}>
      <ClockGy key={idx} e={e} speed={speed} paused={paused} onDone={onDone} />
      <ClockDigits size={lay.digits.size} />
    </div>
  );
}
