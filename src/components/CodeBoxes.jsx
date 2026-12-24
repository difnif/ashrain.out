// ashrain.out — 프린트 코드 칸 6개(3 - 3) (Park 2026-12-24: 「강사도구에서 프린트 등록할 때랑 동일하게 6칸짜리로」)
// 강사도구 코드 칸(apps/seirocco/tt/ui.js codeInput)과 같은 꼴 · 같은 규칙(lib/codebox.js):
//   입력란 하나를 칸들 위에 투명하게 겹쳐 두고, 친 글자를 바꿔 칸에 그린다 — 한글 자판으로 쳐도 같은 자리 알파벳, 코드에 없는 글자 · 기호는 칸에 안 나옴.
//   한글 조합 중에는 입력란 글자를 고치지 않는다(고치면 조합이 꼬여 끝 글자가 바뀐다) — 조합이 끝난 뒤에만 정리. 그래서 입력란은 React 가 값을 쥐지 않는다(defaultValue).
//   value: 코드(「ABC-DEF」 꼴도 됨) · onChange(코드 6자까지, 하이픈 없이). 붙여 넣기 · 지우기는 끝 글자부터.
import { Fragment, useEffect, useRef, useState } from "react";
import { normCode } from "../lib/testmaker";
import { codeFromKeys, droppedConfusable, boxesOf } from "../lib/codebox";

export const CODEBOX_CSS = `
.cbx { position:relative; display:inline-flex; align-items:center; gap:5px; align-self:flex-start; max-width:100%; }
.cbx .b { width:40px; height:48px; box-sizing:border-box; display:grid; place-items:center; font-size:22px; font-weight:800; line-height:1; border:1.5px solid var(--border); border-radius:10px; background:var(--surface2); color:var(--text); }
.cbx.on .b.cur { border-color:var(--accent); box-shadow:0 0 0 3px color-mix(in srgb, var(--accent) 22%, transparent); }
.cbx.on .b.cur:empty::after { content:""; width:2px; height:24px; background:var(--accent); animation:cbx-blink 1s steps(1) infinite; }
@keyframes cbx-blink { 50% { opacity:0; } }
.cbx.full .b { border-color: color-mix(in srgb, var(--accent) 70%, var(--border)); }
.cbx .d { font-size:22px; font-weight:800; color:var(--muted); margin:0 2px; }
.cbx .cbx-in { position:absolute; inset:0; width:100%; height:100%; min-width:0; margin:0; padding:0; border:0; border-radius:0; outline:0; background:transparent; color:transparent; caret-color:transparent;
  font-size:16px; font-weight:400; letter-spacing:0; text-transform:none; cursor:text; -webkit-text-fill-color:transparent; box-shadow:none; }
.cbx .cbx-in::selection { background:transparent; }
.cbx-h { display:block; font-size:12px; font-weight:600; color:var(--muted); line-height:1.5; }
@media (max-width:350px) { .cbx { gap:4px; } .cbx .b { width:34px; height:44px; font-size:20px; } }
`;

export default function CodeBoxes({ value = "", onChange, disabled = false, autoFocus = false, label = "프린트 코드 6글자" }) {
  const ref = useRef(null), composing = useRef(false), last = useRef(normCode(value));
  const [code, setCode] = useState(() => normCode(value));
  const [on, setOn] = useState(false);
  const [drop, setDrop] = useState(false);
  // 밖에서 값이 바뀌면(주소에 든 코드 · 비우기) 입력란과 칸에도
  useEffect(() => {
    const c = normCode(value), el = ref.current;
    last.current = c; setCode(c);
    if (el && !composing.current && codeFromKeys(el.value) !== c) el.value = c;
  }, [value]);
  /** 입력란에 든 것을 읽어 칸에 그리고, 달라졌으면 알린다. tidy 면 입력란도 코드 글자만 남게 정리 */
  const paint = (tidy) => {
    const el = ref.current;
    if (!el) return;
    const raw = el.value, c = codeFromKeys(raw);
    setCode(c);
    setDrop(raw !== c && droppedConfusable(raw));          // 코드에 없는 글자를 쳤을 때만 — 다음 글자를 치면 사라진다
    if (tidy && !composing.current && raw !== c) el.value = c;
    if (c !== last.current) { last.current = c; onChange?.(c); }
  };
  const toEnd = () => { const el = ref.current; if (!el || composing.current) return; const n = el.value.length; try { el.setSelectionRange(n, n); } catch { /* */ } };
  const { chars, cur, full } = boxesOf(code);
  return (
    <>
      <style>{CODEBOX_CSS}</style>
      <span className={`cbx${on ? " on" : ""}${full ? " full" : ""}`}>
        {chars.map((ch, i) => (
          <Fragment key={i}>
            {i === 3 && <span className="d" aria-hidden="true">-</span>}
            <span className={`b${i === cur ? " cur" : ""}`} aria-hidden="true">{ch}</span>
          </Fragment>
        ))}
        <input ref={ref} className="cbx-in" defaultValue={normCode(value)} disabled={disabled} autoFocus={autoFocus} aria-label={label}
          inputMode="text" lang="en" autoCapitalize="characters" autoComplete="off" autoCorrect="off" spellCheck={false} enterKeyHint="go"
          onCompositionStart={() => { composing.current = true; }}
          onCompositionEnd={() => { composing.current = false; setTimeout(() => paint(true), 0); }}
          onChange={(e) => { if (e.nativeEvent?.isComposing) composing.current = true; paint(!e.nativeEvent?.isComposing); }}
          onFocus={() => setOn(true)}
          onBlur={() => { composing.current = false; setOn(false); paint(true); }}
          onClick={toEnd}
          onKeyUp={(e) => { if (e.key && e.key.startsWith("Arrow")) toEnd(); }} />
      </span>
      {drop && <small className="cbx-h" role="status">코드에는 0 · O · 1 · I · L 이 없어요 — 비슷한 글자를 다시 확인해 주세요.</small>}
    </>
  );
}
