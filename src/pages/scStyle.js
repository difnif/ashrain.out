// 예상문제 페이지 공통 스타일 — Silcheon.jsx(실 · 의 · 장) 와 Gldacon.jsx(글다콘)가 함께 쓴다
export const SC_CSS = `
.sc-root { min-height: 100vh; background: var(--bg); color: var(--ink);
  font-family: 'Pretendard Variable', Pretendard, 'Malgun Gothic', system-ui, sans-serif;
  font-size: 15px; line-height: 1.55; -webkit-tap-highlight-color: transparent; }
.sc-root * { box-sizing: border-box; }
.sc-light { --bg:#F4F3EF; --card:#fff; --ink:#1D1F24; --mut:#6B6E76; --bd:#E2E0DA; --soft:#ECEBE6;
  --pri:#2F5597; --pri-soft:#E7EEFA; --warm:#B45309; --warm-soft:#FFF4E5; --ok:#2F8A5F; --ng:#C2412D; --stem:#F6F8FB; }
.sc-dark { --bg:#15161A; --card:#1E2026; --ink:#ECEBE7; --mut:#9A9CA4; --bd:#2E3038; --soft:#262830;
  --pri:#8AB0F0; --pri-soft:#22304A; --warm:#F0B46A; --warm-soft:#3A2D1C; --ok:#5CC28F; --ng:#EE7A66; --stem:#23262E; color-scheme: dark; }
.sc-wrap { max-width: 760px; margin: 0 auto; padding: 14px 16px 64px; }
.sc-head h1 { font-size: 21px; font-weight: 800; margin: 4px 0 0; letter-spacing: -.01em; }
.sc-head { position: relative; }
.sc-head h1 { display: flex; align-items: center; flex-wrap: wrap; gap: 6px; }
.sc-subj { display: inline-flex; gap: 4px; }
.sc-subj a { display: inline-grid; place-items: center; width: 24px; height: 24px; border-radius: 50%; font-size: 12px; font-weight: 700;
  color: var(--pri); background: var(--pri-soft); text-decoration: none; position: relative; }
.sc-subj a::before { content: ""; position: absolute; inset: -6px; }
.sc-subj a:active { opacity: .7; }
.sc-head p { color: var(--mut); font-size: 12.5px; margin: 2px 0 0; padding-right: 150px; }
.sc-ver { position: absolute; right: 0; bottom: 1px; font-size: 10.5px; color: var(--mut); opacity: .8; font-variant-numeric: tabular-nums;
  font-family: ui-monospace, Menlo, Consolas, monospace; background: var(--soft); border-radius: 6px; padding: 1px 6px; white-space: nowrap; }
.sc-bar { position: sticky; top: env(safe-area-inset-top, 0px); z-index: 5; background: var(--bg);
  margin: 10px -16px 0; padding: 10px 16px; border-bottom: 1px solid var(--bd); display: grid; grid-template-columns: minmax(0, 1fr); gap: 8px; }
.sc-seg { display: grid; grid-template-columns: repeat(var(--n, 2), minmax(0, 1fr)); background: var(--soft); border-radius: 12px; padding: 3px; gap: 3px; }
.sc-seg button { border: 0; background: transparent; color: var(--mut); font: inherit; font-weight: 700; font-size: 14px;
  padding: 8px 6px; border-radius: 9px; cursor: pointer; min-width: 0; overflow-wrap: anywhere; }
.sc-seg button[aria-pressed="true"] { background: var(--card); color: var(--ink); box-shadow: 0 1px 2px rgba(0,0,0,.12); }
.sc-seg.sub button { font-size: 13px; padding: 6px 3px; word-break: keep-all; }
.sc-seg button small { display: block; font-size: 10.5px; font-weight: 600; opacity: .75; margin-top: 1px; }
.sc-chips { display: flex; gap: 6px; flex-wrap: wrap; align-items: center; }
.sc-hide { order: 99; margin-left: auto; display: inline-flex; align-items: center; gap: 4px; font-size: 11.5px; font-weight: 700; color: var(--mut);
  cursor: pointer; user-select: none; letter-spacing: .02em; }
.sc-hide input { width: 14px; height: 14px; margin: 0; accent-color: var(--pri); }
@media (max-width: 359px) { .sc-chip { font-size: 12px; padding: 5px 9px; } .sc-chips { gap: 5px; } }
.sc-chip { border: 1.5px solid var(--bd); background: var(--card); color: var(--ink); font: inherit; font-weight: 700;
  font-size: 13px; padding: 6px 12px; border-radius: 999px; cursor: pointer; }
.sc-chip[aria-pressed="true"] { background: var(--pri); border-color: var(--pri); color: #fff; }
.sc-chip.sm { font-size: 12.5px; padding: 5px 10px; }
.sc-sel { width: 100%; font: inherit; font-size: 14px; padding: 8px 10px; border-radius: 10px; border: 1.5px solid var(--bd);
  background: var(--card); color: var(--ink); min-width: 0; }
.sc-note { color: var(--mut); font-size: 12.5px; }
.sc-row { display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-wrap: wrap; }
.sc-tog { display: flex; align-items: center; gap: 6px; font-size: 13px; color: var(--mut); cursor: pointer; }
.sc-card { background: var(--card); border: 1px solid var(--bd); border-radius: 14px; padding: 14px 15px; margin-top: 12px; min-width: 0; }
.sc-num { color: var(--pri); font-weight: 800; font-size: 13px; }
.sc-sec { color: var(--mut); font-size: 12px; margin-left: 6px; }
.sc-stem { background: var(--stem); border-left: 3px solid var(--pri); padding: 8px 11px; margin: 8px 0; font-size: 14px;
  white-space: pre-line; border-radius: 0 8px 8px 0; overflow-wrap: anywhere; }
.sc-q { font-weight: 700; margin-top: 4px; overflow-wrap: anywhere; }
.sc-tag { display: inline-block; font-size: 11px; font-weight: 800; padding: 1px 6px; border-radius: 4px; margin-right: 6px; vertical-align: 1px; }
.sc-ans { margin-top: 8px; overflow-wrap: anywhere; }
.sc-ans .sc-tag { background: var(--pri-soft); color: var(--pri); }
.sc-x { margin-top: 6px; color: var(--mut); font-size: 14px; overflow-wrap: anywhere; }
.sc-x .sc-tag { background: var(--warm-soft); color: var(--warm); }
.sc-src { margin-top: 8px; font-size: 12px; color: var(--mut); display: flex; flex-wrap: wrap; gap: 4px 10px; }
.sc-cover { margin-top: 8px; width: 100%; border: 1.5px dashed var(--bd); background: transparent; color: var(--mut);
  font: inherit; font-size: 13.5px; padding: 9px; border-radius: 10px; cursor: pointer; }
.sc-star { color: #c2410c; } .sc-warn { color: var(--ng); }
.sc-btn { border: 0; background: var(--pri); color: #fff; font: inherit; font-weight: 800; font-size: 15px;
  padding: 11px 16px; border-radius: 12px; cursor: pointer; }
.sc-btn.ghost { background: var(--soft); color: var(--ink); }
.sc-btn.ok { background: var(--ok); } .sc-btn.ng { background: var(--ng); }
.sc-btn:disabled { opacity: .45; cursor: default; }
.sc-btns { display: grid; grid-template-columns: repeat(var(--n, 2), minmax(0, 1fr)); gap: 8px; margin-top: 12px; }
.sc-prog { height: 6px; background: var(--soft); border-radius: 99px; overflow: hidden; margin-top: 12px; }
.sc-prog i { display: block; height: 100%; background: var(--pri); border-radius: 99px; transition: width .2s; }
.sc-ta { width: 100%; min-height: 84px; margin-top: 10px; font: inherit; font-size: 14.5px; padding: 10px 11px;
  border-radius: 10px; border: 1.5px solid var(--bd); background: var(--bg); color: var(--ink); resize: vertical; }
.sc-big { font-size: 40px; font-weight: 800; color: var(--pri); line-height: 1.1; }
.sc-mark { font-weight: 800; margin-left: 6px; } .sc-mark.o { color: var(--ok); } .sc-mark.x { color: var(--ng); }
.sc-list { margin-top: 6px; }
.sc-list button { display: block; width: 100%; text-align: left; border: 0; border-top: 1px solid var(--bd); background: transparent;
  color: var(--ink); font: inherit; font-size: 14px; padding: 9px 2px; cursor: pointer; overflow-wrap: anywhere; }
.sc-top { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-top: 12px; }
.sc-top b { font-size: 15px; } .sc-quit { border: 0; background: var(--soft); color: var(--ink); font: inherit; font-weight: 700; font-size: 13px; padding: 7px 12px; border-radius: 999px; cursor: pointer; }
.sc-mine { margin-top: 8px; background: var(--soft); border-radius: 10px; padding: 8px 10px; font-size: 14px; white-space: pre-wrap; overflow-wrap: anywhere; }
.sc-mine .sc-tag { background: var(--card); color: var(--mut); }
.sc-pick { display: grid; gap: 8px; margin-top: 12px; }
.sc-opt { text-align: left; border: 1.5px solid var(--bd); background: var(--card); color: var(--ink); font: inherit; padding: 11px 13px; border-radius: 12px; cursor: pointer; }
.sc-opt b { display: block; font-size: 15px; } .sc-opt span { color: var(--mut); font-size: 13px; }
.sc-opt[aria-pressed="true"] { border-color: var(--pri); background: var(--pri-soft); }
.sc-react { display: flex; align-items: flex-end; gap: 8px; margin-top: 12px; animation: sc-pop .28s ease-out; }
.sc-react img { width: 92px; height: 120px; object-fit: contain; flex: 0 0 auto; filter: drop-shadow(0 4px 8px rgba(0,0,0,.25)); animation: sc-hop .6s ease-out; }
.sc-bub { background: var(--card); color: var(--ink); border: 2px solid var(--c); border-radius: 16px 16px 16px 4px; padding: 10px 13px; font-weight: 800; font-size: 15px;
  box-shadow: 0 4px 12px rgba(0,0,0,.12); margin-bottom: 18px; overflow-wrap: anywhere; flex: 1 1 auto; min-width: 0; }
@keyframes sc-pop { from { opacity: 0; transform: translateY(12px); } to { opacity: 1; transform: none; } }
@keyframes sc-hop { 0% { transform: translateY(12px) scale(.9); } 55% { transform: translateY(-10px) scale(1.04); } 100% { transform: none; } }
.sc-dim { position: fixed; inset: 0; z-index: 60; background: rgba(0,0,0,.45); display: grid; place-items: center; padding: 16px; }
.sc-dlg { background: var(--card); color: var(--ink); border-radius: 16px; padding: 18px 16px 14px; width: min(100%, 380px); }
.sc-dlg h3 { margin: 0 0 6px; font-size: 17px; } .sc-dlg .sc-btns { grid-template-columns: minmax(0, 1fr); }
.sc-hero { display: flex; align-items: center; gap: 12px; }
.sc-hero img { width: 84px; height: 110px; object-fit: contain; flex: 0 0 auto; }
.sc-save { margin-top: 14px; border: 1.5px dashed var(--bd); border-radius: 12px; padding: 11px 12px; }
.sc-rate { display: inline-block; font-size: 12px; font-weight: 800; color: var(--ng); background: color-mix(in srgb, var(--ng) 14%, transparent); padding: 2px 8px; border-radius: 99px; }
/* 객관식 보기 — 고른 것 파랑 · 정답 초록 · 내가 고른 오답 빨강 */
.sc-kind { display: inline-block; font-size: 10.5px; font-weight: 800; padding: 1px 6px; border-radius: 4px; margin-left: 6px; background: var(--soft); color: var(--mut); vertical-align: 1px; }
.sc-kind.ms { background: var(--warm-soft); color: var(--warm); }
.sc-opts { display: grid; gap: 6px; margin-top: 10px; }
.sc-o { display: grid; grid-template-columns: 22px minmax(0, 1fr) auto; gap: 6px; align-items: baseline; text-align: left; width: 100%;
  border: 1.5px solid var(--bd); background: var(--card); color: var(--ink); font: inherit; font-size: 14.5px; line-height: 1.5; padding: 8px 10px; border-radius: 10px; min-width: 0; }
button.sc-o { cursor: pointer; } button.sc-o:disabled { cursor: default; opacity: 1; }
.sc-o .c { font-weight: 800; color: var(--mut); } .sc-o .tx { overflow-wrap: anywhere; min-width: 0; }
.sc-o .mk { font-size: 11px; font-weight: 800; padding: 1px 7px; border-radius: 99px; white-space: nowrap; align-self: center; }
.sc-o.sel { border-color: var(--pri); background: var(--pri-soft); } .sc-o.sel .c { color: var(--pri); }
.sc-o.ok { border-color: var(--ok); background: color-mix(in srgb, var(--ok) 12%, var(--card)); } .sc-o.ok .c { color: var(--ok); } .sc-o.ok .mk { background: var(--ok); color: #fff; }
.sc-o.ng { border-color: var(--ng); background: color-mix(in srgb, var(--ng) 10%, var(--card)); } .sc-o.ng .c { color: var(--ng); } .sc-o.ng .mk { background: var(--ng); color: #fff; }
.sc-o.sel:not(.ok):not(.ng) .mk { background: var(--pri); color: #fff; }
`;
