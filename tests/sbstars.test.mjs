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
//   9) 6각형 맵(스터디룸 대전): 대각선 9개 + 변 6개 → 갈림길 19 · 도로 조각 42, 갈림길 차수, 가장 짧은 길이 대칭, 스터디룸 · 포탑 자리 · 수학자 광장 · 존이
//      걸을 수 있는 곳이고 두 팀에 공평(원점 대칭), 도로 밖 빈터는 못 걷는다.
//  10) 스터디룸 연산 문제: 초1 ~ 중3 아홉 학년 × 난이도 — 정답이 정수이고, 따로 적은 식(e)을 계산하면 정답과 같다. 학년 범위 표시.
//  10b) 도서관 활용 문제(문장제): 열두 학년 × 난이도 — 정답이 정수이고 식(e)과 같다, 물음표로 끝나는 문장, 숫자 뒤 조사(3으로 · 2로).
//  12) 빈터 채우기: 광장 넷 · 쉼터 열둘 · 변 위 발사대 열둘 · 격납고 여덟 · 장치 28 · 풍경 — 좌우 대칭, 셔틀 짝, 도로에서 걸어 닿음, 정글 · 통제 구역과 떨어짐, 풍경은 못 걷는 땅.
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
  ok(H.nodes.length === 19 && H.segs.length === 42, `9 대각선 9개 + 변 6개 → 갈림길 ${H.nodes.length} · 도로 조각 ${H.segs.length}`);
  ok(kinds.v5 === 6 && kinds.c6 === 1 && kinds.i4 === 6 && kinds.m4 === 6, "9 꼭짓점 차수 5(대각선 3 + 변 2) · 가운데 6 · 별 안쪽 꼭짓점 4 · 별 안쪽 변 가운데 4");
  const E = H.segs.filter((s0) => s0.edge);
  ok(E.length === 6 && E.every((s0) => Math.abs(s0.len - R) < 1e-9 && H.nodes[s0.a].kind === "v" && H.nodes[s0.b].kind === "v" && Math.abs(((s0.b - s0.a + 6) % 6) - 1) < 1e-9) && E.every((s0) => W[s0.id] === H.W0E), `9 육각형의 변 여섯도 도로 — 이웃 꼭짓점끼리, 길이 ${R}, 처음 폭 ${H.W0E}`);
  let eOk = true; for (const s0 of E) for (let t = 0.1; t <= 0.9; t += 0.02) { const x = s0.x0 + (s0.x1 - s0.x0) * t, y = s0.y0 + (s0.y1 - s0.y0) * t, nx = -s0.uy, ny = s0.ux; const off = (d) => SB.hexWalk(x + nx * d, y + ny * d, 0.45, W, null) && !SB.fillAt(x + nx * d, y + ny * d, 0); if (!SB.hexWalk(x, y, 0.45, W, null) || off(1.7) || off(-1.7)) eOk = false; }
  ok(eOk, "9 변 도로 — 가운데 줄은 끝까지 걷고, 폭(2.6칸) 밖은 안쪽 · 바깥쪽 모두 막힌다(발사대 · 격납고 자리 · 광장 길은 빼고)");
  ok(H.OUT > H.WMAX / 2 && Math.abs(H.ap2 - (H.ap + H.OUT)) < 1e-9 && SB.MAPS.hex.y1 === H.ap2 && SB.MAPS.hex.x1 === H.R2 && SB.hexWalk(0, H.ap + 1, 0.45, W.map(() => H.WMAX), null) && !SB.hexWalk(0, H.ap2 + 0.2, 0.45, W.map(() => H.WMAX), null), `9 변 도로는 반쯤 육각형 밖 — 바깥 테두리 ${H.OUT.toFixed(2)}칸까지 걷고(넓힌 도로 위) 그 밖은 막힌다`);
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
  ok(!SB.hexWalk(0, H.ap - 2, 0.45, W, null) && !SB.hexWalk(0, H.ap + 2, 0.45, W, null) && !SB.hexWalk(R + 4, 0, 0.45, W, open), "9 변 도로 밖 · 6각형 바깥 테두리 밖 · 닫힌 빈터는 못 걷는다");
  // 수학자 통로 — 인부가 뚫은 만큼만 걷고, 다 뚫려야(1) 광장이 열린다
  for (const pk of H.pockets) {
    const p = pk.path, q = pk.plaza, sg = Math.sign(p.y1 - p.y0), o = {}; o[pk.k] = 0.5;
    const yA = p.y0 + sg * pk.dig * 0.5;
    ok(pk.dig === Math.abs(p.y1 - p.y0) - q.r && pk.dig >= 12, `9 통로(${pk.k}) — 갈림길에서 광장 가장자리까지 ${pk.dig}칸을 뚫어야 한다`);
    ok(SB.hexWalk(0, yA - sg * 0.8, 0.45, W, o) && !SB.hexWalk(0, yA + sg * 0.8, 0.45, W, o) && !SB.hexWalk(q.x, q.y, 0.45, W, o), `9 통로(${pk.k}) 반쯤 뚫림 — 뚫린 데까지만 걷고 광장은 아직 닫힘`);
    o[pk.k] = 0.99; const o1 = {}; o1[pk.k] = 1;
    ok(!SB.hexWalk(q.x, q.y, 0.45, W, o) && SB.hexWalk(q.x, q.y, 0.45, W, o1) && SB.hexWalk(0, p.y0 + sg * (pk.dig - 0.5), 0.45, W, o1), `9 통로(${pk.k}) 다 뚫리면(1) 광장까지 열린다`);
    ok(SB.inPocket(pk, q.x, q.y) && SB.inPocket(pk, 0, p.y0 + sg * 4) && !SB.inPocket(pk, 0, p.y0) && SB.pocketAt(0, p.y0 + sg * 6) === pk && !SB.pocketAt(0, 0), `9 통로 · 광장(${pk.k}) 자리 — 갈림길 도로는 빼고 통로 · 광장만(안개로 가린다)`);
  }
  const Wm = W.map(() => 4.8); let lot2 = 0; for (let x = -R; x <= R; x += 0.5) for (let y = -H.ap; y <= H.ap; y += 0.5) if (SB.inHex(x, y, 0) && !SB.hexWalk(x, y, 0.45, Wm, null)) lot2++;
  ok(lot2 > 0 && lot2 < lot, `9 도로를 끝까지 넓혀도 빈터가 조금 남는다(${lot} → ${lot2})`);
}
// 11) 지형지물 — 정글 · 강 · 벽 · 숲 · 장치
{
  const H = SB.HEX, T = SB.TER, W0 = SB.hexWidths(), Wm = W0.map(() => H.WMAX);
  const area = (P) => { let a = 0; for (let i = 0; i < P.length; i++) { const p = P[i], q = P[(i + 1) % P.length]; a += p[0] * q[1] - q[0] * p[1]; } return a / 2; };
  const cen = (P) => { let x = 0, y = 0; for (const p of P) { x += p[0]; y += p[1]; } return [x / P.length, y / P.length]; };
  ok(T.QU.length === 6 && T.QU.every((q) => q.P.length === 4 && area(q.P) > 0 && Math.abs(area(q.P) - area(T.QU[0].P)) < 1e-6), `11 별 속 연 모양 칸 여섯(넓이 ${area(T.QU[0].P).toFixed(0)} — 모두 같음, 반시계)`);
  ok(T.QU.filter((q) => q.kind === "river").map((q) => q.k).join() === "1,4" && T.QU.filter((q) => q.team === 0).map((q) => q.k).join() === "2,3", "11 위 · 아래는 강, 왼쪽 둘은 우리 정글 · 오른쪽 둘은 상대 정글");
  // 좌우 대칭(양 팀 공평) — 모든 벽 · 숲 · 물 · 다리 · 장치에 x = 0 거울짝이 있다
  const sig = (P) => { const c = cen(P); return [+c[0].toFixed(2), +c[1].toFixed(2), +Math.abs(area(P)).toFixed(2)]; };
  const mirOk = (list, get) => list.every((o) => { const s = sig(get(o)); return list.some((p) => { const t = sig(get(p)); return Math.abs(t[0] + s[0]) < .02 && Math.abs(t[1] - s[1]) < .02 && Math.abs(t[2] - s[2]) < .02; }); });
  ok(mirOk(T.W, (w) => w.P) && mirOk(T.FO, (f) => f.P) && mirOk(T.WA, (a) => a.P) && mirOk(T.OV, (o) => o.P), `11 벽 ${T.W.length} · 숲 ${T.FO.length} · 물 ${T.WA.length} · 섬과 다리 ${T.OV.length} 모두 좌우 대칭`);
  const ptMir = (L, f) => L.every((a) => L.some((b) => Math.abs(f(a)[0] + f(b)[0]) < .01 && Math.abs(f(a)[1] - f(b)[1]) < .01));
  ok(ptMir(T.CAMP, (c) => [c.x, c.y]) && ptMir(T.LOT, (l) => [l.x, l.y]) && ptMir(T.GAS, (g) => [g.x, g.y]) && ptMir(T.SC, (s) => [s.x, s.y]) && ptMir(T.HO, (h) => [h.a.x, h.a.y]) && T.CR.every((c) => Math.abs(c.a.x + c.b.x) < .01 && Math.abs(c.a.y - c.b.y) < .01), "11 캠프 · 연꽃 · 독안개 · 망원경 · 뿔 · 기중기도 좌우 대칭");
  // 벽은 도로를 넘보지 않는다(도로를 끝까지 넓혀도)
  let clear = true; for (const w of T.W) for (const p of w.P) for (const s0 of H.segs) if (SB.segDist(p[0], p[1], s0) < H.WMAX / 2 + .15) clear = false;
  ok(clear, "11 산울타리 · 벽은 도로 중심에서 2.6칸 넘게 — 도로를 4.8까지 넓혀도 겹치지 않는다");
  // 걸을 수 있는 곳은 모두 우리 스터디룸에서 닿는다(갇힌 빈터 없음)
  for (const [nm, Wx] of [["처음 폭", W0], ["최대 폭", Wm]]) {
    const st = .5, nx = Math.ceil(2 * H.R2 / st) + 1, ny = Math.ceil(2 * H.ap2 / st) + 1, okc = new Uint8Array(nx * ny), seen = new Uint8Array(nx * ny);
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) okc[j * nx + i] = SB.hexWalk(-H.R2 + i * st, -H.ap2 + j * st, .45, Wx, { top: true, bot: true }) ? 1 : 0;
    const r0 = H.rooms[0], s0 = Math.round((r0.y + H.ap2) / st) * nx + Math.round((r0.x + H.R2) / st), Q = [s0]; seen[s0] = 1;
    while (Q.length) { const id = Q.pop(), i = id % nx, j = (id - i) / nx; for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const a = i + di, b = j + dj; if (a < 0 || b < 0 || a >= nx || b >= ny) continue; const k = b * nx + a; if (okc[k] && !seen[k]) { seen[k] = 1; Q.push(k); } } }
    let tot = 0, reach = 0, jg = 0; for (let k = 0; k < nx * ny; k++) if (okc[k]) { tot++; if (seen[k]) reach++; const i = k % nx, j = (k - i) / nx; if (SB.quadAt(-H.R2 + i * st, -H.ap2 + j * st)) jg++; }
    ok(tot === reach && jg > tot * .2, `11 ${nm}: 걸을 수 있는 칸 ${tot}개가 모두 이어져 있다(정글 · 강 바닥 ${jg})`);
  }
  // 입구 · 캠프 · 장치 자리
  let entOk = true; for (const q of T.QU) for (const e of q.ent) for (let t = 0; t <= 1; t += .02) if (!SB.hexWalk(e.ox + (e.ix - e.ox) * t, e.oy + (e.iy - e.oy) * t, .45, W0, null)) entOk = false;
  ok(entOk && T.QU.every((q) => q.ent.length === (q.kind === "river" ? 4 : 4)), "11 칸마다 산울타리 틈(입구) 넷 — 도로에서 안쪽까지 걸어 들어간다");
  let campOk = true; for (const c of T.CAMP) for (const e of T.QU[c.q].ent) { const d = Math.hypot(e.ix - c.x, e.iy - c.y), tx = c.x + (e.ix - c.x) / d * 2.6, ty = c.y + (e.iy - c.y) / d * 2.6; for (let t = 0; t <= 1; t += .02) if (!SB.hexWalk(e.ix + (tx - e.ix) * t, e.iy + (ty - e.iy) * t, .5, W0, null)) campOk = false; }
  ok(campOk && T.CAMP.length === 4 && T.CAMP.filter((c) => c.kind === "apple").length === 2, "11 사과나무 · 해바라기 넷 — 입구 어디서든 곧장 걸어갈 수 있다");
  const wk = (x, y) => SB.hexWalk(x, y, .45, W0, null);
  ok(T.CR.every((c) => wk(c.a.x, c.a.y) && wk(c.b.x, c.b.y)) && T.HO.every((h) => wk(h.a.x, h.a.y) && wk(h.b.x, h.b.y) && SB.quadAt(h.a.x, h.a.y).kind === "jungle" && SB.quadAt(h.b.x, h.b.y).kind === "river") && T.LOT.every((l) => wk(l.x, l.y) && SB.waterAt(l.x, l.y) && !SB.waterAt(l.x, l.y).deep) && T.GAS.every((g) => wk(g.x, g.y)),
    "11 기중기 발판 · 뿔 입(정글)과 끝(강) · 연꽃(얕은 물) · 독안개 늪이 걸을 수 있는 곳");
  // 쾨니히스베르크 — 다리 일곱, 땅마다 이어진 다리 수 5 · 3 · 3 · 3(모두 홀수 → 한 번씩만 건너는 길 없음)
  const land = (x, y) => { for (const o of T.OV) if (o.kind === "island" && SB.polyIn(x, y, o.P)) return o.name; return SB.waterAt(x, y) && SB.waterAt(x, y).deep ? "물" : x < 0 ? "왼쪽 강둑" : "오른쪽 강둑"; };
  const deg = {}; const brs = T.OV.filter((o) => o.kind === "bridge");
  for (const b of brs) { const [x0, y0, x1, y1] = b.bx, horiz = x1 - x0 > y1 - y0, ends = horiz ? [[x0 - .4, (y0 + y1) / 2], [x1 + .4, (y0 + y1) / 2]] : [[(x0 + x1) / 2, y0 - .4], [(x0 + x1) / 2, y1 + .4]]; for (const [x, y] of ends) { const l = land(x, y); deg[l] = (deg[l] || 0) + 1; } }
  ok(brs.length === 7 && deg["크나이프호프 섬"] === 5 && deg["로메 섬"] === 3 && deg["왼쪽 강둑"] === 3 && deg["오른쪽 강둑"] === 3 && !deg["물"], `11 쾨니히스베르크 다리 7 — 섬 ${deg["크나이프호프 섬"]} · ${deg["로메 섬"]}, 강둑 ${deg["왼쪽 강둑"]} · ${deg["오른쪽 강둑"]}(모두 홀수)`);
  // 다리 없이는 강을 못 건넌다(강 칸 안에서)
  { const q1 = T.QU[1], st = .4; const walkNB = (x, y) => { if (!SB.polyIn(x, y, q1.in26)) return false; if (SB.terWalk(x, y, .2) !== 1) return false; const w = SB.waterAt(x, y); return !(w && w.over && w.over.kind === "bridge"); };
    const start = [-14, 40], Q = [start], seen = new Set([start.join()]); let crossed = false;
    while (Q.length && !crossed) { const [x, y] = Q.pop(); for (const [dx, dy] of [[st, 0], [-st, 0], [0, st], [0, -st]]) { const nx = +(x + dx).toFixed(2), ny = +(y + dy).toFixed(2), k = nx + "," + ny; if (seen.has(k) || !walkNB(nx, ny)) continue; seen.add(k); if (nx > 9) crossed = true; Q.push([nx, ny]); } }
    ok(!crossed && seen.size > 500, `11 다리를 빼면 왼쪽 강둑(${seen.size}칸)에서 오른쪽으로 못 건넌다`); }
  // 시야 — 산울타리 · 벽은 가리고, 입구로는 보인다. 숲 찾기
  { const q = T.QU[2], P = q.P, a = P[3], b = P[0], l = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / l, uy = (b[1] - a[1]) / l, nx = -uy, ny = ux;
    const at = (t, d) => [a[0] + ux * t + nx * d, a[1] + uy * t + ny * d], e = q.ent.find((e0) => Math.abs((e0.ox - a[0]) * uy - (e0.oy - a[1]) * ux) < .5);
    const r1 = at(10, 0), i1 = at(10, 8), r2 = [e.ox, e.oy], i2 = [e.ix, e.iy];
    ok(!SB.terLos(r1[0], r1[1], i1[0], i1[1]) && SB.terLos(r2[0], r2[1], i2[0], i2[1]), "11 산울타리 너머는 안 보이고 입구로는 보인다");
    const wl = T.W.find((w) => w.kind === "cube"), c0 = cen(wl.P); ok(!SB.terLos(c0[0] - 6, c0[1], c0[0] + 6, c0[1]) && !SB.terLos(c0[0] - 6, c0[1], c0[0] + 6, c0[1], true) && SB.shotSolid(c0[0], c0[1]), "11 정육면체 벽은 시야와 탄을 막는다");
    const tr = T.W.find((w) => w.kind === "trunk"), c1 = cen(tr.P); ok(SB.terLos(c1[0] - 3, c1[1], c1[0] + 3, c1[1]) && !SB.shotSolid(c1[0], c1[1]), "11 나무줄기는 시야 · 탄을 막지 않는다");
    const f = T.FO[0], fc = cen(f.P); ok(SB.forestAt(fc[0], fc[1]) === f && !SB.forestAt(fc[0] + 30, fc[1] + 30 > 100 ? 0 : fc[1] + 30), "11 벨만의 숲 찾기"); }
  ok(SB.curAt(0, -20) && SB.curAt(0, -20).vy > 0 && SB.waterAt(0, -42 + 7) && SB.waterAt(0, -42 + 7).slow < 1 && SB.terWalk(0, -42, .2) === 0, "11 릴라바티 연못 — 얕은 물은 느리고 가운데 깊은 곳은 못 들어가며, 베르누이 물살은 가운데(위) 쪽으로 민다");
}
// 12) 빈터 채우기 — 광장 넷 · 쉼터 열둘 · 변 위 발사대 열둘 · 격납고 여덟 · 둘레 풍경
{
  const H = SB.HEX, F = SB.FILL, W0 = SB.hexWidths(), Wm = W0.map(() => H.WMAX), wk = (x, y, W) => SB.hexWalk(x, y, .45, W || W0, null);
  const clear = F.Z.filter((z) => z.k === "clear"), nook = F.Z.filter((z) => z.k === "nook"), pad = F.Z.filter((z) => z.k === "pad");
  ok(clear.length === 4 && nook.length === 12 && pad.length === 20 && F.LN.length === 12 && F.HG.length === 8 && F.SP.length === 28, `12 광장 ${clear.length} · 쉼터 ${nook.length} · 발사대 ${F.LN.length} · 격납고 ${F.HG.length} · 장치 ${F.SP.length}`);
  const cnt = {}; for (const sp of F.SP) cnt[sp.k] = (cnt[sp.k] || 0) + 1;
  ok(cnt.heal === 8 && cnt.ult === 8 && cnt.bike === 4 && cnt.shut === 4 && cnt.buffA === 2 && cnt.buffP === 2, `12 회복 샘 ${cnt.heal} · 필살기 충전소 ${cnt.ult} · 자전거 ${cnt.bike} · 셔틀 정류장 ${cnt.shut} · 방패 ${cnt.buffA} · 지렛대 ${cnt.buffP}`);
  ok(new Set(clear.map((z) => z.name)).size === 4 && clear.every((z) => ["데카르트 광장", "파스칼 광장", "라이프니츠 광장", "페르마 광장"].includes(z.name)), "12 광장 이름 — 데카르트 · 파스칼(우리 쪽) · 라이프니츠 · 페르마(상대 쪽)");
  // 좌우 대칭(양 팀 공평)
  const mz = F.Z.every((z) => F.Z.some((o) => Math.abs(o.cx + z.cx) < .01 && Math.abs(o.cy - z.cy) < .01 && o.k === z.k && o.r === z.r && (o.pk || "") === (z.pk || "") && o.ent.length === z.ent.length));
  const ms = F.SP.every((a) => F.SP.some((b) => Math.abs(a.x + b.x) < .01 && Math.abs(a.y - b.y) < .01 && a.k === b.k));
  const md = (L) => L.every((a) => L.some((b) => Math.abs(a.x + b.x) < .01 && Math.abs(a.y - b.y) < .01));
  ok(mz && ms && md(F.LN) && md(F.HG) && md(F.DEC), "12 광장 · 쉼터 · 장치 · 발사대 · 격납고 · 풍경 모두 좌우 대칭");
  const sh = F.SP.filter((p) => p.k === "shut");
  ok(sh.every((a) => { const b = F.SP[a.pair]; return b && b.k === "shut" && b.pair === a.id && Math.abs(a.x + b.x) < .01 && Math.abs(a.y - b.y) < .01; }), "12 셔틀 노선 — 위(데카르트 ↔ 라이프니츠) · 아래(파스칼 ↔ 페르마), 서로 짝");
  // 변마다 장치 셋 이상(위 · 아래 변은 넷), 자리는 변 안쪽
  const bySeg = {}; for (const o of F.LN.concat(F.HG)) bySeg[o.seg] = (bySeg[o.seg] || 0) + 1;
  const eSeg = H.segs.filter((s0) => s0.edge);
  ok(eSeg.every((s0) => bySeg[s0.id] >= 3) && eSeg.filter((s0) => bySeg[s0.id] === 4).length === 2 && pad.every((z) => SB.inHex(z.cx, z.cy, z.r - .01)), "12 육각형 변 여섯마다 발사대 · 격납고 3개 이상(위 · 아래 변 4개), 모두 변 안쪽");
  // 도로에서 들어가 가운데 · 장치까지 걸어 닿는다(처음 폭)
  let entOk = true, seg0 = true; for (const z of F.Z) for (const e of z.ent) { if (SB.segDist(e.ox, e.oy, H.segs[e.seg]) > 1e-6) seg0 = false; for (let t = 0; t <= 1; t += .02) { if (!wk(e.ox + (e.ix - e.ox) * t, e.oy + (e.iy - e.oy) * t)) entOk = false; if (!wk(e.ix + (z.cx - e.ix) * t, e.iy + (z.cy - e.iy) * t)) entOk = false; } }
  ok(seg0 && entOk, "12 광장 · 쉼터 · 발사대 자리 — 입구는 도로 한가운데, 도로 → 안쪽 → 가운데까지 곧게 걷는다");
  ok(F.SP.every((p) => wk(p.x, p.y) && SB.fillAt(p.x, p.y) && SB.fillAt(p.x, p.y).id === p.z) && F.LN.concat(F.HG).every((o) => wk(o.x, o.y) && SB.fillAt(o.x, o.y).id === o.z && SB.fillAt(o.x, o.y).k === "pad"), "12 장치 자리는 모두 걸을 수 있고, 그 구역을 찾는다");
  // 정글 · 스터디룸 · 포탑 자리 · 수학자 광장과 겹치지 않는다
  let apart = true; for (const z of F.Z) for (const p of z.parts) { const pts = p.c ? Array.from({ length: 24 }, (_, i) => [p.x + Math.cos(i * Math.PI / 12) * p.r, p.y + Math.sin(i * Math.PI / 12) * p.r]) : Array.from({ length: 11 }, (_, i) => [p.x0 + (p.x1 - p.x0) * i / 10, p.y0 + (p.y1 - p.y0) * i / 10]);
    for (const [x, y] of pts) { if (SB.quadAt(x, y)) apart = false; for (const q of H.rooms) if (Math.hypot(x - q.x, y - q.y) < H.ZONE_R) apart = false; for (const q of H.sites) if (Math.hypot(x - q.x, y - q.y) < H.PAD_R + 1) apart = false; for (const pk of H.pockets) if (Math.hypot(x - pk.plaza.x, y - pk.plaza.y) < pk.plaza.r + 2) apart = false; } }
  ok(apart, "12 광장 · 쉼터 · 발사대 자리는 정글 칸 · 스터디룸 통제 구역 · 포탑 자리 · 수학자 광장에서 떨어져 있다");
  // 풍경(나무 · 덤불 · 바위 · 꽃)은 걸을 수 없는 빈 땅에만 — 도로를 끝까지 넓히고 수학자 광장을 열어도
  const decOk = F.DEC.every((d) => SB.inHex(d.x, d.y, 0) && !SB.hexWalk(d.x, d.y, .45, Wm, { top: true, bot: true }) && !SB.quadAt(d.x, d.y));
  ok(F.DEC.length > 200 && decOk, `12 둘레 풍경 ${F.DEC.length}개 — 모두 걸을 수 없는 빈 땅(도로 최대 폭 · 열린 광장과도 떨어짐)`);
  const big = clear[0], tri = big.tri.map((i) => H.nodes[i]), inTri = SB.inTri(big.cx, big.cy, tri.map((n0) => [n0.x, n0.y]));
  ok(inTri && Math.abs(big.ent.find((e) => e.edge).ox - (tri[0].x + tri[1].x) / 2) < .01, "12 광장은 옆 삼각형의 내심 — 변 쪽 길은 변의 한가운데(격납고)로 나간다");
}
// 10) 스터디룸 연산 문제
{
  const seen10 = new Set();
  for (let g = 1; g <= 12; g++) for (const h of [0, 0.5, 0.95]) for (let i = 0; i < 1500; i++) {
    const p = SB.genArith(g, h); seen10.add(p.gn);
    const v = Function("return (" + p.e + ")")();
    if (!(Number.isInteger(p.a) && Math.abs(v - p.a) < 1e-9 && typeof p.q === "string" && p.q.length > 2 && p.g >= 1 && p.g <= 12 && !/ [+−] 0[x ]| 1x|\+ −|  /.test(strip(p.q)))) { ok(false, `10 ${p.gn} 「${strip(p.q)}」 = ${p.a} (식 ${p.e} = ${v})`); break; }
    ok(true, "10");
  }
  ok(seen10.size === 12, "10 열두 학년(초1 ~ 고3)이 모두 나온다 — " + [...seen10].join(" "));
  const g35 = new Set(); for (let i = 0; i < 400; i++) g35.add(SB.genArith(3.5).g); ok(g35.size === 2 && g35.has(3) && g35.has(4), "10 학년 범위 3.5 → 초3 · 초4에서만");
  ok(SB.gradeRange(3.2) === "초3–초4" && SB.gradeRange(6.9) === "초6–중1" && SB.gradeRange(9.5) === "중3–고1" && SB.gradeRange(12.5) === "고3" && SB.gradeRange(1) === "초1–초2" && SB.G_TOP === 12, "10 학년 범위 표시(고3까지)");
  const g11 = new Set(); for (let i = 0; i < 600; i++) g11.add(SB.genArith(11, 0.5).q.replace(/<[^>]+>/g, "").split(/[ 0-9]/)[0]); ok(["log", "첫째항", "1"].some((k) => [...g11].some((q) => q.startsWith(k))), "10 고2 — 로그 · 수열 꼴이 나온다 — " + [...g11].slice(0, 6).join(" / "));
  let neg = false; for (let i = 0; i < 300; i++) if (SB.genArith(7, 0.5).a < 0) neg = true; ok(neg, "10 중1부터 음수 정답도 나온다");
  let small = true; for (let i = 0; i < 500; i++) { const p = SB.genArith(1, 0.5); if (p.a < 0 || p.a > 99) small = false; } ok(small, "10 초1 정답은 0 ~ 99(받아올림 있는 한 자리 덧셈 · 몇십몇 + 몇)");
}
// 10b) 도서관 활용 문제(문장제)
{
  const seenW = new Set(), kinds = new Map();
  for (let g = 1; g <= 12; g++) for (const h of [0, 0.5, 0.95]) for (let i = 0; i < 1500; i++) {
    const p = SB.genWord(g, h); seenW.add(p.gn); const t = strip(p.q); kinds.set(p.gn + t.slice(0, 6), 1);
    const v = Function("return (" + p.e + ")")();
    if (!(p.word && Number.isInteger(p.a) && Math.abs(v - p.a) < 1e-9 && t.length > 20 && /[?]$/.test(t) && !/undefined|NaN|\s\s| 0배| 1배/.test(t) && p.g >= 1 && p.g <= 12)) { ok(false, `10b ${p.gn} 「${t}」 = ${p.a} (식 ${p.e} = ${v})`); break; }
    ok(true, "10b");
  }
  ok(seenW.size === 12, "10b 열두 학년(초1 ~ 고3) 활용 문제가 모두 나온다 — " + [...seenW].join(" "));
  ok(kinds.size >= 40, "10b 학년마다 꼴이 여럿(" + kinds.size + "가지 시작)");
  let ro = true; for (let i = 0; i < 4000; i++) { const t = strip(SB.genWord(6, 0.5).q); const m = t.match(/ : (\d+)(으로|로) /); if (m && ((/[36]$/.test(m[1])) !== (m[2] === "으로"))) { ro = false; break; } } ok(ro, "10b 비 문제 — 숫자 뒤 조사(3 · 6은 「으로」, 1 · 2 · 4 · 5 · 7은 「로」)");
  let neg = false; for (let i = 0; i < 400; i++) if (SB.genWord(7, 0.5).a < 0) neg = true; ok(neg, "10b 중1 기온 문제 — 음수 정답도 나온다");
}
SB.setMap("std");
const want = ["lin.two", "lin.slope", "lin.par", "lin.icpt", "lin.gen", "lin.shift", "lin.shift2", "lin.graph", "eq2.sq", "eq2.re", "eq2.fac", "eq2.std.중근"];
ok(want.every((k) => seen.has(k)), "모든 꼴이 한 번 이상 나왔다 — " + [...seen].length + "꼴");

for (const [k, c] of notes) if (c > 2) console.log(`      (${k} — 모두 ${c}번)`);
console.log(`\n${n} checks · ${failed} failed`);
process.exit(failed ? 1 : 0);
