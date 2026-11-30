// node tests/sbstars.test.mjs — 선빵스타즈(src/features/games/sbstars.html) 문제 · 규칙 검산. 실패 시 exit 1.
//   게임의 <script id="core">(문제 만들기 · 분수 · 직선 고르기 — 화면과 무관한 부분)만 떼어 node 에서 돌린다.
//   1) 일차함수 8꼴 × 난이도 3: 보여 준 점 · 절편 · 평행선 · 평행이동 값이 정답 직선과 맞는지(정수 산술),
//      일반형 식은 화면에 보이는 식 그대로 두 점을 넣어 본다. 동치 분수(4/6)는 받고, 틀린 y절편은 거절.
//   2) 경우의 수 14꼴: 주사위 · 동전 · 카드 · 줄 세우기를 전부 세어 정답과 비교(「배수 또는」은 겹침까지 직접 센다).
//   3) 확률 12꼴: 같은 방식으로 전부 세어 기약분수 비교, 0 < p < 1, 「주사위 눈」 이름과 집합(짝수 · 소수 · 약수 …)이 맞는지.
//   4) 일차방정식 5꼴: 보이는 식에 해를 넣으면 성립하고 해 + 1 은 성립하지 않는다(해가 하나), 탄환 3 ~ 12발.
//   5) 이차방정식 4꼴 + 중근: 보이는 식에 두 근이 성립하고 다른 값은 아니다, 두 근의 차(투척 사거리) 1 ~ 9, 순서 바꿔도 정답.
//   6) 입력 읽기(−2/3 · 0.5 · 2/−3 …), 파스칼 뽑기 × 베르누이 시행(×10 · ×100 비율이 p · pq 에 가까운지, 뽑은 직선이 경기장을 지나는지),
//      직선 고르기(조이스틱 방향 · 내 자리 → 탈 직선, 반대 방향, 허용각 · 붙는 거리 밖, 연료 0).
//   7) 수학자 문제(초대형 맵 3지 선다): 다섯 꼴 × 난이도 3 + 수학자 14명 — 보기 셋이 서로 다르고, 정답 번호의 보기가 다시 계산한 값과 같다.
//   8) 맵: 처치전 28 × 20(예전의 2배) · 초대형 44 × 32, 벽이 원점 대칭, 출발점 · 둥지 · 대장 · 수학자 자리 · ①②③ 존이 벽에 걸리지 않는다.
//   9) 6각형 맵(스터디룸 대전): 대각선 9개 → 갈림길 19 · 도로 조각 36, 갈림길 차수, 가장 짧은 길이 대칭, 스터디룸 · 포탑 자리 · 수학자 광장 · 존이
//      걸을 수 있는 곳이고 두 팀에 공평(원점 대칭), 도로 밖 빈터는 못 걷는다.
//  10) 스터디룸 연산 문제: 초1 ~ 중3 아홉 학년 × 난이도 — 정답이 정수이고, 따로 적은 식(e)을 계산하면 정답과 같다. 학년 범위 표시.
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const html = fs.readFileSync(path.join(HERE, "../src/features/games/sbstars.html"), "utf8");
const core = html.match(/<script id="core">([\s\S]*?)<\/script>/)[1];
const ctx = {}; vm.createContext(ctx); vm.runInContext(core, ctx);
const SB = ctx.SB;
let seed = 20261126; SB.setRng(() => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; });

let n = 0, failed = 0;
const notes = new Map();
const ok = (c, name, p) => { n++; if (c) return; failed++; const k = name; notes.set(k, (notes.get(k) || 0) + 1); if (notes.get(k) <= 2) console.log("FAIL -", name, p ? "— " + strip(p.html + " " + (p.extra || "")) : ""); };
const strip = (h) => String(h || "").replace(/<span class="fr"><i>([^<]*)<\/i><i>([^<]*)<\/i><\/span>/g, "($1/$2)").replace(/<sup>2<\/sup>/g, "²").replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim();
function toJS(h) {
  let s = h.replace(/<sup>2<\/sup>/g, "^2").replace(/<span class="fr"><i>([^<]*)<\/i><i>([^<]*)<\/i><\/span>/g, "(($1)/($2))").replace(/<[^>]+>/g, "").replace(/−/g, "-").replace(/×/g, "*");
  return s.replace(/x\^2/g, "(x**2)").replace(/\)\^2/g, ")**2").replace(/(\d|\))\s*(?=[xy(])/g, "$1*");
}
const holds = (h, x, y) => { const [L, R] = toJS(h).split("="); const [l, r] = new Function("x", "y", `return [${L},${R}]`)(x, y); return Math.abs(l - r) < 1e-9; };
const { F, feq, fs: fstr } = SB;
const bad = (s) => /undefined|NaN|null|\[object/.test(s);
const range = (k) => Array.from({ length: k }, (_, i) => i + 1);
const pairs = []; for (const i of range(6)) for (const j of range(6)) pairs.push([i, j]);
const perms = (k) => { let c = 0; const rec = (u, d) => { if (d === k) { c++; return; } for (let i = 0; i < k; i++) if (!u[i]) { u[i] = 1; rec(u, d + 1); u[i] = 0; } }; rec([], 0); return c; };
const seen = new Set();

// 1) 일차함수 → 길
for (let tier = 0; tier < 3; tier++) for (let i = 0; i < 3000; i++) {
  const p = SB.genLin(tier, null), { a, b } = p.ans, d = p.data; seen.add("lin." + p.tpl);
  const on = (q) => q.y * a.d === a.n * q.x + b * a.d;
  ok(a.n !== 0 && !bad(p.html + (p.extra || "") + p.reveal + p.hint), "1 일차함수 — 기울기 0 아님 · 글에 빈값 없음", p);
  ok(p.check({ a: fstr(a), b: String(b) }) && p.check({ a: `${2 * a.n}/${2 * a.d}`, b: String(b) }) && !p.check({ a: fstr(a), b: String(b + 1) }), "1 일차함수 — 정답 · 동치 분수는 받고 틀린 절편은 거절", p);
  if (p.tpl === "two") ok(on(d.A) && on(d.B) && !(d.A.x === d.B.x && d.A.y === d.B.y), "1 두 점이 정답 직선 위", p);
  if (p.tpl === "slope" || p.tpl === "par") ok(on(d.P) && (p.tpl !== "par" || d.c !== b), "1 점 P · 평행선", p);
  if (p.tpl === "icpt") ok(d.X !== 0 && a.n * d.X + b * a.d === 0 && d.Y === b, "1 x절편 · y절편", p);
  if (p.tpl === "gen") ok(holds(d.eq, 0, b) && holds(d.eq, a.d, b + a.n) && !holds(d.eq, 0, b + 1), "1 일반형 — 보이는 식에 두 점이 맞고 다른 점은 아님", p);
  if (p.tpl === "shift") ok(b === d.d && b !== 0, "1 y = ax 평행이동", p);
  if (p.tpl === "shift2") ok(b === d.c + d.d && d.d !== 0, "1 y = ax + c 평행이동", p);
  if (p.tpl === "graph") ok(on(d.p2) && Math.abs(d.p2.x) <= 5 && Math.abs(d.p2.y) <= 5 && Math.abs(b) <= 3, "1 그래프 읽기 — 표시한 두 점이 창 안 · 직선 위", p);
}
// 2) 경우의 수 → 파스칼 뽑기
for (let tier = 0; tier < 3; tier++) for (let i = 0; i < 2500; i++) {
  const p = SB.genCnt(tier), d = p.data; seen.add("cnt." + p.tpl);
  const bf = {
    coins: () => 2 ** d.N, coindie: () => 2 ** d.N * 6, clothes: () => d.a * d.b, roads: () => d.a * d.b, trans: () => d.a + d.b,
    dsum: () => pairs.filter(([x, y]) => x + y === d.S).length, dor: () => pairs.filter(([x, y]) => x + y === d.A || x + y === d.B).length,
    ddiff: () => pairs.filter(([x, y]) => Math.abs(x - y) === d.D).length, line: () => perms(d.N), front: () => perms(d.N - 1),
    pres: () => { let c = 0; for (const x of range(d.N)) for (const y of range(d.N)) if (x !== y) c++; return c; },
    pair: () => { let c = 0; for (let x = 0; x < d.N; x++) for (let y = x + 1; y < d.N; y++) c++; return c; },
    league: () => { let c = 0; for (let x = 0; x < d.N; x++) for (let y = x + 1; y < d.N; y++) c++; return c; },
    cards: () => { let c = 0; for (const t of range(d.N)) for (const u of range(d.N)) if (t !== u) c++; return c; },
    cards0: () => { let c = 0; for (let t = 0; t < d.N; t++) for (let u = 0; u < d.N; u++) if (t && t !== u) c++; return c; },
    mult: () => range(d.N).filter((x) => x % d.k === 0 || x % d.m === 0).length,
  }[p.tpl]();
  ok(bf === p.ans, `2 경우의 수 ${p.tpl} — 직접 센 값과 같다`, p);
  ok(p.check({ n: String(p.ans) }) && !p.check({ n: String(p.ans + 1) }) && !bad(p.html + p.reveal + p.hint), "2 경우의 수 — 정답 받기 · 오답 거절 · 글", p);
}
// 3) 확률 → 베르누이 시행
const PRED = { "짝수의 눈": (x) => x % 2 === 0, "홀수의 눈": (x) => x % 2 === 1, "소수의 눈": (x) => [2, 3, 5].includes(x), "3의 배수의 눈": (x) => x % 3 === 0, "4 이상의 눈": (x) => x >= 4, "5 이상의 눈": (x) => x >= 5, "6의 약수의 눈": (x) => 6 % x === 0, "2 이하의 눈": (x) => x <= 2 };
for (const [nm, set] of SB.DIE) ok(JSON.stringify(range(6).filter(PRED[nm])) === JSON.stringify(set), `3 주사위 눈 「${nm}」 집합`);
for (let tier = 0; tier < 3; tier++) for (let i = 0; i < 2500; i++) {
  const p = SB.genPrb(tier), d = p.data; seen.add("prb." + p.tpl);
  const T = d.w + d.k;
  const [num, den] = {
    die: () => [range(6).filter(PRED[d.nm]).length, 6], bag: () => [d.r, d.r + d.b], card: () => [range(d.N).filter((x) => x % d.k === 0).length, d.N],
    coinall: () => [1, 2 ** d.N], coinone: () => [2 ** d.N - 1, 2 ** d.N], dsum: () => [pairs.filter(([x, y]) => x + y === d.S).length, 36],
    dsame: () => [d.v === "same" ? pairs.filter(([x, y]) => x === y).length : pairs.filter(([x, y]) => (x + y) % 2 === 0).length, 36],
    bag3: () => [d.b + d.y, d.r + d.b + d.y], coindie: () => [range(6).filter(PRED[d.nm]).length, 12], rep: () => [d.w * d.w, T * T],
    norep: () => { let c = 0, all = 0; for (let x = 0; x < T; x++) for (let y = 0; y < T; y++) if (x !== y) { all++; if (x < d.w && y < d.w) c++; } return [c, all]; },
    atleast: () => [d.v === "even" ? pairs.filter(([x, y]) => x % 2 === 0 || y % 2 === 0).length : pairs.filter(([x, y]) => x !== y).length, 36],
  }[p.tpl]();
  ok(feq(F(num, den), p.ans) && SB.fv(p.ans) > 0 && SB.fv(p.ans) < 1, `3 확률 ${p.tpl} — 직접 센 값 · 0 < p < 1`, p);
  ok(p.check({ p: `${3 * p.ans.n}/${3 * p.ans.d}` }) && !p.check({ p: `${p.ans.n}/${p.ans.d + 1}` }) && !bad(p.html + p.reveal + p.hint), "3 확률 — 약분 전 분수도 정답 · 오답 거절 · 글", p);
}
// 4) 일차방정식 → 탄환
for (let tier = 0; tier < 3; tier++) for (let i = 0; i < 2500; i++) {
  const p = SB.genEq1(tier), x = p.ans; seen.add("eq1." + p.tpl);
  ok(holds(p.data.eq, x, 0) && !holds(p.data.eq, x + 1, 0), `4 일차방정식 ${p.tpl} — 보이는 식에 해가 맞고 하나뿐`, p);
  ok(Number.isInteger(x) && x >= 3 && x <= 12 && p.check({ x: String(x) }) && !p.check({ x: String(x + 1) }) && !bad(p.extra + p.reveal), "4 탄환 3 ~ 12발 · 정답 받기 · 글", p);
}
// 5) 이차방정식 → 브라마굽타 투척 · 알콰리즈미 충격파
for (let tier = 0; tier < 3; tier++) for (let i = 0; i < 2500; i++) {
  const p = SB.genEq2(tier), [r1, r2] = p.ans; seen.add("eq2." + p.tpl + (p.dbl ? ".중근" : ""));
  const others = [r1 - 1, r2 + 1, (r1 + r2) / 2 + 0.37].filter((t) => t !== r1 && t !== r2);
  ok(holds(p.data.eq, r1, 0) && holds(p.data.eq, r2, 0) && others.every((t) => !holds(p.data.eq, t, 0)), `5 이차방정식 ${p.tpl} — 보이는 식에 두 근만 맞다`, p);
  ok(p.dbl === (r1 === r2) && (p.dbl || (r2 - r1 >= 1 && r2 - r1 <= 9)), "5 중근 표시 · 투척 사거리(두 근의 차) 1 ~ 9", p);
  ok(p.check({ r1: String(r2), r2: String(r1) }) && (p.dbl || !p.check({ r1: String(r1), r2: String(r1) })) && !bad(p.extra + p.reveal + p.hint), "5 근 순서 상관없이 정답 · 한 근만 두 번은 오답", p);
}
// 6) 입력 · 뽑기 · 직선 고르기
for (const [s, a, b] of [["−2/3", -2, 3], ["-4/6", -2, 3], ["2/-3", -2, 3], ["0.5", 1, 2], ["-.25", -1, 4], ["1.5/3", 1, 2], ["3", 3, 1], ["−0", 0, 1]]) { const f = SB.parseNum(s); ok(f && feq(f, F(a, b)), `6 입력 읽기 「${s}」`); }
for (const s of ["", "-", "/", "2/0", "1/2/3", "a", "--2", "."]) ok(!SB.parseNum(s), `6 잘못된 입력 「${s}」 거절`);
let tot = 0, ten = 0, hund = 0;
for (let i = 0; i < 4000; i++) {
  const dr = SB.rollDraws(F(2), 1, 6, [F(1, 2), F(1, 3)]);
  ok(dr.length === 6 && dr[0].b === 1, "6 파스칼 6 → 6번 뽑기, 첫 번째는 정답 직선");
  for (const x of dr) { tot++; if (x.m === 10) ten++; if (x.m === 100) hund++; ok(Number.isInteger(x.b) && (x.b - 1) % 2 === 0 && (x.k === 0 || SB.lineInArena(2, x.b)), "6 뽑은 직선 — 정수 y절편 · 간격 √5 ≈ 2 · 경기장을 지난다"); }
}
ok(Math.abs(ten / tot - 1 / 3) < 0.02 && Math.abs(hund / tot - 1 / 6) < 0.015, `6 베르누이 — ×10 비율 ${(ten / tot).toFixed(3)}(≈ ½ × ⅔) · ×100 비율 ${(hund / tot).toFixed(3)}(≈ ½ × ⅓)`);
ok(SB.rollDraws(F(1, 2), 0, 0, []).length === 1 && SB.rollDraws(F(1, 2), 0, 99, []).length === 30, "6 부스터 없으면 1번, 많아도 30번까지");
const L1 = { n: 1, d: 1, b: 0, fuel: 5 }, L2 = { n: 1, d: 1, b: 1, fuel: 5 }, L3 = { n: -1, d: 2, b: -3, fuel: 5 };
const pickL = (ls, x, y, ang, tol = 35, reach = 1.25) => SB.selectLine(ls, x, y, Math.cos(ang), Math.sin(ang), tol, reach, null, null);
let r = pickL([L1], 0, 0, Math.PI / 4); ok(r.best && r.best.L === L1 && r.best.dist < 1e-9 && r.best.ux > 0, "6 고르기 — 지금 선 위, 같은 방향");
r = pickL([L1], 0, 0, Math.PI * 1.25); ok(r.best && r.best.ux < 0, "6 고르기 — 같은 직선을 반대 방향으로");
r = pickL([L1], 0, 0, 0); ok(!r.best, "6 고르기 — 45° 어긋나면(허용 35°) 못 탄다");
r = pickL([L2], 0, 0, Math.PI / 4); ok(r.best && Math.abs(r.best.fx + 0.5) < 1e-9 && Math.abs(r.best.fy - 0.5) < 1e-9, "6 고르기 — 수선의 발(−½, ½)로 붙는다");
r = pickL([L2], 0, 0, Math.PI / 4, 35, 0.5); ok(!r.best && r.far === L2, "6 고르기 — 붙는 거리 밖이면 「가까운 직선」으로만 알린다");
r = pickL([L1, L3], 2, -4, Math.atan2(-1, 2)); ok(r.best && r.best.L === L3, "6 고르기 — 방향이 맞는 기울기(−½)를 고른다");
r = pickL([{ ...L1, fuel: 0 }], 0, 0, Math.PI / 4); ok(!r.best, "6 고르기 — 연료 0 인 직선은 안 탄다");

// 7) 수학자 문제 — 3지 선다
const optVal = (q) => q.opts[q.ai].v;
const valEq = (v, x) => typeof v === "string" ? v === String(x) : feq(v, typeof x === "number" ? F(x) : x);
const QCHK = {
  lin: (q) => { const d = q.data; if (d.x2 !== undefined) return valEq(optVal(q), F(d.y2 - d.y1, d.x2 - d.x1)); if (d.x0 !== undefined) return valEq(optVal(q), d.y0 - d.a.n / d.a.d * d.x0) && Number.isInteger(d.b); return d.a * d.r + d.b === 0 && valEq(optVal(q), d.r); },
  cnt: (q) => { const d = q.data, v = { dsum: () => pairs.filter(([x, y]) => x + y === d.S).length, pair: () => d.N * (d.N - 1) / 2, line: () => perms(d.N), coins: () => 2 ** d.N }[d.t]; return valEq(optVal(q), v ? v() : d.a * d.b); },
  prb: (q) => { const d = q.data; if (d.t === "die") return valEq(optVal(q), F(range(6).filter(PRED[d.nm]).length, 6)); if (d.t === "coinall") return valEq(optVal(q), F(1, 2 ** d.N)); return valEq(optVal(q), F(d.r, d.r + d.b)); },
  eq1: (q) => { const d = q.data; return d.a * d.x + d.b === d.c && valEq(optVal(q), d.x); },
  eq2: (q) => { const d = q.data, v = d.t === "big" ? Math.max(d.r1, d.r2) : d.t === "sum" ? d.r1 + d.r2 : d.r1 * d.r2; return d.r1 !== d.r2 && valEq(optVal(q), v); },
};
const TCHK = {
  pythagoras: (q, d) => d.a * d.a + d.b * d.b === d.c * d.c && valEq(optVal(q), d.c), gauss: (q, d) => valEq(optVal(q), d.n * (d.n + 1) / 2),
  euler: (q, d) => d.v - d.e + d.f === 2 && valEq(optVal(q), d.f), archimedes: (q, d) => valEq(optVal(q), d.V * 2 / 3), newton: (q, d) => valEq(optVal(q), d.m * d.a),
  euclid: (q, d) => SB.gcd(d.a, d.b) === d.g && valEq(optVal(q), d.g), turing: (q, d) => parseInt(d.b, 2) === d.v && valEq(optVal(q), d.v),
  ramanujan: (q, d) => d.k ? valEq(optVal(q), d.k ** 3) : 9 ** 3 + 10 ** 3 === 1729 && valEq(optVal(q), 10), hypatia: (q, d) => valEq(optVal(q), d.deg),
  hilbert: (q, d) => /무한히/.test(q.q) ? valEq(optVal(q), 2 * d.n + "호") : valEq(optVal(q), d.n + 1 + "호"), riemann: (q, d) => d.h ? valEq(optVal(q), d.h[0] + d.h[1] + d.h[2]) : valEq(optVal(q), F(1, 2)),
  nash: (q) => valEq(optVal(q), F(1, 3)), fermat: (q) => ["n = 2", "0쌍"].includes(optVal(q)), conway: (q) => ["태어난다", "2 또는 3"].includes(optVal(q)),
};
const q3 = (q, name) => { const ts = q.opts.map((o) => o.t); ok(q.opts.length === 3 && new Set(ts).size === 3 && q.ai >= 0 && q.ai <= 2 && !bad(q.q + ts.join("|") + q.exp), name + " — 보기 셋이 서로 다르고 글에 빈값 없음", { html: q.q + " " + ts.join(" / ") });
  for (let i = 0; i < 3; i++) for (let j = i + 1; j < 3; j++) { const a = q.opts[i].v, b = q.opts[j].v; if (typeof a !== "string" && typeof b !== "string") ok(!feq(a, b), name + " — 보기 값이 서로 다르다(약분해도)", { html: q.q + " " + ts.join(" / ") }); } };
for (const k of SB.QUIZ_KINDS) for (let tier = 0; tier < 3; tier++) for (let i = 0; i < 1500; i++) { const q = SB.genQuiz(k, tier); seen.add("quiz." + k); q3(q, "7 " + k); ok(QCHK[k](q), `7 ${k} — 정답 번호의 보기 = 다시 계산한 값`, { html: q.q + " " + q.opts.map((o) => o.t).join(" / ") }); }
ok(SB.QUIZ_THEMES.length === 14, "7 수학자 14명의 마지막 문제");
for (const th of SB.QUIZ_THEMES) for (let i = 0; i < 800; i++) { const q = SB.genQuiz("lin", 1, th); q3(q, "7 " + th); ok(q.theme === th && TCHK[th](q, q.data), `7 ${th} — 정답 확인`, { html: q.q + " " + q.opts.map((o) => o.t).join(" / ") }); }
// 8) 맵
for (const key of ["std", "mega"]) {
  const M = SB.setMap(key), W8 = SB.WALLS, A = SB.AR;
  ok(key === "std" ? (A.x1 - A.x0) * (A.y1 - A.y0) === 2 * 20 * 14 : (A.x1 - A.x0) === 44 && (A.y1 - A.y0) === 32, `8 ${M.name} 크기 ${A.x1 - A.x0} × ${A.y1 - A.y0}`);
  ok(W8.every((w) => W8.some((v) => v.x0 === -w.x1 && v.y0 === -w.y1 && v.x1 === -w.x0 && v.y1 === -w.y0)), `8 ${M.name} 벽 ${W8.length}개 — 원점 대칭`);
  const free = (x, y, r) => !SB.inWall(x, y, r) && x > A.x0 + r && x < A.x1 - r && y > A.y0 + r && y < A.y1 - r;
  const yb = A.y0 + 1.8, xs = [0, -3.5, 3.5, -7, 7, -3, 3, -4, 4];
  ok(xs.every((x) => free(x, yb, 0.55) && free(-x, -yb, 0.55)), `8 ${M.name} 출발점(양 팀 · 5명까지)이 벽에 걸리지 않는다`);
  if (key === "mega") {
    ok(M.nests.every(([x, y]) => free(x, y, 1)) && free(M.boss[0], M.boss[1], 1.2) && free(M.sage[0], M.sage[1], 1), "8 둥지 넷 · 대장 · 수학자 자리가 비어 있다");
    const z = M.zones; let clear = true; for (let x = z.x0; x <= z.x1; x += 0.25) for (let y = z.y0; y <= z.y1; y += 0.25) if (SB.inWall(x, y, 0.5)) clear = false;
    ok(clear && Math.abs((z.y0 + z.y1) / 2) < 1e-9, "8 ①②③ 존이 벽과 겹치지 않고 양 팀 진영에서 같은 거리(y = 0 중심)");
  }
}
// 9) 6각형 맵
{
  const H = SB.HEX, R = H.R, W = SB.hexWidths(), open = { top: true, bot: true };
  const kinds = {}; for (const n0 of H.nodes) kinds[n0.kind + n0.adj.length] = (kinds[n0.kind + n0.adj.length] || 0) + 1;
  ok(H.nodes.length === 19 && H.segs.length === 36, `9 대각선 9개 → 갈림길 ${H.nodes.length} · 도로 조각 ${H.segs.length}`);
  ok(kinds.v3 === 6 && kinds.c6 === 1 && kinds.i4 === 6 && kinds.m4 === 6, "9 꼭짓점 차수 3 · 가운데 6 · 별 안쪽 꼭짓점 4 · 별 안쪽 변 가운데 4");
  ok(H.segs.every((s0) => s0.len > 1e-6 && Math.abs(Math.hypot(s0.ux, s0.uy) - 1) < 1e-9), "9 도로 조각 길이 > 0, 방향 단위벡터");
  const mirror = (id) => { const n0 = H.nodes[id]; return H.nodeAt(-n0.x, -n0.y); };
  let sym = true; for (let i = 0; i < 19; i++) for (let j = 0; j < 19; j++) if (Math.abs(H.DD[i][j] - H.DD[mirror(i)][mirror(j)]) > 1e-9) sym = false;
  ok(sym, "9 갈림길 사이 가장 짧은 길이 원점 대칭(양 팀 공평)");
  ok(Math.abs(H.DD[3][0] - 2 * R) < 1e-9 && Math.abs(H.DD[3][2] - H.DD[0][5]) < 1e-9 && Math.abs(H.DD[3][1] - H.DD[0][4]) < 1e-9, `9 두 스터디룸 사이 ${2 * R} · 우리 쪽 포탑 자리 ${H.DD[3][2].toFixed(1)} / 상대 쪽 ${H.DD[3][1].toFixed(1)}`);
  for (let i = 0; i < 19; i++) for (let j = 0; j < 19; j++) { let k = i, steps = 0; while (k !== j && steps < 25) { k = H.NX[k][j]; steps++; } if (k !== j) { ok(false, "9 다음 갈림길 표가 목적지로 이어진다"); i = 99; break; } }
  ok(H.rooms.length === 2 && Math.abs(H.rooms[0].x + H.rooms[1].x) < 1e-9 && H.rooms[0].x < 0, "9 스터디룸 둘이 마주 보는 꼭짓점(왼쪽 0팀 · 오른쪽 1팀)");
  ok(H.sites.length === 4 && H.sites.every((st) => SB.hexWalk(st.x, st.y, 0.5, W, null)), "9 포탑 자리 4곳이 걸을 수 있는 곳");
  ok(H.rooms.every((r0) => SB.hexWalk(r0.x, r0.y, 0.5, W, null) && SB.hexWalk(r0.x + Math.sign(-r0.x) * 3.2, r0.y, 0.5, W, null)), "9 스터디룸 · 문 앞이 걸을 수 있는 곳");
  for (const pk of H.pockets) {
    ok(!SB.hexWalk(pk.sage.x, pk.sage.y, 0.5, W, null) && SB.hexWalk(pk.sage.x, pk.sage.y, 0.9, W, open), `9 수학자 광장(${pk.k}) — 닫히면 못 걷고 열리면 걷는다`);
    const z = pk.zones; let inside = true; for (let x = z.x0; x <= z.x1; x += 0.25) for (let y = z.y0; y <= z.y1; y += 0.25) if (!SB.hexWalk(x, y, 0.45, W, open)) inside = false;
    ok(inside && Math.abs((z.x0 + z.x1) / 2) < 1e-9, `9 ①②③ 존(${pk.k})이 열린 광장 안 · 두 스터디룸에서 같은 거리`);
  }
  ok(Math.abs(H.pockets[0].sage.y + H.pockets[1].sage.y) < 1e-9 && Math.abs(H.pockets[0].zones.y0 + H.pockets[1].zones.y1) < 1e-9, "9 위 · 아래 광장이 x축 대칭");
  ok(R === 130 && Math.abs(H.DD[3][0] - 260) < 1e-9, `9 맵이 예전(한 변 26칸)의 5배 — 한 변 ${R}칸, 두 스터디룸 사이 ${H.DD[3][0]}칸`);
  for (const pk of H.pockets) {
    const q = pk.plaza, p = pk.path, n0 = H.nodes[pk.node];
    ok(Math.abs(n0.x - p.x0) < 1e-9 && Math.abs(n0.y - p.y0) < 1e-9 && Math.abs(p.y1 - q.y) < 1e-9, `9 광장 길(${pk.k})이 도로 갈림길에서 광장 가운데까지`);
    let corr = true, shut = true; for (let y = Math.min(p.y0, p.y1); y <= Math.max(p.y0, p.y1); y += 0.25) for (let x = -p.w / 2 + 0.6; x <= p.w / 2 - 0.6; x += 0.25) { if (!SB.hexWalk(x, y, 0.45, W, open)) corr = false; if (Math.abs(y - p.y0) > 3 && SB.hexWalk(x, y, 0.45, W, null)) shut = false; }
    ok(corr && shut, `9 광장 길(${pk.k}, 폭 ${p.w}) — 열리면 끝까지 걷고 닫히면 막힌다`);
    let clear = true; for (let a = 0; a < 6.283; a += 0.05) { const x = q.x + Math.cos(a) * q.r, y = q.y + Math.sin(a) * q.r; for (const s0 of H.segs) if (SB.segDist(x, y, s0) < H.WMAX / 2 + 0.5) clear = false; if (!SB.inHex(x, y, 1)) clear = false; }
    ok(clear, `9 광장(${pk.k}, 반지름 ${q.r})이 대각선이 아닌 빈터에 — 도로를 끝까지 넓혀도 겹치지 않는다`);
  }
  let lot = 0, road = 0; for (let x = -R; x <= R; x += 0.5) for (let y = -H.ap; y <= H.ap; y += 0.5) { if (!SB.inHex(x, y, 0)) continue; if (SB.hexWalk(x, y, 0.45, W, null)) road++; else lot++; }
  ok(lot > road * 0.3 && road > 0, `9 처음에는 도로 밖 빈터가 남아 있다(도로 ${road} · 빈터 ${lot} 칸)`);
  ok(!SB.hexWalk(0, H.ap - 0.1, 0.45, W, null) && !SB.hexWalk(R + 1, 0, 0.45, W, open), "9 6각형 밖 · 닫힌 빈터는 못 걷는다");
  const Wm = W.map(() => 4.8); let lot2 = 0; for (let x = -R; x <= R; x += 0.5) for (let y = -H.ap; y <= H.ap; y += 0.5) if (SB.inHex(x, y, 0) && !SB.hexWalk(x, y, 0.45, Wm, null)) lot2++;
  ok(lot2 > 0 && lot2 < lot, `9 도로를 끝까지 넓혀도 빈터가 조금 남는다(${lot} → ${lot2})`);
}
// 10) 스터디룸 연산 문제
{
  const seen10 = new Set();
  for (let g = 1; g <= 9; g++) for (const h of [0, 0.5, 0.95]) for (let i = 0; i < 1500; i++) {
    const p = SB.genArith(g, h); seen10.add(p.gn);
    const v = Function("return (" + p.e + ")")();
    if (!(Number.isInteger(p.a) && Math.abs(v - p.a) < 1e-9 && typeof p.q === "string" && p.q.length > 2 && p.g >= 1 && p.g <= 9)) { ok(false, `10 ${p.gn} 「${strip(p.q)}」 = ${p.a} (식 ${p.e} = ${v})`); break; }
    ok(true, "10");
  }
  ok(seen10.size === 9, "10 아홉 학년(초1 ~ 중3)이 모두 나온다 — " + [...seen10].join(" "));
  const g35 = new Set(); for (let i = 0; i < 400; i++) g35.add(SB.genArith(3.5).g); ok(g35.size === 2 && g35.has(3) && g35.has(4), "10 학년 범위 3.5 → 초3 · 초4에서만");
  ok(SB.gradeRange(3.2) === "초3–초4" && SB.gradeRange(6.9) === "초6–중1" && SB.gradeRange(9.5) === "중3" && SB.gradeRange(1) === "초1–초2", "10 학년 범위 표시");
  let neg = false; for (let i = 0; i < 300; i++) if (SB.genArith(7, 0.5).a < 0) neg = true; ok(neg, "10 중1부터 음수 정답도 나온다");
  let small = true; for (let i = 0; i < 500; i++) { const p = SB.genArith(1, 0.5); if (p.a < 0 || p.a > 99) small = false; } ok(small, "10 초1 정답은 0 ~ 99(받아올림 있는 한 자리 덧셈 · 몇십몇 + 몇)");
}
SB.setMap("std");
const want = ["lin.two", "lin.slope", "lin.par", "lin.icpt", "lin.gen", "lin.shift", "lin.shift2", "lin.graph", "eq2.sq", "eq2.re", "eq2.fac", "eq2.std.중근"];
ok(want.every((k) => seen.has(k)), "모든 꼴이 한 번 이상 나왔다 — " + [...seen].length + "꼴");

for (const [k, c] of notes) if (c > 2) console.log(`      (${k} — 모두 ${c}번)`);
console.log(`\n${n} checks · ${failed} failed`);
process.exit(failed ? 1 : 0);
