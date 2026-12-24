// ashrain.out — 종이 스캔(vFlat 비슷하게): 사진에서 종이 테두리를 찾아 반듯하게 펴고, 바탕을 하얗게 — 2026-12-09
// 선생님께 채점 요청(pages/photo/AskGrade.jsx)의 연속 스캔 · 앨범 사진이 쓴다. 라이브러리 없이 캔버스만.
//   findPaper(gray, w, h)   — 밝은 종이 덩어리(가운데에 걸친 가장 큰 것)의 네 모서리. 못 찾으면 null(사진 그대로 씀)
//   warpQuad(src, quad, …)  — 네 모서리 → 직사각형(원근 펴기). A4 비율에 가까우면 A4 로 맞춤
//   whiten(canvas)          — 그림자 · 누런 조명을 걷어 바탕을 하얗게, 글씨는 진하게(색은 남김 — 빨간 펜도 보이게)
//   fingerMask(rgba, w, h)  — 가장자리를 누른 손가락(살색, 테두리에 붙은 덩어리) → 지울 자리(하양으로)
//   cleanMarks(rgba, w, h)  — 하얗게 한 뒤 테두리에 붙은 그림자 · 모서리 스테이플러 자국 · 가장자리 펀치 구멍(작고 꽉 찬 둥근 덩어리) 지움
//   dropRed(rgba, w, h)     — (옵션) 빨간 색연필 · 빨간 펜 지움
//   scanCanvas(canvas, { red })  — 위를 한 번에 → { canvas, found }
// 순수 계산(grayOf · findPaper · homography)은 DOM 없이도 돈다 — tests/docscan.test.mjs

export const A4 = Math.SQRT2;            // 세로 / 가로
export const OUT_LONG = 2000;            // 펴낸 종이의 긴 변(px) — 손글씨 읽기에 넉넉, 올릴 때 3.8MB 안

/** RGBA → 회색(0~255) */
export function grayOf(data, w, h) {
  const g = new Uint8ClampedArray(w * h);
  for (let i = 0, j = 0; i < g.length; i++, j += 4) g[i] = (data[j] * 77 + data[j + 1] * 150 + data[j + 2] * 29) >> 8;
  return g;
}

/** Otsu 문턱값 */
export function otsu(g) {
  const hist = new Float64Array(256);
  for (let i = 0; i < g.length; i++) hist[g[i]]++;
  let sum = 0; for (let t = 0; t < 256; t++) sum += t * hist[t];
  let sB = 0, wB = 0, best = 0, th = 128;
  for (let t = 0; t < 256; t++) {
    wB += hist[t]; if (!wB) continue;
    const wF = g.length - wB; if (!wF) break;
    sB += t * hist[t];
    const mB = sB / wB, mF = (sum - sB) / wF;
    const v = wB * wF * (mB - mF) * (mB - mF);
    if (v > best) { best = v; th = t; }
  }
  return th;
}

/** 3×3 평균(글씨 · 잡티를 조금 뭉갬) */
function blur3(g, w, h) {
  const o = new Uint8ClampedArray(g.length);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    let s = 0, n = 0;
    for (let dy = -1; dy <= 1; dy++) { const yy = y + dy; if (yy < 0 || yy >= h) continue; for (let dx = -1; dx <= 1; dx++) { const xx = x + dx; if (xx < 0 || xx >= w) continue; s += g[yy * w + xx]; n++; } }
    o[y * w + x] = s / n;
  }
  return o;
}

const area4 = (q) => { let s = 0; for (let i = 0; i < 4; i++) { const a = q[i], b = q[(i + 1) % 4]; s += a.x * b.y - b.x * a.y; } return Math.abs(s) / 2; };
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
function convex(q) {
  let sign = 0;
  for (let i = 0; i < 4; i++) {
    const a = q[i], b = q[(i + 1) % 4], c = q[(i + 2) % 4];
    const z = (b.x - a.x) * (c.y - b.y) - (b.y - a.y) * (c.x - b.x);
    if (Math.abs(z) < 1e-9) return false;
    if (!sign) sign = Math.sign(z); else if (Math.sign(z) !== sign) return false;
  }
  return true;
}

/**
 * 종이 네 모서리 찾기 — 작은 회색 그림(긴 변 300~500px 권장) → [왼위, 오위, 오아래, 왼아래] ({x,y} 그 그림 좌표) | null
 * 종이는 바탕(책상)보다 밝다: 문턱값으로 밝은 칸 → 가운데에 걸친 가장 큰 덩어리 → x+y · x−y 끝점이 모서리.
 * 종이가 화면을 거의 다 채웠거나(이미 스캔본) · 덩어리가 네모꼴이 아니면 null.
 */
export function findPaper(gray, w, h) {
  const g = blur3(gray, w, h);
  const th = Math.max(otsu(g), 60);
  const lab = new Int32Array(w * h).fill(-1);
  const stack = new Int32Array(w * h);
  const cx = w / 2, cy = h / 2;
  let best = null;
  let id = 0;
  for (let s0 = 0; s0 < w * h; s0++) {
    if (lab[s0] !== -1 || g[s0] <= th) continue;
    let sp = 0, n = 0, x0 = w, y0 = h, x1 = 0, y1 = 0, edge = 0;
    let tl = null, br = null, tr = null, bl = null;
    stack[sp++] = s0; lab[s0] = id;
    while (sp) {
      const p = stack[--sp], x = p % w, y = (p - x) / w;
      n++;
      if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
      if (x === 0 || y === 0 || x === w - 1 || y === h - 1) edge++;
      const sxy = x + y, dxy = x - y;
      if (!tl || sxy < tl.s) tl = { x, y, s: sxy };
      if (!br || sxy > br.s) br = { x, y, s: sxy };
      if (!tr || dxy > tr.s) tr = { x, y, s: dxy };
      if (!bl || dxy < bl.s) bl = { x, y, s: dxy };
      if (x > 0) { const q = p - 1; if (lab[q] === -1 && g[q] > th) { lab[q] = id; stack[sp++] = q; } }
      if (x < w - 1) { const q = p + 1; if (lab[q] === -1 && g[q] > th) { lab[q] = id; stack[sp++] = q; } }
      if (y > 0) { const q = p - w; if (lab[q] === -1 && g[q] > th) { lab[q] = id; stack[sp++] = q; } }
      if (y < h - 1) { const q = p + w; if (lab[q] === -1 && g[q] > th) { lab[q] = id; stack[sp++] = q; } }
    }
    const center = x0 <= cx && cx <= x1 && y0 <= cy && cy <= y1;
    const score = n * (center ? 2 : 1);
    if (!best || score > best.score) best = { score, n, edge, quad: [tl, tr, br, bl].map(({ x, y }) => ({ x, y })), box: [x0, y0, x1, y1] };
    id++;
  }
  if (!best) return null;
  const q = best.quad;
  const A = area4(q);
  if (A < 0.18 * w * h) return null;                     // 너무 작음 — 종이가 아님
  if (A > 0.93 * w * h) return null;                     // 화면을 거의 다 채움(이미 스캔본) — 그대로
  if (best.edge > 0.25 * 2 * (w + h)) return null;       // 테두리를 많이 물고 있음 — 바탕이 밝은 것
  if (best.n < 0.55 * A || best.n > 1.12 * A) return null;  // 덩어리가 네모꼴이 아님
  if (!convex(q)) return null;
  const minSide = Math.min(...q.map((a, i) => dist(a, q[(i + 1) % 4])));
  if (minSide < 0.2 * Math.min(w, h)) return null;
  return q;
}

/** 8×8 가우스 소거 */
function solve(A, b) {
  const n = b.length;
  for (let i = 0; i < n; i++) {
    let p = i;
    for (let r = i + 1; r < n; r++) if (Math.abs(A[r][i]) > Math.abs(A[p][i])) p = r;
    [A[i], A[p]] = [A[p], A[i]]; [b[i], b[p]] = [b[p], b[i]];
    if (Math.abs(A[i][i]) < 1e-12) return null;
    for (let r = i + 1; r < n; r++) {
      const f = A[r][i] / A[i][i];
      for (let c = i; c < n; c++) A[r][c] -= f * A[i][c];
      b[r] -= f * b[i];
    }
  }
  const x = new Array(n).fill(0);
  for (let i = n - 1; i >= 0; i--) { let s = b[i]; for (let c = i + 1; c < n; c++) s -= A[i][c] * x[c]; x[i] = s / A[i][i]; }
  return x;
}
/** 네 점 → 네 점 사영 변환 계수 [a..h] (x' = (ax+by+c)/(gx+hy+1) …) */
export function homography(from, to) {
  const A = [], b = [];
  for (let i = 0; i < 4; i++) {
    const { x, y } = from[i], { x: u, y: v } = to[i];
    A.push([x, y, 1, 0, 0, 0, -u * x, -u * y]); b.push(u);
    A.push([0, 0, 0, x, y, 1, -v * x, -v * y]); b.push(v);
  }
  return solve(A, b);
}
export const applyH = (H, x, y) => { const d = H[6] * x + H[7] * y + 1; return { x: (H[0] * x + H[1] * y + H[2]) / d, y: (H[3] * x + H[4] * y + H[5]) / d }; };

/** 펴낸 크기 — 마주 보는 변의 긴 쪽 · A4 비율에 가까우면(±14%) A4 로 */
export function outSize(q, long = OUT_LONG) {
  const wq = Math.max(dist(q[0], q[1]), dist(q[3], q[2])), hq = Math.max(dist(q[0], q[3]), dist(q[1], q[2]));
  let r = hq / wq;
  if (Math.abs(r - A4) / A4 < 0.14) r = A4;
  else if (Math.abs(1 / r - A4) / A4 < 0.14) r = 1 / A4;
  return r >= 1 ? { w: Math.round(long / r), h: long } : { w: long, h: Math.round(long * r) };
}

const mk = (w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; };

/** 원근 펴기 — src 캔버스 · quad(src 좌표) → 새 캔버스 */
export function warpQuad(src, quad, long = OUT_LONG) {
  const { w, h } = outSize(quad, long);
  const H = homography([{ x: 0, y: 0 }, { x: w, y: 0 }, { x: w, y: h }, { x: 0, y: h }], quad);     // 펴낸 자리 → 원래 자리
  const out = mk(w, h);
  if (!H) { out.getContext("2d").drawImage(src, 0, 0, w, h); return out; }
  const S = src.getContext("2d").getImageData(0, 0, src.width, src.height), sd = S.data, sw = src.width, sh = src.height;
  const O = out.getContext("2d").createImageData(w, h), od = O.data;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const d = H[6] * (x + 0.5) + H[7] * (y + 0.5) + 1;
      let fx = (H[0] * (x + 0.5) + H[1] * (y + 0.5) + H[2]) / d - 0.5, fy = (H[3] * (x + 0.5) + H[4] * (y + 0.5) + H[5]) / d - 0.5;
      fx = fx < 0 ? 0 : fx > sw - 1.001 ? sw - 1.001 : fx; fy = fy < 0 ? 0 : fy > sh - 1.001 ? sh - 1.001 : fy;
      const x0 = fx | 0, y0 = fy | 0, ax = fx - x0, ay = fy - y0;
      const i00 = (y0 * sw + x0) * 4, i10 = i00 + 4, i01 = i00 + sw * 4, i11 = i01 + 4, o = (y * w + x) * 4;
      for (let c = 0; c < 3; c++) {
        const top = sd[i00 + c] + (sd[i10 + c] - sd[i00 + c]) * ax, bot = sd[i01 + c] + (sd[i11 + c] - sd[i01 + c]) * ax;
        od[o + c] = top + (bot - top) * ay;
      }
      od[o + 3] = 255;
    }
  }
  out.getContext("2d").putImageData(O, 0, 0);
  return out;
}

/**
 * 바탕 하얗게 — 칸(16px)마다 밝은 값(바탕)을 재서 부드럽게 펴고, 픽셀을 그 바탕으로 나눔(그림자 · 조명 걷힘) → 레벨(글씨 진하게).
 * 색은 같은 비율로 나눠 남긴다(빨간 펜 · 형광펜).
 */
export function whiten(cv) {
  const w = cv.width, h = cv.height, ctx = cv.getContext("2d");
  const I = ctx.getImageData(0, 0, w, h), d = I.data;
  const B = 16, bw = Math.ceil(w / B), bh = Math.ceil(h / B);
  const bg = new Float32Array(bw * bh);
  for (let by = 0; by < bh; by++) for (let bx = 0; bx < bw; bx++) {
    // 칸 안 밝기의 상위 값(가장 밝은 점 대신 — 반짝임 무시)
    let m1 = 0, m2 = 0;
    for (let y = by * B; y < Math.min(h, by * B + B); y += 2) for (let x = bx * B; x < Math.min(w, bx * B + B); x += 2) {
      const j = (y * w + x) * 4, v = (d[j] * 77 + d[j + 1] * 150 + d[j + 2] * 29) >> 8;
      if (v > m1) { m2 = m1; m1 = v; } else if (v > m2) m2 = v;
    }
    bg[by * bw + bx] = m2 || m1;
  }
  // 글씨가 빽빽한 칸은 어둡게 잡히므로 이웃 칸의 큰 값으로(최대 필터) → 평균으로 부드럽게
  const pass = (src, f) => { const o = new Float32Array(src.length); for (let y = 0; y < bh; y++) for (let x = 0; x < bw; x++) { let acc = f === "max" ? 0 : 0, n = 0; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const yy = y + dy, xx = x + dx; if (yy < 0 || yy >= bh || xx < 0 || xx >= bw) continue; const v = src[yy * bw + xx]; if (f === "max") acc = Math.max(acc, v); else { acc += v; n++; } } o[y * bw + x] = f === "max" ? acc : acc / n; } return o; };
  let m = pass(pass(bg, "max"), "max");
  m = pass(pass(m, "avg"), "avg");
  const lo = 0.30, hi = 0.90;                 // (픽셀/바탕) 이 hi 이상이면 하양, lo 이하면 검정
  for (let y = 0; y < h; y++) {
    const fy = Math.min(bh - 1.001, Math.max(0, y / B - 0.5)), y0 = fy | 0, ay = fy - y0;
    for (let x = 0; x < w; x++) {
      const fx = Math.min(bw - 1.001, Math.max(0, x / B - 0.5)), x0 = fx | 0, ax = fx - x0;
      const b00 = m[y0 * bw + x0], b10 = m[y0 * bw + x0 + 1] ?? b00, b01 = m[(y0 + 1) * bw + x0] ?? b00, b11 = m[(y0 + 1) * bw + x0 + 1] ?? b00;
      const b = Math.max(40, (b00 + (b10 - b00) * ax) * (1 - ay) + (b01 + (b11 - b01) * ax) * ay);
      const j = (y * w + x) * 4;
      for (let c = 0; c < 3; c++) {
        let r = d[j + c] / b;
        r = (r - lo) / (hi - lo);
        r = r <= 0 ? 0 : r >= 1 ? 1 : Math.pow(r, 1.35);
        d[j + c] = r * 255;
      }
    }
  }
  ctx.putImageData(I, 0, 0);
  return cv;
}

/** 살색(YCbCr) — 손가락 · 손바닥 */
export const isSkin = (r, g, b) => {
  const y = 0.299 * r + 0.587 * g + 0.114 * b, cb = 128 - 0.1687 * r - 0.3313 * g + 0.5 * b, cr = 128 + 0.5 * r - 0.4187 * g - 0.0813 * b;
  return y > 50 && cb >= 77 && cb <= 127 && cr >= 137 && cr <= 175 && r > g && r - b > 18;
};

/** 테두리(띠 band)에서 시작해 띠 안에서 이어지는 test 픽셀 덩어리 — Uint8Array 표시 */
function fromBorder(w, h, band, test) {
  const m = new Uint8Array(w * h), st = new Int32Array(w * h);
  let sp = 0;
  const push = (i) => { if (!m[i] && test(i)) { m[i] = 1; st[sp++] = i; } };
  for (let x = 0; x < w; x++) { push(x); push((h - 1) * w + x); }
  for (let y = 0; y < h; y++) { push(y * w); push(y * w + w - 1); }
  while (sp) {
    const p = st[--sp], x = p % w, y = (p - x) / w;
    if (Math.min(x, y, w - 1 - x, h - 1 - y) > band) continue;   // 띠 밖으로는 안 퍼짐(안쪽 글씨 보호)
    if (x > 0) push(p - 1); if (x < w - 1) push(p + 1); if (y > 0) push(p - w); if (y < h - 1) push(p + w);
  }
  return m;
}
/** 손가락 자리 — 하얗게 하기 전 색 그림에서 */
export function fingerMask(d, w, h) {
  const band = Math.round(0.16 * Math.min(w, h));
  const m = fromBorder(w, h, band, (i) => isSkin(d[i * 4], d[i * 4 + 1], d[i * 4 + 2]));
  let n = 0; for (let i = 0; i < m.length; i++) n += m[i];
  return n > 0.0005 * w * h ? dilate(m, w, h, 3) : null;        // 몇 점뿐이면 손가락이 아님
}
function dilate(m, w, h, r) {
  const o = new Uint8Array(m.length);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    if (!m[y * w + x]) continue;
    for (let dy = -r; dy <= r; dy++) { const yy = y + dy; if (yy < 0 || yy >= h) continue; for (let dx = -r; dx <= r; dx++) { const xx = x + dx; if (xx >= 0 && xx < w) o[yy * w + xx] = 1; } }
  }
  return o;
}
const paint = (d, m) => { for (let i = 0; i < m.length; i++) if (m[i]) { const j = i * 4; d[j] = d[j + 1] = d[j + 2] = 255; } };

/**
 * 하얗게 한 뒤의 자국 지우기 → 지운 덩어리 수.
 *   ① 테두리에 붙어 띠(4%) 안에만 있는 어두운 것 — 종이 끝 그림자 · 바깥 책상
 *   ② 네 모서리(9%×9%) 안에 다 들어가는 작은 덩어리 — 스테이플러 심 · 자국
 *   ③ 왼 · 오른 가장자리(9%) 안의 작고 꽉 찬 둥근 덩어리 — 펀치 구멍
 * 글씨(가늘고 성긴 획)와 안쪽은 건드리지 않는다.
 */
export function cleanMarks(d, w, h) {
  const g = (i) => (d[i * 4] * 77 + d[i * 4 + 1] * 150 + d[i * 4 + 2] * 29) >> 8;
  const dark = (i) => g(i) < 140;
  const short = Math.min(w, h);
  let cut = 0;
  const edge = fromBorder(w, h, Math.round(0.04 * short), dark);
  for (let i = 0; i < edge.length; i++) if (edge[i]) cut++;
  paint(d, edge);
  // 덩어리 나누기(8방향)
  const lab = new Int32Array(w * h).fill(-1), st = new Int32Array(w * h);
  const cz = 0.09 * short, sz = 0.09 * w;
  let id = 0;
  for (let s0 = 0; s0 < w * h; s0++) {
    if (lab[s0] !== -1 || !dark(s0)) continue;
    const x0s = s0 % w, y0s = (s0 - x0s) / w;
    // 모서리 · 가장자리 띠 밖에서 시작한 덩어리는 볼 필요 없음(그래도 표시는 해서 다시 안 봄)
    const pix = [];
    let sp = 0, x0 = w, y0 = h, x1 = 0, y1 = 0;
    st[sp++] = s0; lab[s0] = id;
    while (sp) {
      const p = st[--sp], x = p % w, y = (p - x) / w;
      pix.push(p);
      if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
      for (let dy = -1; dy <= 1; dy++) { const yy = y + dy; if (yy < 0 || yy >= h) continue; for (let dx = -1; dx <= 1; dx++) { const xx = x + dx; if (xx < 0 || xx >= w) continue; const q = yy * w + xx; if (lab[q] === -1 && dark(q)) { lab[q] = id; st[sp++] = q; } } }
      if (pix.length > 0.01 * w * h) break;          // 큰 덩어리(그림 · 표) — 그만
    }
    id++;
    if (pix.length > 0.01 * w * h) continue;
    const bw = x1 - x0 + 1, bh = y1 - y0 + 1;
    const inCorner = (x1 < cz || x0 > w - 1 - cz) && (y1 < cz || y0 > h - 1 - cz);
    const staple = inCorner && Math.max(bw, bh) < 0.06 * short && x0s >= 0 && y0s >= 0;
    const fill = pix.length / (bw * bh), ar = bw / bh;
    const hole = (x1 < sz || x0 > w - 1 - sz) && bw > 0.012 * w && bw < 0.06 * w && ar > 0.7 && ar < 1.4 && fill > 0.6;
    if (staple || hole) { for (const p of pix) { const j = p * 4; d[j] = d[j + 1] = d[j + 2] = 255; } cut++; }
  }
  return cut;
}

/**
 * 빨간 색연필 · 빨간 펜 지우기(옵션) — 하양으로 덮지 않고 「빨간 빛으로 본 밝기」(R 채널)로 바꾼다(스캐너의 드롭아웃 컬러와 같은 원리).
 * 빨강은 빨간 빛을 그대로 돌려보내 R 이 높고(→ 하양), 검정은 모든 빛을 먹어 R 도 낮다(→ 검정 그대로).
 * 그래서 빨간 줄 아래 · 위에 겹친 검정 글씨는 남는다. 빨강 기운이 약한 점은 조금만(경계가 번지지 않게).
 */
export function dropRed(d, w, h) {
  let n = 0;
  for (let j = 0; j < w * h * 4; j += 4) {
    const r = d[j], gg = d[j + 1], b = d[j + 2];
    const t = (r - Math.max(gg, b) - 14) / 30;
    if (t <= 0) continue;
    const k = t >= 1 ? 1 : t;
    const v = r >= 228 ? 255 : r;
    d[j] = r + (v - r) * k; d[j + 1] = gg + (v - gg) * k; d[j + 2] = b + (v - b) * k;
    n++;
  }
  return n;
}

/** 캔버스 → 작은 회색 그림(찾기용) { gray, w, h, s(줄인 비율) } */
export function smallGray(src, long = 420) {
  const s = Math.min(1, long / Math.max(src.width || src.videoWidth, src.height || src.videoHeight));
  const W = Math.max(1, Math.round((src.width || src.videoWidth) * s)), H = Math.max(1, Math.round((src.height || src.videoHeight) * s));
  const c = mk(W, H), x = c.getContext("2d", { willReadFrequently: true });
  x.drawImage(src, 0, 0, W, H);
  return { gray: grayOf(x.getImageData(0, 0, W, H).data, W, H), w: W, h: H, s };
}

/** 사진 한 장 → 종이를 찾아 펴고 하얗게 · 손가락 · 자국 지우기 · (red) 빨간색 지우기. found=false 면 펴지 않고(그대로 줄여서) 나머지만 */
export function scanCanvas(src, { long = OUT_LONG, flatten = true, enhance = true, clean = true, red = false } = {}) {
  let quad = null;
  if (flatten) {
    const sg = smallGray(src);
    const q = findPaper(sg.gray, sg.w, sg.h);
    if (q) quad = q.map((p) => ({ x: (p.x + 0.5) / sg.s, y: (p.y + 0.5) / sg.s }));
  }
  let out;
  if (quad) {
    // 테두리 바깥이 조금 섞이지 않게 모서리를 안쪽으로 0.6% 당김
    const c = { x: quad.reduce((s, p) => s + p.x, 0) / 4, y: quad.reduce((s, p) => s + p.y, 0) / 4 };
    out = warpQuad(src, quad.map((p) => ({ x: p.x + (c.x - p.x) * 0.012, y: p.y + (c.y - p.y) * 0.012 })), long);
  } else {
    const s = Math.min(1, long / Math.max(src.width, src.height));
    out = mk(Math.round(src.width * s), Math.round(src.height * s));
    out.getContext("2d").drawImage(src, 0, 0, out.width, out.height);
  }
  if (enhance) {
    const ctx = out.getContext("2d");
    const fm = clean ? fingerMask(ctx.getImageData(0, 0, out.width, out.height).data, out.width, out.height) : null;
    whiten(out);
    if (clean || red) {
      const I = ctx.getImageData(0, 0, out.width, out.height);
      if (fm) paint(I.data, fm);
      if (clean) cleanMarks(I.data, out.width, out.height);
      if (red) dropRed(I.data, out.width, out.height);
      ctx.putImageData(I, 0, 0);
    }
  }
  return { canvas: out, found: !!quad, quad };
}

/** 어두운 사진인가 — 가장 밝은 5%(종이의 흰 바탕)마저 어두우면 true. 「밝은 곳에서 다시 찍어 보세요」 알림에만 쓴다(막지 않음). gray: 0~255 */
export function tooDark(gray, cut = 110) {
  if (!gray || !gray.length) return false;
  const hist = new Uint32Array(256);
  for (let i = 0; i < gray.length; i++) hist[gray[i] & 255]++;
  let left = Math.max(1, Math.round(gray.length * 0.05));
  for (let v = 255; v >= 0; v--) { left -= hist[v]; if (left <= 0) return v < cut; }
  return false;
}

/** 캔버스 → JPEG Blob */
export const toBlob = (cv, q = 0.86) => new Promise((ok, no) => cv.toBlob((b) => (b ? ok(b) : no(new Error("사진을 만들지 못했어요"))), "image/jpeg", q));
