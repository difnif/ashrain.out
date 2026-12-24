// 종이 스캔(lib/docscan.js) 순수 부분 시험.  node tests/docscan.test.mjs
// 어두운 책상 위 기울어진 흰 종이(글씨 줄 · 그림자) → 네 모서리를 찾는다 · 화면을 다 채운 스캔본 · 종이 없음은 null · 사영 변환이 네 점을 옮긴다
import assert from "node:assert/strict";
import { findPaper, homography, applyH, outSize, otsu, A4, dropRed, cleanMarks, fingerMask, isSkin, tooDark } from "../src/lib/docscan.js";

let n = 0, failed = 0;
function test(name, fn) { n++; try { fn(); console.log(`✓ ${name}`); } catch (e) { failed++; console.log(`✗ ${name}\n   ${e.message}`); } }

const inside = (q, x, y) => { let s = 0; for (let i = 0; i < 4; i++) { const a = q[i], b = q[(i + 1) % 4]; const z = (b.x - a.x) * (y - a.y) - (b.y - a.y) * (x - a.x); if (z === 0) continue; if (!s) s = Math.sign(z); else if (Math.sign(z) !== s) return false; } return true; };
/** 가짜 사진: 바탕 bg, 종이 quad 안은 밝게(그림자 기울기 · 글씨 줄) */
function scene(w, h, quad, { bg = 70, paper = 225, noise = 9, seed = 7 } = {}) {
  let s = seed; const rnd = () => ((s = (s * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
  const g = new Uint8ClampedArray(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    let v = bg + (rnd() - 0.5) * noise;
    if (inside(quad, x, y)) {
      v = paper - 50 * (x / w) * (y / h);                       // 한쪽 그림자
      if (y % 14 < 2 && (x * 7 + y) % 40 < 30) v = 60;          // 글씨 줄
      v += (rnd() - 0.5) * noise;
    }
    g[y * w + x] = v;
  }
  return g;
}
const near = (a, b, tol) => Math.hypot(a.x - b.x, a.y - b.y) <= tol;

test("기울어진 종이 — 네 모서리(왼위 · 오위 · 오아래 · 왼아래)를 4% 안으로", () => {
  const w = 300, h = 420;
  const Q = [{ x: 62, y: 48 }, { x: 250, y: 70 }, { x: 232, y: 362 }, { x: 40, y: 340 }];
  const q = findPaper(scene(w, h, Q), w, h);
  assert.ok(q, "못 찾음");
  for (let i = 0; i < 4; i++) assert.ok(near(q[i], Q[i], 0.04 * h), `${i}: ${JSON.stringify(q[i])} vs ${JSON.stringify(Q[i])}`);
});

test("원근(사다리꼴)도", () => {
  const w = 320, h = 420;
  const Q = [{ x: 90, y: 60 }, { x: 230, y: 60 }, { x: 290, y: 380 }, { x: 30, y: 380 }];
  const q = findPaper(scene(w, h, Q), w, h);
  assert.ok(q);
  for (let i = 0; i < 4; i++) assert.ok(near(q[i], Q[i], 0.04 * h), `${i}`);
});

test("화면을 다 채운 스캔본 · 종이 없음 · 작은 쪽지는 null(그대로 씀)", () => {
  const w = 300, h = 420;
  assert.equal(findPaper(scene(w, h, [{ x: 0, y: 0 }, { x: w, y: 0 }, { x: w, y: h }, { x: 0, y: h }]), w, h), null);
  assert.equal(findPaper(scene(w, h, [{ x: -5, y: -5 }, { x: -4, y: -5 }, { x: -4, y: -4 }, { x: -5, y: -4 }]), w, h), null);
  assert.equal(findPaper(scene(w, h, [{ x: 120, y: 180 }, { x: 170, y: 180 }, { x: 170, y: 240 }, { x: 120, y: 240 }]), w, h), null);
});

test("사영 변환 — 네 점을 그대로 옮김 · A4 에 가까우면 A4 비율", () => {
  const from = [{ x: 0, y: 0 }, { x: 100, y: 0 }, { x: 100, y: 141 }, { x: 0, y: 141 }];
  const to = [{ x: 12, y: 30 }, { x: 210, y: 18 }, { x: 240, y: 300 }, { x: 5, y: 280 }];
  const H = homography(from, to);
  for (let i = 0; i < 4; i++) assert.ok(near(applyH(H, from[i].x, from[i].y), to[i], 1e-6));
  const s = outSize([{ x: 0, y: 0 }, { x: 100, y: 0 }, { x: 100, y: 150 }, { x: 0, y: 150 }], 2000);
  assert.equal(s.h, 2000); assert.equal(s.w, Math.round(2000 / A4));
  assert.ok(otsu(new Uint8ClampedArray([10, 10, 10, 200, 200, 200])) >= 10);
});

const px = (w, h, f) => { const d = new Uint8ClampedArray(w * h * 4); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const [r, g, b] = f(x, y); const j = (y * w + x) * 4; d[j] = r; d[j + 1] = g; d[j + 2] = b; d[j + 3] = 255; } return d; };
const at = (d, w, x, y) => { const j = (y * w + x) * 4; return [d[j], d[j + 1], d[j + 2]]; };

test("빨간 색연필 지우기 — 빨강만 하양으로 · 겹친 검정 글씨 · 파랑 · 연필은 그대로", () => {
  const w = 40, h = 10;
  // x<10 빨간 색연필, 10~19 빨강 위 검정(섞임), 20~29 검정, 30~34 파랑, 35~ 회색 연필
  const d = px(w, h, (x) => (x < 10 ? [235, 110, 110] : x < 20 ? [70, 20, 20] : x < 30 ? [30, 30, 30] : x < 35 ? [40, 60, 200] : [120, 120, 120]));
  dropRed(d, w, h);
  assert.deepEqual(at(d, w, 3, 5), [255, 255, 255], "빨간 색연필 → 하양");
  assert.ok(Math.max(...at(d, w, 15, 5)) <= 80, `겹친 검정은 어둡게 남음 ${at(d, w, 15, 5)}`);
  assert.deepEqual(at(d, w, 25, 5), [30, 30, 30], "검정 그대로");
  assert.deepEqual(at(d, w, 32, 5), [40, 60, 200], "파랑 그대로");
  assert.deepEqual(at(d, w, 37, 5), [120, 120, 120], "연필 그대로");
});

test("손가락 · 스테이플러 · 펀치 구멍 — 가장자리 것만 지우고 안쪽 글씨 · 문항 번호는 남김", () => {
  const w = 300, h = 420;
  const skin = [215, 160, 135];
  const d = px(w, h, (x, y) => {
    if (x < 30 && y > 200 && y < 250) return skin;                                          // 왼쪽 가장자리를 누른 손가락
    if (x > 8 && x < 22 && y > 6 && y < 10) return [40, 40, 40];                             // 왼위 모서리 스테이플러 심
    if (Math.hypot(x - 280, y - 120) < 6) return [20, 20, 20];                               // 오른쪽 펀치 구멍
    if (y % 20 < 2 && x > 40 && x < 260 && y > 60 && y < 380) return [30, 30, 30];           // 안쪽 글씨 줄
    if (x > 32 && x < 38 && y > 40 && y < 52) return [30, 30, 30];                           // 문항 번호(여백 안쪽)
    return [255, 255, 255];
  });
  assert.ok(isSkin(...skin));
  const fm = fingerMask(d, w, h);
  assert.ok(fm && fm[220 * w + 10] && !fm[220 * w + 150], "손가락 자리만");
  cleanMarks(d, w, h);
  assert.deepEqual(at(d, w, 15, 8), [255, 255, 255], "스테이플러 지움");
  assert.deepEqual(at(d, w, 280, 120), [255, 255, 255], "펀치 구멍 지움");
  assert.deepEqual(at(d, w, 150, 100), [30, 30, 30], "안쪽 글씨 남음");
  assert.deepEqual(at(d, w, 35, 45), [30, 30, 30], "문항 번호 남음");
});

test("어두운 사진 알림 — 종이의 흰 바탕마저 어두울 때만(작은 종이 · 어두운 책상 · 그림자는 괜찮음)", () => {
  const w = 240, h = 320, q = [{ x: 40, y: 50 }, { x: 200, y: 44 }, { x: 206, y: 270 }, { x: 36, y: 276 }];
  assert.equal(tooDark(scene(w, h, q)), false, "보통 밝기(종이 225)");
  assert.equal(tooDark(scene(w, h, q, { bg: 20, paper: 150 })), false, "조금 어두워도 종이가 보이면 알리지 않음");
  assert.equal(tooDark(scene(w, h, q, { bg: 18, paper: 95 })), true, "불을 끈 듯 어두움(종이 95)");
  assert.equal(tooDark(scene(w, h, [{ x: 90, y: 120 }, { x: 150, y: 120 }, { x: 150, y: 200 }, { x: 90, y: 200 }], { bg: 30 })), false, "종이가 작게 찍혀도(화면의 6%) 밝으면 괜찮음");
  assert.equal(tooDark(new Uint8ClampedArray(100)), true, "새까만 사진"); assert.equal(tooDark(null), false); assert.equal(tooDark(new Uint8ClampedArray(0)), false);
});

console.log(`\n${n - failed}/${n} 통과`);
process.exit(failed ? 1 : 0);
