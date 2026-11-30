// ashrain.out — 해설 액자를 학생앱 한 화면으로 띄울 때의 바닥 크기(휴대폰에서도 누를 수 있게) — .csv 아래에만 듣는다
// 컨셉 문제 해설 영상(pages/sets/SetVideo.jsx) · 학교별 모의고사 해설 영상(pages/mock/MockLesson.jsx)이 같이 쓴다.
// 교실 모니터(cqw 쪽이 커서)에서는 그대로, 휴대폰에서는 단추 · 막대 · 목록 · 듀얼 판 조작 · 두 막대에 바닥 크기를 준다.
export const LESSON_PAGE_CSS = `
.csv .dsp-dots { display: none; }
/* 휴대폰에서도 누를 수 있게 — 조작 막대 · 둘째 줄 · 목록 · 듀얼 판 조작 · 두 막대에 바닥 크기(교실 모니터에선 cqw 쪽이 커서 그대로) */
.csv .dsp-ctl { gap: max(.5cqw, 2px); padding: max(.45cqw, 4px) max(.7cqw, 7px); top: max(2.4cqw, 10px); }
.csv .dsp-btn { width: max(3.5cqw, 38px); height: max(3.5cqw, 38px); font-size: max(1.65cqw, 18px); }
.csv .dsp-sep { height: max(2.2cqw, 20px); }
.csv .dsp-pctl { top: max(7.5cqw, 58px); gap: max(.4cqw, 4px); padding: max(.35cqw, 3px) max(.8cqw, 8px); }
.csv .dsp-pc .lb { font-size: max(1.1cqw, 11.5px); }
.csv .dsp-seg { padding: max(.25cqw, 2px); }
.csv .dsp-seg button { font-size: max(1.2cqw, 12.5px); padding: max(.55cqw, 6px) max(1.1cqw, 10px); }
.csv .dsp-chip { font-size: max(1.25cqw, 13px); padding: max(.45cqw, 5px) max(1.1cqw, 11px); }
.csv .dsp-chip.lsn-unit { font-size: max(1.15cqw, 12.5px); max-width: max(26cqw, 190px); }
.csv .dsp-paused { font-size: max(1.25cqw, 13px); padding: max(.3cqw, 3px) max(1.1cqw, 12px); }
.csv .dsp-prog { height: max(.22cqw, 3px); }
.csv .dsp-list-in { width: min(94%, max(78cqw, 340px)); padding: max(1.6cqw, 14px) max(1.8cqw, 14px); border-radius: max(1.6cqw, 14px); overscroll-behavior: contain;
  --lsn-pad: max(1.6cqw, 14px); }
.csv .dsp-list-h { font-size: max(1.6cqw, 16px); margin-bottom: max(.5cqw, 6px); gap: 12px; }
.csv .dsp-list-h button { font-size: max(1.7cqw, 18px); padding: 4px 8px; }
.csv .dsp-gal-sub { margin: 0 0 max(1.1cqw, 10px); font-size: max(1.05cqw, 12.5px); color: var(--soft); line-height: 1.5; }
.csv .dsp-grid { grid-template-columns: repeat(auto-fill, minmax(max(22cqw, 210px), 1fr)); gap: max(.8cqw, 8px); }
.csv .dsp-card { padding: max(.8cqw, 9px) max(1cqw, 10px); border-radius: max(1cqw, 10px); column-gap: max(.9cqw, 10px); row-gap: max(.25cqw, 3px); }
.csv .dsp-card .n { font-size: max(1.4cqw, 16px); min-width: 1.5em; text-align: center; font-variant-numeric: tabular-nums; }
.csv .dsp-card .e { color: var(--ink); font-size: max(1.12cqw, 13.5px); line-height: 1.35; word-break: keep-all; overflow-wrap: anywhere; }
.csv .dsp-card .m { color: var(--soft); font-weight: 600; font-size: max(.92cqw, 11.5px); display: flex; align-items: center; flex-wrap: wrap; }
.csv .lsn-sets { gap: max(.6cqw, 6px); }
.csv .lsn-set { padding: max(.6cqw, 7px) max(.8cqw, 9px); border-radius: max(.9cqw, 9px); font-size: max(1.1cqw, 13px); }
.csv .lsn-grp { font-size: max(.95cqw, 12px); }
/* 듀얼 판 */
.csv .lsn-pane-ctl .dsp-btn { width: max(3cqw, 34px); height: max(3cqw, 34px); font-size: max(1.45cqw, 16px); }
.csv .lsn-pane-ctl .dsp-seg button { font-size: max(1.05cqw, 11.5px); padding: max(.45cqw, 5px) max(.85cqw, 8px); }
.csv .lsn-pane-ctl .dsp-chip.lsn-unit { font-size: max(1.05cqw, 12px); max-width: max(22cqw, 150px); }
.csv .lsn-pane-list .dsp-chip { font-size: max(1.05cqw, 12px); }
.csv .lsn-pane-list .dsp-list-in { width: max(46.5cqw, 300px); max-width: 96%; }
.csv .lsn-swap { width: max(4.4cqw, 40px); height: max(4.4cqw, 40px); margin: calc(max(4.4cqw, 40px) / -2) 0 0 calc(max(4.4cqw, 40px) / -2); }
/* 두 막대 */
.csv .scb-long { height: max(3.6cqw, 30px); }
.csv .scb-long .tr { height: max(.5cqw, 5px); }
.csv .scb-long .tl { font-size: max(.82cqw, 10px); top: max(1.05cqw, 9px); }
.csv .scb-short { width: max(3.6cqw, 30px); }
.csv .scb-short .tr { width: max(.5cqw, 5px); }
.csv .scb-knob { width: max(2.5cqw, 22px); height: max(2.5cqw, 22px); margin: calc(max(2.5cqw, 22px) / -2) 0 0 calc(max(2.5cqw, 22px) / -2); font-size: max(1.05cqw, 11px); }
.csv .scb-short .scb-knob { width: max(1.9cqw, 18px); height: max(1.9cqw, 18px); margin: calc(max(1.9cqw, 18px) / -2) 0 0 calc(max(1.9cqw, 18px) / -2); }
.csv .scb-tip { font-size: max(1.1cqw, 12px); }
@media (max-width: 640px) {
  .csv .dsp-pctl { flex-wrap: wrap; justify-content: center; white-space: normal; width: max-content; max-width: 94%; border-radius: 18px; row-gap: 4px; }
}
.csv-wait { position: absolute; inset: 0; display: grid; place-items: center; color: var(--soft); font-size: max(1.6cqw, 15px); font-weight: 700; }
.csv-rot { position: absolute; left: 50%; bottom: max(18px, env(safe-area-inset-bottom)); transform: translateX(-50%); z-index: 4; display: none;
  white-space: nowrap; font-size: 13px; font-weight: 700; color: var(--soft); background: var(--chip); border: 1px solid var(--chipbd);
  border-radius: 999px; padding: 6px 14px; pointer-events: none; }
@media (orientation: portrait) and (max-width: 900px) { .csv-rot { display: block; } }
`;
