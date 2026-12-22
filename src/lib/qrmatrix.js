// QR 코드(모델 2) 그리기 — 글자 → 모듈 행렬 → SVG 글자. 바이트 모드 · 버전 1~10 · 오류 정정 L/M/Q/H.
// 밖에서 불러오는 것 없이(브라우저 · 노드 · 인쇄 문서 어디서나) 같은 그림이 나온다. 마스크 고르기 · 채점은 ISO/IEC 18004 그대로라
// 같은 글 · 같은 버전 · 같은 정정 수준이면 다른 구현(qrcode.react 가 쓰는 qrcodegen)과 모듈 하나까지 같다 — tests/qrmatrix.test.mjs
// 쓰는 곳: 강사도구 학부모 보고서 3쪽의 「상세 보고서」 QR(tt/reportdoc.js) · 강사도구 게시 목록.

const ECC_CW = { L: [7, 10, 15, 20, 26, 18, 20, 24, 30, 18], M: [10, 16, 26, 18, 24, 16, 18, 22, 22, 26], Q: [13, 22, 18, 26, 18, 24, 18, 22, 20, 24], H: [17, 28, 22, 16, 22, 28, 26, 26, 24, 28] };
const BLOCKS = { L: [1, 1, 1, 1, 1, 2, 2, 2, 2, 4], M: [1, 1, 1, 2, 2, 4, 4, 4, 5, 5], Q: [1, 1, 2, 2, 4, 4, 6, 6, 8, 8], H: [1, 1, 2, 4, 4, 4, 5, 6, 8, 8] };
const FMT = { L: 1, M: 0, Q: 3, H: 2 };
const ORDER = ["L", "M", "Q", "H"];
export const QR_MAX_VERSION = 10;

const rawModules = (v) => { let r = (16 * v + 128) * v + 64; if (v >= 2) { const na = Math.floor(v / 7) + 2; r -= (25 * na - 10) * na - 55; if (v >= 7) r -= 36; } return r; };
const dataCodewords = (v, e) => Math.floor(rawModules(v) / 8) - ECC_CW[e][v - 1] * BLOCKS[e][v - 1];
/** 바이트 모드로 담을 수 있는 글자(바이트) 수 */
export const qrCapacity = (v, e) => Math.floor((dataCodewords(v, e) * 8 - 4 - (v < 10 ? 8 : 16)) / 8);

// GF(256) · 리드–솔로몬
const mul = (x, y) => { let z = 0; for (let i = 7; i >= 0; i--) { z = (z << 1) ^ ((z >>> 7) * 0x11d); z ^= ((y >>> i) & 1) * x; } return z; };
function rsDivisor(deg) {
  const r = new Array(deg).fill(0); r[deg - 1] = 1;
  let root = 1;
  for (let i = 0; i < deg; i++) { for (let j = 0; j < deg; j++) { r[j] = mul(r[j], root); if (j + 1 < deg) r[j] ^= r[j + 1]; } root = mul(root, 2); }
  return r;
}
function rsRemainder(data, div) {
  const r = div.map(() => 0);
  for (const b of data) { const f = b ^ r.shift(); r.push(0); div.forEach((c, i) => { r[i] ^= mul(c, f); }); }
  return r;
}

const utf8 = (s) => { const out = []; for (const ch of String(s)) { let c = ch.codePointAt(0); if (c < 0x80) out.push(c); else if (c < 0x800) out.push(0xc0 | (c >> 6), 0x80 | (c & 63)); else if (c < 0x10000) out.push(0xe0 | (c >> 12), 0x80 | ((c >> 6) & 63), 0x80 | (c & 63)); else out.push(0xf0 | (c >> 18), 0x80 | ((c >> 12) & 63), 0x80 | ((c >> 6) & 63), 0x80 | (c & 63)); } return out; };

/**
 * 글자 → QR. opts: level 'L'|'M'|'Q'|'H'(기본 M) · boost(기본 true — 같은 버전에 들어가면 정정 수준을 올린다) · minVersion
 * → { size, version, level, mask, modules: boolean[size][size] (modules[y][x], true = 검은 칸) }
 */
export function qrMatrix(text, opts = {}) {
  const bytes = utf8(text);
  let level = ORDER.includes(opts.level) ? opts.level : "M";
  let ver = Math.max(1, Math.min(QR_MAX_VERSION, opts.minVersion || 1));
  for (; ; ver++) {
    if (ver > QR_MAX_VERSION) throw new Error("QR에 담기에는 글이 너무 길어요");
    if (bytes.length <= qrCapacity(ver, level)) break;
  }
  if (opts.boost !== false) for (const e of ORDER.slice(ORDER.indexOf(level) + 1)) if (bytes.length <= qrCapacity(ver, e)) level = e;

  // 자료 비트 — 모드(0100) · 길이 · 바이트 · 끝맺음 · 채움
  const bits = [];
  const push = (val, n) => { for (let i = n - 1; i >= 0; i--) bits.push((val >>> i) & 1); };
  push(4, 4); push(bytes.length, ver < 10 ? 8 : 16);
  for (const b of bytes) push(b, 8);
  const cap = dataCodewords(ver, level) * 8;
  push(0, Math.min(4, cap - bits.length));
  push(0, (8 - (bits.length % 8)) % 8);
  for (let pad = 0xec; bits.length < cap; pad ^= 0xec ^ 0x11) push(pad, 8);
  const data = [];
  for (let i = 0; i < bits.length; i += 8) { let b = 0; for (let j = 0; j < 8; j++) b = (b << 1) | bits[i + j]; data.push(b); }

  // 블록으로 나눠 오류 정정 코드를 붙이고 섞는다
  const nb = BLOCKS[level][ver - 1], ecLen = ECC_CW[level][ver - 1], rawCw = Math.floor(rawModules(ver) / 8);
  const nShort = nb - (rawCw % nb), shortLen = Math.floor(rawCw / nb);
  const div = rsDivisor(ecLen), blocks = [];
  for (let i = 0, k = 0; i < nb; i++) {
    const dat = data.slice(k, k + shortLen - ecLen + (i < nShort ? 0 : 1)); k += dat.length;
    const ecc = rsRemainder(dat, div);
    if (i < nShort) dat.push(0);
    blocks.push(dat.concat(ecc));
  }
  const all = [];
  for (let i = 0; i < blocks[0].length; i++) blocks.forEach((b, j) => { if (i !== shortLen - ecLen || j >= nShort) all.push(b[i]); });

  // 행렬 — 기능 무늬
  const size = ver * 4 + 17;
  const M = Array.from({ length: size }, () => new Array(size).fill(false)), F = Array.from({ length: size }, () => new Array(size).fill(false));
  const set = (x, y, dark) => { M[y][x] = !!dark; F[y][x] = true; };
  for (let i = 0; i < size; i++) { set(6, i, i % 2 === 0); set(i, 6, i % 2 === 0); }
  const finder = (cx, cy) => { for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) { const d = Math.max(Math.abs(dx), Math.abs(dy)), x = cx + dx, y = cy + dy; if (x >= 0 && x < size && y >= 0 && y < size) set(x, y, d !== 2 && d !== 4); } };
  finder(3, 3); finder(size - 4, 3); finder(3, size - 4);
  const ap = [];
  if (ver > 1) { const na = Math.floor(ver / 7) + 2, step = Math.ceil((ver * 4 + 4) / (na * 2 - 2)) * 2; ap.push(6); for (let pos = size - 7; ap.length < na; pos -= step) ap.splice(1, 0, pos); }
  ap.forEach((ay, i) => ap.forEach((ax, j) => {
    if ((i === 0 && j === 0) || (i === 0 && j === ap.length - 1) || (i === ap.length - 1 && j === 0)) return;
    for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) set(ax + dx, ay + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1);
  }));
  const drawFormat = (mask) => {
    const d = (FMT[level] << 3) | mask; let rem = d;
    for (let i = 0; i < 10; i++) rem = (rem << 1) ^ ((rem >>> 9) * 0x537);
    const b = ((d << 10) | rem) ^ 0x5412, bit = (i) => ((b >>> i) & 1) !== 0;
    for (let i = 0; i <= 5; i++) set(8, i, bit(i));
    set(8, 7, bit(6)); set(8, 8, bit(7)); set(7, 8, bit(8));
    for (let i = 9; i < 15; i++) set(14 - i, 8, bit(i));
    for (let i = 0; i < 8; i++) set(size - 1 - i, 8, bit(i));
    for (let i = 8; i < 15; i++) set(8, size - 15 + i, bit(i));
    set(8, size - 8, true);
  };
  drawFormat(0);
  if (ver >= 7) {
    let rem = ver; for (let i = 0; i < 12; i++) rem = (rem << 1) ^ ((rem >>> 11) * 0x1f25);
    const b = (ver << 12) | rem;
    for (let i = 0; i < 18; i++) { const dk = ((b >>> i) & 1) !== 0, a = size - 11 + (i % 3), c = Math.floor(i / 3); set(a, c, dk); set(c, a, dk); }
  }
  // 자료 넣기(오른쪽 아래부터 지그재그)
  let n = 0;
  for (let right = size - 1; right >= 1; right -= 2) {
    if (right === 6) right = 5;
    for (let vert = 0; vert < size; vert++) for (let j = 0; j < 2; j++) {
      const x = right - j, up = ((right + 1) & 2) === 0, y = up ? size - 1 - vert : vert;
      if (!F[y][x] && n < all.length * 8) { M[y][x] = ((all[n >>> 3] >>> (7 - (n & 7))) & 1) !== 0; n++; }
    }
  }
  // 마스크 — 여덟 가지를 다 해 보고 벌점이 가장 낮은 것
  const MASK = [(x, y) => (x + y) % 2 === 0, (x, y) => y % 2 === 0, (x) => x % 3 === 0, (x, y) => (x + y) % 3 === 0,
    (x, y) => (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0, (x, y) => ((x * y) % 2) + ((x * y) % 3) === 0,
    (x, y) => (((x * y) % 2) + ((x * y) % 3)) % 2 === 0, (x, y) => (((x + y) % 2) + ((x * y) % 3)) % 2 === 0];
  const applyMask = (m) => { for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) if (!F[y][x] && MASK[m](x, y)) M[y][x] = !M[y][x]; };
  const addHist = (run, h) => { if (h[0] === 0) run += size; h.pop(); h.unshift(run); };
  const countPat = (h) => { const k = h[1], core = k > 0 && h[2] === k && h[3] === k * 3 && h[4] === k && h[5] === k; return (core && h[0] >= k * 4 && h[6] >= k ? 1 : 0) + (core && h[6] >= k * 4 && h[0] >= k ? 1 : 0); };
  const endPat = (color, run, h) => { if (color) { addHist(run, h); run = 0; } run += size; addHist(run, h); return countPat(h); };
  const penalty = () => {
    let p = 0;
    for (let dir = 0; dir < 2; dir++) for (let a = 0; a < size; a++) {
      let color = false, run = 0; const h = [0, 0, 0, 0, 0, 0, 0];
      for (let b = 0; b < size; b++) {
        const v = dir ? M[b][a] : M[a][b];
        if (v === color) { run++; if (run === 5) p += 3; else if (run > 5) p++; }
        else { addHist(run, h); if (!color) p += countPat(h) * 40; color = v; run = 1; }
      }
      p += endPat(color, run, h) * 40;
    }
    for (let y = 0; y < size - 1; y++) for (let x = 0; x < size - 1; x++) { const c = M[y][x]; if (c === M[y][x + 1] && c === M[y + 1][x] && c === M[y + 1][x + 1]) p += 3; }
    let dark = 0; for (const row of M) for (const v of row) if (v) dark++;
    const tot = size * size;
    return p + (Math.ceil(Math.abs(dark * 20 - tot * 10) / tot) - 1) * 10;
  };
  let best = 0, bestP = Infinity;
  for (let m = 0; m < 8; m++) { applyMask(m); drawFormat(m); const p = penalty(); if (p < bestP) { bestP = p; best = m; } applyMask(m); }
  applyMask(best); drawFormat(best);
  return { size, version: ver, level, mask: best, modules: M };
}

/**
 * QR → SVG 글자(검은 칸을 가로로 이어 한 길로). opts: margin(조용한 테두리, 기본 4칸) · dark · light(없으면 바탕 없음) · title · 그 밖은 qrMatrix
 * 크기는 viewBox 만 주고 width/height 는 쓰는 쪽 CSS 가 정한다.
 */
export function qrSvg(text, opts = {}) {
  const q = qrMatrix(text, opts), mg = opts.margin ?? 4, n = q.size + mg * 2;
  let d = "";
  for (let y = 0; y < q.size; y++) for (let x = 0; x < q.size; x++) {
    if (!q.modules[y][x]) continue;
    let w = 1; while (x + w < q.size && q.modules[y][x + w]) w++;
    d += `M${x + mg} ${y + mg}h${w}v1h-${w}z`; x += w - 1;
  }
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${n} ${n}" shape-rendering="crispEdges" role="img" aria-label="${esc(opts.title || "QR 코드")}">`
    + (opts.light === null ? "" : `<rect width="${n}" height="${n}" fill="${esc(opts.light || "#fff")}"/>`) + `<path d="${d}" fill="${esc(opts.dark || "#000")}"/></svg>`;
}
