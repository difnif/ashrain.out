// ashrain.out — 근호가 있는 수(중3 제곱근) 읽기 · 견주기 · 그리기 — 순수 함수(DOM · 네트워크 없음) (2026-12-23)
// 쓰는 곳: 강사도구 judge(tt/logic.js — 근호 답 맞대기) · 숙제 채점(lib/gradereq.js) · 숙제 개념 · 예제 화면(pages/hw/HwHelp.jsx 가 radHtml 로 그림).
//
// 적는 꼴(평문): 2√3 · -√6/3 · 5√6/(2√3) · √(2/3) · √0.03 · (√6+4√3)/2 · 3√2-3 · ±√7
//   · 근호 앞에 붙여 쓴 수는 한 덩어리(6√10÷2√5 = 6√10 ÷ (2√5)) — 교과서와 같음.
// 값은 유리수 계수로 정확히 셈한다(소수로 바꿔 어림하지 않음): Map(근호 안 — 제곱인 약수를 뺀 자연수 → 계수 [분자, 분모]) · 근호 없는 항은 1.

const gcd = (a, b) => { a = a < 0n ? -a : a; b = b < 0n ? -b : b; while (b) [a, b] = [b, a % b]; return a || 1n; };
const fr = (n, d = 1n) => { if (d === 0n) throw new Error("0으로 나눔"); if (d < 0n) { n = -n; d = -d; } const g = gcd(n, d); return [n / g, d / g]; };
const fmul = (a, b) => fr(a[0] * b[0], a[1] * b[1]);
const fadd = (a, b) => fr(a[0] * b[1] + b[0] * a[1], a[1] * b[1]);

/** 자연수 k = s²·m (m 은 제곱인 약수가 없음) → [s, m] */
export function squareOut(k) {
  let s = 1n, m = 1n, n = BigInt(k);
  if (n > 1000000000000n) throw new Error("너무 큰 수");
  for (let p = 2n; p * p <= n; p++) { let e = 0; while (n % p === 0n) { n /= p; e++; } for (let i = 0; i < (e >> 1); i++) s *= p; if (e & 1) m *= p; }
  return [s, m * n];
}
const term = (c, k) => { const m = new Map(); if (c[0] !== 0n && k !== 0n) { const [s, r] = squareOut(k); m.set(String(r), fmul(c, [s, 1n])); } return m; };
const add = (a, b, sg = 1n) => { const o = new Map(a); for (const [k, v] of b) { const c = fadd(o.get(k) || [0n, 1n], [v[0] * sg, v[1]]); if (c[0] === 0n) o.delete(k); else o.set(k, c); } return o; };
const mul = (a, b) => { let o = new Map(); for (const [k1, v1] of a) for (const [k2, v2] of b) o = add(o, term(fmul(v1, v2), BigInt(k1) * BigInt(k2))); return o; };
/** 나누는 수 — 항이 하나이거나 두 개(켤레를 곱함)까지 */
function inv(a) {
  if (!a.size) throw new Error("0으로 나눔");
  if (a.size === 1) { const [[k, v]] = a; return term(fr(v[1], v[0] * BigInt(k)), BigInt(k)); }
  if (a.size > 2) throw new Error("항이 많은 분모");
  const [t1, t2] = [...a].map(([k, v]) => new Map([[k, v]]));
  const conj = add(t1, t2, -1n), nm = mul(a, conj);
  return mul(conj, inv(nm));
}
/** 유리수 q=n/d 의 제곱근 = √(n·d)/d */
const sqrtOf = (m) => {
  if (!m.size) return new Map();
  if (m.size > 1 || !m.has("1")) throw new Error("겹친 근호");
  const [n, d] = m.get("1");
  if (n < 0n) throw new Error("음수의 근호");
  return term([1n, d], n * d);
};

const SUP = { "⁰": "0", "¹": "1", "²": "2", "³": "3", "⁴": "4", "⁵": "5", "⁶": "6", "⁷": "7", "⁸": "8", "⁹": "9" };
/** 글자 고르기 — 빈칸 · 곱셈 · 나눗셈 · 빼기 기호 · 위첨자를 한 꼴로 */
export const radNorm = (s) => String(s ?? "").normalize("NFC").replace(/[−–—]/g, "-").replace(/[·∙*]/g, "×").replace(/[⁰¹²³⁴-⁹]+/g, (m) => "^" + [...m].map((c) => SUP[c]).join(""))
  .replace(/\\?sqrt|루트/g, "√").replace(/[{\[]/g, "(").replace(/[}\]]/g, ")").replace(/\s+/g, "");

/** 평문 → 나무 { t, … } (못 읽으면 null). 나무는 값(valueOf) · 꼴(simplest) 두 가지로 쓴다 */
export function parseRad(src) {
  const s = radNorm(src);
  if (!s || /[^0-9.√()+\-×÷/^]/.test(s)) return null;
  let i = 0;
  const num = () => { const m = /^\d+(?:\.\d+)?/.exec(s.slice(i)); if (!m) return null; i += m[0].length; const [a, b = ""] = m[0].split("."); return { t: "num", v: fr(BigInt(a + b), 10n ** BigInt(b.length)), dec: !!b }; };
  function atom() {
    if (s[i] === "(") { i++; const e = sum(); if (s[i] !== ")") throw new Error("괄호"); i++; return { t: "par", e }; }
    if (s[i] === "√") { i++; const e = s[i] === "(" ? atom() : num(); if (!e) throw new Error("근호 안"); return { t: "rt", e: e.t === "par" ? e.e : e }; }
    const n = num(); if (!n) throw new Error("수");
    return n;
  }
  function pow() { const a = atom(); if (s[i] === "^") { i++; const n = num(); if (!n || n.dec || n.v[0] > 9n) throw new Error("지수"); return { t: "pow", a, n: Number(n.v[0]) }; } return a; }
  function tight() {                                   // 붙여 쓴 곱(2√3 · 2(√3+1))은 한 덩어리
    const xs = [pow()];
    while (i < s.length && (s[i] === "√" || s[i] === "(")) xs.push(pow());
    return xs.length === 1 ? xs[0] : { t: "jux", xs };
  }
  function unary() { let sg = 1; while (s[i] === "-" || s[i] === "+") { if (s[i] === "-") sg = -sg; i++; } const a = tight(); return sg < 0 ? { t: "neg", a } : a; }
  function prod() { let a = unary(); while ("×÷/".includes(s[i] || " ")) { const op = s[i++]; a = { t: op === "×" ? "mul" : "div", a, b: unary() }; } return a; }
  function sum() { let a = prod(); while (s[i] === "+" || s[i] === "-") { const op = s[i++]; a = { t: op === "+" ? "add" : "sub", a, b: prod() }; } return a; }
  try { const e = sum(); return i === s.length ? e : null; } catch { return null; }
}
/** 나무 → 값(Map) — 못 셈하면 null */
export function radValue(e) {
  const V = (x) => {
    switch (x.t) {
      case "num": return term(x.v, 1n);
      case "par": return V(x.e);
      case "rt": return sqrtOf(V(x.e));
      case "neg": return add(new Map(), V(x.a), -1n);
      case "pow": { const b = V(x.a); let o = term([1n, 1n], 1n); for (let k = 0; k < x.n; k++) o = mul(o, b); return o; }
      case "jux": return x.xs.map(V).reduce(mul);
      case "mul": return mul(V(x.a), V(x.b));
      case "div": return mul(V(x.a), inv(V(x.b)));
      case "add": return add(V(x.a), V(x.b));
      case "sub": return add(V(x.a), V(x.b), -1n);
      default: throw new Error(x.t);
    }
  };
  try { return e ? V(e) : null; } catch { return null; }
}
const same = (a, b) => a.size === b.size && [...a].every(([k, v]) => { const w = b.get(k); return w && w[0] === v[0] && w[1] === v[1]; });

/**
 * 끝까지 간단히 한 꼴인가 — 분모에 근호 없음(유리화) · 근호 안에 제곱인 약수 · 분수 · 소수 없음 · 분수는 약분 · 같은 근호끼리 모음.
 * 통분해 한 분수로 쓴 것((√6+4√3)/2) · 계수를 분수로 앞에 쓴 것((1/2)√3 · 1/2√3)도 간단한 꼴로 본다.
 */
export function isSimplest(e) {
  // 한 항 → { c: 계수, k: 근호 안, ok }
  const int = (x) => (x.t === "num" && !x.dec && x.v[1] === 1n ? x.v[0] : null);
  const unpar = (x) => (x.t === "par" ? unpar(x.e) : x);
  function mono(x) {
    x = unpar(x);
    if (x.t === "neg") return mono(x.a);
    if (x.t === "num") return { p: x.v[0], q: x.v[1], k: 1n };
    if (x.t === "rt") { const n = int(unpar(x.e)); if (n == null || n < 2n || squareOut(n)[0] !== 1n) return null; return { p: 1n, q: 1n, k: n }; }
    if (x.t === "jux") {
      if (x.xs.length !== 2) return null;
      const c = mono(x.xs[0]), r = mono(x.xs[1]);
      return c && r && c.k === 1n && r.k !== 1n && r.p === 1n && r.q === 1n && !(c.p === 1n && c.q === 1n) && gcd(c.p, c.q) === 1n ? { p: c.p, q: c.q, k: r.k } : null;
    }
    if (x.t === "div") {
      const d = int(unpar(x.b)), a = mono(x.a);
      if (d == null) {                                  // 1/2√3 — 분수 계수를 근호 앞에 쓴 것(분모가 「2√3」으로 읽힘)은 여기서 가리지 않는다
        return null;
      }
      return a && a.q === 1n && d > 1n && gcd(a.p, d) === 1n ? { p: a.p, q: d, k: a.k } : null;
    }
    return null;
  }
  const terms = (x) => { x = unpar(x); return x.t === "add" || x.t === "sub" ? [...terms(x.a), ...terms(x.b)] : [x]; };
  function poly(x) {
    const ms = terms(x).map(mono);
    if (ms.some((m) => !m)) return false;
    return new Set(ms.map((m) => String(m.k))).size === ms.length;
  }
  if (!e) return false;
  let x = unpar(e);
  if (x.t === "neg" && unpar(x.a).t !== "num") x = unpar(x.a);
  if (x.t === "div" && terms(x.a).length > 1) {          // (√6 + 4√3)/2
    const d = int(unpar(x.b)), ts = terms(x.a).map(mono);
    if (d == null || d < 2n || ts.some((m) => !m || m.q !== 1n)) return false;
    return new Set(ts.map((m) => String(m.k))).size === ts.length && ts.reduce((g, m) => gcd(g, m.p), d) === 1n;
  }
  return poly(x);
}

/**
 * 근호 답 맞대기 — radSame(정답, 적은 답)
 * → "same"(값도 같고 간단한 꼴) · "form"(값은 같은데 덜 간단히 함) · "diff"(값이 다름) · null(근호 식이 아니거나 못 읽음)
 * 「1/2√3」은 (1/2)√3 과 1/(2√3) 두 가지로 읽힌다 — 정답과 같은 쪽이 있으면 그쪽으로 본다.
 */
export function radSame(key, given) {
  if (!/√/.test(radNorm(key) + radNorm(given))) return null;
  const kv = radValue(parseRad(key)); if (!kv) return null;
  if (radNorm(key) === radNorm(given)) return "same";
  const g = parseRad(given), gv = radValue(g); if (!gv) return null;
  const front = /^(-?)(\d+)\/(\d+)√(\d+)$/.exec(radNorm(given));      // 분수 계수를 앞에 쓴 꼴
  if (front) {
    const alt = `${front[1]}(${front[2]}/${front[3]})√${front[4]}`, a = parseRad(alt), av = radValue(a);
    if (av && same(kv, av)) return gcd(BigInt(front[2]), BigInt(front[3])) === 1n && squareOut(front[4])[0] === 1n ? "same" : "form";
  }
  if (!same(kv, gv)) return "diff";
  return isSimplest(g) ? "same" : "form";
}

// ── 화면에 그리기 — 근호는 덮는 줄까지, 분수는 위아래로 ─────────────────────────────
export const RAD_CSS = `
.rx-r{display:inline-block;position:relative;padding:.1em .08em 0 .62em;margin:0 .03em;vertical-align:baseline;white-space:nowrap}
.rx-r>svg{position:absolute;left:0;top:0;width:.62em;height:100%;overflow:visible}
.rx-r::after{content:"";position:absolute;left:.6em;right:0;top:0;border-top:.075em solid currentColor}
.rx-f{display:inline-flex;flex-direction:column;align-items:center;vertical-align:middle;line-height:1.15;margin:0 .14em;font-size:.92em;text-align:center}
.rx-f>span:first-child{padding:0 .28em .12em;border-bottom:.08em solid currentColor}
.rx-f>span:last-child{padding:.16em .28em 0}
.rx-m{white-space:nowrap}
`;
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const RT = (h) => `<span class="rx-r"><svg viewBox="0 0 10 20" preserveAspectRatio="none" aria-hidden="true"><path d="M.5 12.6 2.9 11 5.7 19.4 9.7.4" fill="none" stroke="currentColor" stroke-width="1.15" vector-effect="non-scaling-stroke"/></svg>${h}</span>`;
const FR = (a, b) => `<span class="rx-f"><span>${a}</span><span>${b}</span></span>`;
/** 여는 괄호 자리 i 의 짝 */
function mate(s, i) { let d = 0; for (let k = i; k < s.length; k++) { if (s[k] === "(") d++; else if (s[k] === ")" && --d === 0) return k; } return -1; }
/** i 에서 시작하는 한 덩어리(수 · 2√3 · √(2/3) · (…) · 거듭제곱까지)의 끝 — 없으면 i */
function chunk(s, i) {
  let k = i;
  const one = () => {
    if (s[k] === "(") { const e = mate(s, k); if (e < 0) return false; k = e + 1; return true; }
    const m = /^\d+(?:\.\d+)?/.exec(s.slice(k));
    if (m) { k += m[0].length; return true; }
    if (s[k] === "√") { const m2 = /^√(\d+(?:\.\d+)?)/.exec(s.slice(k)); if (m2) { k += m2[0].length; return true; } if (s[k + 1] === "(") { const e = mate(s, k + 1); if (e < 0) return false; k = e + 1; return true; } }
    return false;
  };
  if (!one()) return i;
  while (k < s.length && (s[k] === "√" || (s[k] === "^" && /\d/.test(s[k + 1] || "")))) { if (s[k] === "^") { k++; const m = /^\d+/.exec(s.slice(k)); k += m[0].length; } else if (!one()) break; }
  return k;
}
/** 글 한 줄(√ · 분수 a/b · ^지수가 든 평문) → HTML. 「분자/분모」는 빈칸 없이 붙여 쓴 것만 세운다. 한글 글은 그대로 */
export function radHtml(text) {
  const s = String(text ?? "");
  const draw = (t) => {
    let out = "", i = 0;
    while (i < t.length) {
      const e = chunk(t, i);
      if (e > i && t[e] === "/") {
        const e2 = chunk(t, e + 1);
        if (e2 > e + 1) {
          const strip = (x) => (x[0] === "(" && mate(x, 0) === x.length - 1 ? x.slice(1, -1) : x);
          out += FR(draw(strip(t.slice(i, e))), draw(strip(t.slice(e + 1, e2)))); i = e2; continue;
        }
      }
      if (t[i] === "√") {
        const m = /^√(\d+(?:\.\d+)?)/.exec(t.slice(i));
        if (m) { out += RT(m[1]); i += m[0].length; continue; }
        if (t[i + 1] === "(") { const c = mate(t, i + 1); if (c > 0) { out += RT(draw(t.slice(i + 2, c))); i = c + 1; continue; } }
      }
      if (t[i] === "^") { const m = /^\^(\d+|\([^()]*\))/.exec(t.slice(i)); if (m) { out += `<sup>${esc(m[1].replace(/[()]/g, ""))}</sup>`; i += m[0].length; continue; } }
      const m = /^\d+(?:\.\d+)?/.exec(t.slice(i));
      const step = m ? m[0] : t[i];
      out += esc(step === "-" && (/[\d√(]/.test(t[i + 1] || "") || (t[i - 1] === " " && t[i + 1] === " ")) ? "−" : step); i += step.length;
    }
    return out;
  };
  return draw(s);
}
