// 시록고 · 강의실 모니터 — 조각들: 박자 훅 · 붓으로 칠해지는 그림 · 자라는 원 · 격언 정보판
import { memo, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { drawRing, drawScene } from "../gyeokeon/gyScene";
import { dominantType } from "../gyeokeon/gyPick";
import { TY, SEAL } from "../gyeokeon/data";

/**
 * 박자: durs[i]ms씩 차례로 넘어가고 끝나면 onDone. 멈추면 남은 시간을 기억했다가 이어 간다.
 * 그림 연출은 CSS 애니메이션이라 .mv-paused 가 함께 멈춘다.
 */
export function useSteps(durs, paused, onDone) {
  const [i, setI] = useState(0);
  const rem = useRef(null);
  const done = useRef(onDone);
  done.current = onDone;
  useEffect(() => {
    if (paused || i >= durs.length) return undefined;
    const start = performance.now(), ms = rem.current ?? durs[i];
    let fired = false;
    const id = setTimeout(() => {
      fired = true; rem.current = null;
      if (i + 1 < durs.length) setI(i + 1); else done.current?.();
    }, Math.max(0, ms));
    return () => { clearTimeout(id); if (!fired) rem.current = Math.max(0, ms - (performance.now() - start)); };
  }, [i, paused, durs]);
  return i;
}

/** 층마다 칠하는 구간(칠하기 시간 안의 몫) — 배경 → 원 → 원 둘레 → 땅 · 인물 · 소품 → 표제 */
const WIN = { back: [0, 0.34], ring: [0.04, 0.26], front: [0.26, 0.52], ground: [0.4, 0.9], words: [0.88, 1] };

/**
 * 격언 그림을 붓으로 칠하듯 보여 준다. layers = sceneLayers(e, o).
 * offset: 몇 ms 뒤에 칠하기 시작할지 · span: 칠하는 시간 · ringInstant: 원은 이미 그려져 있음(원이 먼저 자란 뒤) · still: 칠하지 않고 바로
 */
export const Painted = memo(function Painted({ layers, offset = 0, span = 6000, ringInstant = false, still = false }) {
  const html = useMemo(() => layers.open + layers.paper + `<g opacity="${layers.seen ? 1 : 0.55}">`
    + `<g data-l="back">${layers.back}</g><g data-l="ring">${layers.ring}</g><g data-l="front">${layers.front}</g><g data-l="ground">${layers.ground}</g>`
    + `</g><g data-l="words">${layers.words}</g></svg>`, [layers]);
  const ref = useRef(null);
  useLayoutEffect(() => {
    if (still || !ref.current) return;
    const dur = Math.round(Math.min(700, Math.max(260, span * 0.11)));
    for (const g of ref.current.querySelectorAll("g[data-l]")) {
      const l = g.dataset.l;
      if (l === "ring" && ringInstant) continue;
      const [a, b] = WIN[l], kids = [...g.children], n = kids.length;
      kids.forEach((el, j) => {
        const t = offset + span * (a + (b - a) * (n > 1 ? j / (n - 1) : 0));
        el.style.animation = `mvInk ${dur}ms ease-out ${Math.round(t)}ms both`;
      });
    }
  }, [html, offset, span, ringInstant, still]);
  return <div ref={ref} className="mv-svg" dangerouslySetInnerHTML={{ __html: html }} />;
});

/** 원이 한 달씩 자란다: 앞 달 원 위로 이번 달 원이 번져 나온다 */
export function RingGrow({ months, upto, name, label, entryId, view = 56, wash }) {
  const svgs = useMemo(() => months.map((_, k) => drawRing({ months, upto: k + 1, name, label, entryId, view, wash })), [months, name, label, entryId, view, wash]);
  const k = Math.max(1, Math.min(months.length, upto));
  return (
    <div className="mv-ring">
      {k > 1 && <div className="mv-svg" dangerouslySetInnerHTML={{ __html: svgs[k - 2] }} />}
      <div key={k} className="mv-svg mv-grow" dangerouslySetInnerHTML={{ __html: svgs[k - 1] }} />
    </div>
  );
}

export function TypeChip({ k, big }) {
  const [l, c] = TY[k || "none"];
  return <span className={"mv-ty" + (big ? " big" : "")} style={{ background: c }}>{l}</span>;
}

/** 그달 한 줄: n번째 달 · YYYY.M · 주 유형 */
export function MonthLine({ m }) {
  return (
    <div className="mv-mline" key={m.nth}>
      <span>{m.nth}번째 달</span><span className="mv-dim">{m.label}</span><TypeChip k={dominantType(m.S)} />
    </div>
  );
}

/** 원의 선 모양 본보기(관측자): 실선 P · 끊은 선 O/AI · 점선 E */
export function LineSample({ who }) {
  const dash = who === "P" ? "" : who === "E" ? "0.6 5" : "7 4";
  return (
    <svg className="mv-lines" viewBox="0 0 64 12" aria-hidden="true">
      <path d="M3 6 Q 20 1 32 6 T 61 6" fill="none" stroke="#2A2520" strokeWidth={who === "P" ? 3 : who === "E" ? 2.4 : 2.6} strokeLinecap="round" strokeDasharray={dash || undefined} />
    </svg>
  );
}

/** 도장(세로, 주홍) — 강의실 모니터의 낙관은 「애쉬래인」 */
export function Stamp({ name }) {
  return <span className="mv-stamp">{[...String(name || "")].slice(0, 4).map((c, i) => <b key={i}>{c}</b>)}</span>;
}

/** 원 읽는 법(작게, 화면 아래) */
export function RingLegend() {
  return (
    <div className="mv-legend">
      {["rush", "shadow", "cross", "steady", "stubborn", "cue", "evap", "shrink", "auto"].map((k) => (
        <span key={k}><i style={{ background: TY[k][1] }} />{TY[k][0]}</span>
      ))}
      <span className="mv-dim">· 한 달에 한 겹 · 원 크기 = 쌓은 문항</span>
    </div>
  );
}

/** 격언 정보판 — 격언 도우미에서 항목을 열면 나오는 것(그림 · 표제 · 음 · 출전 · 고사 · 아이에게 · 원문 · 음 · 뜻) */
export function Board({ e, svg, pinned }) {
  const pic = useMemo(() => svg || drawScene(e, { seal: SEAL }), [e, svg]);
  return (
    <div className="mv-board">
      <div className="mv-bpic"><div className="mv-svg" dangerouslySetInnerHTML={{ __html: pic }} /></div>
      <div className="mv-btext">
        <div className="mv-btitle"><b>{e.label}</b><span>{e.label_eum}</span><TypeChip k={e.primary} />{pinned && <span className="mv-pinmark">고정</span>}</div>
        <p className="mv-bsrc">{e.src}{e.label_kind === "후대 줄임" ? " · 표제는 후대의 줄임말" : ""}</p>
        <p className="mv-bstory">{e.story}</p>
        <p className="mv-blbl">아이에게</p>
        <p className="mv-bkid">{e.kid}</p>
        <div className="mv-borig">
          <p className="mv-han">{e.text}</p>
          <p className="mv-dim">{e.eum}</p>
          <p>{e.meaning}</p>
        </div>
      </div>
    </div>
  );
}
