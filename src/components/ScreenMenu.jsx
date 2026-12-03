// 「🖥 화면」 단추 — 개념 화면 상단 바(FeatureBar)의 오른쪽, 다크/라이트 단추 옆.
// 누르면 작은 판이 열린다: ⛶ 전체 화면 · ↔ 넓게 보기(PC 모니터 폭) · ⟳ 눕히기(끔 · 시계 · 반시계) · 가 글자 크기.
// 휴대폰(좁고 손가락으로 누르는 화면)에서는 단추를 감춘다 — 설정이 켜져 있으면 끌 수 있게 그대로 보인다.
// 단축키(입력칸 밖에서): F 전체 화면 · W 넓게 보기 · R 눕히기 · − / + 글자 크기 — 개념 화면(ConceptViewer)이 받는다.
// props: view({ wide, rot, scale }) · onChange(patch) · fs(전체 화면인가) · onFs() · canWide(넓게 볼 만큼 넓은가)
import { useEffect, useRef, useState } from "react";
import { fsSupported, isCustom, SCALES } from "../lib/screenView";

const ROT_OPTS = [
  { v: 0, label: "끔" },
  { v: 90, label: "↻ 시계" },
  { v: -90, label: "↺ 반시계" },
];
const SCALE_LABEL = { 1: "보통", 1.2: "크게", 1.45: "아주 크게" };

export default function ScreenMenu({ view, onChange, fs, onFs, canWide }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  useEffect(() => {
    if (!open) return undefined;
    const out = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    const esc = (e) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("mousedown", out);
    document.addEventListener("touchstart", out, { passive: true });
    window.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("mousedown", out);
      document.removeEventListener("touchstart", out);
      window.removeEventListener("keydown", esc);
    };
  }, [open]);

  const on = isCustom(view) || fs;
  const wideOn = view.wide && canWide;
  return (
    <span ref={ref} className={"svm" + (on ? " force" : "")}>
      <style>{SVM_CSS}</style>
      <button className={"fb-ic svm-btn" + (on ? " on" : "")} aria-haspopup="true" aria-expanded={open}
        title="화면 — 전체 화면 · 넓게 보기 · 눕히기 · 글자 크기" aria-label="화면 설정" onClick={() => setOpen((v) => !v)}>
        🖥{on && <span className="svm-dot" aria-hidden="true" />}
      </button>
      {open && (
        <div className="svm-pop" role="dialog" aria-label="화면 설정">
          <p className="svm-h">화면</p>
          {fsSupported() && (
            <button className={"svm-row" + (fs ? " on" : "")} aria-pressed={fs} onClick={onFs}>
              <span>⛶ 전체 화면</span><kbd>F</kbd>
            </button>
          )}
          <button className={"svm-row" + (wideOn ? " on" : "")} aria-pressed={wideOn}
            disabled={!canWide && !view.wide} onClick={() => onChange({ wide: !view.wide })}>
            <span>↔ 넓게 보기</span><kbd>W</kbd>
          </button>
          <p className="svm-note">{canWide ? "모니터 폭에 맞춰 단락을 여러 줄로 펼쳐요" : "화면이 넓을 때(PC 모니터) 쓸 수 있어요"}</p>
          <div className="svm-sub"><span>⟳ 눕히기</span><kbd>R</kbd></div>
          <div className="svm-seg" role="group" aria-label="눕히기">
            {ROT_OPTS.map((o) => (
              <button key={o.v} className={view.rot === o.v ? "on" : ""} aria-pressed={view.rot === o.v}
                onClick={() => onChange({ rot: o.v })}>{o.label}</button>
            ))}
          </div>
          <p className="svm-note">모니터를 세워 두었다면 글이 똑바로 보이는 쪽을 고르세요</p>
          <div className="svm-sub"><span>가 글자 크기</span><kbd>− +</kbd></div>
          <div className="svm-seg" role="group" aria-label="글자 크기">
            {SCALES.map((s) => (
              <button key={s} className={view.scale === s ? "on" : ""} aria-pressed={view.scale === s}
                onClick={() => onChange({ scale: s })}>{SCALE_LABEL[s]}</button>
            ))}
          </div>
          {isCustom(view) && (
            <button className="svm-reset" onClick={() => onChange({ wide: false, rot: 0, scale: 1 })}>처음 화면으로</button>
          )}
        </div>
      )}
    </span>
  );
}

const SVM_CSS = `
.svm { position: relative; flex: none; display: none; }
@media (min-width: 700px), (pointer: fine) { .svm { display: block; } }
.svm.force { display: block; }
.svm-btn { position: relative; padding: 0; }
.svm-btn.on { border-color: var(--ac); }
.svm-dot { position: absolute; top: 4px; right: 4px; width: 7px; height: 7px; border-radius: 99px; background: var(--ac); }
.svm-pop { position: absolute; top: calc(100% + 8px); right: 0; z-index: 70; width: 256px; padding: 10px;
  background: var(--card); border: 1px solid var(--bd); border-radius: 14px; box-shadow: 0 10px 30px rgba(0,0,0,.18);
  display: flex; flex-direction: column; gap: 6px; text-align: left; }
.svm-h { margin: 0 0 2px 2px; font-size: 12px; font-weight: 800; color: var(--mut); letter-spacing: 1px; }
.svm-row { display: flex; align-items: center; justify-content: space-between; gap: 8px; width: 100%;
  height: 38px; padding: 0 12px; border-radius: 10px; border: 1px solid var(--bd); background: transparent;
  color: var(--ink); font-size: 13.5px; font-weight: 700; cursor: pointer; font-family: inherit; }
.svm-row.on { border-color: var(--ac); color: var(--ac); border-width: 2px; padding: 0 11px; }
.svm-row:disabled { opacity: .45; cursor: default; }
.svm-pop kbd { font: 700 11px/1 ui-monospace, SFMono-Regular, Menlo, monospace; color: var(--mut);
  border: 1px solid var(--bd); border-radius: 5px; padding: 3px 5px; }
.svm-sub { display: flex; align-items: center; justify-content: space-between; margin: 6px 2px 0;
  font-size: 13px; font-weight: 700; color: var(--ink); }
.svm-seg { display: flex; border: 1px solid var(--bd); border-radius: 10px; overflow: hidden; }
.svm-seg button { flex: 1; min-width: 0; height: 34px; border: 0; background: transparent; color: var(--mut);
  font-size: 12.5px; font-weight: 700; cursor: pointer; font-family: inherit; white-space: nowrap; }
.svm-seg button + button { border-left: 1px solid var(--bd); }
.svm-seg button.on { background: var(--ac); color: #fff; }
.fb-dark .svm-seg button.on { color: #08302B; }
.svm-note { margin: 0 2px; font-size: 11.5px; line-height: 1.45; color: var(--mut); }
.svm-reset { margin-top: 6px; height: 34px; border-radius: 10px; border: 1px dashed var(--bd); background: transparent;
  color: var(--ink); font-size: 12.5px; font-weight: 700; cursor: pointer; font-family: inherit; }
`;
