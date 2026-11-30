// ashrain.out — 보는 사람 이름 (lib/viewer.js) — 순수 도우미
// 학생 한 명을 위해 만든 프린트는 이야기 속 사람 이름이 그 학생이었다. 앱에 올린 해설(시청각 학습 프린트 해설 · 컨셉 문제 초등부)은
// 문항 글에 이름 자리 「＿＿」만 두고(printav — 바로 뒤 조사는 받침 없는 이름의 꼴: ＿＿가 · ＿＿는 · ＿＿를 …),
// 화면에 띄울 때 보는 사람 이름 → 없으면 닉네임 → 둘 다 없으면 무작위 이름(한 번 고르면 그 탭에서는 그대로)으로 채운다(Park 2026-11-30).
//   이름이 세 글자 이상이면 성을 뗀 이름(김세은 → 세은), 받침이 있으면 「세은이가 · 세은이는 · 세은아」.
//   교실 모니터(#/admin/…)에서는 선생님 이름 대신 무작위 이름.
// 기억: 로그인하면 App 이 setViewer({ name, nickname }) — 다시 열 때(로그인 확인 전)도 같은 이름이 나오게 localStorage 에 남긴다.
//   쓰는 곳: 프린트 해설 액자(frames/prints.jsx) · 컨셉 문제 초등부(pages/sets — 세트를 불러올 때 common.viewerSet, 해설 영상 elemScenes,
//   문제지 · 해설지 elemdocs.js 는 이미 채운 세트로 만든다).
export const SLOT = "＿＿";
const LSK = "ash.viewer";
const POOL = ["하나", "서아", "도윤", "지민", "하준", "서연", "민준", "예린", "유나", "시우"];
let VIEWER = null;
let RANDOM = null;

const bat = (ch) => { const o = (ch || "").charCodeAt(0) - 0xac00; return o >= 0 && o < 11172 && o % 28 !== 0; };
/** 부르는 이름 — 한글 세 글자 이상이면 성을 뗀다(김세은 → 세은 · 남궁민수 → 민수) */
export function callName(full) {
  const t = String(full || "").trim().replace(/\s+/g, "");
  if (!t) return "";
  if (/^[가-힣]{3}$/.test(t)) return t.slice(1);
  if (/^[가-힣]{4}$/.test(t)) return t.slice(2);
  return t;
}

/** 로그인한 사람 — { name, nickname } (없으면 null) */
export function setViewer(p) {
  VIEWER = p && (p.name || p.nickname) ? { name: p.name || "", nickname: p.nickname || "" } : null;
  try {
    if (VIEWER) localStorage.setItem(LSK, JSON.stringify({ name: callName(VIEWER.name) || "", nick: VIEWER.nickname || "" }));
    else localStorage.removeItem(LSK);
  } catch { /* 저장 못 해도 화면은 된다 */ }
}

function randomName() {
  if (!RANDOM) RANDOM = POOL[Math.floor(Math.random() * POOL.length)];
  return RANDOM;
}
const onMonitor = () => typeof location !== "undefined" && /^#\/admin/.test(location.hash || "");

/** 이름 자리를 채울 이름 — 이름 → 닉네임 → 무작위 */
export function viewerName() {
  if (onMonitor()) return randomName();
  let v = VIEWER;
  if (!v) {
    try { const j = JSON.parse(localStorage.getItem(LSK) || "null"); if (j) v = { name: j.name, nickname: j.nick }; } catch { v = null; }
  }
  return callName(v?.name) || String(v?.nickname || "").trim() || randomName();
}

const PARTS = /＿＿(에게|한테|하고|처럼|보다|가|는|를|와|랑|네|도|의|만|야)?/g;
/** 이름 + 조사(받침에 맞춰) — 「세은」+「가」 → 세은이가 · 「세은」+「야」 → 세은아 · 「하나」+「가」 → 하나가 */
export function withParticle(name, p = "") {
  const b = bat(name.slice(-1));
  if (!p) return b ? `${name}이` : name;
  if (p === "야") return b ? `${name}아` : `${name}야`;
  return b ? `${name}이${p}` : `${name}${p}`;
}
/** 글자 하나의 이름 자리 채우기 */
export function personalize(s, name = null) {
  if (typeof s !== "string" || !s.includes(SLOT)) return s;
  const nm = name || viewerName();
  return s.replace(PARTS, (m, p) => withParticle(nm, p || ""));
}
/** 문항(객체 · 배열) 안의 글자 전부 — 바뀐 것이 없으면 같은 객체 그대로 */
export function personalizeDeep(v, name = null) {
  const nm = name || viewerName();
  const walk = (x) => {
    if (typeof x === "string") return personalize(x, nm);
    if (Array.isArray(x)) { let ch = false; const o = x.map((y) => { const z = walk(y); if (z !== y) ch = true; return z; }); return ch ? o : x; }
    if (x && typeof x === "object") {
      let ch = false;
      const o = {};
      for (const k of Object.keys(x)) { const z = walk(x[k]); if (z !== x[k]) ch = true; o[k] = z; }
      return ch ? o : x;
    }
    return x;
  };
  return walk(v);
}
