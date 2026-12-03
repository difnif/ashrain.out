// 시록고 · 강의실 모니터 — 시계 모드(모드 4 정적 · 5 동적): 큰 시계 둘레에 격언 그림을 풀어 놓는다 (짜임: clockLayout.js)
//   숫자(12시간제, 시:분)의 한가운데를 자리(digits)에 맞춘다 — 아래 한 줄 「오후 · 12월 3일 목요일」은 숫자 밑에 매달릴 뿐 가운데 맞춤에 끼지 않는다.
//   콜론은 깜박이지 않는 검정.
//   격언이 바뀌면 그림이 붓으로 다시 칠해진다: 먼 풍경 · 땅 → 원 → 사람 · 동물 → 땅 위 표시, 그다음 표제(크게) · 뜻(따로).
//   동적: 격언마다 숫자 자리가 옮겨 가고(부드럽게), 숫자 · 원 · 사람 무리가 저마다 다른 빠르기로 천천히 떠다닌다.
import { useLayoutEffect, useMemo, useRef } from "react";
import { sceneLayers } from "../gyeokeon/gyScene";
import { fmt12, useNow } from "./clock";
import { useSteps } from "./parts";
import { clockLayout, fitTransform, ringTransform, panoTransform, VW, VH } from "./clockLayout";

/** 숫자(한가운데가 자리) · 아래 한 줄 */
export function ClockDigits({ x, y, size, drift }) {
  const t = fmt12(useNow());
  return (
    <div className={"mv-cdig" + (drift ? " drift" : "")} style={{ left: `${(x / VW) * 100}%`, top: `${(y / VH) * 100}%`, "--dig": size }}>
      <div className="mv-cdig-in">
        <p className="mv-hm">{t.h}:{t.mm}</p>
        <p className="mv-cinfo">{t.ampm} · {t.date}</p>
      </div>
    </div>
  );
}

const sidesOf = (L) => [...L.ground.matchAll(/data-fig="(-?\d)"/g)].map((m) => +m[1]);
export const layoutFor = (e, dyn) => { const L = sceneLayers(e, { tag: true }); return clockLayout(e.id, sidesOf(L), L.bespoke, dyn); };

/** 그림 조각을 화면에 배치한 SVG 한 장 */
function buildSvg(e, lay) {
  const L = sceneLayers(e, { tag: true });
  const open = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${VW} ${VH}" preserveAspectRatio="xMidYMid slice" aria-hidden="true">`;
  const dr = (k, inner) => (lay.dyn ? `<g class="mv-drift d${k}">${inner}</g>` : inner);
  if (lay.kind === "W") {
    return open + dr(2, `<g data-fit="whole"><g data-anim="a">${L.back}</g><g data-anim="r">${L.ring}${L.front}</g><g data-anim="f">${L.ground}</g></g>`) + "</svg>";
  }
  const part = (str, name) => { const m = str.match(new RegExp(`<g data-part="${name}"[^>]*>([\\s\\S]*?)</g>(?=<g data-part=|<g data-fig=|$)`)); return m ? m[1] : ""; };
  const far = part(L.back, "far"), ringback = part(L.back, "ringback"), gnd = part(L.ground, "gnd");
  const mm = L.ground.match(/<g data-part="marks" data-ground="(\d)">([\s\S]*)<\/g>$/);
  const marks = mm ? mm[2] : "", marksGround = mm ? mm[1] === "1" : false;
  const figs = [...L.ground.matchAll(/<g data-fig="(-?\d)"(?: data-raised="1")?>([\s\S]*?)<\/g>(?=<g data-fig=|<g data-part=)/g)].map((m) => ({ side: +m[1], svg: m[2] }));
  let out = open;
  out += `<g transform="${panoTransform(L.R)}"><g data-anim="a" opacity=".5">${far}</g><g data-anim="a" opacity=".75">${gnd}</g>${marksGround ? `<g data-anim="m">${marks}</g>` : ""}</g>`;
  out += dr(1, `<g transform="${ringTransform(L.R, lay.ring)}"><g data-anim="r">${ringback}${L.ring}${L.front}</g>${marksGround ? "" : `<g data-anim="m">${marks}</g>`}</g>`);
  lay.clusters.forEach((c, j) => {
    const mine = figs.filter((f) => c.sides.includes(f.side));
    if (!mine.length) return;
    out += dr(2 + j, `<g data-fit="cl${j}"><g${c.mirror ? ' transform="scale(-1 1)"' : ""}>${mine.map((f) => `<g data-anim="f">${f.svg}</g>`).join("")}</g></g>`);
  });
  return out + "</svg>";
}

/** 칠하는 차례(칠하기 시간 안의 몫): 먼 풍경 · 땅 → 원 → 사람 → 표시 */
const WIN = { a: [0, 0.35], r: [0.15, 0.5], f: [0.45, 0.92], m: [0.85, 1] };

function ClockArt({ e, lay, span }) {
  const svg = useMemo(() => buildSvg(e, lay), [e, lay]);
  const ref = useRef(null);
  useLayoutEffect(() => {
    const root = ref.current;
    if (!root) return;
    for (const g of root.querySelectorAll("g[data-fit]")) {
      const key = g.dataset.fit, cl = key === "whole" ? null : lay.clusters[+key.slice(2)];
      const box = cl ? cl.box : lay.whole, anchor = cl ? cl.anchor : lay.whole.anchor;
      try { g.setAttribute("transform", fitTransform(g.getBBox(), box, anchor, cl ? 6 : 3.2)); } catch { /* 숨은 화면 */ }
    }
    const dur = Math.round(Math.min(700, Math.max(260, span * 0.11)));
    for (const k of Object.keys(WIN)) {
      const kids = [...root.querySelectorAll(`g[data-anim="${k}"]`)].flatMap((g) => [...g.children]);
      const [a, b] = WIN[k], n = kids.length;
      kids.forEach((el, j) => { el.style.animation = `mvInk ${dur}ms ease-out ${Math.round(span * (a + (b - a) * (n > 1 ? j / (n - 1) : 0)))}ms both`; });
    }
  }, [svg, lay, span]);
  return <div ref={ref} className="mv-cart" dangerouslySetInnerHTML={{ __html: svg }} />;
}

const posStyle = (t) => {
  const s = { textAlign: t.align };
  if (t.left != null) s.left = `${t.left * 100}%`; else s.right = `${t.right * 100}%`;
  if (t.top != null) s.top = `${t.top * 100}%`; else s.bottom = `${t.bottom * 100}%`;
  if (t.width) s.width = `${t.width * 100}%`;
  return s;
};

/** 격언 하나: 칠하기 → 표제(크게 따로) · 뜻(따로) */
export function ClockGy({ e, lay, speed, paused, onDone }) {
  const paint = Math.round(6500 / speed);
  const hold = Math.round(Math.min(20000, Math.max(11000, 6500 + [...String(e.meaning || "")].length * 90)) / speed);
  const durs = useMemo(() => [paint, hold], [paint, hold]);
  const i = useSteps(durs, paused, onDone);
  const n = [...String(e.meaning || "")].length, len = n > 110 ? "l" : n > 70 ? "m" : "s";
  return (
    <div className="mv-fade mv-clockgy">
      <ClockArt e={e} lay={lay} span={paint} />
      <div className={"mv-ktitle" + (i >= 1 ? " on" : "")} style={posStyle(lay.title)}>
        <b>{e.label}</b><span>{e.label_eum}</span>
      </div>
      <div className={"mv-kmean" + (i >= 1 ? " on" : "")} style={posStyle(lay.mean)} data-len={len}>
        <p>{e.meaning}</p>
      </div>
    </div>
  );
}

/** 시계 모드 한 화면: 격언 그림(바뀜) + 숫자(그대로, 동적이면 자리를 옮겨 감) */
export function ClockStage({ e, idx, speed, paused, onDone, dyn = false }) {
  const lay = useMemo(() => layoutFor(e, dyn), [e, dyn]);
  return (
    <div className={"mv-clockshow" + (dyn ? " dyn" : "")}>
      <ClockGy key={idx} e={e} lay={lay} speed={speed} paused={paused} onDone={onDone} />
      <ClockDigits x={lay.digits.x} y={lay.digits.y} size={lay.digits.size} drift={dyn} />
    </div>
  );
}
