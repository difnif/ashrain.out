// ashrain.out — 개념 장면(움직이는 그림) 목록 (features/concept-scenes/index.js)
// 어떤 「개념 id:씬 id」가 새 그림(코드로 그린 장면)으로 바뀌었는지는 이 목록으로 바로 안다(가벼워서 늘 싣는다).
// 그림 코드는 학기 파일 단위(m2-1.jsx · m2-2.jsx …)로, 그 학기 장면을 처음 열 때 한 번 받는다(동적 import — 학기마다 따로 쪼개진다).
// 목록에 없는 씬은 예전 무대(components/StageFigure.jsx)가 그대로 그린다 — 학기를 하나씩 옮겨 가는 동안 둘이 함께 산다.
// 목록과 학기 파일의 SCENES 가 어긋나지 않는지는 tests/concept-scenes.test.mjs 가 본다.

/** 학기 → 씬 열쇠(「개념 번호:씬 id」) */
export const SCENE_KEYS = {
  "m1-1": ["01:a", "01:b", "01:c", "01:e1", "01:e2", "01:g", "01:s", "02:a", "03:g", "03:t", "04:c", "05:k", "06:g", "07:b", "08:t",
    "09:y", "10:m", "11:n", "12:d", "13:w", "14:c", "15:w", "16:r", "17:o", "18:m", "19:j", "20:x", "21:j", "22:t", "23:s", "24:k",
    "25:s", "26:b", "27:f", "28:r", "29:s", "30:q", "31:g", "32:p", "33:r", "34:t"],
  "m1-2": ["01:p", "02:d", "03:g", "04:l", "05:c", "05:pr", "06:k", "06:pr", "07:h", "08:t", "09:w", "10:s", "11:s", "12:p",
    "13:w", "14:c", "15:w", "16:o", "17:r", "18:s", "19:b", "20:h", "21:j"],
  "m2-1": ["01:u", "02:t", "03:f", "04:d", "05:b", "06:p", "07:g", "07:t", "07:k", "08:s", "09:c", "10:w", "11:p",
    "12:k", "13:x", "14:w", "15:m", "16:v", "17:n", "18:r", "19:n", "20:c", "21:l", "22:v", "23:x"],
  "m2-2": ["01:c", "02:o", "03:s", "04:f", "05:p", "05:pr", "06:w", "07:r", "08:g", "09:c", "10:t", "11:d", "12:c", "13:b", "14:r"],
  "m3-1": ["01:q", "02:g", "03:n", "04:b", "05:s", "06:j", "07:h", "08:t", "09:m", "10:a", "11:r", "12:n", "13:c", "14:z", "15:f",
    "16:s", "17:k", "18:x", "19:d", "20:p", "21:s", "22:b", "23:w", "24:u", "25:r", "26:v", "27:c", "28:e", "29:m", "30:f"],
  "m3-2": ["01:a", "02:f", "03:q", "04:s", "05:s", "06:d", "07:w", "08:i", "09:e", "10:t", "11:b", "12:r", "13:k", "14:s"],
  "h1-1": ["01:t", "02:j", "03:r", "04:i", "05:v", "06:w", "07:l", "08:m", "09:m", "10:x", "11:o", "12:d", "13:u", "14:c", "15:g",
    "16:b", "17:t", "18:o"],
  "h1-2": ["01:m", "02:l", "03:d", "04:c", "05:w", "06:s", "07:r", "08:b", "09:n", "10:v", "11:p", "12:c", "13:i", "14:a",
    "15:f", "16:m", "17:k", "18:i", "19:h", "20:v"],
  "h2-1": ["01:u", "02:l", "03:d", "04:g", "05:m", "06:c", "07:g", "08:r", "09:w", "10:v", "11:n", "12:s", "13:f", "14:b", "15:t",
    "16:k", "17:d"],
  "h2-2": ["01:a", "02:k", "03:p", "04:h", "05:v", "06:j", "07:t", "08:m", "09:h", "10:n", "11:w", "12:s", "13:r", "14:j", "15:a"],
  "h3-1": ["01:a", "02:b", "03:t", "04:d", "05:e", "06:s", "07:q", "08:m", "09:t", "10:w", "11:t", "12:c", "13:k", "14:n", "15:b",
    "16:r", "17:a", "18:v"],
  "h3-2": ["01:c", "02:b", "03:g", "04:d", "05:v", "06:s", "07:i", "08:x", "09:e", "10:n", "11:b", "12:s", "13:r", "14:p"],
  "h3-3": ["01:l", "02:e", "03:h", "04:f", "05:t", "06:t", "07:t", "08:c", "09:p", "10:s", "11:z", "12:m", "13:b", "14:a",
    "15:p", "16:k", "17:o", "18:g", "19:d", "20:l", "21:n"],
};
const LOADERS = {
  "m1-1": () => import("./m1-1.jsx"),
  "m1-2": () => import("./m1-2.jsx"),
  "m2-1": () => import("./m2-1.jsx"),
  "m2-2": () => import("./m2-2.jsx"),
  "m3-1": () => import("./m3-1.jsx"),
  "m3-2": () => import("./m3-2.jsx"),
  "h1-1": () => import("./h1-1.jsx"),
  "h1-2": () => import("./h1-2.jsx"),
  "h2-1": () => import("./h2-1.jsx"),
  "h2-2": () => import("./h2-2.jsx"),
  "h3-1": () => import("./h3-1.jsx"),
  "h3-2": () => import("./h3-2.jsx"),
  "h3-3": () => import("./h3-3.jsx"),
};

const ALL = new Set(Object.entries(SCENE_KEYS).flatMap(([u, ks]) => ks.map((k) => `${u}-${k}`)));
/** 씬 열쇠 — 「m2-1-07」 · 「g」 → 「m2-1-07:g」 */
export const sceneKeyOf = (conceptId, sceneId) => `${conceptId}:${sceneId}`;
/** 열쇠의 학기 — 「m2-1-07:g」 → 「m2-1」 */
export const sceneUnitOf = (key) => String(key).split(":")[0].replace(/-\d+$/, "");
/** 새 그림이 있는 씬인가 */
export const hasCodeScene = (conceptId, sceneId) => ALL.has(sceneKeyOf(conceptId, sceneId));

const DONE = new Map(), WAIT = new Map();
/** 이미 받아 둔 학기의 장면들(없으면 null) */
export const sceneUnitNow = (unit) => DONE.get(unit) || null;
/** 학기 장면들 받기 — { [열쇠]: { art, math } } */
export function loadSceneUnit(unit) {
  if (DONE.has(unit)) return Promise.resolve(DONE.get(unit));
  const go = LOADERS[unit];
  if (!go) return Promise.reject(new Error(`개념 장면 학기 없음: ${unit}`));
  if (!WAIT.has(unit)) {
    WAIT.set(unit, go().then((m) => { DONE.set(unit, m.SCENES); WAIT.delete(unit); return m.SCENES; },
      (e) => { WAIT.delete(unit); throw e; }));
  }
  return WAIT.get(unit);
}
