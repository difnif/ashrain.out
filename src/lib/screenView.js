// 개념 화면의 「🖥 화면」 설정 — 전체 화면 · 넓게 보기(PC 모니터 폭) · 눕히기(90° 돌림) · 글자 크기.
//   넓게 보기 · 눕히기 · 글자 크기는 기기마다(localStorage) 기억한다 — 교실 모니터를 세워 두었다면 다음에 열어도 그대로.
//   전체 화면은 브라우저 상태라 기억하지 않는다(누를 때만 들어간다).
// 눕히기: 모니터를 세웠는데 컴퓨터(또는 미러링하는 기기)가 화면을 돌려 주지 못할 때, 개념 화면을 통째로 90° 돌려
//   세운 모니터에서 똑바로 보이게 한다. 돌린 틀 안의 칸이 스크롤되므로(문서는 스크롤되지 않는다),
//   window 스크롤에 기대던 코드는 아래 「스크롤 칸」 도우미를 쓴다(ConceptViewer · ReviewMode).

const KEY = "ash.screenView";
export const ROTS = [0, 90, -90];          // 0 끔 · 90 시계 방향(글 위쪽이 화면 오른쪽) · −90 반시계 방향(글 위쪽이 화면 왼쪽)
export const SCALES = [1, 1.2, 1.45];      // 글자 크기 — 보통 · 크게 · 아주 크게
export const WIDE_MIN = 1000;              // 넓게 보기가 뜻이 있는 가장 좁은 폭(px) — 이보다 좁으면 단추를 흐리게

export function normView(v) {
  const o = v && typeof v === "object" ? v : {};
  return {
    wide: o.wide === true,
    rot: ROTS.includes(o.rot) ? o.rot : 0,
    scale: SCALES.includes(o.scale) ? o.scale : 1,
  };
}
export function loadView() {
  try { return normView(JSON.parse(localStorage.getItem(KEY) || "null")); } catch { return normView(null); }
}
export function saveView(v) {
  try { localStorage.setItem(KEY, JSON.stringify(normView(v))); } catch { /* 저장 공간이 막혀도 이번 화면에서는 그대로 */ }
}
export const nextRot = (r) => ROTS[(Math.max(0, ROTS.indexOf(r)) + 1) % ROTS.length];
export const stepScale = (s, d) => {
  const i = Math.max(0, SCALES.indexOf(s));
  return SCALES[Math.min(SCALES.length - 1, Math.max(0, i + d))];
};
export const isCustom = (v) => !!(v && (v.wide || v.rot || (v.scale && v.scale !== 1)));

// ── 전체 화면 ────────────────────────────────────────────────────────────────
const doc = () => (typeof document === "undefined" ? null : document);
export const fsSupported = () => { const d = doc(); return !!(d && (d.fullscreenEnabled || d.webkitFullscreenEnabled)); };
export const fsActive = () => { const d = doc(); return !!(d && (d.fullscreenElement || d.webkitFullscreenElement)); };
export async function toggleFs() {
  const d = doc();
  if (!d) return;
  try {
    if (fsActive()) await (d.exitFullscreen ? d.exitFullscreen() : d.webkitExitFullscreen());
    else {
      const el = d.documentElement;
      await (el.requestFullscreen ? el.requestFullscreen({ navigationUI: "hide" }) : el.webkitRequestFullscreen());
    }
  } catch { /* 막힌 기기 · 사용자 동작 없이 부른 경우 — 조용히 넘어간다 */ }
}

// ── 스크롤 칸 ────────────────────────────────────────────────────────────────
// 눕힌 화면(rot ≠ 0)에서는 돌린 틀 안의 칸(host)이 스크롤된다. 화면 좌표(getBoundingClientRect)는 돌아가 있으므로
// 글 방향(위 → 아래)의 위치는 틀의 상자에서 다시 잰다: 90° 면 글의 위쪽 = 화면 오른쪽, −90° 면 글의 위쪽 = 화면 왼쪽.
let host = null;
let hostRot = 0;
export function setScrollHost(el, rot) { host = el && rot ? el : null; hostRot = host ? rot : 0; }
export const scrollHostEl = () => host;

export const hostScrollTop = () => (host ? host.scrollTop : (typeof window === "undefined" ? 0 : window.scrollY || 0));
export const hostViewH = () => (host ? host.clientHeight : (typeof window === "undefined" ? 0 : window.innerHeight || 0));
export function hostScrollTo(top, smooth = false) {
  const t = host || (typeof window === "undefined" ? null : window);
  if (!t) return;
  const y = Math.max(0, Math.round(top || 0));
  try { t.scrollTo({ top: y, behavior: smooth ? "smooth" : "auto" }); } catch { try { t.scrollTo(0, y); } catch { /* 무시 */ } }
}
export function hostScrollBy(dy, smooth = false) { hostScrollTo(hostScrollTop() + dy, smooth); }

// 글 방향으로 잰 el 의 위 · 아래 끝 — 스크롤 내용의 맨 위에서부터(px)
export function localEdges(el) {
  const r = el.getBoundingClientRect();
  if (!host) { const y = typeof window === "undefined" ? 0 : window.scrollY || 0; return { top: r.top + y, bottom: r.bottom + y }; }
  const h = host.getBoundingClientRect();
  const s = host.scrollTop;
  if (hostRot === 90) return { top: s + (h.right - r.right), bottom: s + (h.right - r.left) };
  if (hostRot === -90) return { top: s + (r.left - h.left), bottom: s + (r.right - h.left) };
  return { top: s + (r.top - h.top), bottom: s + (r.bottom - h.top) };
}
