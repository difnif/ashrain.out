// ashrain.out — 프린트 코드 칸(components/CodeBoxes.jsx)의 순수 부분 (2026-12-24)
// 강사도구 「프린트 등록」의 코드 칸(apps/seirocco/tt/ui.js codeInput)과 같은 규칙:
//   친 글자를 그대로 쓰지 않고 코드 글자로 바꿔 칸에 그린다 — 한글 자판으로 쳐도 같은 자리 알파벳(ㅅ → T, 「사」 → T K),
//   코드에 없는 글자(0 · O · 1 · I · L) · 기호 · 빈칸은 칸에 안 나온다. 여섯 글자까지.
import { normCode } from "./testmaker.js";
import { hangulToKeys } from "../apps/seirocco/tt/logic.js";

/** 입력란에 든 글자 → 코드 글자(대문자, 6자까지) */
export const codeFromKeys = (raw) => normCode(hangulToKeys(String(raw ?? "")));
/** 코드에 쓰지 않는 글자(0 · O · 1 · I · L)를 쳤는지 — 칸에 안 나온 까닭을 알려 주려고 */
export const droppedConfusable = (raw) => /[01OIL]/.test(hangulToKeys(String(raw ?? "")).toUpperCase());
/** 칸 여섯 개에 그릴 글자와 지금 칠 칸(0 ~ 5) */
export const boxesOf = (code) => { const c = normCode(code); return { chars: [0, 1, 2, 3, 4, 5].map((i) => c[i] || ""), cur: Math.min(c.length, 5), full: c.length === 6 }; };
