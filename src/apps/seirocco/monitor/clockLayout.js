// 시록고 · 강의실 모니터 — 시계 모드(모드 4)의 화면 짜임 (순수 함수, 시험: tests/gymonitor.test.mjs)
// 격언 그림을 카드 한 장으로 따로 두지 않고, 큰 시계 둘레 여백에 풀어 놓는다.
//   원(과 원 꾸밈 · 원 둘레 표시)은 숫자 뒤에 크게 걸치고, 사람 · 동물은 숫자 옆이나 아래 구석에 크게,
//   먼 풍경(산 · 구름 · 나무 · 집)과 땅은 화면 아래로 옅게 펼친다. 표제 · 음 · 뜻은 남은 여백에 — 화면의 무게 중심을 거스르지 않게.
// 화면 좌표는 1600 × 900(16:9). 상자는 { x, y, w, h }(화면 좌표), anchor: 'bl' 왼아래 · 'br' 오른아래 · 'bc' 가운데 아래.
//   짜임 4가지:
//   A  원 오른위(숫자 뒤) · 사람 왼아래 크게 · 글 오른아래
//   C  원 아주 크게 왼위에 걸침 · 사람 오른아래 크게(원 쪽을 보게 뒤집음) · 글 왼아래
//   B  사람이 양쪽에 있을 때: 원 가운데 위(해가 떠오르듯 숫자 뒤) · 왼쪽 사람은 왼쪽, 오른쪽 사람은 오른쪽 · 글 가운데 아래
//   W  손그림 여섯 장면: 그림 전체를 왼아래 크게 · 글 오른아래

export const VW = 1600, VH = 900;

const fnv = (s) => { let h = 2166136261; for (const c of String(s)) { h ^= c.codePointAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };

/** sides: 그림 속 사람 · 동물의 자리 목록(-1 왼 · 0 아래 · 1 오른), bespoke: 손그림 장면 */
export function clockLayout(id, sides = [], bespoke = false) {
  const L = sides.includes(-1), Rt = sides.includes(1);
  if (bespoke) {
    return { kind: "W", digits: { cy: 0.4, size: "min(48vh, 25vw)" },
      whole: { x: 30, y: 300, w: 620, h: 590, anchor: "bl" },
      text: { right: 0.04, bottom: 0.06, width: 0.3, align: "right" } };
  }
  if (L && Rt) {
    return { kind: "B", digits: { cy: 0.4, size: "min(44vh, 23vw)" },
      ring: { cx: 800, cy: 305, r: 232 },
      clusters: [
        { sides: [-1, 0], box: { x: 20, y: 380, w: 330, h: 510 }, anchor: "bl", mirror: false },
        { sides: [1], box: { x: 1250, y: 380, w: 330, h: 510 }, anchor: "br", mirror: false },
      ],
      text: { left: 0.28, bottom: 0.04, width: 0.44, align: "center" } };
  }
  // 한쪽에만(대부분 왼쪽) — 번호로 A · C를 번갈아
  const from = Rt ? 1 : -1;                     // 사람이 원래 서 있던 쪽
  const pickC = fnv(id) % 2 === 1;
  if (!pickC) {
    // A: 사람 왼아래(오른쪽에 있던 사람이면 뒤집어 원 쪽을 보게)
    return { kind: "A", digits: { cy: 0.4, size: "min(50vh, 26vw)" },
      ring: { cx: 1090, cy: 265, r: 290 },
      clusters: [{ sides: [-1, 0, 1], box: { x: 18, y: 430, w: 470, h: 460 }, anchor: "bl", mirror: from === 1 }],
      text: { right: 0.035, bottom: 0.05, width: 0.3, align: "right" } };
  }
  // C: 원 아주 크게 왼위, 사람 오른아래(왼쪽에 있던 사람이면 뒤집어 원 쪽을 보게)
  return { kind: "C", digits: { cy: 0.42, size: "min(50vh, 26vw)" },
    ring: { cx: 290, cy: 270, r: 300 },
    clusters: [{ sides: [-1, 0, 1], box: { x: 1110, y: 430, w: 470, h: 460 }, anchor: "br", mirror: from === -1 }],
    text: { left: 0.035, bottom: 0.05, width: 0.3, align: "left" } };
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
