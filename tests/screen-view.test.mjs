// node tests/screen-view.test.mjs — 개념 화면 「🖥 화면」(lib/screenView.js) 검산. 실패 시 exit 1.
// 설정: 넓게 보기 · 눕히기(0 · 90 · −90) · 글자 크기(1 · 1.2 · 1.45)만 받아들이고 나머지는 처음값으로 · 기기에 저장 · 다시 읽기.
// 스크롤 칸: 눕히지 않았으면 문서(window) 기준, 눕혔으면 돌린 틀 안의 칸 기준으로 글 방향 위치(위 → 아래)를 잰다 —
//   90° 면 글의 위쪽 = 화면 오른쪽, −90° 면 글의 위쪽 = 화면 왼쪽.
// 화면에서의 모습(돌린 틀이 화면을 덮는가 · 넓게 보기 열 수 · 복습 읽기)은 tests/smoke/concept-layout.smoke.mjs --only=screen.
import assert from "node:assert/strict";
import {
  normView, loadView, saveView, nextRot, stepScale, isCustom, ROTS, SCALES,
  setScrollHost, hostScrollTop, hostViewH, hostScrollTo, localEdges,
} from "../src/lib/screenView.js";

let n = 0, failed = 0;
function test(name, fn) {
  n++;
  try { fn(); console.log(`✓ ${name}`); }
  catch (e) { failed++; console.log(`✗ ${name}\n   ${e.message}`); }
}

// 브라우저 대신 — localStorage · window
const store = new Map();
globalThis.localStorage = { getItem: (k) => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) };
let winY = 0;
globalThis.window = { scrollY: 0, innerHeight: 800, scrollTo(o) { winY = typeof o === "object" ? o.top : arguments[1]; this.scrollY = winY; } };

test("처음값 · 받아들이는 값만", () => {
  assert.deepEqual(normView(null), { wide: false, rot: 0, scale: 1 });
  assert.deepEqual(normView({ wide: true, rot: 90, scale: 1.2 }), { wide: true, rot: 90, scale: 1.2 });
  assert.deepEqual(normView({ wide: "yes", rot: 45, scale: 3 }), { wide: false, rot: 0, scale: 1 });
  assert.deepEqual(normView({ rot: -90, scale: 1.45 }), { wide: false, rot: -90, scale: 1.45 });
});

test("저장 · 다시 읽기 · 깨진 값", () => {
  saveView({ wide: true, rot: -90, scale: 1.2, extra: 1 });
  assert.deepEqual(loadView(), { wide: true, rot: -90, scale: 1.2 });
  store.set("ash.screenView", "{깨짐");
  assert.deepEqual(loadView(), { wide: false, rot: 0, scale: 1 });
  store.clear();
  assert.deepEqual(loadView(), { wide: false, rot: 0, scale: 1 });
});

test("눕히기 순환 · 글자 크기 한 칸씩(양 끝에서 멈춤)", () => {
  assert.deepEqual([0, 90, -90].map(nextRot), [90, -90, 0]);
  assert.equal(nextRot(45), 90);
  assert.equal(stepScale(1, 1), 1.2);
  assert.equal(stepScale(1.2, 1), 1.45);
  assert.equal(stepScale(1.45, 1), 1.45);
  assert.equal(stepScale(1, -1), 1);
  assert.equal(stepScale(1.45, -1), 1.2);
  assert.deepEqual(ROTS, [0, 90, -90]);
  assert.deepEqual(SCALES, [1, 1.2, 1.45]);
});

test("바꾼 설정이 있는가(단추 점 · 휴대폰에서도 단추 보이기)", () => {
  assert.equal(isCustom({ wide: false, rot: 0, scale: 1 }), false);
  assert.equal(isCustom({ wide: true, rot: 0, scale: 1 }), true);
  assert.equal(isCustom({ wide: false, rot: 90, scale: 1 }), true);
  assert.equal(isCustom({ wide: false, rot: 0, scale: 1.2 }), true);
});

test("스크롤 칸 — 눕히지 않았으면 문서 기준", () => {
  setScrollHost(null, 0);
  window.scrollY = 300;
  assert.equal(hostScrollTop(), 300);
  assert.equal(hostViewH(), 800);
  const el = { getBoundingClientRect: () => ({ top: 100, bottom: 250, left: 0, right: 50 }) };
  assert.deepEqual(localEdges(el), { top: 400, bottom: 550 });
  hostScrollTo(-20);
  assert.equal(window.scrollY, 0);
  // 칸을 주어도 각도가 0 이면 문서 기준 그대로
  setScrollHost({ scrollTop: 999 }, 0);
  window.scrollY = 10;
  assert.equal(hostScrollTop(), 10);
});

test("스크롤 칸 — 90° · −90° 로 눕혔으면 돌린 틀 안의 칸 기준(글의 위쪽 = 화면 오른쪽 / 왼쪽)", () => {
  // 1920×1080 화면을 덮는 돌린 틀 — 안쪽 칸의 화면상 상자도 같다
  const host = { scrollTop: 500, clientHeight: 1920, getBoundingClientRect: () => ({ left: 0, right: 1920, top: 0, bottom: 1080 }),
    scrollTo(o) { this.scrollTop = Math.max(0, o.top); } };
  // 글 방향으로 높이 150 인 단락: 90° 에서는 화면에서 가로로 놓인다
  setScrollHost(host, 90);
  assert.equal(hostScrollTop(), 500);
  assert.equal(hostViewH(), 1920);
  assert.deepEqual(localEdges({ getBoundingClientRect: () => ({ left: 1600, right: 1750, top: 0, bottom: 1080 }) }), { top: 500 + 170, bottom: 500 + 320 });
  setScrollHost(host, -90);
  assert.deepEqual(localEdges({ getBoundingClientRect: () => ({ left: 170, right: 320, top: 0, bottom: 1080 }) }), { top: 670, bottom: 820 });
  hostScrollTo(1234);
  assert.equal(host.scrollTop, 1234);
  setScrollHost(null, 0);
});

console.log(`\n${n - failed}/${n} 통과`);
if (failed) process.exit(1);
