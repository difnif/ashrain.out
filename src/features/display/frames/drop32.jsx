// ashrain.out — 시청각 학습 › 문제 풀이 해설: 「공 떨어뜨리기 확률 32제」 (frames/drop32.jsx)
// 고를 것이 너무 많으면 아이들이 잘 못 쓰므로, 따로 묶은 콘텐츠 하나로 차례를 정해 둔다:
//   1단계 카드뉴스 열일곱 장 — 공 4개를 A 1 · B 1 · C 2로 나누는 문제를 먼저 풀어 보인다
//     (문제 → 규칙 읽기 → 길 세기 → 공 1개의 확률 → 순서 세기 → 한 순서의 확률 → 답 → 다른 방법 → 정리)
//     + 12가지를 세는 여러 방법 일곱 장(A · B 차례로 · C 자리부터 · 다 다르게 보고 ÷ 2 · 첫 자리로 나누기 · 사전식 · 비교 · 공 5개 해 보기)
//   2 ~ 9단계 문항 32 — 그릇 3 · 4개 × 공 3 ~ 6개 × 4가지(프린트와 같은 번호), 판서는 일차함수 10단계 액자와 같은 재생기(L10Art)
//     · 그림은 못 판(frames/drop32fig.jsx — 길의 수가 한 줄씩, 그릇마다 공이 떨어져 쌓인다).
// 조작은 해설 액자 공통 틀(frames/lesson.jsx) — 단계 목록에서 「그릇 3개 · 공 5개」처럼 골라 그 4문항만, 번호를 골라 그 문항부터.
// 계산: ../drop32.js · 문항: ../drop32-items.js
import { memo } from "react";
import { MText, SANS, mathWidth } from "../draw.jsx";
import { seg, E } from "../core.js";
import { l10Plan } from "../lin10.js";
import { PANE_REGION } from "../board.js";
import { DROP32_ITEMS, DROP32_STAGE, DROP32_SET } from "../drop32.js";
import { L10Art } from "./lin10.jsx";
import { stepMarks } from "./scrub.jsx";
import { LessonFrame } from "./lesson.jsx";
import { sigTop } from "./sigdocs.jsx";
import { PegsDraw, pegGeom } from "./drop32fig.jsx";

const TITLE = "공 떨어뜨리기 확률 32제";

/* ══════════ 카드뉴스 — 그리기 부품 ══════════ */
const fade = (t, a, d = 550) => seg(t, a, a + d, E.sine);
/** 나타나며 살짝 올라오는 글자 */
function T({ s, x, y, size = 38, w = 600, t, a = 0, fill, anchor = "start", C }) {
  const o = fade(t, a);
  if (o <= 0) return null;
  return <MText x={x} y={y + (1 - o) * 14} s={s} size={size} weight={w} anchor={anchor} fill={fill || C.ink} opacity={o} C={C} />;
}
function Panel({ x, y, w, h, t, a = 0, C, fill }) {
  const o = fade(t, a);
  return o > 0 ? <rect x={x} y={y} width={w} height={h} rx={22} fill={fill || C.card} stroke={C.cardEdge} strokeWidth={2.5} opacity={o} /> : null;
}
/** 그어지는 선(밑줄 · 물결 · 두 줄) */
function Mark({ kind, x, y, w, t, a, C }) {
  const p = seg(t, a, a + 700, E.io);
  if (p <= 0) return null;
  const L = w * p, col = C.coral;
  if (kind === "under") return <line x1={x} y1={y} x2={x + L} y2={y} stroke={col} strokeWidth={4} strokeLinecap="round" />;
  if (kind === "double") return <g><line x1={x} y1={y} x2={x + L} y2={y} stroke={col} strokeWidth={3.5} /><line x1={x} y1={y + 9} x2={x + L} y2={y + 9} stroke={col} strokeWidth={3.5} /></g>;
  if (kind === "wave") {
    const pts = [];
    for (let d = 0; d <= L; d += 4) pts.push(`${(x + d).toFixed(1)},${(y + Math.sin(d / 9) * 5).toFixed(1)}`);
    return <polyline points={pts.join(" ")} fill="none" stroke={col} strokeWidth={3.5} strokeLinecap="round" />;
  }
  return <rect x={x - 10} y={y - 46} width={(w + 20) * p} height={60} rx={6} fill="none" stroke={col} strokeWidth={4} />;    // box
}
/** 못 판 — 무대 오른쪽 칸(x0, y0)부터 높이 h 에 맞춰 */
function Board({ x, y, h, k = 3, cnt, ph, t, C }) {
  const G = pegGeom(k), s = h / (G.box.y1 - G.box.y0);
  return <g transform={`translate(${x} ${y}) scale(${s.toFixed(4)}) translate(${-G.box.x0} ${-G.box.y0})`}><PegsDraw k={k} cnt={cnt} ph={ph} t={t} C={C} /></g>;
}
const Chip = ({ x, y, s, t, a = 0, C }) => {
  const o = fade(t, a), w = mathWidth(s, 28, 700) + 36;
  return o > 0 ? <g opacity={o}><rect x={x} y={y - 34} width={w} height={48} rx={24} fill={C.gold} /><text x={x + 18} y={y} fontFamily={SANS} fontSize={28} fontWeight={700} fill={C.halo}>{s}</text></g> : null;
};
const Head = ({ s, t, C }) => <T s={s} x={90} y={248} size={52} w={800} t={t} C={C} />;
const DROP = { drop: [0, 1e9] };

/* ══════════ 카드뉴스 열 장 ══════════ */
const TUPLES = ["A B C C", "A C B C", "A C C B", "B A C C", "B C A C", "B C C A", "C A B C", "C A C B", "C B A C", "C B C A", "C C A B", "C C B A"];
const CARDS = [
  { name: "표지", dur: 8000, draw: (t, C) => (
    <g>
      <Chip x={90} y={252} s="중2-2 경우의 수와 확률" t={t} C={C} />
      <T s="공 4개를 떨어뜨리면" x={90} y={400} size={68} w={900} t={t} a={300} C={C} />
      <T s="A · B · C에 어떻게 들어갈까?" x={90} y={492} size={68} w={900} t={t} a={700} fill={C.gold} C={C} />
      <T s="파스칼 삼각형으로 길을 세고," x={90} y={610} size={40} w={500} t={t} a={1400} fill={C.soft} C={C} />
      <T s="그 길을 확률로 바꾸는 문제" x={90} y={666} size={40} w={500} t={t} a={1700} fill={C.soft} C={C} />
      <Board x={985} y={190} h={660} ph={DROP} t={t} C={C} />
    </g>) },
  { name: "오늘의 문제", dur: 16000, draw: (t, C) => {
    const L = ["공을 맨 위에서 떨어뜨리면, 공은 못에", "부딪힐 때마다 왼쪽 또는 오른쪽으로", "같은 가능성으로 떨어져 맨 아래", "A, B, C 중 한 곳에 들어갑니다.", "공 4개를 하나씩 떨어뜨릴 때", "(공끼리는 서로 영향을 주지 않아요),", "A에 1개, B에 1개, C에 2개가 들어갈", "확률을 구하세요."];
    return (
      <g>
        <Head s="오늘의 문제" t={t} C={C} />
        {L.map((s, i) => <T key={i} s={s} x={90} y={340 + i * 60} size={39} w={i >= 6 ? 800 : 500} fill={i >= 6 ? C.gold : C.ink} t={t} a={600 + i * 1000} C={C} />)}
        <Board x={985} y={190} h={660} ph={DROP} t={t} C={C} />
      </g>);
  } },
  { name: "규칙 읽기", dur: 17000, draw: (t, C) => {
    const rows = [
      ["구하는 것", "A 1개, B 1개, C 2개", "가 될 확률", "box"],
      ["포지티브", "못에서 왼쪽 · 오른쪽은 같은 가능성", "", "under"],
      ["네거티브", "갈림길은 딱 2번", ", 공은 A · B · C 중 한 곳에만", "wave"],
      ["결정적 표현", "같은 가능성", " → 길을 세면 확률이 된다", "double"],
    ];
    return (
      <g>
        <Head s="먼저 규칙부터 읽자" t={t} C={C} />
        {rows.map(([lab, m, rest, kind], i) => {
          const y = 345 + i * 88, a = 600 + i * 1900, w = mathWidth(m, 38, 600);
          return (
            <g key={i}>
              <Panel x={90} y={y - 40} w={210} h={56} t={t} a={a} C={C} />
              <T s={lab} x={195} y={y} size={28} w={800} anchor="middle" t={t} a={a} C={C} />
              <T s={m + rest} x={330} y={y} size={38} t={t} a={a + 200} C={C} />
              <Mark kind={kind} x={330} y={y + 12} w={w} t={t} a={a + 800} C={C} />
            </g>);
        })}
        <Panel x={90} y={668} w={1430} h={198} t={t} a={8600} C={C} />
        <T s="셀 전략" x={120} y={708} size={28} w={800} fill={C.gold} t={t} a={8800} C={C} />
        <T s="1단계 · 공 1개가 A, B, C로 가는 길 세기" x={120} y={752} size={32} t={t} a={9400} C={C} />
        <T s="2단계 · 공 1개의 길을 확률로 바꾸기" x={120} y={798} size={32} t={t} a={10400} C={C} />
        <T s="3단계 · 공 4개: 순서 세기 × 한 순서의 확률" x={120} y={844} size={32} t={t} a={11400} C={C} />
      </g>);
  } },
  { name: "길 세기", dur: 15000, draw: (t, C) => (
    <g>
      <Head s="1단계 · 길 세기 (파스칼 삼각형)" t={t} C={C} />
      <T s="못마다 「그 자리까지 오는 길의 수」" x={90} y={330} size={38} t={t} a={500} C={C} />
      <T s="= 위 두 갈래에서 오는 길의 수의 합" x={90} y={388} size={38} t={t} a={900} C={C} />
      <T s="B: 왼쪽 못에서 1 + 오른쪽 못에서 1 = 2" x={90} y={490} size={38} w={700} fill={C.coral} t={t} a={4400} C={C} />
      <T s="A 1 · B 2 · C 1" x={90} y={600} size={54} w={900} t={t} a={6000} C={C} />
      <T s="확인: 1 + 2 + 1 = 4 = 2 × 2" x={90} y={700} size={40} t={t} a={7500} C={C} />
      <T s="(갈림길 2번, 갈림길마다 2갈래)" x={90} y={760} size={32} fill={C.soft} t={t} a={8000} C={C} />
      <Board x={985} y={190} h={660} ph={{ drop: [0, 1900], num: 2000 }} t={t} C={C} />
    </g>) },
  { name: "공 1개의 확률", dur: 15000, draw: (t, C) => {
    const cols = [["A", ["왼 → 왼"], 1], ["B", ["왼 → 오", "오 → 왼"], 2], ["C", ["오 → 오"], 1]];
    return (
      <g>
        <Head s="2단계 · 공 1개의 확률" t={t} C={C} />
        {cols.map(([L, rt, n], i) => {
          const x = 90 + i * 485, a = 500 + i * 1500, cx = x + 225;
          return (
            <g key={L}>
              <Panel x={x} y={282} w={450} h={300} t={t} a={a} C={C} />
              <T s={L} x={cx} y={366} size={72} w={900} anchor="middle" t={t} a={a} C={C} />
              {rt.map((r, j) => <T key={j} s={r} x={cx} y={418 + j * 40} size={30} fill={C.soft} anchor="middle" t={t} a={a + 300} C={C} />)}
              <T s={`길 ${n}가지 / 4가지`} x={cx} y={510} size={32} w={700} anchor="middle" t={t} a={a + 600} C={C} />
              <T s={`{${n}/4}`} x={cx} y={562} size={44} w={800} anchor="middle" fill={C.gold} t={t} a={a + 900} C={C} />
            </g>);
        })}
        <T s="{1/4} + {2/4} + {1/4} = {4/4} = 1" x={800} y={668} size={42} w={700} anchor="middle" t={t} a={5600} C={C} />
        <Panel x={90} y={712} w={1430} h={146} t={t} a={7200} C={C} />
        <T s="주의 — 칸이 3개니까 {1/3}씩? 아니에요!" x={120} y={772} size={36} w={800} fill={C.coral} t={t} a={7400} C={C} />
        <T s="같은 가능성인 건 칸이 아니라 길! B는 길이 2가지라 2배 잘 들어가요." x={120} y={830} size={33} t={t} a={8600} C={C} />
      </g>);
  } },
  { name: "순서 세기", dur: 18000, draw: (t, C) => {
    const n = Math.max(0, Math.min(12, Math.floor((t - 7200) / 650) + 1));
    return (
      <g>
        <Head s="3단계 ① 어느 공이 어디로? 순서 세기" t={t} C={C} />
        <T s="공에 번호를 붙여 들어간 곳을 적어요" x={90} y={330} size={36} t={t} a={500} C={C} />
        <T s="예: (A, B, C, C) ← 1 · 2 · 3 · 4번 공" x={90} y={386} size={34} fill={C.soft} t={t} a={1000} C={C} />
        <T s="A로 갈 공: 4개 중 하나 → 4가지" x={90} y={470} size={36} t={t} a={2400} C={C} />
        <T s="B로 갈 공: 남은 3개 중 하나 → 3가지" x={90} y={528} size={36} t={t} a={3600} C={C} />
        <T s="C로 갈 공: 남은 2개 모두 → 1가지" x={90} y={586} size={36} t={t} a={4800} C={C} />
        <T s="4 × 3 × 1 = 12가지" x={90} y={688} size={56} w={900} fill={C.gold} t={t} a={6000} C={C} />
        {TUPLES.slice(0, n).map((s, i) => {
          const x = 960 + (i % 3) * 190, y = 230 + Math.floor(i / 3) * 86, o = fade(t, 7200 + i * 650, 400);
          return (
            <g key={i} opacity={o}>
              <rect x={x} y={y} width={176} height={68} rx={14} fill={C.card} stroke={C.cardEdge} strokeWidth={2} />
              <text x={x + 88} y={y + 45} textAnchor="middle" fontFamily={SANS} fontSize={30} fontWeight={700} fill={C.ink}>({s.split(" ").join(", ")})</text>
            </g>);
        })}
        {n > 0 && <text x={1240} y={630} textAnchor="middle" fontFamily={SANS} fontSize={40} fontWeight={800} fill={C.coral}>센 수: {n}</text>}
      </g>);
  } },
  { name: "한 순서의 확률", dur: 15000, draw: (t, C) => {
    const cells = [["1번 공", "A", "{1/4}"], ["2번 공", "B", "{1/2}"], ["3번 공", "C", "{1/4}"], ["4번 공", "C", "{1/4}"]];
    return (
      <g>
        <Head s="3단계 ② 한 가지 순서의 확률" t={t} C={C} />
        <T s="공끼리 영향을 주지 않으니까 → 동시에 일어날 확률은 곱해요." x={90} y={312} size={34} t={t} a={500} C={C} />
        <T s="(A, B, C, C)라면" x={90} y={360} size={34} w={700} fill={C.soft} t={t} a={1000} C={C} />
        {cells.map(([b, L, f], i) => {
          const x = 90 + i * 370, cx = x + 150, a = 1800 + i * 1000;
          return (
            <g key={i}>
              <Panel x={x} y={392} w={300} h={226} t={t} a={a} C={C} />
              <T s={b} x={cx} y={438} size={28} w={700} fill={C.soft} anchor="middle" t={t} a={a} C={C} />
              <T s={L} x={cx} y={510} size={62} w={900} anchor="middle" t={t} a={a + 200} C={C} />
              <T s={f} x={cx} y={590} size={42} w={800} anchor="middle" fill={C.gold} t={t} a={a + 400} C={C} />
              {i < 3 && <T s="×" x={x + 335} y={520} size={46} w={800} anchor="middle" t={t} a={a + 600} C={C} />}
            </g>);
        })}
        <T s="= {1 × 1 × 1 × 1/4 × 2 × 4 × 4} = {1/128}" x={800} y={700} size={44} w={800} anchor="middle" t={t} a={6400} C={C} />
        <T s="(C, A, C, B)도 곱하는 순서만 바뀔 뿐 → 12가지 순서 모두 {1/128}" x={800} y={820} size={34} anchor="middle" fill={C.soft} t={t} a={8600} C={C} />
      </g>);
  } },
  { name: "답", dur: 13000, draw: (t, C) => (
    <g>
      <Head s="3단계 ③ 12가지를 모두 더하면" t={t} C={C} />
      <T s="12가지 순서는 동시에 일어날 수 없어요 → 확률을 더해요" x={90} y={330} size={36} t={t} a={500} C={C} />
      <T s="{1/128} + {1/128} + … + {1/128}  (12개)" x={800} y={440} size={42} w={700} anchor="middle" t={t} a={1800} C={C} />
      <T s="= 12 × {1/128} = {12/128} = {3/32}" x={800} y={540} size={42} w={700} anchor="middle" t={t} a={3200} C={C} />
      <T s="(12와 128을 4로 약분)" x={800} y={596} size={30} fill={C.soft} anchor="middle" t={t} a={4000} C={C} />
      <Panel x={560} y={630} w={480} h={150} t={t} a={5200} C={C} />
      <T s="답  {3/32}" x={800} y={730} size={66} w={900} anchor="middle" fill={C.gold} t={t} a={5400} C={C} />
      <T s="한 줄 식: (순서의 수) × (한 순서의 확률)" x={800} y={840} size={34} anchor="middle" t={t} a={7000} C={C} />
    </g>) },
  { name: "다른 방법", dur: 15000, draw: (t, C) => (
    <g>
      <Head s="다른 방법 · 길로만 세어 보기" t={t} C={C} />
      <T s="공 1개의 길 4가지 → 공 4개의 길 전체" x={90} y={330} size={36} t={t} a={500} C={C} />
      <T s="4 × 4 × 4 × 4 = 256가지" x={90} y={392} size={44} w={800} t={t} a={1300} C={C} />
      <T s="한 순서 (A, B, C, C) 안의 길" x={90} y={480} size={36} t={t} a={3000} C={C} />
      <T s="1 × 2 × 1 × 1 = 2가지" x={90} y={542} size={44} w={800} t={t} a={3800} C={C} />
      <T s="원하는 경우: 12 × 2 = 24가지" x={90} y={630} size={40} w={700} t={t} a={5400} C={C} />
      <T s="확률 = {24/256} = {3/32}" x={90} y={730} size={52} w={900} fill={C.gold} t={t} a={7000} C={C} />
      <T s="이제부터 32문제는 이 방법으로!" x={90} y={830} size={36} w={800} fill={C.coral} t={t} a={9000} C={C} />
      <Board x={985} y={190} h={660} ph={{ drop: [0, 1e9], num: 0 }} t={t} C={C} />
    </g>) },
  { name: "정리", dur: 13000, draw: (t, C) => {
    const st = [["길 세기 (파스칼 삼각형)", "위 두 곳의 길을 더해 내려가기 → A 1, B 2, C 1"],
      ["공 1개의 확률", "A {1/4}, B {2/4}, C {1/4} — 칸이 아니라 길이 같은 가능성"],
      ["공 4개", "(순서의 수) × (한 순서의 확률) = 12 × {2/256} = {3/32}"]];
    return (
      <g>
        <Head s="한 장으로 정리" t={t} C={C} />
        {st.map(([h, s], i) => {
          const y = 282 + i * 172, a = 600 + i * 1800;
          return (
            <g key={i}>
              <Panel x={90} y={y} w={1430} h={152} t={t} a={a} C={C} />
              {fade(t, a) > 0 && <g opacity={fade(t, a)}><circle cx={160} cy={y + 76} r={38} fill={C.gold} /><text x={160} y={y + 90} textAnchor="middle" fontFamily={SANS} fontSize={40} fontWeight={900} fill={C.halo}>{i + 1}</text></g>}
              <T s={h} x={230} y={y + 62} size={38} w={800} t={t} a={a + 200} C={C} />
              <T s={s} x={230} y={y + 124} size={34} t={t} a={a + 500} C={C} />
            </g>);
        })}
        <T s="다음 카드: 12가지를 세는 여러 방법 → 그다음 32문제(단계 목록 · 번호로 골라 보기)" x={800} y={830} size={32} w={800} anchor="middle" fill={C.gold} t={t} a={7000} C={C} />
      </g>);
  } },
];
/* ══════════ 카드뉴스 ② — 12가지를 세는 여러 방법(정리 다음 일곱 장) ══════════ */
/** 자리 칸 하나 — L 글자(「C_{1}」처럼 아래 첨자도), hl 금빛 테두리 */
function Slot({ x, y, z = 64, L, hl, t, a = 0, C, lab }) {
  const o = fade(t, a, 400);
  if (o <= 0) return null;
  return (
    <g opacity={o}>
      {lab && <text x={x + z / 2} y={y - 10} textAnchor="middle" fontFamily={SANS} fontSize={z * 0.32} fontWeight={700} fill={C.soft}>{lab}</text>}
      <rect x={x} y={y} width={z} height={z} rx={z * 0.18} fill={hl ? C.card : "none"} stroke={hl ? C.gold : C.cardEdge} strokeWidth={hl ? 4 : 2.5} />
      {L && L !== " " && <MText x={x + z / 2} y={y + z * 0.7} s={L} size={z * 0.56} weight={800} anchor="middle" fill={hl ? C.gold : C.ink} C={C} />}
    </g>);
}
/** 자리 네 칸(또는 다섯) 한 줄 — word 는 글자 배열 */
function Row({ x, y, z = 64, gap = 10, word, hl = [], t, a = 0, C, labs }) {
  return <g>{word.map((L, i) => <Slot key={i} x={x + i * (z + gap)} y={y} z={z} L={L} hl={hl.includes(i)} t={t} a={a + i * 120} C={C} lab={labs ? labs[i] : null} />)}</g>;
}
const W4 = (w) => w.split("");
const ORD = ["1st", "2nd", "3rd", "4th", "5th"];
const Big = ({ s, y = 800, t, a, C }) => <T s={s} x={800} y={y} size={54} w={900} anchor="middle" fill={C.gold} t={t} a={a} C={C} />;
const PAIRS = ["CC  ", "C C ", "C  C", " CC ", " C C", "  CC"];
const LEX12 = ["ABCC", "ACBC", "ACCB", "BACC", "BCAC", "BCCA", "CABC", "CACB", "CBAC", "CBCA", "CCAB", "CCBA"];
const MORE = [
  { name: "여러 방법 · 방법 1", dur: 13000, draw: (t, C) => (
    <g>
      <Head s="방법 1 — A, B 자리를 차례로 (1st, 2nd, 3rd, 4th)" t={t} C={C} />
      <Row x={560} y={300} z={100} gap={16} word={W4("ABCC")} hl={[0, 1]} labs={ORD} t={t} a={300} C={C} />
      <T s="A가 들어갈 자리: 4가지 (네 자리 중 하나)" x={330} y={500} size={38} t={t} a={1800} C={C} />
      <T s="B가 들어갈 자리: 3가지 (남은 세 자리 중 하나)" x={330} y={565} size={38} t={t} a={3200} C={C} />
      <T s="C 두 개: 1가지 (남은 두 자리에 그대로)" x={330} y={630} size={38} t={t} a={4600} C={C} />
      <Big s="4 × 3 × 1 = 12가지" y={750} t={t} a={6000} C={C} />
      <T s="회장 · 부회장 뽑기(자격이 다른 2명)와 같은 꼴" x={800} y={830} size={30} anchor="middle" fill={C.soft} t={t} a={7500} C={C} />
    </g>) },
  { name: "여러 방법 · 방법 2", dur: 16000, draw: (t, C) => {
    const flip = Math.floor(Math.max(0, t - 8000) / 900) % 2;
    return (
      <g>
        <Head s="방법 2 — C 자리부터 고르기 (1st, 2nd, 3rd, 4th)" t={t} C={C} />
        <T s="C가 들어갈 두 자리: 4 × 3 ÷ 2 = 6가지 (두 C는 같으니 ÷ 2)" x={90} y={330} size={38} t={t} a={500} C={C} />
        {PAIRS.map((p, i) => {
          const x = 120 + (i % 3) * 470, y = 400 + Math.floor(i / 3) * 130;
          const w = p.split("").map((ch) => ch);
          let q = 0;
          const filled = t >= 8000 ? w.map((ch) => (ch === "C" ? "C" : ["A", "B"][(q++ + flip) % 2])) : w;
          return <Row key={i} x={x} y={y} z={72} gap={10} word={filled} hl={w.map((ch, j) => (ch === "C" ? j : -1)).filter((j) => j >= 0)} t={t} a={1600 + i * 700} C={C} />;
        })}
        <T s="남은 두 자리에 A, B: 2가지 (A, B는 자리가 바뀔 수 있다)" x={90} y={720} size={38} t={t} a={8000} C={C} />
        <Big s="(4 × 3 ÷ 2) × 2 = 6 × 2 = 12가지" y={822} t={t} a={10000} C={C} />
      </g>);
  } },
  { name: "여러 방법 · 방법 3", dur: 15000, draw: (t, C) => {
    const sw = seg(t, 6000, 7200, E.io);
    return (
      <g>
        <Head s="방법 3 — 다 다르다고 보고 나누기" t={t} C={C} />
        <T s="두 C에 잠깐 이름표: C_{1}, C_{2} → A, B, C_{1}, C_{2} 네 개가 모두 다름" x={90} y={330} size={38} t={t} a={500} C={C} />
        <T s="네 개를 한 줄로: 4 × 3 × 2 × 1 = 24가지" x={90} y={410} size={40} w={700} t={t} a={2200} C={C} />
        <Row x={160} y={480} z={88} word={["A", sw < 0.5 ? "C_{1}" : "C_{2}", "B", sw < 0.5 ? "C_{2}" : "C_{1}"]} hl={[1, 3]} t={t} a={3600} C={C} />
        <T s="이름표를 바꿔도 →" x={800} y={545} size={34} anchor="middle" fill={C.soft} t={t} a={5200} C={C} />
        <Row x={1060} y={480} z={88} word={W4("ACBC")} hl={[1, 3]} t={t} a={7400} C={C} />
        <T s="이름표를 떼면 같은 순서쌍 → 두 개씩 겹친다" x={90} y={680} size={38} t={t} a={8400} C={C} />
        <Big s="24 ÷ 2 = 12가지" y={800} t={t} a={10000} C={C} />
      </g>);
  } },
  { name: "여러 방법 · 방법 4", dur: 14000, draw: (t, C) => {
    const rows = [["A   ", "A로 시작: 남은 B, C, C → B 자리 고르기 3가지"], ["B   ", "B로 시작: 남은 A, C, C → A 자리 고르기 3가지"], ["C   ", "C로 시작: 남은 A, B, C 모두 다름 → 3 × 2 × 1 = 6가지"]];
    return (
      <g>
        <Head s="방법 4 — 첫 자리로 나누기 (합의 법칙)" t={t} C={C} />
        <T s="1st에 무엇이 오는지로 나눠 세고 더해요 — 동시에 일어날 수 없으니까" x={90} y={330} size={36} t={t} a={500} C={C} />
        {rows.map(([w, s2], i) => (
          <g key={i}>
            <Row x={90} y={390 + i * 120} z={72} word={W4(w)} hl={[0]} t={t} a={1800 + i * 2200} C={C} />
            <T s={s2} x={430} y={440 + i * 120} size={36} t={t} a={2300 + i * 2200} C={C} />
          </g>))}
        <Big s="3 + 3 + 6 = 12가지" y={790} t={t} a={9000} C={C} />
      </g>);
  } },
  { name: "여러 방법 · 방법 5", dur: 15000, draw: (t, C) => {
    const n = Math.max(0, Math.min(12, Math.floor((t - 1500) / 700) + 1));
    return (
      <g>
        <Head s="방법 5 — 사전식으로 모두 늘어놓기" t={t} C={C} />
        <T s="A로 시작 → B로 시작 → C로 시작, 차례를 지키면 빠짐도 겹침도 없어요" x={90} y={330} size={36} t={t} a={400} C={C} />
        {LEX12.slice(0, n).map((w, i) => {
          const col = i < 3 ? 0 : i < 6 ? 1 : 2, r = i < 3 ? i : i < 6 ? i - 3 : i - 6;
          return <g key={i}><text x={110 + col * 480} y={418 + r * 72} textAnchor="end" fontFamily={SANS} fontSize={26} fontWeight={700} fill={C.soft}>{i + 1}</text>
            <Row x={130 + col * 480} y={380 + r * 72} z={56} gap={8} word={W4(w)} hl={[0]} t={t} a={1500 + i * 700} C={C} /></g>;
        })}
        {n > 0 && <text x={1300} y={460} textAnchor="middle" fontFamily={SANS} fontSize={44} fontWeight={800} fill={C.coral}>센 수: {n}</text>}
        <T s="직접 세면 12가지 — 식으로 구한 답의 검산용으로 최고" x={800} y={830} size={36} w={700} anchor="middle" fill={C.gold} t={t} a={10500} C={C} />
      </g>);
  } },
  { name: "여러 방법 · 한눈에 비교", dur: 13000, draw: (t, C) => {
    const R = [["A, B 자리를 차례로", "4 × 3 × 1"], ["C 자리부터 고르기", "(4 × 3 ÷ 2) × 2"], ["다 다르게 보고 나누기", "4 × 3 × 2 × 1 ÷ 2"], ["첫 자리로 나누기", "3 + 3 + 6"], ["사전식 늘어놓기", "직접 세기"]];
    return (
      <g>
        <Head s="한눈에 비교 — 답은 모두 12" t={t} C={C} />
        {R.map(([a1, e], i) => {
          const y = 300 + i * 84, a = 500 + i * 1100;
          return (
            <g key={i}>
              <Panel x={90} y={y} w={1430} h={70} t={t} a={a} C={C} />
              <T s={`${i + 1}`} x={135} y={y + 48} size={34} w={900} anchor="middle" fill={C.gold} t={t} a={a} C={C} />
              <T s={a1} x={190} y={y + 48} size={34} w={700} t={t} a={a + 150} C={C} />
              <T s={e} x={760} y={y + 48} size={34} t={t} a={a + 300} C={C} />
              <T s="= 12" x={1480} y={y + 48} size={34} w={900} anchor="end" fill={C.coral} t={t} a={a + 450} C={C} />
            </g>);
        })}
        <T s="하나로 풀고, 다른 하나로 검산!" x={800} y={780} size={44} w={900} anchor="middle" fill={C.gold} t={t} a={6500} C={C} />
        <T s="같은 것이 있으면 → 자리를 고를 때 ÷ 2, 또는 다 다르게 센 뒤 ÷ 2" x={800} y={840} size={30} anchor="middle" fill={C.soft} t={t} a={7500} C={C} />
      </g>);
  } },
  { name: "여러 방법 · 해 보기", dur: 15000, draw: (t, C) => (
    <g>
      <Head s="해 보기 — 공 5개, A 1개 · B 2개 · C 2개라면?" t={t} C={C} />
      <Row x={530} y={300} z={86} gap={14} word={W4("ABBCC")} hl={[]} labs={ORD} t={t} a={400} C={C} />
      <T s="방법 1 (A → B → C): 5 × (4 × 3 ÷ 2) × 1 = 30" x={90} y={490} size={36} t={t} a={2500} C={C} />
      <T s="방법 2 (C → B → A): (5 × 4 ÷ 2) × (3 × 2 ÷ 2) × 1 = 30" x={90} y={560} size={36} t={t} a={4500} C={C} />
      <T s="방법 3 (나누기): 5 × 4 × 3 × 2 × 1 ÷ (2 × 2) = 30" x={90} y={630} size={36} t={t} a={6500} C={C} />
      <Big s="답 30가지" y={760} t={t} a={8500} C={C} />
      <T s="B끼리, C끼리 바꿔도 같으니 ÷ (2 × 2)" x={800} y={830} size={30} anchor="middle" fill={C.soft} t={t} a={9500} C={C} />
    </g>) },
];
CARDS.push(...MORE);
export const DROP32_CARDS = CARDS.map((c) => ({ name: c.name, dur: c.dur }));

/** 카드 한 장 한 순간 — 무대 전체(1600 × 900) */
export function CardArt({ i, t, C }) {
  return <g>{CARDS[i].draw(t, C)}</g>;
}
/** 반쪽 판(듀얼) — 무대 칸을 판 칸에 줄여 넣는다 */
function CardPane({ i, t, C }) {
  const R = PANE_REGION, x0 = 70, y0 = 180, w = 1460, h = 690;
  const s = Math.min((R.right - R.left) / w, (R.bottom - R.top) / h);
  return <g transform={`translate(${R.left} ${R.top}) scale(${s.toFixed(4)}) translate(${-x0} ${-y0})`}><CardArt i={i} t={t} C={C} /></g>;
}

/* ══════════ 장면 목록 (StoryPlayer 형식) ══════════ */
const SCENES = new Map();
export function drop32Scenes(set = DROP32_SET, sp = 1, stage = 0) {
  const k = `${sp}|${stage}`;
  if (SCENES.has(k)) return SCENES.get(k);
  const list = [];
  if (!stage || stage === 1) {
    CARDS.forEach((c, i) => {
      const title = `${TITLE} · 카드뉴스`, sub = `카드 ${i + 1} / ${CARDS.length} · ${c.name}`;
      list.push({
        key: `d32-card-${i + 1}`, no: `카${i + 1}`, st: 1, dur: Math.round(c.dur / sp), grp: "카드뉴스", card: `카드뉴스 · ${c.name}`,
        marks: [{ t: 0, lab: c.name }, { t: c.dur / 3 / sp, lab: "이어서" }, { t: (c.dur * 2) / 3 / sp, lab: "마무리" }],
        title: { e: title, m: title }, sub: { e: sub, m: sub }, tsz: "lesson",
        render: (mode, t, C) => <CardArt i={i} t={t * sp} C={C} />,
        pane: (t, C) => <CardPane i={i} t={t * sp} C={C} />,
      });
    });
  }
  for (const it of DROP32_ITEMS) {
    if (stage && it.st !== stage) continue;
    const title = `${TITLE} · ${DROP32_STAGE[it.st]}`, sub = `${it.no}번`;
    list.push({
      key: `d32-${it.no}`, no: it.no, st: it.st, it, dur: Math.round(l10Plan(it).dur / sp),
      grp: DROP32_STAGE[it.st], marks: stepMarks(l10Plan(it), it.lines, sp), card: `${DROP32_STAGE[it.st]} · ${it.fig.cnt.map((c, i) => `${"ABCD"[i]}${c}`).join(" ")}`,
      title: { e: title, m: title }, sub: { e: sub, m: sub }, tsz: "lesson",
      render: (mode, t, C) => <L10Art it={it} t={t * sp} C={C} uid="d32" />,
      pane: (t, C, uid) => <L10Art it={it} t={t * sp} C={C} uid={`d32${uid}`} region={PANE_REGION} />,
    });
  }
  SCENES.set(k, list);
  return list;
}

/* ══════════ 액자 ══════════ */
export const DROP32_SPEC = {
  lsk: "ash.display.drop32", title: `${TITLE} 해설`, defSet: DROP32_SET, cols: 5,
  topExtra: sigTop("drop32"),                                // 오른쪽 위 📄 — 원본 프린트(서술형 문제지 · 빠른 정답) 받기
  sets: [{ key: DROP32_SET, name: TITLE, short: "32제" }],
  stages: () => Object.keys(DROP32_STAGE).map(Number).map((v) => ({ v, lab: `${v}단계 ${DROP32_STAGE[v]}`, chip: v === 1 ? "카드뉴스" : DROP32_STAGE[v], short: v === 1 ? "카드" : `${v}단계` })),
  scenes: drop32Scenes,
};
export function Drop32Frame(props) {
  return <LessonFrame spec={DROP32_SPEC} {...props} />;
}

/** 액자 목록의 작은 그림 — 5번(카드뉴스와 같은 문제) 다 푼 순간 */
export const Drop32Thumb = memo(function Drop32Thumb({ C }) {
  const it = DROP32_ITEMS[4];
  return <L10Art it={it} t={l10Plan(it).ans + 900} C={C} uid="d32th" />;
});
