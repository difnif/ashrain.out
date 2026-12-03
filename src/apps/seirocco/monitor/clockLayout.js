// 시록고 · 강의실 모니터 — 시계 모드의 화면 짜임 (순수 함수, 시험: tests/gymonitor.test.mjs)
// 격언 그림을 카드 한 장으로 따로 두지 않고, 큰 시계 둘레 여백에 풀어 놓는다.
//   원(과 원 꾸밈 · 둘레 표시)은 숫자 뒤에 크게 걸치고, 사람 · 동물은 구석에 크게(원 쪽을 보게),
//   먼 풍경 · 땅은 화면 아래로 옅게. 표제(사자성어)는 크게 따로, 뜻은 따로 조금 크게 — 떨어뜨려 놓는다.
// 화면 좌표 1600 × 900(16:9). 숫자 자리 digits = { x, y }(숫자의 한가운데), 글 자리는 화면 비율(left/right/top/bottom).
//
// 정적(dyn = false) — 숫자는 언제나 화면 한가운데에 고정.
//   A 원 오른위 · 사람 왼아래 · 표제 왼위 · 뜻 가운데 아래    C 원 왼위 · 사람 오른아래 · 표제 오른위 · 뜻 가운데 아래
//   B 사람이 양쪽: 원은 숫자 뒤 가운데 · 사람 양옆 아래 · 표제 왼위 · 뜻 오른위
//   W 손그림 여섯 장면: 그림 통째로 왼아래 · 표제 왼위 · 뜻 오른아래
// 동적(dyn = true) — 격언마다 숫자 자리가 바뀌고(다섯 곳), 숫자 · 원 · 사람이 저마다 천천히 떠다닌다.
//   원은 숫자의 바깥 위쪽에, 사람은 숫자 반대쪽 아래 구석에, 표제 · 뜻은 남은 두 구석에.

export const VW = 1600, VH = 900;
export const CENTER = { x: 800, y: 450 };
export const DYN_SPOTS = [{ x: 560, y: 335 }, { x: 1040, y: 335 }, { x: 600, y: 565 }, { x: 1000, y: 565 }, { x: 800, y: 320 }];

const fnv = (s) => { let h = 2166136261; for (const c of String(s)) { h ^= c.codePointAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };

const SIZE_STATIC = "min(44vh, 23vw)", SIZE_DYN = "min(36vh, 19vw)";

/** sides: 그림 속 사람 · 동물 자리(-1 왼 · 0 아래 · 1 오른), bespoke: 손그림 장면, dyn: 동적 */
export function clockLayout(id, sides = [], bespoke = false, dyn = false) {
  const L = sides.includes(-1), Rt = sides.includes(1);
  const from = Rt && !L ? 1 : -1;              // 사람이 원래 서 있던 쪽(한쪽뿐일 때)
  if (dyn) return dynLayout(id, from, bespoke);
  const digits = { ...CENTER, size: SIZE_STATIC };
  if (bespoke) {
    return { kind: "W", digits, whole: { x: 20, y: 470, w: 520, h: 420, anchor: "bl" },
      title: { left: 0.04, top: 0.06, align: "left" }, mean: { right: 0.04, bottom: 0.05, width: 0.3, align: "right" } };
  }
  if (L && Rt) {
    return { kind: "B", digits, ring: { cx: 800, cy: 450, r: 250 },
      clusters: [
        { sides: [-1, 0], box: { x: 20, y: 520, w: 330, h: 370 }, anchor: "bl", mirror: false },
        { sides: [1], box: { x: 1250, y: 520, w: 330, h: 370 }, anchor: "br", mirror: false },
      ],
      title: { left: 0.035, top: 0.05, align: "left" }, mean: { right: 0.035, top: 0.06, width: 0.27, align: "right" } };
  }
  if (fnv(id) % 2 === 0) {
    return { kind: "A", digits, ring: { cx: 1170, cy: 250, r: 235 },
      clusters: [{ sides: [-1, 0, 1], box: { x: 18, y: 500, w: 440, h: 390 }, anchor: "bl", mirror: from === 1 }],
      title: { left: 0.04, top: 0.06, align: "left" }, mean: { left: 0.27, bottom: 0.035, width: 0.46, align: "center" } };
  }
  return { kind: "C", digits, ring: { cx: 430, cy: 250, r: 235 },
    clusters: [{ sides: [-1, 0, 1], box: { x: 1142, y: 500, w: 440, h: 390 }, anchor: "br", mirror: from === -1 }],
    title: { right: 0.04, top: 0.06, align: "right" }, mean: { left: 0.27, bottom: 0.035, width: 0.46, align: "center" } };
}

function dynLayout(id, from, bespoke) {
  const spot = DYN_SPOTS[fnv("dyn|" + id) % DYN_SPOTS.length];
  const digits = { ...spot, size: SIZE_DYN };
  const hx = spot.x < 800 ? -1 : spot.x > 800 ? 1 : 0, up = spot.y < 450;
  const out = hx === 0 ? 1 : hx;                                  // 원은 숫자의 바깥쪽 위로
  const ring = up ? { cx: spot.x + out * 250, cy: spot.y - 120, r: 220 } : { cx: spot.x + out * 230, cy: spot.y - 250, r: 210 };
  ring.cx = Math.max(250, Math.min(1350, ring.cx));
  const figSide = hx === 0 ? -1 : -hx;                              // 사람은 숫자 반대쪽 아래 구석
  const box = figSide < 0 ? { x: 18, y: 480, w: 440, h: 410 } : { x: 1142, y: 480, w: 440, h: 410 };
  const anchor = figSide < 0 ? "bl" : "br";
  const mirror = figSide !== from;                                  // 원래 반대쪽에 서 있던 사람이면 뒤집어 원 쪽을 보게
  // 글: 표제는 원 반대쪽 위, 뜻은 남은 구석
  const tSide = -out;
  const title = tSide < 0 ? { left: 0.04, top: 0.05, align: "left" } : { right: 0.04, top: 0.05, align: "right" };
  // 숫자가 위면 뜻은 사람 반대쪽 아래 구석, 숫자가 아래면 뜻은 표제 밑(원이 없는 쪽 위)
  const mean = up
    ? (figSide < 0 ? { right: 0.04, bottom: 0.06, width: 0.3, align: "right" } : { left: 0.04, bottom: 0.06, width: 0.3, align: "left" })
    : (tSide < 0 ? { left: 0.04, top: 0.25, width: 0.3, align: "left" } : { right: 0.04, top: 0.25, width: 0.3, align: "right" });
  if (bespoke) return { kind: "W", dyn: true, digits, whole: { ...box, y: 470, h: 420, anchor }, title, mean };
  return { kind: "D", dyn: true, digits, ring, clusters: [{ sides: [-1, 0, 1], box, anchor, mirror }], title, mean };
}

/** 상자에 맞추기: bbox(그림 좌표) → transform(화면 좌표). 너무 크게 키우지 않는다(maxScale) */
export function fitTransform(bb, box, anchor, maxScale = 6) {
  if (!bb || !(bb.width > 0) || !(bb.height > 0)) return "";
  const s = Math.min(box.w / bb.width, box.h / bb.height, maxScale);
  const w = bb.width * s, h = bb.height * s;
  const x = anchor === "bl" ? box.x : anchor === "br" ? box.x + box.w - w : box.x + (box.w - w) / 2;
  const y = box.y + box.h - h;
  return `translate(${(x - bb.x * s).toFixed(1)} ${(y - bb.y * s).toFixed(1)}) scale(${s.toFixed(4)})`;
}

/** 원: 그림 좌표의 원(가운데 0,0 · 반지름 R)을 화면의 원(cx, cy, r)에 */
export const ringTransform = (R, ring) => `translate(${ring.cx} ${ring.cy}) scale(${(ring.r / (R + 3)).toFixed(4)})`;

/** 먼 풍경 · 땅: 그림의 가로 320을 화면 가로에, 땅(gy)을 화면 아래(0.965)에 */
export const panoTransform = (R) => { const s = VW / 320, gy = R + 46; return `translate(${VW / 2} ${(VH * 0.965 - gy * s).toFixed(1)}) scale(${s})`; };
