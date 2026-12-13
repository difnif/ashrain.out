// ashrain.out — 학교별 모의고사 「해설 영상」: 문항 하나 = 장면 하나 (교실 모니터 장면 형식 · 무대 1600×900)
//
// 해설 액자 공통 틀(features/display/frames/lesson.jsx)이 그대로 돌린다 — 컨셉 문제 해설 영상(pages/sets/videoScenes.jsx)과 같은 모양:
//   단일 | 듀얼 · 빠르기 0.75× ~ 2× · 번호 · 단계 목록(선택형 · 서답형) · 두 막대 · 해설 1 · 2 · 3단(spec.opts).
// 장면 = { key, no, st, dur, grp, marks, title, sub, render(mode, t, C), pane(t, C, uid), card · cardTag · cardMeta }.
// 한 장면의 흐름
//   ① 문제 — 시험지에서 그 문항 칸만(쪽 그림 · 글이 있는 띠만 이어 붙여) 크게
//   ② 방침 — 문제 칸이 왼쪽 위로 작아지고 판서가 시작된다
//   ③ 풀이 — 줄이 하나씩(지금 줄에 금빛 막대). 해설 1단은 줄마다 설명(작은 글씨)까지, 2단은 핵심 변형까지, 3단은 식 세우기 · 결과 · 답만
//      — 3단에 요령(steps.tip)이 있으면 같은 길을 줄인 것이 아니라 지름길로: 「요령」 딱지 + 요령 줄 + 답
//   ④ 답 — 마지막 줄(답). 선택형은 문제 칸의 그 보기에 빨간 동그라미
// 판서는 글이 그림을 돌아 흐르듯 놓는다 — 문제 칸 옆은 칸 오른쪽부터, 칸 아래로 내려가면 판 왼쪽 끝부터(무대 너비를 다 쓴다).
//   반쪽 판은 칸 옆이 넉넉할 때만 옆부터, 아니면 칸 아래부터.
// 풀이 줄은 exam.json 의 items[].steps(비공개 저장소 mock/steps → tools/mock_build.py 가 넣는다):
//   { plan: 방침, lines: [{ t: 1 | 2 | 3, k: 종류, e: 식(무대 수식 글자), n?: 설명 }], tip?: { plan: 요령, lines: [{ k, e }] } }
//   t(단) 3 = 식 세우기 · 최종 결과 · 답 · 경우 나누기 · 조건, 2 = 개념의 핵심 변형, 1 = 계산 · 이항 · 약분 — 해설 N단 = t ≥ N 인 줄
//   k = define · given · case · cond · calc · conc · answer · check (answer 는 늘 마지막 줄 · 3 — 요령 줄 뒤에도 이 답 줄을 쓴다)
//   tip — 과하면 실수가 생기지만 시간을 줄이는 지름길(진짜 다른 길이 있는 문항만). 해설 3단에서만 보인다.
// 한 단이 바로 아래 단과 똑같으면 판 머리에 「해설 3단(2단과 같음)」 — 고장 난 것처럼 보이지 않게.
// 줄이 없는 문항은 ② ③ 대신 보관함 해설그림(items[].sol — 해설지에서 그 문항 칸)을 보여 주고, 그것도 없으면 정답 카드.
// 판서가 넘치면 가장 작은 글자에서 문제 칸과 판서가 함께 위로 흐른다(지금 줄이 늘 보이게 — 무대 밖으로 나가지 않는다).
// 따로 만든 그림 해설이 있는 시험(./extras — 고사성어 20)은 문항마다 그 장면들을 판서 장면 앞에 끼운다(같은 번호 · 「서1」을 고르면 첫 덧장면부터).
import { MText, Caption, mathWidth } from "../../features/display/draw.jsx";
import { seg, win, E, clamp } from "../../features/display/core.js";
import { fileUrl, CIRCLED } from "../../lib/mockexams.js";
import { extraScenes } from "./extras/index.js";      // 시험마다 따로 만든 그림 해설(고사성어 20 — 한자 풀이 · 이야기 · 그림으로 풀기)을 판서 장면 앞에

/** 해설 단 — 1단 = 모든 줄 + 설명 · 2단 = 핵심 변형까지 · 3단 = 식 세우기 · 결과 · 답만 */
export const MOCK_LEVELS = [[1, "1단"], [2, "2단"], [3, "3단"]];
export const LEVEL_DESC = { 1: "모든 줄 + 설명", 2: "핵심 변형까지", 3: "식 · 결과 · 답만" };
export const KINDS = ["define", "given", "case", "cond", "calc", "conc", "answer", "check"];
const PAPER = "#fbf8ef";

/* ══════════ 글자 ══════════ */
/** 등록 글자 꼴(분수 [[a/b]] · 위첨자 x^2 · 선분 {AD})을 무대 수식 글자로 — 서답형 답 · 단원 이름 */
export function regToStage(s) {
  return String(s ?? "")
    .replace(/\{([A-Z]{2,3})\}/g, "$1")
    .replace(/\[\[([^\]/]+)\/([^\]]+)\]\]/g, "{$1/$2}")
    .replace(/\^(\d+|[a-z])/g, "^{$1}")
    .replace(/<<(.+?)>>/g, (m, x) => x.split("|").map((y) => y.trim()).join(",  "))
    .replace(/[ \t\r\n]+/g, " ").trim();
}
/** 무대 글자 다듬기 — 낱자 단위(2.7 m · 40 g)는 바로 세우고, 붙여 쓴 두 문자(ax · bx · kx)는 기울여 쓴다(낱자는 무대 글자가 저절로 기울인다) */
// 붙여 쓴 두 글자 문자(ab · ax · by · xy · pq …)만 기울인다 — at · on · to · is · (ii) · 21st 같은 영어 · 번호는 그대로 세운다
const VAR2 = /^(?:[abcdkpq]{2}|[abcdkpqxy][xy]|[xy][abcdkpq])$/;
export function mathFix(s) {
  return String(s ?? "")
    .replace(/(\d|[a-z]) (m|g)(?![A-Za-z^])/g, "$1 `$2`")
    .replace(/(^|[^A-Za-z`*])([a-fh-kn-z]{2})(?![A-Za-z])/g, (m0, p, w) => (VAR2.test(w) ? `${p}*${w}*` : m0));
}
/** 제목 줄(무대 글자가 아닌 그냥 글자)용 */
export const flatText = (s) => String(s ?? "").replace(/[‹›`]/g, "").replace(/\{([^{}/]*)\/([^{}]*)\}/g, "$1/$2").replace(/\^\{([^}]*)\}/g, "^$1").replace(/\[\[([^\]/]+)\/([^\]]+)\]\]/g, "$1/$2");
const plen = (s) => String(s ?? "").replace(/\{[^}]*\}/g, "00").replace(/[‹›]/g, "").length;
const toks = (s) => String(s).match(/\{[^{}]*\}|\^\{[^}]*\}|./gu) || [];

/** 무대 글자 줄바꿈 — 빈칸에서 바꾸고, 강조(‹ ›)가 줄을 넘으면 다음 줄에서 다시 연다(한 낱말이 너무 길면 글자로) */
export function wrapLine(s, size, maxW, weight = 560) {
  const words = String(s || "").split(" ").filter(Boolean);
  const lines = [];
  const fits = (x) => mathWidth(x, size, weight) <= maxW;
  let line = "";
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (fits(test)) { line = test; continue; }
    if (line) lines.push(line);
    if (fits(w)) { line = w; continue; }
    let cur = "";
    for (const ch of toks(w)) { if (cur && !fits(cur + ch)) { lines.push(cur); cur = ch; } else cur += ch; }
    line = cur;
  }
  if (line) lines.push(line);
  let open = false;
  return lines.map((L) => {
    let x = (open ? "‹" : "") + L;
    open = (x.match(/‹/g) || []).length > (x.match(/›/g) || []).length;
    if (open) x += "›";
    return x;
  });
}

/* ══════════ 문항 칸(쪽 그림) ══════════ */
export const segsOf = (it) => (it.seg?.length ? it.seg : [{ y: it.box.y, h: it.box.h }]);
/** 문항 칸 — { url, pw, ph(쪽 그림 px), cw, ch(이어 붙인 칸 px), segs } | null */
export function cropOf(exam, it) {
  const pg = exam.docs?.find((d) => d.id === "problems")?.pages?.[it.box?.p];
  if (!pg || !it.box) return null;
  const segs = segsOf(it);
  return { url: fileUrl(exam, pg.img), pw: pg.w, ph: pg.h, cw: it.box.w * pg.w, ch: segs.reduce((a, s) => a + s.h, 0) * pg.h, segs };
}
/** 상자에 맞춘 자리(가운데 · top 이면 위에 붙여 · left 면 왼쪽에 붙여) — 확대는 max 배까지 */
export function fitBox(w, h, box, max = 3, top = false, left = false) {
  const s = Math.min(box.w / w, box.h / h, max);
  const W2 = w * s, H2 = h * s;
  return { x: left ? box.x : box.x + (box.w - W2) / 2, y: top ? box.y : box.y + (box.h - H2) / 2, w: W2, h: H2, s };
}
const lerpR = (a, b, k) => ({ x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k, w: a.w + (b.w - a.w) * k, h: a.h + (b.h - a.h) * k });

/** 시험지 칸 그리기 — 종이 카드 위에 띠들을 차례로(같은 쪽 그림에서 잘라) · 선택형 답이면 그 보기에 빨간 동그라미 */
function CropEl({ cr, it, r, ring = 0, C, o = 1 }) {
  if (!cr) return null;
  const s = r.w / cr.cw;
  let off = 0;
  const strips = cr.segs.map((sg, k) => {
    const sh = sg.h * cr.ph, y = r.y + off * s;
    off += sh;
    return (
      <svg key={k} x={r.x} y={y} width={r.w} height={sh * s} viewBox={`${(it.box.x * cr.pw).toFixed(1)} ${(sg.y * cr.ph).toFixed(1)} ${cr.cw.toFixed(1)} ${sh.toFixed(1)}`}
        preserveAspectRatio="none">
        <image href={cr.url} x={0} y={0} width={cr.pw} height={cr.ph} style={{ mixBlendMode: "multiply" }} />
      </svg>
    );
  });
  let ringEl = null;
  if (ring > 0.001 && it.kind === "mc") {
    const a = (it.ans || [])[0], c = (it.ch || [])[a - 1];
    if (c) {
      let base = 0, sg0 = null;
      for (const sg of cr.segs) { if (c.y >= sg.y - 0.002 && c.y <= sg.y + sg.h + 0.002) { sg0 = sg; break; } base += sg.h * cr.ph; }
      if (sg0) {
        const cx = r.x + (c.x - it.box.x) * cr.pw * s, cy = r.y + (base + (c.y - sg0.y) * cr.ph) * s;
        const rr = Math.max(14, 1.9 * c.r * cr.pw * s);
        ringEl = (
          <g>
            <ellipse cx={cx} cy={cy} rx={rr * 1.18} ry={rr} fill="none" stroke="#d1495b" strokeWidth={Math.max(3, rr * 0.16)} strokeLinecap="round"
              pathLength={1} strokeDasharray="1" strokeDashoffset={1 - ring} transform={`rotate(-14 ${cx.toFixed(1)} ${cy.toFixed(1)})`} opacity={0.92} />
          </g>
        );
      }
    }
  }
  return (
    <g opacity={o}>
      <rect x={r.x - 14} y={r.y - 12} width={r.w + 28} height={r.h + 24} rx={14} fill={PAPER} stroke={C.name === "light" ? "rgba(0,0,0,.14)" : "rgba(0,0,0,.08)"} />
      {strips}
      {ringEl}
    </g>
  );
}

/* ══════════ 풀이 줄 · 박자 ══════════ */
/** 그 단에서 보일 줄 — 설명(n)은 1단에서만. 3단에 요령(tip)이 있으면 요령 방침 + 요령 줄 + 답 줄(tip: true) */
export function rowsOf(steps, lv) {
  const all = steps?.lines || [];
  const last = all[all.length - 1];
  const tip = lv === 3 && steps?.tip?.lines?.length ? steps.tip : null;
  const lines = tip ? [...tip.lines.map((L) => ({ ...L, t: 3 })), ...(last?.k === "answer" ? [last] : [])] : all.filter((L) => (Number(L.t) || 1) >= lv);
  return { plan: mathFix((tip ? tip.plan : steps?.plan) || ""), tip: !!tip,
    lines: lines.map((L) => ({ k: L.k || "calc", e: mathFix(L.e || ""), n: lv === 1 ? mathFix(L.n || "") : "", t: Number(L.t) || 1 })) };
}
/** 해설 lv 단이 바로 아래 단과 똑같으면 그 단(2단과 같음 → 2), 아니면 0 */
export function sameLevel(steps, lv) {
  if (lv <= 1 || !steps?.lines?.length) return 0;
  const sig = (R) => JSON.stringify([R.plan, R.tip, R.lines.map((L) => [L.k, L.e, L.n])]);
  return sig(rowsOf(steps, lv)) === sig(rowsOf(steps, lv - 1)) ? lv - 1 : 0;
}
const readMs = (s, base, per, lo, hi) => clamp(base + plen(s) * per, lo, hi);
/** 문항 하나의 박자(1배속 ms) — lv 해설 단 */
export function mockTiming(cr, it, lv) {
  const segH = it.box ? segsOf(it).reduce((a, s) => a + s.h, 0) : 0.15;
  const tQ = clamp(4200 + segH * 30000, 6500, it.kind === "sa" ? 16000 : 13000);
  if (!it.steps?.lines?.length) {
    const tS = tQ + 300;
    return { tQ, tS, dur: tS + (it.sol?.img ? (it.kind === "sa" ? 26000 : 15000) : 9000), steps: [], R: null, tAns: tS };
  }
  const R = rowsOf(it.steps, lv);
  const tPlan = tQ + 300;
  let at = tPlan + (R.plan ? readMs(R.plan, 1500, 62, 2600, 5800) : 700);
  const steps = R.lines.map((L) => {
    const d = readMs(`${L.e} ${L.n}`, 1500, 66, 2600, 7400) + (L.k === "answer" ? 900 : 0);
    const o = { t: at, d };
    at += d;
    return o;
  });
  const tAns = steps.length ? steps[steps.length - 1].t : at;
  return { tQ, tPlan, steps, tAns, dur: at + 3400, R };
}

/* ══════════ 배치 ══════════ */
// 단일(무대 전체): 머리(제목 · 부제)는 StoryPlayer 가 y 64 · 112 에. 문제 칸은 크게 → 왼쪽 위로 작아지고(small · 왼쪽에 붙여),
//   판서는 칸 옆(칸 오른쪽 + gap)에서 시작해 칸 아래로 내려가면 x0 부터 무대 너비를 다 쓴다.
export const ST = { big: { x: 70, y: 150, w: 1460, h: 640 }, small: { x: 56, y: 150, w: 540, h: 650 },
  board: { x0: 70, x1: 1540, y: 156, bottom: 800, gap: 50, beside: 420 }, sizes: [40, 38, 36, 34, 32, 30, 28, 26], cap: { y: 858, size: 30 }, clipTop: 130, W: 1600 };
// 반쪽 판(800×900): 머리 줄(시험 · 번호 · 빠르기)은 lesson.jsx 가 y 116 에. 문제 칸은 크게 → 위 띠(왼쪽에 붙여),
//   판서는 칸 옆이 beside 이상 남으면 옆부터, 아니면 칸 아래부터.
export const PN = { big: { x: 40, y: 150, w: 720, h: 660 }, small: { x: 48, y: 140, w: 704, h: 230 },
  board: { x0: 70, x1: 746, y: 150, bottom: 840, gap: 40, beside: 300 }, sizes: [30, 28, 26, 24, 22], cap: { y: 880, size: 22 }, clipTop: 124, W: 800 };

/** 판서 칸 — { x0, x1, y(첫 줄 윗선), bottom, K: { y1 칸 바닥, bx 칸 옆 시작 } | null(칸 옆에는 두지 않음) } */
export function boardArea(G, small) {
  const b = G.board;
  if (!small) return { x0: b.x0, x1: b.x1, y: b.y, bottom: b.bottom, K: null };
  const y1 = small.y + small.h + 12, bx = Math.round(small.x + small.w + 14 + b.gap);
  if (b.x1 - bx >= b.beside) return { x0: b.x0, x1: b.x1, y: b.y, bottom: b.bottom, K: { y1: y1 + 10, bx } };
  return { x0: b.x0, x1: b.x1, y: y1 + 28, bottom: b.bottom, K: null };
}

const KTAG = { answer: "답", check: "확인" };
/** 판서 배치 — 들어가는 가장 큰 글자로, 넘치면 가장 작은 글자 + 밀어 올리기(scroll). 줄마다 x0(그 줄 왼쪽 끝 — 문제 칸 옆이면 칸 오른쪽) */
export function boardLayout(T, area, sizes) {
  const R = T.R;
  const xAt = (top) => (area.K && top < area.K.y1 ? area.K.bx : area.x0);
  const build = (size) => {
    const rows = [];
    const lh = Math.round(size * 1.5), ns = Math.max(18, Math.round(size * 0.74)), nlh = Math.round(ns * 1.42);
    let y = area.y + size;                         // 글자 바닥선
    // ② 방침(3단 요령이면 「요령」) — 딱지 + 글(접힘)
    if (R.plan) {
      const word = R.tip ? "요령" : "방침";
      const x0 = xAt(y - size);
      const tw = mathWidth(word, Math.round(size * 0.7), 800) + size * 0.8;
      const pl = wrapLine(R.plan, size, area.x1 - x0 - tw - 14, 560);
      pl.forEach((s, i) => { rows.push({ t: T.tPlan, li: -1, s, x0, x: x0 + tw + 14, y, size, w: 560, tag: i === 0 ? { s: word, w: tw, tip: R.tip } : null, plan: true }); y += lh; });
      y += Math.round(size * 0.35);
    }
    // ③ 풀이 줄 — 딱지(답 · 확인) · 경우 ▸ · 1단은 설명(같은 줄에 들어가면 옆에, 아니면 아래 작게)
    R.lines.forEach((L, i) => {
      const t = T.steps[i].t;
      const ans = L.k === "answer";
      const sz = ans ? Math.round(size * 1.1) : size;
      const x0 = xAt(y - sz);
      const aw = area.x1 - x0;
      const tagS = KTAG[L.k];
      const tw = tagS ? mathWidth(tagS, Math.round(sz * 0.62), 800) + sz * 0.7 + 12 : L.k === "case" ? mathWidth("▸ ", sz, 600) : 0;
      const parts = wrapLine(L.e, sz, aw - tw, ans ? 680 : 560);
      parts.forEach((s, j) => {
        rows.push({ t, li: i, s: L.k === "case" && j === 0 ? `▸ ${s}` : s, x0, x: x0 + (L.k === "case" && j === 0 ? 0 : tw), y, size: sz, w: ans ? 680 : 560,
          tag: j === 0 && tagS ? { s: tagS, w: tw - 12, ans } : null, ans });
        y += Math.round(sz * 1.5);
      });
      if (L.n) {
        const lastW = mathWidth(parts[parts.length - 1] || "", sz, ans ? 680 : 560) + tw;
        const note = `← ${L.n}`;
        if (parts.length === 1 && lastW + 28 + mathWidth(note, ns, 520) <= aw) {
          const r = rows[rows.length - 1];
          rows.push({ t: t + 350, li: i, s: note, x0, x: x0 + lastW + 28, y: r.y, size: ns, w: 520, note: true });
        } else {
          wrapLine(note, ns, aw - tw - 8, 520).forEach((s) => { rows.push({ t: t + 350, li: i, s, x0, x: x0 + tw + 8, y: y - Math.round(sz * 0.42) + ns * 0.2, size: ns, w: 520, note: true }); y += nlh; });
          y += Math.round(size * 0.12);
        }
      }
    });
    const bottom = rows.length ? Math.max(...rows.map((r) => r.y + r.size * 0.35)) : area.y;
    return { rows, size, bottom };
  };
  let pick = null;
  for (const size of sizes) { pick = build(size); if (pick.bottom <= area.bottom) return { ...pick, scroll: 0 }; }
  return { ...pick, scroll: pick.bottom - area.bottom };
}

/** 밀어 올리기 — 나타난 줄마다 그 줄 바닥이 판 아래를 넘은 만큼(나타날 때 부드럽게). 문제 칸도 같이 흐른다 */
export function scrollOff(B, area, t) {
  if (!B || !(B.scroll > 0)) return 0;
  let off = 0;
  for (const r of B.rows) {
    if (t < r.t) continue;
    const over = r.y + r.size * 0.35 - area.bottom;
    if (over > 0) off = Math.max(off, over * E.sine(seg(t, r.t, r.t + 520)));
  }
  return off;
}

/** 판서 그리기 — 지금 줄은 또렷하게 · 금빛 막대, 앞 줄은 조금 흐리게 */
function BoardEl({ B, t, C }) {
  const vis = B.rows.filter((r) => t >= r.t);
  if (!vis.length) return null;
  const curLi = Math.max(...vis.map((r) => r.li));
  const curT = Math.max(...vis.filter((r) => r.li === curLi && !r.note).map((r) => r.t));
  const dimK = seg(t, curT, curT + 500);
  const cur = vis.filter((r) => r.li === curLi && !r.note);
  const out = [];
  if (cur.length && curLi >= 0) {
    const top = Math.min(...cur.map((r) => r.y - r.size * 0.95)), bot = Math.max(...cur.map((r) => r.y + r.size * 0.22));
    out.push(<rect key="bar" x={cur[0].x0 - 22} y={top} width={6} height={bot - top} rx={3} fill={C.bar} opacity={win(t, curT, Infinity, 420, 320)} />);
  }
  vis.forEach((r, i) => {
    const a = win(t, r.t, Infinity, 420, 320);
    const now = r.li === curLi || r.plan && curLi < 0;
    const op = a * (now ? 1 : 1 - 0.32 * dimK);
    const yy = r.y + (1 - seg(t, r.t, r.t + 420, E.out)) * 12;
    const tg = r.tag;
    out.push(
      <g key={i} opacity={op}>
        {tg && (<>
          <rect x={r.x0} y={yy - r.size * 0.84} width={tg.w} height={r.size * 1.06} rx={r.size * 0.3}
            fill={tg.ans ? C.gold : "none"} stroke={tg.ans ? "none" : tg.tip ? C.gold : C.soft} strokeWidth={2} opacity={tg.ans ? 0.9 : 0.8} />
          <MText x={r.x0 + tg.w / 2} y={yy - r.size * 0.12} s={tg.s} size={Math.round(r.size * (r.plan ? 0.7 : 0.62))} weight={800} anchor="middle"
            fill={tg.ans ? C.paper : tg.tip ? C.gold : C.soft} C={C} />
        </>)}
        <MText x={r.x} y={yy} s={r.s} size={r.size} weight={r.w} fill={r.note ? C.soft : C.ink} accent={r.ans ? C.gold : undefined} C={C} />
      </g>,
    );
  });
  return <g>{out}</g>;
}

/** 해설그림(줄이 없는 문항) · 정답 카드 */
function SolEl({ exam, it, r, C, o }) {
  if (o <= 0.001) return null;
  if (it.sol?.img) {
    return (
      <g opacity={o}>
        <rect x={r.x - 14} y={r.y - 12} width={r.w + 28} height={r.h + 24} rx={14} fill={PAPER} />
        <image href={fileUrl(exam, it.sol.img)} x={r.x} y={r.y} width={r.w} height={r.h} preserveAspectRatio="xMidYMid meet" style={{ mixBlendMode: "multiply" }} />
      </g>
    );
  }
  const ans = it.kind === "mc" ? `정답  ‹${(it.ans || []).map((a) => CIRCLED[a] || a).join(", ")}›` : `답  ‹${regToStage(it.answer)}›`;
  return (
    <g opacity={o}>
      <MText x={r.x + r.w / 2} y={r.y + Math.min(r.h / 2, 120)} s={ans} size={44} weight={700} anchor="middle" C={C} />
    </g>
  );
}

/* ══════════ 장면 ══════════ */
const itemLabel = (it) => (it.kind === "mc" ? `${it.no}번` : `서답형 ${it.no}`);
/** 목록 · 막대 번호 — 선택형 1 · 2 …, 서답형 서1 · 서2 … */
export const sceneNo = (it) => (it.kind === "mc" ? it.no : `서${it.no}`);

function bodyOf(exam, it, lv, mode) {
  const cr = cropOf(exam, it);
  const T = mockTiming(cr, it, lv);
  const G = mode === "pane" ? PN : ST;
  const big = cr ? fitBox(cr.cw, cr.ch, G.big, mode === "pane" ? 2.4 : 2.6) : null;
  const small = cr ? fitBox(cr.cw, cr.ch, G.small, 1.6, true, true) : null;
  const area = boardArea(G, small);
  let B = null, solR = null;
  if (T.R) B = boardLayout(T, area, G.sizes);
  else {
    const top = (small ? small.y + small.h : G.small.y) + 40;
    if (it.sol?.img) solR = fitBox(it.sol.w || 800, it.sol.h || 600, mode === "pane" ? { x: 48, y: top, w: 704, h: G.board.bottom - top } : { x: 640, y: 150, w: 900, h: 650 }, 1.8);
    else solR = mode === "pane" ? { x: 48, y: top, w: 704, h: 300 } : { x: 640, y: 150, w: 900, h: 400 };
  }
  return { cr, T, big, small, area, B, solR };
}

function draw(exam, it, Bd, t, C, id, pane) {
  const { cr, T, big, small, area, B, solR } = Bd;
  const G = pane ? PN : ST;
  const page = [];
  if (cr) {
    const k = E.sine(seg(t, T.tQ - 450, T.tQ + 450));
    const r = lerpR(big, small, k);
    const ring = T.R ? seg(t, T.tAns + 250, T.tAns + 1100, E.out) : 0;
    page.push(<CropEl key="crop" cr={cr} it={it} r={r} ring={ring} C={C} o={seg(t, 0, 380)} />);
  }
  if (B) page.push(<BoardEl key="bd" B={B} t={t} C={C} />);
  else page.push(<SolEl key="sol" exam={exam} it={it} r={solR} C={C} o={seg(t, T.tS, T.tS + 600)} />);
  // 판서가 넘치면 문제 칸 · 판서가 함께 위로 — 머리 줄 아래 · 판 바닥 아래로는 그리지 않는다(판마다 clipPath id 가 따로)
  const off = scrollOff(B, area, t);
  const clipId = `${id}-pg`;
  const caps = [{ t: 300, u: T.tQ, s: `${itemLabel(it)} — 문제를 읽어요` }];
  const cap = <Caption key="cap" t={t} caps={caps} C={C} y={G.cap.y} size={G.cap.size} />;
  return (
    <g>
      <defs><clipPath id={clipId}><rect x={0} y={G.clipTop} width={G.W} height={area.bottom + 30 - G.clipTop} /></clipPath></defs>
      <g clipPath={`url(#${clipId})`}><g transform={off ? `translate(0 ${(-off).toFixed(1)})` : undefined}>{page}</g></g>
      {pane ? <g transform="translate(-400 0)">{cap}</g> : cap}
    </g>
  );
}

/** 풀이 눈금(옆 짧은 막대) — 문제 · 방침(요령) · 줄 · 답 (장면 시각 = 1배속 ÷ 빠르기) */
function marksOf(T, sp) {
  if (!T.R) return [{ t: 0, lab: "문제" }, { t: T.tS / sp, lab: "해설" }];
  const snip = (s) => { const x = flatText(s); return x.length > 18 ? x.slice(0, 17) + "…" : x; };
  const out = [{ t: 0, lab: "문제" }];
  if (T.R.plan) out.push({ t: T.tPlan / sp, lab: T.R.tip ? "요령" : "방침" });
  T.R.lines.forEach((L, i) => out.push({ t: T.steps[i].t / sp, lab: L.k === "answer" ? "답" : `${i + 1}줄 · ${snip(L.e)}` }));
  return out;
}

/** 글꼴이 늦게 오면 다시 재도록 — 해설 영상 화면이 글꼴을 다 받은 뒤 부른다(박자는 글꼴과 상관없다) */
let fontEpoch = 0;
export function bumpMockFonts() { fontEpoch++; }
const BODY = new WeakMap();
function bodies(exam, it, lv) {
  let m = BODY.get(it);
  if (!m) { m = new Map(); BODY.set(it, m); }
  if (!m.has(lv)) {
    let S = null, Se = -1, P = null, Pe = -1;
    m.set(lv, {
      single: () => { if (!S || Se !== fontEpoch) { S = bodyOf(exam, it, lv, "single"); Se = fontEpoch; } return S; },
      pane: () => { if (!P || Pe !== fontEpoch) { P = bodyOf(exam, it, lv, "pane"); Pe = fontEpoch; } return P; },
    });
  }
  return m.get(lv);
}

function sceneOf(exam, it, lv, sp) {
  const b = bodies(exam, it, lv);
  const T = b.single().T;
  const has = !!T.R;
  const unit = flatText(regToStage(it.kind === "mc" ? it.unit : it.title || it.unit));
  const title = `${itemLabel(it)} · ${unit}`;
  const same = has ? sameLevel(it.steps, lv) : 0;
  const sub = `${exam.title} · ${exam.ed} · ${it.pts}점 · ${has ? `해설 ${lv}단${same ? `(${same}단과 같음)` : ""}` : "해설지"}`;
  const id = `mx${String(exam.id).replace(/[^0-9a-z]/gi, "")}-${it.i}-${lv}`;
  return {
    key: `${exam.id}-${it.i}`, no: sceneNo(it), i: it.i, st: it.kind === "mc" ? 1 : 2, label: itemLabel(it),
    dur: Math.round(T.dur / sp), grp: it.kind === "mc" ? "선택형" : "서답형", tsz: "lesson",
    marks: marksOf(T, sp),
    card: unit, cardTag: { s: it.kind === "mc" ? "선택" : "서답", bg: it.kind === "mc" ? "#2a9d8f" : "#d1495b" }, cardMeta: `${it.pts}점${has ? "" : " · 해설지"}`,
    title: { e: title, m: title }, sub: { e: sub, m: sub }, optNote: same ? `= ${same}단` : "",
    render: (mode, t, C) => draw(exam, it, b.single(), t * sp, C, id, false),
    pane: (t, C, uid) => draw(exam, it, b.pane(), t * sp, C, `${id}${String(uid ?? "").replace(/[^0-9A-Za-z_-]/g, "")}`, true),
    timing: T, layout: b.single, paneLayout: b.pane, hasSteps: has,                 // 검산용
  };
}

/** 시험 하나의 장면 목록 — sp 빠르기 · st 단계(0 전체 · 1 선택형 · 2 서답형) · lv 해설 단(1 · 2 · 3). 같은 인자면 같은 목록 */
const LISTS = new WeakMap();
export function mockScenes(exam, sp = 1, st = 0, lv = 1) {
  let m = LISTS.get(exam);
  if (!m) { m = new Map(); LISTS.set(exam, m); }
  const k = `${sp}|${st}|${lv}`;
  if (m.has(k)) return m.get(k);
  const items = (exam.items || []).filter((it) => !st || (st === 1 ? it.kind === "mc" : it.kind === "sa"));
  const list = (items.length ? items : exam.items || []).flatMap((it) => {
    const sc = sceneOf(exam, it, lv, sp);
    return [...extraScenes(exam, it, sp, lv, sc), sc];
  });
  m.set(k, list);
  return list;
}
