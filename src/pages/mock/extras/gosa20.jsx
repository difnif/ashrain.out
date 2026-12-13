// ashrain.out — 학교별 모의고사 「서술형 연습 — 고사성어 20」(munjeong-2026-2f-w02) · 「경전 · 사기 고사 12 (심화)」(w03) 해설 영상 덧장면 (Park 2026-12-13)
// 프린트(문제지 · 해설지)는 글로만, 해설 영상에서만 그림 · 애니메이션 · 자세한 뜻풀이를 더한다 — 문항마다 판서 장면 앞에 세 장면:
//   ① 한자 풀이 — 네 글자가 하나씩 떠오르며 훈 · 음 → 글자 그대로의 뜻 → 뜻 → 쓰임(예문)
//   ② 이야기 — 왼쪽에 이야기 줄이 하나씩, 오른쪽 그림 칸에 움직이는 그림 → 「수학으로 바꾸면」
//   ③ 그림으로 풀기 — 왼쪽 풀이 줄(지금 줄에 금빛 막대)과 오른쪽 그래프 · 표 · 넓이 모형이 같은 박자로
// 해설 3단(식 · 결과 · 답만)에서는 ①② 를 빼고 ③ 만 — 빨리 훑어보는 단계라서.
// 데이터는 ./gosa20-data.js(보관함 MHR-PZ8 의 생성기 av_gosa.py 가 만든다). 그림 요소는 그림 DSL(features/display/frames/figdsl.jsx) —
// DSL 은 판서 박자표(l10Plan)에 맞춰 그리므로, 판서 줄만 있는 빈 문항을 만들어 그 첫 줄 시각(T0)에 모든 요소를 걸고 dl(장면 시각 ms)로 늦춘다.
import { MText, SANS, mathWidth } from "../../../features/display/draw.jsx";
import { seg, E } from "../../../features/display/core.js";
import { l10Plan } from "../../../features/display/lin10.js";
import { PANE_REGION } from "../../../features/display/board.js";
import { FigDsl } from "../../../features/display/frames/figdsl.jsx";
import { GOSA20 } from "./gosa20-data.js";
import { DEEP12 } from "./deep12-data.js";

export const GOSA20_EXAM = "munjeong-2026-2f-w02";
export const DEEP12_EXAM = "munjeong-2026-2f-w03";        // 경전 · 사기 고사 12 (심화, 2026-12-13) — 같은 세 장면
/** 시험 id → (문항 번호 → 덧장면 데이터) */
export const GOSA_EXAMS = {
  [GOSA20_EXAM]: new Map(GOSA20.map((g) => [g.no, g])),
  [DEEP12_EXAM]: new Map(DEEP12.map((g) => [g.no, g])),
};
export const GOSA_BY_NO = GOSA_EXAMS[GOSA20_EXAM];
const HANJA = "'Noto Serif KR', 'Noto Serif CJK KR', 'Nanum Myeongjo', 'Batang', 'Songti SC', 'SimSun', serif";
const LEFT = { x: 80, w: 760 };                          // 이야기 · 풀이 줄 칸(그림 칸은 무대 x 880 ~ 1540)

/* ══════════ 그림 — DSL 요소를 장면 시각으로 ══════════ */
const DUMMY = new WeakMap();
function dummyOf(els, key) {
  let d = DUMMY.get(els);
  if (!d) {
    const it = { no: key, q: "", lines: Array.from({ length: 4 }, () => ({ s: "" })), fig: { kind: "dsl", els: els.map((e) => ({ ...e, at: 0, ...(e.mv ? { mv: { ...e.mv, at: 0 } } : {}) })) } };
    d = { it, T0: l10Plan(it).lines[0].a };
    DUMMY.set(els, d);
  }
  return d;
}
function Fig({ els, t, C, uid }) {
  const { it, T0 } = dummyOf(els, uid);
  return <FigDsl it={it} t={t + T0} C={C} uid={uid} />;
}

/* ══════════ 글자 부품 ══════════ */
const fade = (t, a, d = 550) => seg(t, a, a + d, E.sine);
/** 칸 너비에 맞춰 글자 크기를 줄여 쓴다(아래로 22까지) */
function fitSize(s, size, maxW, weight) {
  let z = size;
  while (z > 22 && mathWidth(s, z, weight) > maxW) z -= 1;
  return z;
}
function Line({ s, x, y, size = 34, w = 560, t, a, fill, maxW = LEFT.w, C, anchor = "start" }) {
  const o = fade(t, a);
  if (o <= 0) return null;
  const z = fitSize(s, size, maxW, w);
  return <MText x={x} y={y + (1 - o) * 12} s={s} size={z} weight={w} anchor={anchor} fill={fill || C.ink} opacity={o} C={C} />;
}
function Panel({ x, y, w, h, t, a, C, fill, edge }) {
  const o = fade(t, a);
  return o > 0 ? <rect x={x} y={y} width={w} height={h} rx={20} fill={fill || C.card} stroke={edge || C.cardEdge} strokeWidth={2.5} opacity={o} /> : null;
}
function Chip({ x, y, s, t, a = 0, C, bg }) {
  const o = fade(t, a), w = mathWidth(s, 26, 700) + 34;
  return o > 0 ? <g opacity={o}><rect x={x} y={y - 32} width={w} height={46} rx={23} fill={bg || C.gold} /><text x={x + 17} y={y} fontFamily={SANS} fontSize={26} fontWeight={700} fill={C.halo}>{s}</text></g> : null;
}

/* ══════════ ① 한자 풀이 ══════════ */
/** 한자 칸 자리 — 네 글자면 270 칸 넷(x 260 ~ 1340), 일곱 글자(삼인행필유아사)면 좁은 칸 일곱 */
function hzLayout(n) {
  const slot = 1440 / n, w = Math.min(270, slot - 30), step = Math.min(850, 3400 / n);
  return { w, fs: w * 0.65, k: w / 270, step, xs: Array.from({ length: n }, (_, i) => 800 + (i - (n - 1) / 2) * slot) };
}
function hanjaPlan(g) {
  const H = hzLayout(g.hz.length), tLit = 600 + g.hz.length * H.step + 500, tMean = tLit + 2400, tUse = tMean + 2600 + 70 * g.mean.join("").length, dur = tUse + 2400 + 60 * g.use.length + 2200;
  return { tLit, tMean, tUse, dur };
}
function HanjaArt({ g, t, C }) {
  const P = hanjaPlan(g), H = hzLayout(g.hz.length);
  return (
    <g>
      <Chip x={80} y={214} s={`서답형 ${g.no} · 한자 풀이`} t={t} C={C} />
      {g.hz.map(([h, hoon, eum], i) => {
        const a = 600 + i * H.step, o = fade(t, a, 700), k = E.back(Math.min(1, Math.max(0, (t - a) / 700)));
        if (o <= 0) return null;
        const x = H.xs[i], s = 0.82 + 0.18 * k, hy = 250 + H.w * 0.70;
        return (
          <g key={i} opacity={o}>
            <rect x={x - H.w / 2} y={250} width={H.w} height={H.w * 0.93} rx={26 * H.k} fill={C.card} stroke={C.cardEdge} strokeWidth={2.5} />
            <g transform={`translate(${x} ${hy}) scale(${s.toFixed(3)}) translate(${-x} ${-hy})`}>
              <text x={x} y={hy} textAnchor="middle" fontFamily={HANJA} fontSize={H.fs} fontWeight={700} fill={C.ink}>{h}</text>
            </g>
            <text x={x} y={250 + H.w * 0.93 + 56 * Math.max(0.75, H.k)} textAnchor="middle" fontFamily={SANS} fontSize={38 * Math.max(0.62, H.k)} fontWeight={500} fill={C.soft}>{hoon}
              <tspan dx={12 * H.k} fontSize={52 * Math.max(0.62, H.k)} fontWeight={800} fill={C.coral}>{eum}</tspan></text>
          </g>
        );
      })}
      <Line s={`${g.name} — 「${g.lit}」`} x={800} y={640} size={44} w={800} t={t} a={P.tLit} fill={C.gold} anchor="middle" maxW={1380} C={C} />
      <Panel x={110} y={672} w={1380} h={g.mean.length > 1 ? 128 : 84} t={t} a={P.tMean} C={C} />
      <Line s="뜻" x={140} y={718} size={28} w={800} t={t} a={P.tMean} fill={C.coral} C={C} />
      {g.mean.map((m, i) => <Line key={i} s={m} x={200} y={720 + i * 50} size={36} w={560} t={t} a={P.tMean + 300 + i * 500} maxW={1270} C={C} />)}
      <Line s={`쓰임 · ${g.use}`} x={800} y={852} size={32} w={500} t={t} a={P.tUse} fill={C.soft} anchor="middle" maxW={1380} C={C} />
    </g>
  );
}

/* ══════════ ② 이야기 ══════════ */
function StoryArt({ g, t, C, uid }) {
  const S = g.story, n = S.lines.length, y0 = 280, dy = 56;
  const yP = y0 + (n - 1) * dy + 42, tm = S.map.length ? S.map[0].t : S.dur;
  return (
    <g>
      <Chip x={80} y={214} s={`이야기 · ${g.src}`} t={t} C={C} />
      {S.lines.map((L, i) => <Line key={i} s={L.s} x={LEFT.x} y={y0 + i * dy} size={32} w={500} t={t} a={L.t} C={C} />)}
      {S.map.length > 0 && <Panel x={60} y={yP} w={800} h={60 + S.map.length * 48} t={t} a={tm - 300} C={C} edge={C.gold} />}
      {S.map.length > 0 && <Line s="수학으로 바꾸면" x={LEFT.x + 4} y={yP + 40} size={26} w={800} t={t} a={tm - 300} fill={C.gold} C={C} />}
      {S.map.map((L, i) => <Line key={i} s={L.s} x={LEFT.x + 4} y={yP + 86 + i * 48} size={29} w={560} t={t} a={L.t} maxW={740} C={C} />)}
      <Fig els={S.els} t={t} C={C} uid={`${uid}s`} />
    </g>
  );
}

/* ══════════ ③ 그림으로 풀기 ══════════ */
function SolveArt({ g, t, C, uid }) {
  const S = g.solve, n = S.lines.length, dy = Math.min(78, 590 / Math.max(1, n)), y0 = 290;
  let cur = -1;
  S.lines.forEach((L, i) => { if (t >= L.t) cur = i; });
  return (
    <g>
      <Chip x={80} y={214} s={`그림으로 풀기 · ${S.title}`} t={t} C={C} bg={C.teal} />
      {S.lines.map((L, i) => {
        const y = y0 + i * dy, on = i === cur && t < S.dur - 3000, o = fade(t, L.t);
        const ans = /^\((1|2)\)/.test(L.s);
        return (
          <g key={i}>
            {on && o > 0 && <rect x={56} y={y - 40} width={10} height={52} rx={5} fill={C.gold} opacity={o} />}
            <Line s={L.s} x={LEFT.x} y={y} size={33} w={ans ? 800 : 560} t={t} a={L.t} fill={ans ? C.coral : C.ink} C={C} />
          </g>
        );
      })}
      <Fig els={S.els} t={t} C={C} uid={`${uid}v`} />
    </g>
  );
}

/** 반쪽 판(듀얼) — 무대 칸을 판 칸에 줄여 넣는다 */
function InPane({ children }) {
  const R = PANE_REGION, x0 = 50, y0 = 175, w = 1500, h = 700;
  const s = Math.min((R.right - R.left) / w, (R.bottom - R.top) / h);
  return <g transform={`translate(${R.left} ${R.top}) scale(${s.toFixed(4)}) translate(${-x0} ${-y0})`}>{children}</g>;
}

const markOf = (lines, sp, lab) => lines.map((L, i) => ({ t: L.t / sp, lab: `${lab} ${i + 1}` }));
/**
 * 이 시험 · 이 문항의 덧장면(판서 장면 앞에 넣는다) — base: 판서 장면의 머리값(no · st · grp · label …)
 * lv 3 이면 ③ 만.
 */
export function gosaScenes(exam, it, sp, lv, base) {
  const g = GOSA_EXAMS[exam?.id]?.get(it.no);
  if (!g) return [];
  const id = `gs${it.no}`;
  const mk = (kind, name, tag, dur, marks, Art) => {
    const title = `서답형 ${it.no} · ${g.name} — ${name}`, sub = `${exam.title} · ${exam.ed} · 그림 해설`;
    return {
      no: base.no, i: base.i, st: base.st, label: base.label, grp: base.grp, key: `${base.key}-${kind}`, dur: Math.round(dur / sp), marks, tsz: "lesson",
      card: `${name} · ${g.name}`, cardTag: tag, cardMeta: "그림 해설", optNote: "",
      title: { e: title, m: title }, sub: { e: sub, m: sub }, extra: kind,
      render: (mode, t, C) => <Art g={g} t={t * sp} C={C} uid={`${id}${kind}`} />,
      pane: (t, C, uid) => <InPane><Art g={g} t={t * sp} C={C} uid={`${id}${kind}${String(uid ?? "").replace(/[^0-9A-Za-z_-]/g, "")}`} /></InPane>,
    };
  };
  const out = [];
  if (lv < 3) {
    const H = hanjaPlan(g);
    out.push(mk("han", "한자 풀이", { s: "뜻", bg: "#7a5cc7" }, H.dur,
      [{ t: 0, lab: "네 글자" }, { t: H.tLit / sp, lab: "글자 그대로" }, { t: H.tMean / sp, lab: "뜻" }, { t: H.tUse / sp, lab: "쓰임" }], HanjaArt));
    out.push(mk("story", "이야기", { s: "이야기", bg: "#b5793a" }, g.story.dur,
      [{ t: 0, lab: "출전" }, ...markOf(g.story.lines, sp, "이야기"), ...(g.story.map.length ? [{ t: g.story.map[0].t / sp, lab: "수학으로" }] : [])], StoryArt));
  }
  out.push(mk("solve", "그림으로 풀기", { s: "그림", bg: "#2a9d8f" }, g.solve.dur, [{ t: 0, lab: "그림" }, ...markOf(g.solve.lines, sp, "줄")], SolveArt));
  return out;
}
