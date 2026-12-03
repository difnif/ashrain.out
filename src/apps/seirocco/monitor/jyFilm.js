// 시록고 · 강의실 모니터 — 서막 『중용』 23장 움직이는 그림(한 편의 긴 그림 이야기).
//   frameAt(t) → { svg, sub, title, end } : t(밀리초) 순간의 그림 한 장(1600×900 SVG 문자열)과 그때의 자막.
//   그림은 격언 그림과 같은 붓(gyScene의 BRUSH)으로 매 순간 새로 그린다 — 사람의 자세 · 해와 달 · 빛이 시간에 따라 움직인다.
//
//   이야기(SCENES의 차례):
//    방(낮, 책장을 넘김) → 해가 기울고 → 어스름 속 촛불이 날 듯 말 듯 → 점점 티가 남 →
//    밖: 달이 뜨고 방 불빛이 밖보다 밝음, 지나가던 아이가 발견 → 글 읽는 소리를 듣다가 그 불빛에 엎드려 책을 읽음 →
//    낮과 밤이 빠르게 바뀌며 아이가 엎드렸다 앉았다, 제 방에서 읽고 넘기며 자라 처음 사람의 모습 →
//    그림이 아래로 내려가 어른과 아이가 함께 길을 나섬(왼쪽 아래 → 오른쪽 위) →
//    아이가 먼저 달려 나가 혼자 걷다가 단계별로 봇짐 멘 어른이 됨 → 과거 시험장에서 글을 씀 → 급제, 어사화 →
//    (글 없이) 조정에서 일함 → 늙음 → 은퇴 → 훈장이 되어 아이들을 가르침 → 그중 한 아이가 방에 앉아 책장을 넘기는 첫 장면 →
//    아래에 「曲能有誠 · 곡능유성 — 『중용』 23장」.
import { BRUSH, PALETTE } from "../gyeokeon/gyScene.js";

const { pen, figure, genPose, hat, tree, rng, TAPER, SOFT, EVEN } = BRUSH;
const PAL = PALETTE.light, INK = PAL.ink, PAPER = PAL.paper, JU = PAL.ju, GOLD = PAL.gold;
export const FW = 1600, FH = 900;
const PI = Math.PI;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const sm = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
const seg = (t, a, b) => clamp((t - a) / (b - a), 0, 1);
const f1 = (x) => (Math.round(x * 10) / 10).toString();
const hex = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
const mixc = (a, b, t) => { const A = hex(a), B = hex(b); return "#" + A.map((v, i) => Math.round(lerp(v, B[i], clamp(t, 0, 1))).toString(16).padStart(2, "0")).join(""); };
const P = (seed) => pen(PAL, rng(7919 * seed + 13));
const op = (x) => f1(clamp(x, 0, 1) * 100) / 100;
const FONT = "'Noto Serif KR','Noto Serif CJK KR','Gowun Batang',serif";
/** 둘(같은 모양의 수 · 배열 · 객체) 사이 */
function lp(a, b, t) {
  if (typeof a === "number" && typeof b === "number") return lerp(a, b, t);
  if (Array.isArray(a) && Array.isArray(b)) return a.map((x, i) => (i < b.length ? lp(x, b[i], t) : x));
  if (a && b && typeof a === "object") { const o = { ...(t < .5 ? a : b) }; for (const k in a) if (k in b && typeof a[k] !== "string") o[k] = lp(a[k], b[k], t); return o; }
  return t < .5 ? a : b;
}
const G = (body, o) => o >= .999 ? body : o <= .001 ? "" : `<g opacity="${op(o)}">${body}</g>`;
const tr = (body, x, y, s) => `<g transform="translate(${f1(x)} ${f1(y)})${s && s !== 1 ? ` scale(${Math.round(s * 1000) / 1000})` : ""}">${body}</g>`;

/* ───────────── 자막 (선생님 글) ───────────── */
export const SUBS = [
  { at: 6000, to: 22000, han: "其次致曲", eum: "기차치곡", ko: "작은 일도 무시하지 않고 최선을 다해야 한다." },
  { at: 22000, to: 38000, han: "曲能有誠", eum: "곡능유성", ko: "작은 일도 최선을 다하면 정성스럽게 된다." },
  { at: 38000, to: 54000, han: "誠則形", eum: "성즉형", ko: "정성스럽게 되면 겉에 배어나오고" },
  { at: 54000, to: 70000, han: "形則著", eum: "형즉저", ko: "겉에 배어나오면 겉으로 드러나고" },
  { at: 71000, to: 92000, han: "著則明", eum: "저즉명", ko: "겉으로 드러나면 이내 밝아지고" },
  { at: 92000, to: 116000, han: "明則動", eum: "명즉동", ko: "밝아지면 남을 감동시키고" },
  { at: 116000, to: 150000, han: "動則變 變則化", eum: "동즉변 변즉화", ko: "남을 감동시키면 생육된다.", gloss: ["생육된다", "자라난다"] },
  { at: 177000, to: 205000, han: "唯天下", eum: "유천하", ko: "그러니 오로지 이 세상에서" },
  { at: 205000, to: 228000, han: "至誠", eum: "지성", ko: "지극히 정성을 다하는 자만이" },
  { at: 228000, to: 248000, han: "爲能化", eum: "위능화", ko: "나와 세상을 변화시킬 수 있는 것이다." },
];
export const FILM_END = { at: 297000, han: "曲能有誠", eum: "곡능유성", src: "『중용』 23장" };
export const FILM_TOTAL = 314000;
/** 장면 차례(밀리초). 테스트 · 건너뛰기 표시용 */
export const SCENES = [
  ["room", 0], ["ext", 70000], ["lapse", 116000], ["pan", 150000], ["road", 157000], ["journey", 181000],
  ["exam", 205000], ["pass", 228000], ["court", 248000], ["age", 258000], ["retire", 268000], ["school", 276000], ["last", 288000],
];

/* ───────────── 하늘 · 빛 ───────────── */
const SKY = [["#C7D5D1", "#EFE8D5"], ["#C9B89B", "#EFC98C"], ["#6D6A80", "#C98F70"], ["#232840", "#3B4058"], ["#161A2A", "#282C40"]];
/** k: 0 낮 · 1 노을 · 2 어스름 · 3 밤 · 4 깊은 밤 */
function skyCols(k) { k = clamp(k, 0, 4); const i = Math.min(3, Math.floor(k)), u = k - i; return [mixc(SKY[i][0], SKY[i + 1][0], u), mixc(SKY[i][1], SKY[i + 1][1], u)]; }
function gradDefs(id, [a, b], x0, y0, x1, y1) { return `<linearGradient id="${id}" x1="0" y1="${y0}" x2="0" y2="${y1}" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`; }
function radial(id, col, a) { return `<radialGradient id="${id}"><stop offset="0" stop-color="${col}" stop-opacity="${op(a)}"/><stop offset=".45" stop-color="${col}" stop-opacity="${op(a * .45)}"/><stop offset="1" stop-color="${col}" stop-opacity="0"/></radialGradient>`; }
/** 하루(θ 0~1): 0 해 뜸 · .25 한낮 · .5 해 짐 · .75 한밤 → 하늘 단계 */
function dayK(th) { th = ((th % 1) + 1) % 1; const e = Math.sin(th * 2 * PI); return e > .25 ? 0 : e > 0 ? lerp(1.6, 0, e / .25) : e > -.3 ? lerp(1.6, 3.2, -e / .3) : 3.2 + (-e - .3) * 1.1; }
function stars(seed, x0, y0, x1, y1, n, o) {
  if (o <= .01) return ""; const r = rng(seed); let s = "";
  for (let i = 0; i < n; i++) { const x = lerp(x0, x1, r()), y = lerp(y0, y1, r() * r()), tw = .5 + .5 * Math.sin(i * 3.1); s += `<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(1 + r() * 1.4)}" fill="#F3EBD3" fill-opacity="${op(o * (.35 + .55 * tw))}"/>`; }
  return s;
}
function moonDisc(x, y, r, o) { if (o <= .01) return ""; return `<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(r * 2.6)}" fill="#F4ECD2" fill-opacity="${op(o * .1)}"/><circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(r * 1.5)}" fill="#F4ECD2" fill-opacity="${op(o * .14)}"/><circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(r)}" fill="#F3EACB" fill-opacity="${op(o)}"/><circle cx="${f1(x - r * .3)}" cy="${f1(y - r * .2)}" r="${f1(r * .22)}" fill="#D9CDA8" fill-opacity="${op(o * .5)}"/><circle cx="${f1(x + r * .25)}" cy="${f1(y + r * .3)}" r="${f1(r * .15)}" fill="#D9CDA8" fill-opacity="${op(o * .45)}"/>`; }
function sunDisc(x, y, r, k, o) { if (o <= .01) return ""; const c = mixc("#F6E7BE", "#E5793F", clamp(k, 0, 1)); return `<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(r * 2.2)}" fill="${c}" fill-opacity="${op(o * .16)}"/><circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(r)}" fill="${c}" fill-opacity="${op(o * .95)}"/>`; }
/** 먼 산줄기(물들인 면) */
function ridge(seed, x0, x1, base, h, col, o, bumps) {
  const r = rng(seed), pts = []; const n = bumps || 7;
  for (let i = 0; i <= n * 4; i++) { const t = i / (n * 4), y = base - h * (.45 + .55 * Math.abs(Math.sin(t * n * PI * .5 + r() * .4))) * (.75 + .25 * Math.sin(t * 9 + seed)); pts.push([lerp(x0, x1, t), y]); }
  const d = "M" + f1(x0) + " " + f1(base + 400) + pts.map(([x, y]) => "L" + f1(x) + " " + f1(y)).join("") + "L" + f1(x1) + " " + f1(base + 400) + "Z";
  return `<path d="${d}" fill="${col}" fill-opacity="${op(o)}"/>`;
}

/* ───────────── 사람 ───────────── */
const WHO = {
  man: { hat: "top" }, manOut: { hat: "gat" }, child: { hat: "child", child: true }, youth: { hat: "child" },
  official: { hat: "cap" }, elder: { hat: "gat" }, elderIn: { hat: "top" },
};
const SIT_READ = { base: "sit", lean: .16, tilt: .42, near: [9.6, -11.2], far: [8.2, -11.8] };
/** 걷기(ph 위상, 라디안). run이면 달리기 */
function walkDef(ph, run, bent) {
  const A = run ? 7 : 5.2, sn = Math.sin(ph), cs = Math.cos(ph), lift = run ? 3.6 : 2;
  return {
    hip: [run ? 1.4 : .6, (run ? -13.2 : -14.1) + (bent || 0) * .8 - (run ? 1 : .35) * Math.abs(cs)], lean: (run ? .3 : .06) + (bent || 0) * .35, tilt: (bent || 0) * .3,
    robe: run ? "short" : undefined,
    legs: [[A * sn, -lift * Math.max(0, cs)], [-A * sn, -lift * Math.max(0, -cs)]],
    near: [(run ? 5.4 : 4.6) - (run ? 6.4 : 4) * sn, run ? -21.5 : -18.6], far: [(run ? 5.4 : 4.6) + (run ? 6.4 : 4) * sn, run ? -21.5 : -18.4],
  };
}
const STAND = { hip: [0, -14.6], tilt: .05, legs: [[-2.2, 0], [2.6, 0]], near: [5.8, -20.4], far: [5, -21.2] };
const BOW = { hip: [-1, -14.6], lean: .62, tilt: .25, legs: [[-2.6, 0], [1.8, 0]], near: [8.4, -17.6], far: [7.6, -18.2] };
/** 사람 한 명. def 자세(정의), who 모양, (x,y) 발, s 크기, flip 왼쪽 보기, opt figure 옵션 + beard {len 0~1, col} */
function person(seed, def, who, x, y, s, flip, opt) {
  const p = P(seed), o = opt || {};
  const r = figure(p, def, x, y, s, flip, { who: { ...who, beard: false }, robe: o.robe, back: o.back, front: o.front });
  let svg = r.svg;
  if (o.beard && o.beard.len > .02) {
    const [hx, hy] = r.head, hr = r.hr, m = r.m, L = o.beard.len, col = o.beard.col || INK;
    for (const k of [-1, 0, 1]) svg += p.bl([[hx + m * hr * .45 + k * .9 * s * .25, hy + hr * .5], [hx + m * hr * .62 + k * 1.1 * s * .25, hy + hr * (.5 + 1.1 * L)], [hx + m * hr * .38 + k * 1.3 * s * .25, hy + hr * (.5 + 1.9 * L)]], .5 * s, col, .85, TAPER);
  }
  return { ...r, svg };
}
/** 봇짐(등에 멘 보따리) — figure의 back */
const bundle = (seed) => (T, m, f) => {
  const p = P(seed); const c = T([-5.6, -21.5]), sc = Math.abs(T([1, 0])[0] - T([0, 0])[0]);
  const blob = p.blob(c[0], c[1], 5.4 * sc, 6.2 * sc, .2 * m, .18);
  return p.area(blob, "#CDB98E", 1) + p.bl([...blob, blob[0], blob[1]], .7 * sc, null, .85, EVEN) +
    p.bl([T([-3.2, -27.4]), T([-1, -30]), T([1.4, -27.8])], .6 * sc, null, .85) + p.line([T([-2.6, -27]), T([3.2, -20.4])], .45 * sc, null, .7) +
    p.line([[c[0] - 2 * sc * m, c[1] - 3 * sc], [c[0] + 1.5 * sc * m, c[1] + 2 * sc]], .3 * sc, null, .4);
};
/** 엎드려 책 읽는 아이. (x,y) 가슴 아래 땅, s 크기, k 발장구 위상 */
function prone(seed, x, y, s, k, flip) {
  const p = P(seed), m = flip ? -1 : 1, T = ([a, b]) => [x + m * a * s, y + b * s];
  let o = "";
  const sw = Math.sin(k) * 2.2, sw2 = Math.sin(k + 1.7) * 2.2;
  o += p.bl([T([-13, -2.6]), T([-21, -1.6]), T([-24, -7.4 + sw])], 1.25 * s, null, .9);
  o += p.bl([T([-12, -3]), T([-20, -2.2]), T([-23.5, -8.6 + sw2])], 1.2 * s, null, .8);
  o += p.bl([T([2.6, -7.4]), T([4.4, -.8]), T([9.6, -4.4])], 1.05 * s, null, .85);
  o += p.shape([T([-16, -.8]), T([-15, -6]), T([-5, -7.6]), T([3.6, -9.4]), T([6, -6]), T([4.4, -.6])], "paper", 1, .85 * s);
  // 책
  o += p.poly([T([8, -6.2]), T([12.4, -7.6]), T([16.4, -5.6]), T([12.2, -4.2])], PAPER, 1) + p.line([T([8, -6.2]), T([12.4, -7.6]), T([16.4, -5.6]), T([12.2, -4.2]), T([8, -6.2])], .45 * s, null, .85) + p.line([T([12.4, -7.6]), T([12.2, -4.2])], .35 * s, null, .6);
  o += p.bl([T([3.4, -7.8]), T([6.6, -1]), T([11.6, -5])], 1.15 * s, null, .9);
  const [hx, hy] = T([8.2, -12.2]), hr = 4.2 * s;
  o += p.disc(hx, hy, hr, "paper", 1, .8 * s) + hat(p, "child", hx, hy, hr, m, .8 * s);
  return o;
}
/** 앉은 사람의 손을 화면 좌표로 보낼 때: 그 자리의 자세 단위로 */
const unit = (wx, wy, x, y, s, flip) => [(wx - x) / s * (flip ? -1 : 1), (wy - y) / s];

/* ───────────── 방 (첫 장면 · 아이의 방 · 마지막 장면) ───────────── */
const ROOM = { fx: 520, fy: 722, s: 9.6, spineX: 700, deskY: 604, candle: [826, 512], win: [860, 140, 1380, 520] };
function roomScene(o) {
  const t = o.t, [wx0, wy0, wx1, wy1] = ROOM.win;
  const [skyT, skyB] = o.sky;
  let defs = gradDefs("rsky", o.sky, 0, wy0, 0, wy1) + radial("rglow", "#FFD58C", .62) + radial("rglow2", "#FFE7B0", .9);
  let s = "";
  // 벽 · 바닥
  const wall = mixc("#E8DDC4", "#D9C9A6", o.warm || 0);
  s += `<rect x="0" y="0" width="${FW}" height="680" fill="${wall}"/>`;
  s += `<rect x="0" y="660" width="${FW}" height="${FH - 660}" fill="#D8BF8E"/>`;
  const pf = P(3);
  for (const yy of [700, 752, 818, 892]) s += pf.line([[0, yy], [FW, yy]], 1.2, "#8F7448", .25);
  for (let i = 0; i < 9; i++) { const x0 = 180 * i - 60; s += pf.line([[x0 + 40, 660], [x0 - 80, FH]], 1, "#8F7448", .18); }
  s += pf.bl([[0, 662], [FW, 660]], 5, "#5A4630", .55, EVEN);
  // 창 밖
  s += `<rect x="${wx0}" y="${wy0}" width="${wx1 - wx0}" height="${wy1 - wy0}" fill="url(#rsky)"/>`;
  s += `<clipPath id="rwin"><rect x="${wx0}" y="${wy0}" width="${wx1 - wx0}" height="${wy1 - wy0}"/></clipPath><g clip-path="url(#rwin)">`;
  s += stars(11, wx0, wy0, wx1, wy1 - 120, 40, o.stars || 0);
  if (o.sun) s += sunDisc(o.sun[0], o.sun[1], 34, o.sun[2], o.sun[3] ?? 1);
  if (o.moon) s += moonDisc(o.moon[0], o.moon[1], 24, o.moon[2] ?? 1);
  const mtn = mixc("#9AA8A2", "#2B2F40", clamp((o.dark || 0) * 1.3, 0, 1)), mtn2 = mixc("#7E8B86", "#1F2232", clamp((o.dark || 0) * 1.3, 0, 1));
  s += ridge(5, wx0 - 20, wx1 + 20, wy1 - 70, 120, mtn, .75, 5) + ridge(8, wx0 - 20, wx1 + 20, wy1 - 10, 90, mtn2, .9, 4);
  // 소나무 가지(창 오른쪽 위)
  const pt = P(21);
  s += pt.bl([[wx1 + 10, wy0 + 60], [wx1 - 90, wy0 + 85], [wx1 - 180, wy0 + 70], [wx1 - 250, wy0 + 96]], 9, mixc(INK, "#0E0C12", o.dark || 0), .8, [[0, 1], [1, .3]]);
  for (const [x, y] of [[wx1 - 60, wy0 + 70], [wx1 - 150, wy0 + 64], [wx1 - 230, wy0 + 84]]) s += pt.area([[x - 50, y + 4], [x + 46, y + 2], [x + 30, y - 14], [x - 34, y - 16]], mixc(INK, "#0E0C12", o.dark || 0), .55);
  s += `</g>`;
  // 창틀 · 들어 올린 덧문 · 문지방
  const pw = P(4);
  s += pw.poly([[wx0 - 22, wy0 - 70], [wx1 + 22, wy0 - 70], [wx1 + 22, wy0 - 18], [wx0 - 22, wy0 - 18]], "#E3D6B8", 1);
  for (let i = 0; i <= 26; i++) s += pw.line([[lerp(wx0 - 22, wx1 + 22, i / 26), wy0 - 70], [lerp(wx0 - 22, wx1 + 22, i / 26), wy0 - 18]], 1.6, "#6E5638", .65);
  for (const yy of [wy0 - 54, wy0 - 36]) s += pw.line([[wx0 - 22, yy], [wx1 + 22, yy]], 1.6, "#6E5638", .65);
  s += pw.bl([[wx0 - 22, wy0 - 70], [wx1 + 22, wy0 - 70]], 6, "#4A3828", .9, EVEN) + pw.bl([[wx0 - 22, wy0 - 18], [wx1 + 22, wy0 - 18]], 6, "#4A3828", .9, EVEN);
  s += pw.bl([[wx0, wy0], [wx0, wy1 + 20]], 14, "#4A3828", .92, EVEN) + pw.bl([[wx1, wy0], [wx1, wy1 + 20]], 14, "#4A3828", .92, EVEN) + pw.bl([[wx0 - 10, wy0], [wx1 + 10, wy0]], 12, "#4A3828", .9, EVEN);
  s += pw.poly([[wx0 - 30, wy1], [wx1 + 30, wy1], [wx1 + 30, wy1 + 34], [wx0 - 30, wy1 + 34]], "#6B5236", .95) + pw.bl([[wx0 - 30, wy1], [wx1 + 30, wy1]], 3, "#3A2C1E", .8, EVEN);
  // 기둥 · 보
  s += `<rect x="0" y="0" width="${FW}" height="46" fill="#4A3828" fill-opacity=".92"/>` + pw.bl([[0, 48], [FW, 46]], 4, "#2E2218", .6, EVEN);
  for (const x of [70, 1530]) s += `<rect x="${x - 26}" y="40" width="52" height="630" fill="#5B4430"/>` + pw.bl([[x - 26, 40], [x - 26, 668]], 2.4, "#2E2218", .6, EVEN) + pw.bl([[x + 26, 40], [x + 26, 668]], 2.4, "#2E2218", .6, EVEN);
  // 족자 「誠」
  s += `<rect x="352" y="108" width="122" height="330" fill="#E9E0C9" stroke="#6B5236" stroke-width="3"/><rect x="368" y="130" width="90" height="278" fill="#F2EBD8"/>` +
    pw.bl([[344, 104], [482, 104]], 6, "#3A2C1E", .9, EVEN) + pw.bl([[344, 442], [482, 442]], 7, "#3A2C1E", .9, EVEN) +
    `<text x="413" y="300" text-anchor="middle" font-family="${FONT}" font-size="78" font-weight="700" fill="${INK}" fill-opacity=".9">誠</text>` +
    `<rect x="432" y="360" width="14" height="14" fill="${JU}" fill-opacity=".8"/>`;
  // 책 더미
  const pb = P(6);
  [[150, 650, 120], [158, 628, 108], [146, 606, 116], [160, 586, 100]].forEach(([x, y, w], i) => {
    s += pb.poly([[x, y], [x + w, y], [x + w + 8, y - 20], [x + 8, y - 20]], i % 2 ? "#C7B48A" : "#BFA77A", 1) + pb.line([[x, y], [x + w, y], [x + w + 8, y - 20], [x + 8, y - 20], [x, y]], 1.6, null, .7);
    for (let k = 1; k < 4; k++) s += pb.line([[x + k * 6, y - 1], [x + k * 6 + 8, y - 19]], .9, JU, .5);
  });
  // 창에서 드는 빛(바닥)
  if ((o.shaft || 0) > .01) { const L = o.shaftLen || 0; s += `<path d="M${wx0 + 20} 548 L${wx1 - 20} 548 L${wx1 - 160 - L} ${FH} L${wx0 - 160 - L * 1.4} ${FH} Z" fill="${mixc("#FFF4D8", "#F2B36A", o.warm || 0)}" fill-opacity="${op(o.shaft * .38)}"/>`; }
  // 서안(책상)
  const pd = P(7), dy = ROOM.deskY;
  s += pd.poly([[604, dy + 6], [842, dy + 6], [842, dy + 20], [604, dy + 20]], "#6E5134", 1) + pd.poly([[598, dy + 6], [848, dy + 6], [866, dy - 12], [616, dy - 12]], "#8A6844", 1);
  s += pd.bl([[598, dy + 6], [848, dy + 6]], 2.4, "#2E2218", .8, EVEN);
  for (const x of [618, 826]) s += pd.bl([[x, dy + 20], [x - 2, ROOM.fy - 6], [x + 12, ROOM.fy + 2]], 9, "#5B4430", .95, [[0, 1], [1, .8]]);
  // 벼루 · 붓
  s += pd.poly([[770, dy - 6], [808, dy - 6], [812, dy - 14], [774, dy - 14]], "#2E2A2A", .9) + pd.bl([[742, dy - 4], [790, dy - 22]], 2.2, "#5B4430", .9, EVEN);
  // 책(펼친) — 넘기는 장은 사람 다음에
  const sx = ROOM.spineX;
  const pageL = [[sx, dy - 2], [sx - 60, dy], [sx - 56, dy - 16], [sx + 2, dy - 16]], pageR = [[sx, dy - 2], [sx + 60, dy], [sx + 64, dy - 16], [sx + 2, dy - 16]];
  s += pd.poly(pageL, "#F4EDDA", 1) + pd.poly(pageR, "#F4EDDA", 1) + pd.line([...pageL, pageL[0]], 1.4, null, .8) + pd.line([...pageR, pageR[0]], 1.4, null, .8);
  for (let k = 1; k < 6; k++) { s += pd.line([[sx - 10 * k, dy - 4], [sx - 10 * k + 1.4, dy - 14]], 1, null, .45) + pd.line([[sx + 10 * k + 2, dy - 4], [sx + 10 * k + 3.4, dy - 14]], 1, null, .45); }
  // 촛대
  const [cx, cyF] = ROOM.candle;
  s += pd.poly([[cx - 22, dy - 6], [cx + 22, dy - 6], [cx + 14, dy - 14], [cx - 14, dy - 14]], "#5E4A2E", 1) + pd.bl([[cx, dy - 12], [cx, cyF + 34]], 5, "#5E4A2E", .95, EVEN) + pd.poly([[cx - 14, cyF + 34], [cx + 14, cyF + 34], [cx + 10, cyF + 28], [cx - 10, cyF + 28]], "#5E4A2E", 1);
  s += `<rect x="${cx - 6}" y="${cyF + 8}" width="12" height="22" fill="#F3ECD8" stroke="${INK}" stroke-opacity=".6" stroke-width="1.2"/>`;
  // 사람
  const F = o.fig;
  if (F) s += F.svg;
  if (o.flipSvg) s += o.flipSvg;
  // 어둠(창 바깥은 빼고) · 촛불빛
  const dk = o.dark || 0;
  if (dk > .01) s += `<path d="M0 0H${FW}V${FH}H0Z M${wx0} ${wy0}V${wy1}H${wx1}V${wy0}Z" fill-rule="evenodd" fill="#120E14" fill-opacity="${op(dk * .84)}"/>`;
  const gl = o.glow || 0;
  if (gl > .005) s += `<circle cx="${cx}" cy="${cyF}" r="${f1(90 + 520 * gl)}" fill="url(#rglow)" opacity="${op(Math.min(1, gl * 1.25))}"/><circle cx="${cx}" cy="${cyF}" r="${f1(30 + 70 * gl)}" fill="url(#rglow2)" opacity="${op(Math.min(1, gl * 1.6))}"/>`;
  if ((o.flame || 0) > .01) { const fl = 1 + .1 * Math.sin(t / 90) + .06 * Math.sin(t / 37), fx = cx + 1.2 * Math.sin(t / 140); s += `<path d="M${f1(fx)} ${f1(cyF + 8 - 26 * fl * o.flame)} C ${f1(fx + 9)} ${f1(cyF - 4)}, ${f1(fx + 7)} ${cyF + 8}, ${f1(fx)} ${cyF + 9} C ${f1(fx - 7)} ${cyF + 8}, ${f1(fx - 9)} ${f1(cyF - 4)}, ${f1(fx)} ${f1(cyF + 8 - 26 * fl * o.flame)}Z" fill="#F6C85E" fill-opacity="${op(o.flame)}"/><path d="M${f1(fx)} ${f1(cyF + 8 - 13 * fl * o.flame)} C ${f1(fx + 4)} ${f1(cyF + 2)}, ${f1(fx + 3)} ${cyF + 8}, ${f1(fx)} ${cyF + 8} C ${f1(fx - 3)} ${cyF + 8}, ${f1(fx - 4)} ${f1(cyF + 2)}, ${f1(fx)} ${f1(cyF + 8 - 13 * fl * o.flame)}Z" fill="#FFF3D0" fill-opacity="${op(o.flame)}"/>`; }
  const z = 1.16, cx0 = 790, cy0 = 470;
  return { defs, body: `<g transform="translate(${cx0} ${cy0}) scale(${z}) translate(${-cx0} ${-cy0})">${s}</g>` };
}
/** 방 안의 읽는 사람 + 책장 넘기기. cyc(ms) 넘기기 간격, who/scale/beard */
function reader(t, o) {
  const x = ROOM.fx, y = ROOM.fy, s = o.s || ROOM.s, sx = ROOM.spineX, dy = ROOM.deskY;
  const cyc = o.cyc || 5200, u = ((t + (o.off || 0)) % cyc) / cyc * (cyc / 1000);   // 초 단위 위상
  let f = -1, hand = [sx - 46, dy - 6];
  const rest = [sx - 46, dy - 6], grab = [sx + 58, dy - 8];
  if (u < .9) hand = lp(rest, grab, sm(u / .9));
  else if (u < 2.2) { f = sm((u - .9) / 1.3); const ox = sx + 58 * Math.cos(PI * f); hand = [ox, dy - 8 - 34 * Math.sin(PI * f)]; }
  else if (u < 2.9) hand = lp([sx - 58, dy - 8], rest, sm((u - 2.2) / .7));
  // 고개는 넘길 때 따라감
  const look = u < 2.2 && u > .5 ? .1 * Math.sin(PI * clamp((u - .5) / 1.7, 0, 1)) : 0;
  const bob = .02 * Math.sin(t / 900);
  const def = { ...SIT_READ, lean: SIT_READ.lean + bob + (o.lean || 0), tilt: SIT_READ.tilt - look, near: [...unit(hand[0], hand[1], x, y, s), 1], far: [...unit(sx - 70, dy - 2, x, y, s), 1] };
  const fig = person(31, def, o.who || WHO.man, x, y, s, false, { beard: o.beard, robe: o.robe });
  let flip = "";
  if (f >= 0) {
    const p = P(9), ox = sx + 60 * Math.cos(PI * f), lift = 36 * Math.sin(PI * f), tilt = 4 * Math.cos(PI * f);
    const pts = [[sx, dy - 2], [ox, dy - lift], [ox + tilt, dy - 16 - lift], [sx + 2, dy - 16]];
    flip = p.poly(pts, f < .5 ? "#F7F1E0" : "#ECE3CC", 1) + p.line([...pts, pts[0]], 1.4, null, .85);
  }
  return { fig, flipSvg: flip };
}

/* ───────────── 집 바깥(밤) ───────────── */
const HOUSE = { x0: 780, x1: 1420, base: 652, top: 404, win: [960, 452, 1190, 590] };
function roofSvg(seed, x0, x1, yE, yR, col) {
  const p = P(seed), w = x1 - x0, cx = (x0 + x1) / 2;
  const eave = []; for (let i = 0; i <= 20; i++) { const u = i / 20, k = Math.pow(Math.abs(u - .5) * 2, 3); eave.push([x0 + w * u, yE - 34 * k]); }
  const top = [[x1 - w * .16, yR + 18], [cx, yR + 22], [x0 + w * .16, yR + 18]];
  let s = p.area([...eave, ...top], col, 1);
  for (let i = 1; i < 26; i++) { const u = i / 26, k = Math.pow(Math.abs(u - .5) * 2, 3); s += p.line([[x0 + w * u, yE - 34 * k], [lerp(x0 + w * .16, x1 - w * .16, u), yR + 20]], 1.4, "#0E0C10", .35); }
  s += p.bl(eave, 6, "#0E0C10", .8, EVEN) + p.bl([[x0 + w * .12, yR + 14], [cx, yR + 8], [x1 - w * .12, yR + 14]], 12, "#1A1720", .95, EVEN);
  s += p.bl([[x0 + w * .1, yR + 10], [x0 + w * .06, yR - 6]], 7, "#1A1720", .9, TAPER) + p.bl([[x1 - w * .1, yR + 10], [x1 - w * .06, yR - 6]], 7, "#1A1720", .9, TAPER);
  return s;
}
function houseSvg(o) {
  const { x0, x1, base, top } = HOUSE, [wx0, wy0, wx1, wy1] = HOUSE.win, p = P(41), dk = o.dark;
  const wallc = mixc("#E5D8BC", "#4B4A55", dk), wood = mixc("#6B5236", "#211C1E", dk * .9);
  let s = `<rect x="${x0}" y="${top}" width="${x1 - x0}" height="${base - top}" fill="${wallc}"/>`;
  // 툇마루 · 기단
  s += p.poly([[x0 - 30, base], [x1 + 30, base], [x1 + 50, base + 34], [x0 - 50, base + 34]], mixc("#BFAE90", "#38353D", dk), 1) + p.bl([[x0 - 30, base], [x1 + 30, base]], 3, "#0E0C10", .6, EVEN);
  for (const x of [x0 + 10, x0 + 170, x1 - 170, x1 - 10]) s += p.bl([[x, top], [x, base]], 16, wood, .95, EVEN);
  s += p.bl([[x0, top + 6], [x1, top + 6]], 12, wood, .95, EVEN);
  // 창(창호지 — 빛)
  const L = o.light;
  s += `<rect x="${wx0}" y="${wy0}" width="${wx1 - wx0}" height="${wy1 - wy0}" fill="${mixc(mixc("#E9DDC3", "#3F3E4A", dk), "#FFDC93", L)}"/>`;
  if (L > .01) s += `<rect x="${wx0 - 30}" y="${wy0 - 30}" width="${wx1 - wx0 + 60}" height="${wy1 - wy0 + 60}" rx="40" fill="#FFD27E" fill-opacity="${op(L * .16)}"/>`;
  for (let i = 1; i < 8; i++) s += p.line([[lerp(wx0, wx1, i / 8), wy0], [lerp(wx0, wx1, i / 8), wy1]], 2, wood, .85);
  for (let i = 1; i < 5; i++) s += p.line([[wx0, lerp(wy0, wy1, i / 5)], [wx1, lerp(wy0, wy1, i / 5)]], 2, wood, .85);
  s += p.line([[wx0, wy0], [wx1, wy0], [wx1, wy1], [wx0, wy1], [wx0, wy0]], 6, wood, .95);
  // 창호지에 비친 읽는 사람 그림자
  if (L > .2) { const sh = P(43), bx = wx0 + 70, by = wy1 - 6, ss = 4.6, bob = Math.sin(o.t / 700) * .04; const fg = figure(sh, { ...SIT_READ, lean: .1 + bob }, bx, by, ss, false, { who: WHO.man }); s += `<g opacity="${op((L - .2) * .7)}" style="filter:none"><g fill="#5A4330">${fg.svg.replace(/fill="[^"]+"/g, 'fill="#6E4F2E"').replace(/stroke="[^"]+"/g, 'stroke="#6E4F2E"')}</g></g>`; }
  // 문(닫힘)
  s += `<rect x="${x0 + 40}" y="${top + 60}" width="110" height="${base - top - 60}" fill="${mixc("#D9CBAE", "#3A3944", dk)}"/>` + p.line([[x0 + 95, top + 60], [x0 + 95, base]], 3, wood, .8) + p.line([[x0 + 40, top + 60], [x0 + 150, top + 60], [x0 + 150, base], [x0 + 40, base], [x0 + 40, top + 60]], 4, wood, .9);
  s += roofSvg(42, x0 - 110, x1 + 110, top + 20, top - 150, mixc("#3E3A3E", "#14121A", dk));
  return s;
}
/** 바깥 장면. o: dark 0~1, moon [x,y,o], sun, light(창), lightGround, kids [{svg}], glyphs */
function extScene(o) {
  const k = o.skyK;
  let defs = gradDefs("esky", skyCols(k), 0, 0, 0, 660) + radial("eglow", "#FFD58C", .55);
  let s = `<rect x="0" y="0" width="${FW}" height="${FH}" fill="url(#esky)"/>`;
  s += stars(17, 0, 0, FW, 420, 90, o.stars || 0);
  if (o.sun) s += sunDisc(o.sun[0], o.sun[1], 30, o.sun[2], o.sun[3] ?? 1);
  if (o.moon) s += moonDisc(o.moon[0], o.moon[1], 30, o.moon[2] ?? 1);
  const dk = o.dark;
  s += ridge(3, -40, FW + 40, 470, 170, mixc("#A9B4AE", "#2A2E40", dk), .7, 6) + ridge(4, -40, FW + 40, 560, 120, mixc("#8E9A93", "#20232F", dk), .85, 5);
  // 땅
  s += `<rect x="0" y="640" width="${FW}" height="${FH - 640}" fill="${mixc("#D2C29C", "#2B2A31", dk)}"/>`;
  const pg = P(51);
  s += pg.bl([[-20, 648], [500, 640], [FW + 20, 646]], 3, "#0E0C10", .35, SOFT);
  // 길
  s += `<path d="M-20 ${FH - 40} C 300 ${FH - 110}, 700 ${FH - 150}, 1000 ${FH - 140} S 1500 ${FH - 110}, ${FW + 20} ${FH - 130} L ${FW + 20} ${FH - 60} C 1400 ${FH - 50}, 900 ${FH - 70}, 600 ${FH - 60} S 100 ${FH + 10}, -20 ${FH + 20}Z" fill="${mixc("#E4D6B6", "#3A3842", dk)}" fill-opacity=".9"/>`;
  // 소나무(왼쪽)
  s += `<g opacity="${op(1 - dk * .35)}">` + tree(P(52), 230, 690, 6.4, "pine", false).replace(/fill="#2A2520"/g, `fill="${mixc(INK, "#0B0A0E", dk)}"`) + `</g>`;
  s += houseSvg({ dark: dk, light: o.light, t: o.t });
  // 창 빛이 마당에
  if (o.light > .01) { const [wx0, , wx1] = HOUSE.win; s += `<path d="M${wx0 - 20} ${HOUSE.base + 34} L${wx1 + 20} ${HOUSE.base + 34} L${wx1 + 150} ${FH - 60} L${wx0 - 150} ${FH - 60}Z" fill="#FFD891" fill-opacity="${op(o.light * .3)}"/>`; }
  // 어둠 위에 다시 창빛 번짐
  if (o.light > .01) { const [wx0, wy0, wx1, wy1] = HOUSE.win; s += `<ellipse cx="${(wx0 + wx1) / 2}" cy="${(wy0 + wy1) / 2 + 20}" rx="${f1(240 + 160 * o.light)}" ry="${f1(170 + 120 * o.light)}" fill="url(#eglow)" opacity="${op(o.light * dk)}"/>`; }
  if (o.glyphs) s += o.glyphs;
  if (o.kids) s += o.kids;
  // 밤 기운(사람 · 땅 위에 엷게)
  if (dk > .01) s += `<rect x="0" y="600" width="${FW}" height="${FH - 600}" fill="#141220" fill-opacity="${op(dk * .25)}"/>`;
  return { defs, body: s };
}
/** 창에서 흘러나오는 글 읽는 소리(글자) */
function readingGlyphs(t, t0, o) {
  const CH = "學而時習之不亦說乎有朋自遠方來", [wx0, wy0, wx1] = HOUSE.win; let s = "";
  for (let i = 0; i < 14; i++) {
    const born = t0 + i * 1500, age = (t - born) / 5200; if (age < 0 || age > 1) continue;
    const x = lerp((wx0 + wx1) / 2 - 40 + (i % 3) * 30, (wx0 + wx1) / 2 - 330 - (i % 4) * 30, sm(age)), y = wy0 + 40 + (i % 2) * 30 + 60 * age + 14 * Math.sin(age * 6 + i);
    const a = Math.sin(PI * age) * (o ?? 1);
    s += `<text x="${f1(x)}" y="${f1(y)}" font-family="${FONT}" font-size="${f1(40 + 8 * (i % 3))}" fill="#FFE2A6" fill-opacity="${op(a * .95)}" text-anchor="middle">${CH[i % CH.length]}</text>`;
  }
  return s;
}

/* ───────────── 길(두루마리 아래) ───────────── */
const ROAD = [[230, 920], [330, 860], [520, 810], [640, 740], [560, 660], [700, 590], [940, 560], [1060, 480], [980, 410], [1120, 350], [1330, 300], [1460, 250]];
function roadPt(u) {
  const L = []; let tot = 0; for (let i = 1; i < ROAD.length; i++) { const d = Math.hypot(ROAD[i][0] - ROAD[i - 1][0], ROAD[i][1] - ROAD[i - 1][1]); L.push(d); tot += d; }
  let r = clamp(u, 0, 1) * tot; for (let i = 0; i < L.length; i++) { if (r <= L[i]) { const k = r / L[i]; return [lerp(ROAD[i][0], ROAD[i + 1][0], k), lerp(ROAD[i][1], ROAD[i + 1][1], k), ROAD[i + 1][0] < ROAD[i][0]]; } r -= L[i]; }
  return [...ROAD[ROAD.length - 1], false];
}
function roadScene(o) {
  let defs = gradDefs("dsky", ["#D5DDD6", "#EFE8D5"], 0, 0, 0, 500);
  let s = `<rect x="0" y="0" width="${FW}" height="${FH}" fill="url(#dsky)"/>`;
  s += sunDisc(1240, 130, 26, 0, .7);
  s += ridge(61, -40, FW + 40, 330, 200, "#A7B3AD", .55, 6) + ridge(62, -40, FW + 40, 430, 180, "#93A099", .55, 5) + ridge(63, -40, FW + 40, 560, 160, "#B9B79E", .5, 4);
  // 안개 띠
  s += `<rect x="0" y="300" width="${FW}" height="60" fill="#F2ECDC" fill-opacity=".55"/><rect x="0" y="470" width="${FW}" height="50" fill="#F2ECDC" fill-opacity=".45"/>`;
  // 언덕 · 길
  s += `<path d="M-20 ${FH} L -20 700 C 300 640, 520 700, 800 660 S 1300 560, ${FW + 20} 520 L ${FW + 20} ${FH}Z" fill="#CDBF96" fill-opacity=".85"/>`;
  s += `<g transform="translate(-470 548) scale(.45)">${houseSvg({ dark: 0, light: 0, t: 0 })}</g>`;
  const pr = P(64); const rp = cr2(ROAD);
  s += pr.bl(rp.map(([x, y]) => [x, y]), 26, "#EDE3C8", 1, [[0, 1.6], [1, .4]]) + pr.bl(rp.map(([x, y]) => [x - 14, y + 4]), 1.6, "#6E5A3A", .35, SOFT);
  // 나무 · 바위
  s += tree(P(65), 1260, 640, 3.4, "pine", true) + tree(P(66), 380, 760, 4.4, "pine", false) + tree(P(67), 1460, 520, 2.4, "pine", false) + tree(P(68), 860, 470, 1.8, "pine", true);
  for (const [x, y, r] of [[720, 820, 40], [200, 640, 26], [1160, 610, 22]]) { const pq = P(x); const b = pq.blob(x, y, r * 1.4, r * .8, 0, .25); s += pq.area(b, "#8C8B7E", .7) + pq.bl([...b.slice(0, 6)], 2, null, .6, SOFT); }
  // 사립문
  const pgate = P(69); s += pgate.bl([[196, 900], [196, 812]], 5, "#5B4430", .9, EVEN) + pgate.bl([[262, 884], [262, 796]], 5, "#5B4430", .9, EVEN) + pgate.bl([[190, 814], [268, 798]], 4, "#5B4430", .9, EVEN);
  for (let i = 0; i < 8; i++) s += pgate.line([[-20 + i * 26, 900 - i * 2], [-16 + i * 26, 836 - i * 2]], 3, "#6E5A3A", .6);
  // 새 무리
  for (let i = 0; i < 5; i++) { const bx = 900 + i * 40 + ((o.t || 0) / 60) % 400, by = 180 + (i % 2) * 18; s += `<path d="M${f1(bx - 8)} ${by} q 8 -7 8 0 q 0 -7 8 0" fill="none" stroke="${INK}" stroke-opacity=".5" stroke-width="2"/>`; }
  return { defs, body: s };
}
function cr2(pts) { const out = []; for (let i = 0; i < pts.length - 1; i++) { const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(pts.length - 1, i + 2)]; for (let k = 0; k < 8; k++) { const t = k / 8, t2 = t * t, t3 = t2 * t; out.push([0, 1].map((q) => .5 * (2 * p1[q] + (-p0[q] + p2[q]) * t + (2 * p0[q] - 5 * p1[q] + 4 * p2[q] - p3[q]) * t2 + (-p0[q] + 3 * p1[q] - 3 * p2[q] + p3[q]) * t3))); } } out.push(pts[pts.length - 1]); return out; }
/** 길 위 사람: u(0~1) · 위상 · 크기(먼 곳일수록 작게) */
function onRoad(seed, u, ph, who, base, run, opt) {
  const [x, y, back] = roadPt(u), s = base * lerp(1, .42, u);
  return person(seed, walkDef(ph, run), who, x, y, s, back, opt);
}

/* ───────────── 나그넷길(옆으로 흐르는 풍경) ───────────── */
function journeyScene(o) {
  const sc = o.scroll; // 걸어간 거리(px)
  let defs = gradDefs("jsky", ["#D3DCD5", "#F0E8D4"], 0, 0, 0, 600);
  let s = `<rect x="0" y="0" width="${FW}" height="${FH}" fill="url(#jsky)"/>`;
  const wrapX = (x, w) => ((x % w) + w) % w;
  // 먼 산(느리게)
  for (let k = 0; k < 2; k++) s += `<g transform="translate(${f1(-wrapX(sc * .08, 1600) + k * 1600) } 0)">${ridge(71, 0, 1600, 470, 210, "#A9B4AE", .55, 4)}</g>`;
  for (let k = 0; k < 2; k++) s += `<g transform="translate(${f1(-wrapX(sc * .22, 1600) + k * 1600)} 0)">${ridge(72, 0, 1600, 600, 160, "#98A49C", .6, 5)}</g>`;
  s += `<rect x="0" y="520" width="${FW}" height="70" fill="#F2ECDC" fill-opacity=".5"/>`;
  s += `<rect x="0" y="700" width="${FW}" height="${FH - 700}" fill="#D3C49E"/>` + P(73).bl([[-20, 706], [FW + 20, 700]], 4, INK, .3, SOFT);
  s += `<rect x="0" y="752" width="${FW}" height="46" fill="#EAE0C4" fill-opacity=".9"/>`;
  // 가까운 나무 · 돌(같은 속도)
  const near = [[200, "pine", 4.2], [760, "willow", 3.6], [1250, "pine", 3.2], [1900, "plum", 3.4], [2500, "pine", 4.6], [2950, "willow", 3.2]];
  for (const [x, kind, ss] of near) { const xx = wrapX(x - sc, 3200) - 200; if (xx > -300 && xx < FW + 300) s += tree(P(x), xx, 712, ss, kind, x % 2 > 0); }
  for (let i = 0; i < 12; i++) { const xx = wrapX(i * 290 - sc, 3480) - 120; s += P(80 + i).tick(xx, 830 + (i % 3) * 18, -1.2, 16, 3, null, .5) + P(90 + i).tick(xx + 8, 832 + (i % 3) * 18, -1.9, 14, 3, null, .45); }
  return { defs, body: s };
}

/* ───────────── 과거 시험장 ───────────── */
function examScene(t, o) {
  let defs = gradDefs("xsky", ["#D9DED6", "#EFE8D5"], 0, 0, 0, 500);
  let s = `<rect x="0" y="0" width="${FW}" height="${FH}" fill="url(#xsky)"/>`;
  s += ridge(101, -40, FW + 40, 380, 150, "#A9B4AE", .45, 5);
  s += `<g transform="translate(160 150) scale(.7)">${roofSvg(102, 0, 1800, 300, 120, "#46403F")}</g>` + `<rect x="250" y="360" width="1100" height="100" fill="#D9CBAE"/>`;
  for (let i = 0; i < 9; i++) s += P(103).bl([[270 + i * 132, 360], [270 + i * 132, 460]], 12, "#7A3A2A", .9, EVEN);
  s += `<rect x="0" y="460" width="${FW}" height="${FH - 460}" fill="#DCCDA6"/>`;
  // 시제 걸린 판
  s += P(104).bl([[790, 470], [790, 250]], 7, "#4A3828", .95, EVEN) + P(104).bl([[1010, 470], [1010, 250]], 7, "#4A3828", .95, EVEN) + `<rect x="770" y="210" width="260" height="120" fill="#F4EDDA" stroke="#4A3828" stroke-width="5"/>` +
    `<text x="900" y="246" text-anchor="middle" font-family="${FONT}" font-size="24" fill="${JU}" letter-spacing="8">試題</text><text x="900" y="310" text-anchor="middle" font-family="${FONT}" font-size="56" font-weight="700" fill="${INK}" letter-spacing="14">至誠</text>`;
  // 선비들(일산 아래 앉아 씀)
  const rows = [[520, 3.4, 7], [620, 4.2, 6]];
  rows.forEach(([y, ss, n], ri) => {
    for (let i = 0; i < n; i++) {
      const x = 140 + i * (1320 / (n - 1)) + (ri ? 60 : 0); if (Math.abs(x - 1040) < 120 && ri) continue;
      const pu = P(110 + ri * 10 + i), ph = Math.sin(t / 600 + i * 1.3) * .05;
      s += pu.bl([[x + 10 * ss, y], [x + 10 * ss, y - 44 * ss]], .8 * ss, "#4A3828", .9, EVEN) + pu.area(pu.arc(x + 10 * ss, y - 40 * ss, 16 * ss, PI * 1.05, PI * 1.95, 10).concat([[x + 10 * ss, y - 40 * ss]]), ["#E5D4A8", "#C9D1C4", "#E6C3B0"][i % 3], .95) + pu.bl(pu.arc(x + 10 * ss, y - 40 * ss, 16 * ss, PI * 1.05, PI * 1.95, 10), .8 * ss, null, .7, EVEN);
      s += person(120 + ri * 10 + i, { base: "sit", lean: .22 + ph, tilt: .4, near: [12.8, -6.6], far: [9.4, -6.8] }, WHO.manOut, x, y, ss, false).svg;
      s += pu.poly([[x + 8 * ss, y - 1], [x + 26 * ss, y - 1], [x + 27 * ss, y - 5 * ss], [x + 9 * ss, y - 5 * ss]], "#F7F1E0", 1);
    }
  });
  return { defs, body: s };
}
const EXAM_ME = { x: 960, y: 800, s: 1.42 * 6.4 };
/** 시험지에 글이 써짐 — n(0~1) 진행 */
function examPaper(n, t) {
  const { x, y, s } = EXAM_ME, p = P(130);
  const x0 = x + 9 * s, x1 = x + 52 * s, y0 = y - 2, h = 8 * s;
  let o = p.poly([[x0, y0], [x1, y0], [x1 + 12, y0 - h], [x0 + 12, y0 - h]], "#F8F3E4", 1) + p.line([[x0, y0], [x1, y0], [x1 + 12, y0 - h], [x0 + 12, y0 - h], [x0, y0]], 1.6, null, .7);
  const TXT = "其次致曲曲能有誠誠則形形則著著則明明則動動則變變則化唯天下至誠爲能化";
  const cols = 14, per = 3, total = Math.round(n * cols * per);
  let k = 0, last = [x1 - 20, y0 - h + 10];
  for (let c = 0; c < cols; c++) for (let r = 0; r < per; r++) {
    if (k >= total) break;
    const cx = x1 - 14 - c * ((x1 - x0 - 30) / cols) + r * 3.4, cy = y0 - h + 14 + r * (h - 18) / per;
    o += `<text x="${f1(cx)}" y="${f1(cy + 6)}" text-anchor="middle" font-family="${FONT}" font-size="15" fill="${INK}" fill-opacity=".85">${TXT[(c * per + r) % TXT.length]}</text>`;
    last = [cx, cy]; k++;
  }
  return { svg: o, tip: last };
}

/* ───────────── 급제 · 조정 · 늙음 · 은퇴 · 서당 ───────────── */
function palaceGate(seed, x, y, sc, dk) {
  let s = `<g transform="translate(${x} ${y}) scale(${sc})">`;
  s += `<rect x="-360" y="-60" width="720" height="60" fill="#C9BBA0"/>` + `<rect x="-300" y="-300" width="600" height="240" fill="#B05A3E"/>`;
  for (const ax of [-200, 0, 200]) s += `<path d="M${ax - 70} -60 V -190 Q ${ax} -250 ${ax + 70} -190 V -60Z" fill="#2F2A2E" fill-opacity=".85"/>`;
  for (const ax of [-300, -100, 100, 300]) s += P(seed).bl([[ax, -300], [ax, -60]], 14, "#7A2E20", .95, EVEN);
  s += `<rect x="-300" y="-330" width="600" height="34" fill="#4E6A5C"/>`;
  s += roofSvg(seed + 1, -420, 420, -310, -440, "#3A3638") + `<g transform="translate(0 -95)">${roofSvg(seed + 2, -330, 330, -360, -460, "#3A3638")}</g>`;
  s += `<rect x="-90" y="-395" width="180" height="56" fill="#2B2422"/><text x="0" y="-356" text-anchor="middle" font-family="${FONT}" font-size="32" fill="#E9CF8A" letter-spacing="10">弘化門</text>`;
  return s + `</g>`;
}
/** 어사화(복두 위에서 뒤로 휘어 늘어진 꽃 두 줄기). g 자람 0~1 */
function eosahwa(hx, hy, hr, m, g, t) {
  let s = ""; const COL = ["#C8452D", "#E3B341", "#5E7FA8", "#D98BA0", "#6E9C5E"];
  for (const side of [1, 0]) {
    const P0 = [hx - m * hr * .1, hy - hr * 1.7], P1 = [hx - m * hr * (3.2 + side * .9), hy - hr * (6.2 + side * .8)], P2 = [hx - m * hr * (5.6 + side * 1.2), hy + hr * (3.4 - side * .6)];
    const n = Math.round(24 * g);
    s += `<path d="M${f1(P0[0])} ${f1(P0[1])} Q ${f1(P1[0])} ${f1(P1[1])} ${f1(lerp(P0[0], P2[0], g))} ${f1(lerp(P0[1], P2[1], g))}" fill="none" stroke="${INK}" stroke-opacity=".5" stroke-width="1.6"/>`;
    for (let i = 0; i < n; i++) {
      const u = i / 24, w = Math.sin(t / 600 + i * .5) * u * 3;
      const x = (1 - u) * (1 - u) * P0[0] + 2 * u * (1 - u) * P1[0] + u * u * P2[0] + w, y = (1 - u) * (1 - u) * P0[1] + 2 * u * (1 - u) * P1[1] + u * u * P2[1];
      s += `<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(hr * (.36 - u * .1))}" fill="${COL[(i + side * 2) % 5]}" fill-opacity="${side ? .8 : .95}"/>`;
    }
  }
  return s;
}
function hallSvg(seed, x, y, sc) {
  let s = `<g transform="translate(${x} ${y}) scale(${sc})">`;
  s += `<path d="M-620 0 L620 0 L560 -70 L-560 -70Z" fill="#CFC3A8"/><path d="M-520 -70 L520 -70 L480 -130 L-480 -130Z" fill="#D9CEB4"/>`;
  s += `<path d="M-80 0 L80 0 L60 -130 L-60 -130Z" fill="#C2B597"/>`;
  s += `<rect x="-420" y="-380" width="840" height="250" fill="#C87A55"/>`;
  for (let i = 0; i <= 6; i++) s += P(seed).bl([[-420 + i * 140, -380], [-420 + i * 140, -130]], 16, "#7A2E20", .95, EVEN);
  for (let i = 0; i < 6; i++) { const ax = -350 + i * 140; s += `<rect x="${ax - 50}" y="-330" width="100" height="190" fill="#E2D6BC"/>`; for (let k = 1; k < 5; k++) s += `<path d="M${ax - 50} ${-330 + k * 38} H ${ax + 50} M ${ax - 50 + k * 20} -330 V -140" stroke="#7A2E20" stroke-opacity=".5" stroke-width="2"/>`; }
  s += `<rect x="-420" y="-410" width="840" height="34" fill="#4E6A5C"/>`;
  s += roofSvg(seed + 1, -560, 560, -390, -540, "#363234") + `<g transform="translate(0 -150)">${roofSvg(seed + 2, -440, 440, -440, -560, "#363234")}</g>`;
  return s + `</g>`;
}
function plainSky(id, top, bot) { return gradDefs(id, [top, bot], 0, 0, 0, 600); }
function courtScene(t, o) {
  let defs = plainSky("csky", "#D6DCD4", "#EFE8D5");
  let s = `<rect x="0" y="0" width="${FW}" height="${FH}" fill="url(#csky)"/>` + ridge(141, -40, FW + 40, 330, 120, "#A9B4AE", .45, 5);
  s += hallSvg(142, 800, 560, .95);
  s += `<rect x="0" y="560" width="${FW}" height="${FH - 560}" fill="#D7CDB6"/>`;
  for (let i = 0; i < 14; i++) for (let j = 0; j < 4; j++) s += P(143).line([[i * 120 - 20 + j * 30, 600 + j * 80], [i * 120 + 90 + j * 30, 600 + j * 80]], 1, INK, .12);
  // 품계석
  for (let j = 0; j < 4; j++) for (const sd of [-1, 1]) { const x = 800 + sd * (230 + j * 30), y = 620 + j * 70; s += `<path d="M${x - 10} ${y} V ${y - 34} L ${x} ${y - 44} L ${x + 10} ${y - 34} V ${y}Z" fill="#BDB4A0" stroke="${INK}" stroke-opacity=".4"/>`; }
  // 신하들(두 줄) — 다 같이 천천히 절
  const bw = o.bow, def = lp(STAND, BOW, bw * .7);
  for (let j = 0; j < 4; j++) for (const sd of [-1, 1]) { const x = 800 + sd * (340 + j * 36), y = 660 + j * 70, ss = 4 + j * .6; s += person(150 + j * 2 + (sd > 0), { ...def, near: [9, -20], far: [8.4, -21] }, WHO.official, x, y, ss, sd > 0, { robe: j % 2 ? "#B5523C" : "#53698A" }).svg; }
  return { defs, body: s };
}
function ageScene(t, o) {
  // 집무실: 창 너머 매화나무 — 꽃 · 잎 · 단풍 · 눈이 되풀이
  let defs = plainSky("asky", "#D3DBD6", "#EFE8D5");
  let s = `<rect x="0" y="0" width="${FW}" height="${FH}" fill="#E2D6BC"/>`;
  s += `<rect x="900" y="150" width="480" height="360" fill="url(#asky)"/>`;
  const yr = o.year % 1; // 한 해 위상
  const season = yr < .25 ? 0 : yr < .5 ? 1 : yr < .75 ? 2 : 3;
  const pt = P(161);
  s += `<clipPath id="awin"><rect x="900" y="150" width="480" height="360"/></clipPath><g clip-path="url(#awin)">`;
  if (season === 3) s += `<rect x="900" y="420" width="480" height="90" fill="#F6F3EC"/>`;
  s += pt.bl([[1300, 520], [1270, 380], [1200, 300], [1060, 240]], 16, "#3E3430", .9, [[0, 1], [1, .35]]) + pt.bl([[1250, 360], [1340, 280], [1370, 200]], 8, "#3E3430", .85, TAPER) + pt.bl([[1150, 280], [1120, 190]], 6, "#3E3430", .85, TAPER);
  const r = rng(162);
  for (let i = 0; i < 40; i++) { const x = lerp(1040, 1380, r()), y = lerp(180, 360, r()); const c = season === 0 ? "#F4D4DA" : season === 1 ? "#7FA06A" : season === 2 ? (i % 2 ? "#D08A3A" : "#B8452D") : "#FFFFFF"; s += `<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(5 + r() * 5)}" fill="${c}" fill-opacity="${season === 3 ? .9 : .85}"/>`; }
  if (season === 2 || season === 3) for (let i = 0; i < 16; i++) { const fx = 920 + ((i * 97 + t / (season === 3 ? 18 : 12)) % 460), fy = 160 + ((i * 53 + t / (season === 3 ? 10 : 7)) % 350); s += `<circle cx="${f1(fx)}" cy="${f1(fy)}" r="${season === 3 ? 3 : 4}" fill="${season === 3 ? "#FFFFFF" : "#C25A2E"}" fill-opacity=".85"/>`; }
  s += `</g>` + P(163).line([[900, 150], [1380, 150], [1380, 510], [900, 510], [900, 150]], 14, "#4A3828", .92);
  s += `<rect x="0" y="0" width="${FW}" height="46" fill="#4A3828"/><rect x="0" y="660" width="${FW}" height="${FH - 660}" fill="#D8BF8E"/>`;
  // 문서 더미 · 책상
  const pd = P(164);
  s += pd.poly([[560, 612], [900, 612], [920, 590], [580, 590]], "#8A6844", 1) + pd.poly([[560, 612], [900, 612], [900, 626], [560, 626]], "#6E5134", 1);
  for (const x of [576, 884]) s += pd.bl([[x, 626], [x, 720]], 9, "#5B4430", .95, EVEN);
  for (let i = 0; i < 4; i++) s += pd.poly([[760 + i * 4, 590 - i * 8], [860 + i * 4, 590 - i * 8], [866 + i * 4, 582 - i * 8], [766 + i * 4, 582 - i * 8]], "#F1EAD6", 1) + pd.line([[760 + i * 4, 590 - i * 8], [860 + i * 4, 590 - i * 8]], 1.2, null, .6);
  // 늙어 가는 사람
  const a = o.age; const hand = [700 + 30 * Math.sin(t / 700), 596];
  const x = 470, y = 720, ss = 9.2;
  const def = { base: "sit", lean: .18 + a * .28, tilt: .42 + a * .1, near: [...unit(hand[0], hand[1], x, y, ss), 1], far: [...unit(640, 600, x, y, ss), 1] };
  s += person(170, def, WHO.official, x, y, ss, false, { robe: "#B5523C", beard: { len: .15 + a * .85, col: mixc(INK, "#ECE8DF", sm((a - .3) / .6)) } }).svg;
  s += pd.bl([[hand[0] + 4, hand[1] - 2], [hand[0] + 16, hand[1] - 26]], 2.6, "#4A3828", .9, EVEN);
  return { defs, body: s };
}
function retireScene(t, o) {
  let defs = plainSky("tsky", "#D8D3C2", "#EFE3C8");
  let s = `<rect x="0" y="0" width="${FW}" height="${FH}" fill="url(#tsky)"/>` + sunDisc(300, 200, 34, .55, .8);
  s += ridge(181, -40, FW + 40, 460, 190, "#B3AE98", .55, 5) + ridge(182, -40, FW + 40, 580, 130, "#C2A57A", .55, 4);
  s += palaceGate(183, 1350, 690, .62);
  s += `<rect x="0" y="690" width="${FW}" height="${FH - 690}" fill="#D9C79E"/>` + `<rect x="0" y="740" width="${FW}" height="56" fill="#EBDFC2" fill-opacity=".9"/>`;
  // 단풍 나무
  s += tree(P(184), 260, 712, 4.6, "plain", false).replace(/fill="#2A2520" fill-opacity="0\.42"/g, 'fill="#B8562E" fill-opacity=".55"');
  // 기러기
  for (let i = 0; i < 7; i++) { const bx = 1500 - (t / 25) % 1900 + Math.abs(i - 3) * 34, by = 170 + Math.abs(i - 3) * 20; s += `<path d="M${f1(bx - 10)} ${by} q 10 -8 10 0 q 0 -8 10 0" fill="none" stroke="${INK}" stroke-opacity=".55" stroke-width="2.2"/>`; }
  // 지팡이 짚고 걷는 노인(오른쪽 → 왼쪽)
  const ph = t / 520, x = lerp(1180, 520, o.k), y = 772, ss = 1.42 * 6.2;
  const def = { ...walkDef(ph, false, 1), near: [9.6, -16 + Math.sin(ph) * .6], far: [3, -17] };
  const fg = person(190, def, WHO.elder, x, y, ss, true, { beard: { len: 1, col: "#EDE9E1" } });
  const [hx, hy] = fg.hand;
  s += fg.svg + P(191).bl([[hx, hy - 6], [hx - 6 + 2 * Math.sin(ph), y + 2]], 3, "#5B4430", .95, EVEN);
  return { defs, body: s };
}
function schoolScene(t, o) {
  let s = `<rect x="0" y="0" width="${FW}" height="${FH}" fill="#E6DAC0"/>` + `<rect x="0" y="0" width="${FW}" height="46" fill="#4A3828"/>` + `<rect x="0" y="640" width="${FW}" height="${FH - 640}" fill="#D8BF8E"/>`;
  for (const x of [70, 1530]) s += `<rect x="${x - 26}" y="40" width="52" height="610" fill="#5B4430"/>`;
  // 벽의 글
  s += `<rect x="560" y="110" width="480" height="150" fill="#F2EBD8" stroke="#6B5236" stroke-width="4"/><text x="800" y="210" text-anchor="middle" font-family="${FONT}" font-size="72" font-weight="700" fill="${INK}" letter-spacing="26">曲能有誠</text>`;
  // 훈장(왼쪽, 오른쪽을 봄)
  const tx = 300, ty = 700, ts = 9.4;
  s += person(200, { base: "sit", lean: .05, tilt: .08 + .05 * Math.sin(t / 1300), near: [10.4, -14.4], far: [8, -11] }, WHO.elderIn, tx, ty, ts, false, { beard: { len: 1, col: "#EDE9E1" } }).svg;
  const pd = P(201); s += pd.poly([[tx + 70, ty - 70], [tx + 160, ty - 70], [tx + 170, ty - 84], [tx + 80, ty - 84]], "#8A6844", 1) + pd.bl([[tx + 76, ty - 70], [tx + 76, ty]], 7, "#5B4430", .9, EVEN) + pd.bl([[tx + 160, ty - 70], [tx + 160, ty]], 7, "#5B4430", .9, EVEN);
  // 아이들(왼쪽을 보고 앉아, 몸을 흔들며 읽음)
  const KIDS = [[760, 690, 6.4], [1000, 690, 6.4], [1240, 690, 6.4], [880, 820, 7], [1130, 820, 7], [1380, 830, 7.2]];
  KIDS.forEach(([x, y, ss], i) => {
    const sway = .12 * Math.sin(t / 520 + i * .9);
    s += person(210 + i, { base: "sit", lean: .1 + sway, tilt: .3, near: [9, -11], far: [8, -11.4] }, WHO.child, x, y, ss, true).svg;
    const p = P(220 + i), [bx, by] = [x - 9 * ss, y - 11 * ss];
    s += p.poly([[bx - 6 * ss, by + 1], [bx + 2, by + 1], [bx + 4, by - 3 * ss], [bx - 6 * ss + 2, by - 3 * ss]], "#F4EDDA", 1) + p.line([[bx - 6 * ss, by + 1], [bx + 2, by + 1], [bx + 4, by - 3 * ss], [bx - 6 * ss + 2, by - 3 * ss], [bx - 6 * ss, by + 1]], 1.2, null, .7);
  });
  return { defs: "", body: s, focus: KIDS[5] };
}

/* ───────────── 한 순간 ───────────── */
const R1 = 70000, X1 = 116000;
/** 방 장면(첫 장면 · 마지막 장면 공통) — 낮 */
function roomDay(t, who, s, opt) {
  const r = reader(t, { who, s, beard: opt?.beard });
  return roomScene({ t, sky: skyCols(0), sun: [1260, 230, 0, 1], dark: 0, glow: 0, flame: 0, shaft: 1, shaftLen: 0, fig: r.fig, flipSvg: r.flipSvg });
}
function wrap(defs, body) { return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${FW} ${FH}" preserveAspectRatio="xMidYMid slice" width="100%" height="100%"><defs>${defs}</defs><rect width="${FW}" height="${FH}" fill="${PAPER}"/>${body}</svg>`; }
const scene = (r) => r;
/** 두 그림을 겹쳐 바꿈 */
const xfade = (a, b, u) => ({ defs: a.defs + b.defs, body: (u < .999 ? a.body : "") + (u > .001 ? `<g opacity="${op(u)}">${b.body}</g>` : "") });
/** 카메라: (cx,cy)를 가운데로 z배 */
const cam = (r, z, cx, cy) => ({ defs: r.defs, body: z === 1 ? r.body : `<g transform="translate(${f1(FW / 2)} ${f1(FH / 2)}) scale(${Math.round(z * 1000) / 1000}) translate(${f1(-cx)} ${f1(-cy)})">${r.body}</g>` });
const zoomTo = (r, z, cx, cy) => { if (z <= 1.0005) return r; const k = (z - 1) / z; return cam(r, z, lerp(FW / 2, cx, Math.min(1, k * z / (z - 1 + 1e-9) * (1 - 1 / z) * z)), lerp(FH / 2, cy, 1 - 1 / z)); };

function roomPart(t) {
  // 0~70초: 낮 → 해 기울기 → 어스름 · 촛불 → 티가 남
  const a = seg(t, 22000, 38000), b = seg(t, 38000, 54000), c = seg(t, 54000, 70000);
  const sunU = sm(a) * .62 + sm(b) * .38;
  const sun = [lerp(1270, 960, sunU), lerp(230, 540, sunU), clamp(sunU * 1.4, 0, 1), 1 - sm(seg(t, 44000, 50000))];
  const k = sm(a) * 1.05 + sm(b) * 1.1 + sm(c) * 1.3;
  const dark = sm(seg(t, 36000, 54000)) * .45 + sm(c) * .3;
  const lit = seg(t, 40500, 42000);
  const glow = lit * (.06 + .08 * sm(seg(t, 42000, 54000))) + sm(c) * .5;
  const r = reader(t, { who: WHO.man });
  return roomScene({ t, sky: skyCols(k), sun, stars: sm(seg(t, 52000, 66000)), dark, glow, flame: lit, shaft: 1 - sm(seg(t, 36000, 46000)), shaftLen: sunU * 200, warm: sm(a) * .8 * (1 - sm(b)), fig: r.fig, flipSvg: r.flipSvg });
}
function extPart(t) {
  // 70~116초: 바깥 — 달이 뜨고, 아이가 지나가다 발견 · 다가가 엎드려 읽음
  const mu = sm(seg(t, 70000, 100000));
  const moon = [lerp(1480, 1250, mu), lerp(520, 140, mu), 1];
  const light = .45 + .5 * sm(seg(t, 71000, 90000));
  let kids = "";
  const T0 = 78000;
  if (t > T0) {
    const s = 1.02 * 6.2;
    if (t < 86000) { const u = seg(t, T0, 86000), x = lerp(-80, 720, u); kids = person(61, walkDef((t - T0) / 300, false), WHO.child, x, 830, s, false).svg; }
    else if (t < 92000) { const look = sm(seg(t, 86000, 88000)); kids = person(61, lp(STAND, { ...STAND, tilt: -.25, lean: -.05 }, look), WHO.child, 720, 830, s, false).svg; }
    else if (t < 98000) { const u = seg(t, 92000, 98000), x = lerp(720, 960, sm(u)); kids = person(61, walkDef((t - 92000) / 380, false), WHO.child, x, lerp(830, 800, u), s, false).svg; }
    else if (t < 103000) { kids = person(61, { ...STAND, tilt: -.3 + .05 * Math.sin(t / 400), lean: -.06 }, WHO.child, 960, 800, s, false).svg; }
    else if (t < 106000) { const u = sm(seg(t, 103000, 106000)); kids = G(person(61, lp(STAND, { base: "kneel", near: [12, -10], far: [11, -9] }, u), WHO.child, 960, 800, s, false).svg, 1 - sm(seg(t, 105000, 106000))) + G(prone(62, 1010, 802, s * .95, t / 500, false), sm(seg(t, 105000, 106000))); }
    else kids = prone(62, 1010, 802, s * .95, t / 500, false);
  }
  const glyphs = readingGlyphs(t, 91500, sm(seg(t, 91500, 93000)) * (1 - sm(seg(t, 113000, 116000))));
  return extScene({ t, skyK: 3.1 + .4 * mu, dark: .85, moon, stars: .9, light, kids, glyphs });
}
function lapsePart(t) {
  // 116~150초: 낮과 밤이 빠르게 — 밖(엎드림 → 앉음) → 제 방(자람)
  const u = t - X1;
  if (u < 13000) {
    const th = .75 + u / 4000;   // 한밤에서 시작, 4초에 하루
    const k = dayK(th), night = clamp((k - 1) / 2.2, 0, 1);
    const sunA = ((th % 1) + 1) % 1, sun = sunA < .5 ? [lerp(1500, 100, sunA * 2), 520 - 400 * Math.sin(sunA * 2 * PI), 0, 1] : null;
    const moon = sunA >= .5 ? [lerp(1500, 100, (sunA - .5) * 2), 520 - 380 * Math.sin((sunA - .5) * 2 * PI), 1] : null;
    const s = 1.02 * 6.2 * (1 + u / 13000 * .14);
    const sitting = u > 6500;
    const kid = sitting ? person(63, { base: "sit", lean: .14, tilt: .4, near: [9.6, -11], far: [8.4, -11.6] }, WHO.child, 1000, 800, s, false).svg + P(64).poly([[1000 + 8 * s, 800 - 11 * s], [1000 + 15 * s, 800 - 12.5 * s], [1000 + 16 * s, 800 - 9 * s], [1000 + 9 * s, 800 - 7.6 * s]], PAPER, 1) : prone(62, 1010, 802, s * .95, t / 500, false);
    const r = extScene({ t, skyK: k, dark: night * .85, sun, moon, stars: night, light: night, kids: kid });
    if (u > 10000) { const v = sm(seg(u, 10000, 13000)); return xfade(r, lapseRoom(t, u), v); }
    return r;
  }
  return lapseRoom(t, u);
}
function lapseRoom(t, u) {
  // 제 방: 4초에 하루(끝에 느려져 낮에 멈춤), 아이 → 젊은이 → 처음 사람
  const v = clamp((u - 10000) / 24000, 0, 1);
  const days = 4.5 * v - 1.2 * v * v;     // 끝으로 갈수록 느리게
  const th = .25 + days + (v > .92 ? 0 : 0);
  const end = sm(seg(v, .86, 1));
  const thE = lerp(th, Math.round(th - .25) + .25, end);
  const k = dayK(thE), night = clamp((k - 1) / 2.2, 0, 1);
  const sA = ((thE % 1) + 1) % 1;
  const sun = sA < .5 ? [lerp(1400, 880, sA * 2), 520 - 320 * Math.sin(sA * 2 * PI), clamp(1 - Math.sin(sA * 2 * PI) * 3, 0, 1), 1] : null;
  const moon = sA >= .5 ? [lerp(1400, 880, (sA - .5) * 2), 520 - 300 * Math.sin((sA - .5) * 2 * PI), 1] : null;
  const g = sm(v / .95);
  const s = lerp(1.02 * 6.8, ROOM.s, g);
  const who = g < .45 ? WHO.child : g < .8 ? WHO.youth : WHO.man;
  const r = reader(t, { who, s, cyc: 3400 });
  return roomScene({ t, sky: skyCols(k), sun, moon, stars: night, dark: night * .72, glow: night * .62, flame: night > .05 ? 1 : 0, shaft: 1 - night, shaftLen: 0, fig: r.fig, flipSvg: r.flipSvg });
}
/** 길: 사립문에서 함께 나섬(157~177초) → 아이가 달려 나감(177~181) */
function roadPart(t) {
  const r = roadScene({ t });
  const u = seg(t, 157000, 177000);
  const base = 1.42 * 5.4, cb = 1.02 * 5.4;
  let us = lerp(.02, .5, sm(u) * .4 + u * .6), uc = us + .04;
  let ad = onRoad(71, us, t / 330, WHO.manOut, base, false).svg;
  if (t > 177000) {
    const k = seg(t, 177000, 181000);
    us = .5; uc = .52 + .3 * Math.pow(k, 1.3);
    const wave = sm(seg(t, 178000, 179000));
    const [x, y, bk] = roadPt(us);
    ad = person(71, lp(STAND, { ...STAND, near: [7, -34, -1] }, wave * (1 - sm(seg(t, 180000, 181000)))), WHO.manOut, x, y, base * lerp(1, .42, us), bk).svg;
    ad = G(ad, 1 - sm(seg(t, 179500, 181000)));
  }
  const run = t > 177000;
  const ch = onRoad(72, uc, run ? t / 140 : t / 260, WHO.child, cb, run).svg;
  return { defs: r.defs, body: r.body + ad + ch, child: roadPt(uc) };
}
function journeyPart(t) {
  // 181~205초: 혼자 걸으며 단계별로 자람(아이 → 젊은이 → 봇짐 멘 어른)
  const sc = (t - 181000) * .12;
  const r = journeyScene({ scroll: sc });
  const ph = (t - 181000) / 300, x = 640, y = 790;
  const st = [[WHO.child, 1.02 * 7.2, null], [WHO.youth, 1.22 * 7.2, null], [WHO.manOut, 1.42 * 7.2, bundle(77)]];
  const q1 = sm(seg(t, 190000, 191800)), q2 = sm(seg(t, 197000, 198800));
  let body = "";
  const draw = (i, o) => G(person(75, walkDef(ph, false), st[i][0], x, y, st[i][1], false, { back: st[i][2] }).svg, o);
  if (q1 < 1) body += draw(0, 1 - q1);
  if (q1 > 0 && q2 < 1) body += draw(1, Math.min(q1, 1 - q2));
  if (q2 > 0) body += draw(2, q2);
  // 바뀔 때 먹 안개
  for (const [a, q] of [[190000, q1], [197000, q2]]) { const w = Math.sin(PI * q); if (w > .01) body += `<ellipse cx="${x}" cy="${y - 140}" rx="${f1(170 * w + 40)}" ry="${f1(220 * w + 40)}" fill="#F2ECDC" fill-opacity="${op(w * .55)}"/>`; void a; }
  return { defs: r.defs, body: r.body + body };
}
function examPart(t) {
  const r = examScene(t, {});
  const { x, y, s } = EXAM_ME;
  let body = "";
  if (t < 212000) {
    const u = seg(t, 207000, 212000);
    body += person(81, walkDef(t / 300, false), WHO.manOut, lerp(-80, x, sm(u) * .6 + u * .4), y, s, false, { back: bundle(77) }).svg;
  } else {
    const sitU = sm(seg(t, 212000, 214000));
    const n = seg(t, 214500, 227000);
    const paper = examPaper(n, t);
    const tip = paper.tip;
    const write = { base: "sit", lean: .22, tilt: .42, near: [...unit(tip[0] + 4 * Math.sin(t / 120), tip[1] - 6, x, y, s), 1], far: [9.4, -6.8] };
    // 봇짐은 옆에 내려놓음
    const p = P(82); const bb = p.blob(x - 120, y - 40, 50, 42, .2, .18);
    body += G(p.area(bb, "#CDB98E", 1) + p.bl([...bb, bb[0], bb[1]], 4, null, .85, EVEN), sitU);
    body += paper.svg;
    body += sitU < 1 ? G(person(81, STAND, WHO.manOut, x, y, s, false, { back: bundle(77) }).svg, 1 - sitU) + G(person(81, write, WHO.manOut, x, y, s, false).svg, sitU) : person(81, write, WHO.manOut, x, y, s, false).svg;
    if (n > 0) { const [hx, hy] = [tip[0] + 4 * Math.sin(t / 120), tip[1] - 6]; body += P(83).bl([[hx, hy], [hx + 10, hy - 40]], 4, "#5B4430", .95, EVEN); }
  }
  const z = 1 + .35 * sm(seg(t, 214000, 228000));
  return cam({ defs: r.defs, body: r.body + body }, z, lerp(FW / 2, x + 140, 1 - 1 / z), lerp(FH / 2, y - 140, 1 - 1 / z));
}
function passPart(t) {
  // 228~248초: 급제 — 궁궐 문 앞, 앵삼 · 홍패 · 어사화, 꽃잎, 절
  let defs = plainSky("psky", "#D6DCD4", "#F0E7D2");
  let s = `<rect x="0" y="0" width="${FW}" height="${FH}" fill="url(#psky)"/>` + ridge(191, -40, FW + 40, 380, 140, "#A9B4AE", .45, 5);
  s += palaceGate(192, 800, 640, .9);
  s += `<rect x="0" y="640" width="${FW}" height="${FH - 640}" fill="#D7CDB6"/>`;
  const x = 800, y = 860, ss = 1.42 * 7.4;
  const bow = sm(seg(t, 240000, 243000)) * (1 - sm(seg(t, 245000, 247500)));
  const hold = { ...STAND, near: [9.4, -24], far: [8.6, -23.4] };
  const def = lp(hold, { ...BOW, near: [11, -16], far: [10.4, -16.6] }, bow * .8);
  const fg = person(193, def, { hat: "cap" }, x, y, ss, false, { robe: "#C9C07A" });
  s += fg.svg;
  // 홍패
  const [hx, hy] = fg.hand, hp = sm(seg(t, 229500, 231500));
  if (hp > 0) s += G(`<g transform="translate(${f1(hx + 6)} ${f1(hy - 40)}) rotate(${f1(-8 + bow * 30)})"><rect x="0" y="0" width="64" height="84" fill="#B93A28" stroke="#E2B95A" stroke-width="3"/><text x="32" y="50" text-anchor="middle" font-family="${FONT}" font-size="22" fill="#F2D58A">紅牌</text></g>`, hp);
  // 어사화
  s += eosahwa(fg.head[0], fg.head[1], fg.hr, fg.m, sm(seg(t, 231500, 236000)), t);
  // 꽃잎
  const pe = rng(194); for (let i = 0; i < 36; i++) { const x0 = pe() * FW, sp = 40 + pe() * 50, y0 = ((t - 231000) / 1000 * sp + pe() * FH) % (FH + 40) - 20; if (t < 231000) continue; s += `<ellipse cx="${f1(x0 + 30 * Math.sin(t / 900 + i))}" cy="${f1(y0)}" rx="5" ry="3" transform="rotate(${f1((t / 20 + i * 40) % 360)} ${f1(x0 + 30 * Math.sin(t / 900 + i))} ${f1(y0)})" fill="${["#E8A0AE", "#F2C9D0", "#E3B341"][i % 3]}" fill-opacity=".85"/>`; }
  return { defs, body: s };
}
function courtPart(t) { const r = courtScene(t, { bow: (1 - Math.cos(seg(t, 249000, 257000) * 2 * PI)) / 2 });
  // 맨 앞의 그 사람(홀을 든)
  const x = 800, y = 860, ss = 1.42 * 6.6, bw = (1 - Math.cos(seg(t, 249500, 257500) * 2 * PI)) / 2;
  const fg = person(171, lp({ ...STAND, near: [8.4, -24.4], far: [7.8, -24] }, { ...BOW, near: [10, -18], far: [9.4, -18.6] }, bw * .7), WHO.official, x, y, ss, false, { robe: "#B5523C", beard: { len: .15, col: INK } });
  const [hx, hy] = fg.hand;
  return { defs: r.defs, body: r.body + fg.svg + P(172).bl([[hx, hy + 6], [hx + 4, hy - 46]], 5, "#E9E1CB", 1, EVEN) };
}
function lastPart(t) {
  const school = schoolScene(t, {});
  const [fx, fy, fs] = school.focus;
  const z = 1 + 1.6 * sm(seg(t, 283000, 289000));
  const zs = cam(school, z, lerp(FW / 2, fx - 40, 1 - 1 / z), lerp(FH / 2, fy - 120, 1 - 1 / z));
  void fs;
  if (t < 288000) return zs;
  const room = roomDay(t, WHO.child, 1.02 * 6.8);
  return xfade(zs, room, sm(seg(t, 288000, 291000)));
}

/** t(밀리초) 순간의 그림과 자막 */
export function frameAt(t) {
  t = clamp(t, 0, FILM_TOTAL);
  let r;
  if (t < R1) r = roomPart(t);
  else if (t < R1 + 3000) r = xfade(roomPart(R1 - 1), extPart(t), sm(seg(t, R1, R1 + 3000)));
  else if (t < X1) r = extPart(t);
  else if (t < 150000) r = lapsePart(t);
  else if (t < 157000) {
    // 두루마리가 내려가듯 — 방이 위로, 길이 아래에서
    const k = sm(seg(t, 150500, 156500)), a = lapseRoom(t, 34000), b = roadPart(157000);
    r = { defs: a.defs + b.defs, body: tr(a.body, 0, -FH * k) + tr(`<rect x="0" y="-60" width="${FW}" height="80" fill="#F2ECDC"/>` + b.body, 0, FH * (1 - k)) + `<rect x="0" y="${f1(FH * (1 - k) - 70)}" width="${FW}" height="120" fill="#F2ECDC" fill-opacity=".7"/>` };
  }
  else if (t < 181000) {
    const a = roadPart(t);
    if (t < 179000) r = a;
    else { const k = sm(seg(t, 179000, 183000)), [cx, cy] = a.child, z = 1 + 2.4 * k; const za = cam(a, z, lerp(FW / 2, cx, 1 - 1 / z), lerp(FH / 2, cy - 60, 1 - 1 / z)); r = t < 181000 ? za : za; }
  }
  else if (t < 205000) { const j = journeyPart(t); if (t < 184000) { const a = roadPart(181000 + (t - 181000) * .5), k = 1 + 2.4, [cx, cy] = a.child; r = xfade(cam(a, k, lerp(FW / 2, cx, 1 - 1 / k), lerp(FH / 2, cy - 60, 1 - 1 / k)), j, sm(seg(t, 181000, 184000))); } else r = j; }
  else if (t < 228000) r = t < 207500 ? xfade(journeyPart(t), examPart(t), sm(seg(t, 205000, 207500))) : examPart(t);
  else if (t < 248000) r = t < 230500 ? xfade(examPart(t), passPart(t), sm(seg(t, 228000, 230500))) : passPart(t);
  else if (t < 258000) r = t < 250000 ? xfade(passPart(t), courtPart(t), sm(seg(t, 248000, 250000))) : courtPart(t);
  else if (t < 268000) { const a = ageScene(t, { age: seg(t, 258500, 267000), year: (t - 258000) / 2600 }); r = t < 260000 ? xfade(courtPart(t), a, sm(seg(t, 258000, 260000))) : a; }
  else if (t < 276000) { const a = retireScene(t, { k: seg(t, 268000, 276500) }); r = t < 270000 ? xfade(ageScene(t, { age: 1, year: (t - 258000) / 2600 }), a, sm(seg(t, 268000, 270000))) : a; }
  else if (t < 288000) { const a = lastPart(t); r = t < 278000 ? xfade(retireScene(t, { k: seg(t, 268000, 276500) }), a, sm(seg(t, 276000, 278000))) : a; }
  else r = lastPart(t);
  const sub = SUBS.find((x) => t >= x.at && t < x.to) || null;
  const end = t >= FILM_END.at;
  if (end) r = { defs: r.defs, body: r.body + `<rect x="0" y="0" width="${FW}" height="${FH}" fill="${PAPER}" fill-opacity="${op(.28 * sm(seg(t, FILM_END.at, FILM_END.at + 3000)))}"/>` };
  // 처음 · 끝은 한지에서 피어나고 한지로 스며듦
  const fadeIn = 1 - sm(seg(t, 0, 3500)), fadeOut = sm(seg(t, FILM_TOTAL - 2500, FILM_TOTAL)) * .6;
  const veil = Math.max(fadeIn, fadeOut);
  const body = r.body + (veil > .001 ? `<rect x="0" y="0" width="${FW}" height="${FH}" fill="${PAPER}" fill-opacity="${op(veil)}"/>` : "");
  return { svg: wrap(r.defs, body), sub, title: t < 6000, end };
}
void scene; void zoomTo; void genPose; void SOFT; void GOLD; void plainSky;
