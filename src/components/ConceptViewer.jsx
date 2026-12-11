import { useState, useRef, useEffect, useLayoutEffect, useCallback, useMemo, lazy, Suspense } from "react";
import { getConcept, getAdoptedQna, askQuestion, listConcepts } from "../lib/concepts";
import { supabase } from "../supabaseClient";
import { qcode } from "../lib/qcode";
import QuestionChat from "./QuestionChat";
import NumLinePanel from "./NumLinePanel";   // 「수직선 세트」 패널(kind numline — 문장 · 컬러 수직선 · 부등호 카드, 2026-12-11)
import { AnimScene } from "./AnimFigure";
import { FigModeContext } from "./StageFigure";
import ReviewMode from "./ReviewMode";
import FeatureBar, { FbAct } from "./FeatureBar";
import ScreenMenu from "./ScreenMenu";
import { getRecentConcepts, recentIds, pushRecentConcept } from "../lib/review";
import { avForBlock, avMarker } from "../lib/conceptAv";
import { defBlockFor, withDefBlock } from "../lib/conceptDefs";
import { CONCEPT_UNIT_NAMES } from "../lib/items";
import { loadView, saveView, normView, nextRot, stepScale, WIDE_MIN, fsActive, fsSupported, toggleFs,
  setScrollHost, hostScrollTo, hostScrollTop, hostViewH, localEdges } from "../lib/screenView";
import { getRead, markSeen, setLast, markDone, progressOf, readingStats, DONE_FRAC } from "../lib/conceptRead";
import { initReads, pullRead, queuePush } from "../lib/conceptReadSync";

// 움직이는 예시(해설 액자와 같은 판서 재생기) — 예시가 붙은 단락이 있을 때만 그림 엔진을 받는다
const ConceptAv = lazy(() => import("./ConceptAv"));
function AvSlot({ ids, theme }) {
  if (!ids?.length) return null;
  return <Suspense fallback={<div className="cv-avwait" />}><ConceptAv ids={ids} theme={theme} /></Suspense>;
}

// 개념 뷰어: concepts.blocks(jsonb) 렌더링 + 채택 QnA 말풍선 + 질문 접수 + 복습 모드(Ⓓ 적립)
// props: conceptId, theme('light'|'dark')  — #/c/<id>?review=1 이면 복습 모드로 연다
// 움직이는 예시: lib/conceptAv.js 가 정한 단락 끝(접기 칸 위)에 재생 카드(ConceptAv) · 글줄 「[[av:예시 id]]」 한 줄이면 그 자리에
// 그림설명 모드는 테마 귀속(다크=그림/라이트=수식) — 09-18 확정, A/B 토글 없음
// 「🖥 화면」(ScreenMenu · lib/screenView.js): 전체 화면 · 넓게 보기(모니터 폭에 단락을 여러 줄로) · 눕히기(통째로 90° — 세운 모니터용) · 글자 크기
// 읽기 길잡이(lib/conceptRead.js · 12-04): 맨 위 읽은 만큼 막대 · 표지의 읽는 시간 · 「지난번엔 ○○까지」 이어 읽기 ·
//   오른쪽 아래 📖 단락 차례(본 단락 ✓ · 지금 단락 · 누르면 그 단락으로) · 끝 카드(읽은 만큼 고리 → 예제·유제 · 복습 퀴즈 · 다음 개념).
//   단락은 화면에 반 넘게 1.5초 머물면 「봄」, 단락의 60% 이상을 보고 끝 카드까지 오면 「끝까지 읽음」(개념 목록에 ✓).
//   이 기기에 먼저 적고 몇 초 모아 서버(concept_reads)로 보낸다(lib/conceptReadSync.js · 12-04) — 다른 기기에서 본 단락 · 더 나중에 읽던 자리도 받아 보여 준다.
//   단축키 J / K = 다음 / 앞 단락

const TONES = {
  teal:  { l: ["#F0FDFA","#99F6E4","#0F766E","#0D9488","#CCFBF1"], d: ["#0E2B27","#1E4C44","#5EEAD4","#14B8A6","#134E48"] },
  amber: { l: ["#FFFBEB","#FDE68A","#B45309","#F59E0B","#FEF3C7"], d: ["#2B230D","#584717","#FCD34D","#F59E0B","#4A3B10"] },
  coral: { l: ["#FEF2F2","#FECACA","#DC2626","#EF4444","#FEE2E2"], d: ["#2C1414","#5C2626","#FCA5A5","#EF4444","#4C1D1D"] },
  violet:{ l: ["#F5F3FF","#DDD6FE","#6D28D9","#8B5CF6","#EDE9FE"], d: ["#1E1533","#3E2D63","#C4B5FD","#8B5CF6","#332557"] },
  slate: { l: ["#FFFFFF","#E2E8F0","#334155","#475569","#E2E8F0"], d: ["#16181D","#2A2E36","#CBD5E1","#64748B","#262B33"] },
};
// 본문 16px(휴대폰에서 한글 긴 글을 읽는 바탕 크기) · 행간 1.75 — 12-04 가독성 점검(전엔 14.5px · 1.65)
const SIZES = { sm: { pad: 14, body: 14.5, head: 16 }, md: { pad: 18, body: 16, head: 18 }, lg: { pad: 24, body: 18, head: 21 } };

function tone(t, theme) {
  const [bg, border, text, solid, hl] = (TONES[t] || TONES.slate)[theme === "dark" ? "d" : "l"];
  return { bg, border, text, solid, hl };
}

const CSS = `
.cv-figmode { display: flex; justify-content: flex-end; align-items: center; gap: 4px; margin: 10px 0 2px; }
.cv-fm-label { font-size: 12px; color: var(--mut,#8A929C); margin-right: 4px; }
.cv-fm { border: 1px solid var(--bd,#DFE3E8); background: var(--card,#fff); color: var(--mut,#8A929C);
  border-radius: 999px; font-size: 12.5px; font-weight: 800; padding: 6px 13px; cursor: pointer; min-width: 36px; }
.cv-fm.on { color: var(--ac,#0DA95F); border-color: var(--ac,#0DA95F); }
.cv-root { min-height: 100vh; padding: 24px 12px; box-sizing: border-box; overflow-wrap: break-word;
  font-family: 'Pretendard Variable', Pretendard, 'Malgun Gothic', system-ui, sans-serif; }
/* 휴대폰 폭 지키기 — 넓은 표 · 긴 낱말(영어 낱말 묶음 · 긴 수 · 식) · 긴 칩이 열 폭을 화면 밖으로 밀지 않게.
   격자 열은 minmax(0, 1fr) 로(1fr 은 내용의 최소 폭 아래로 줄지 않아 표 하나가 모든 단락을 화면 밖으로 민다),
   글은 넘칠 때만 아무 데서나 끊고(anywhere — 한글 줄바꿈은 그대로), 표는 표 칸 안에서만 옆으로 민다. */
.cv-root.cv-review { padding-bottom: 110px; }   /* 복습 모드 고정 하단 바가 꼬리를 가리지 않게 */
.cv-root * { box-sizing: border-box; }
.cv-light { background: #EDEFF2; --surface: #F8FAFC; --surface-bd: #E2E8F0; --ink: #1F2937; --mut: #64748B;
  --head-bg: linear-gradient(135deg, #115E59, #0F766E 55%, #134E4A); --bubble: #1E293B; --bubble-tx: #F1F5F9; }
.cv-dark { background: #0B0C0F; --surface: #111318; --surface-bd: #23262D; --ink: #E2E8F0; --mut: #8B95A3;
  --head-bg: linear-gradient(135deg, #0D2B28, #123B36 55%, #0A1F1C); --bubble: #262B33; --bubble-tx: #E5E9F0; }
.cv-wrap { max-width: 768px; margin: 0 auto; min-width: 0; }
.cv-cover { position: relative; border-radius: 16px 16px 0 0; overflow: hidden; background: var(--head-bg); }
.cv-cover-body { position: relative; padding: 22px 20px; color: #fff; overflow-wrap: anywhere; }
.cv-eyebrow { font-size: 11px; letter-spacing: 2px; color: #99F6E4; font-weight: 700; margin: 0; }
.cv-crumb { cursor: pointer; text-decoration: underline; text-underline-offset: 3px; }
.cv-backlist { position: absolute; top: 14px; right: 14px; background: rgba(255,255,255,.16);
  border: 1px solid rgba(255,255,255,.4); color: #fff; border-radius: 999px; font-size: 12px;
  font-weight: 700; padding: 6px 12px; cursor: pointer; }
.cv-pn { display: flex; border: 1px solid rgba(127,127,127,.3); border-radius: 12px; overflow: hidden;
  max-width: 768px; margin-left: auto; margin-right: auto; }
.cv-pnbtn { flex: 1; background: transparent; border: none; padding: 13px 12px; font-size: 12.5px;
  color: var(--ink); cursor: pointer; text-align: left; min-width: 0; overflow: hidden;
  text-overflow: ellipsis; white-space: nowrap; }
.cv-pnbtn b { margin: 0 3px; }
.cv-pnbtn.r { text-align: right; border-left: 1px solid rgba(127,127,127,.3); }
.cv-pnbtn:disabled { opacity: .35; cursor: default; }
.cv-title { font-size: 25px; font-weight: 800; margin: 4px 0 0; }
.cv-subtitle { font-size: 14px; color: rgba(240,253,250,.85); margin: 4px 0 0; }
.cv-main { background: var(--surface); border: 1px solid var(--surface-bd); border-top: none;
  border-radius: 0 0 16px 16px; padding: 22px 16px; display: grid; grid-template-columns: minmax(0, 1fr); gap: 24px; }
.cv-main > * { min-width: 0; }
/* 1행 1박스 원칙 — 반쪽 배치 제거 */
.cv-bh { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-bottom: 8px; }
.cv-bh-l { display: flex; align-items: center; gap: 8px; min-width: 0; }
.cv-icon { width: 28px; height: 28px; border-radius: 9999px; display: flex; align-items: center; justify-content: center;
  font-size: 15px; flex-shrink: 0; border: 1px solid; }
.cv-label { font-size: 12.5px; font-weight: 800; letter-spacing: .6px; margin: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.cv-card { overflow: hidden; border-radius: 12px; border: 1px solid; overflow-wrap: break-word; overflow-wrap: anywhere; }
.cv-p { line-height: 1.75; margin: 0 0 10px; word-break: keep-all; overflow-wrap: anywhere; } .cv-p:last-child { margin-bottom: 0; }
.cv-chips { display: flex; flex-wrap: wrap; gap: 4px; margin-top: 4px; }
.cv-chip { min-width: 32px; min-height: 30px; padding: 5px 10px; border-radius: 6px; color: #fff; box-sizing: border-box;
  font-size: 13.5px; font-weight: 700; display: inline-flex; align-items: center; justify-content: center;
  line-height: 1.35; text-align: center; max-width: 100%; }   /* 긴 칩은 칩 안에서 줄을 바꾼다(전엔 한 줄 고정이라 오른쪽으로 삐져나왔다) */
.cv-chiplab { margin: 12px 0 0; font-size: 12px; color: var(--mut); }
.cv-warn { display: flex; gap: 10px; margin-bottom: 10px; } .cv-warn:last-child { margin-bottom: 0; }
.cv-warn > .cv-p { flex: 1; min-width: 0; }
.cv-bang { margin-top: 3px; flex-shrink: 0; width: 20px; height: 20px; border-radius: 9999px; color: #fff;
  font-size: 11px; font-weight: 700; display: flex; align-items: center; justify-content: center; }
.cv-avwait { margin: 14px 0 2px; height: 120px; border-radius: 14px; background: rgba(127,127,127,.08); }
.cv-fig { margin: 12px 0 0; } .cv-fig img { width: 100%; max-height: 256px; object-fit: contain; border-radius: 8px; display: block; }
.cv-fig figcaption { margin-top: 4px; font-size: 12px; color: var(--mut); text-align: center; }
.cv-panelbar { display: flex; flex-wrap: wrap; gap: 7px; margin-top: 12px; }
.cv-pbtn { background: transparent; border-style: solid; border-radius: 999px;
  font-size: 13.5px; font-weight: 700; padding: 8px 14px; cursor: pointer; transition: all .15s ease; }
.cv-pbtn.on { font-weight: 800; }
.cv-panel { margin-top: 10px; border-style: solid; border-radius: 12px; padding: 12px 14px 13px;
  background: rgba(127,127,127,.03); }
.cv-ph { display: flex; align-items: center; margin: 0 0 9px; }
.cv-picon { width: 26px; height: 26px; border-radius: 8px; border: 1px solid; display: flex;
  align-items: center; justify-content: center; font-size: 14px; }
.cv-pfold { margin-left: auto; width: 26px; height: 26px; border-radius: 8px; border: 1px solid;
  background: transparent; cursor: pointer; font-size: 11px; line-height: 1; padding: 0; }
.cv-panel .cv-p { margin: 0 0 9px; }
.cv-panel .cv-p:last-child { margin-bottom: 0; }
.cv-grid { display: flex; flex-wrap: wrap; gap: 6px; }
.cv-gitem { border: 1px solid var(--bd); border-radius: 8px; padding: 5px 9px; font-size: 13.5px;
  color: var(--ink); background: var(--card); line-height: 1.5; }
.cv-plinks { display: flex; flex-wrap: wrap; gap: 7px; margin-top: 10px; }
.cv-plink { background: var(--card); border: 1.5px solid var(--ac); border-radius: 10px; color: var(--ac);
  font-size: 13.5px; font-weight: 800; padding: 8px 12px; cursor: pointer; }
.cv-extwrap { margin: 18px auto 0; max-width: 768px; }
.cv-twrap { overflow-x: auto; margin-top: 8px; -webkit-overflow-scrolling: touch; overscroll-behavior-x: contain; }
.cv-table { width: 100%; border-collapse: collapse; font-size: 13.5px; overflow-wrap: break-word; }
.cv-table th, .cv-table td { border: 1px solid var(--bd); padding: 6px 9px; color: var(--ink); text-align: left; line-height: 1.55; }
/* 머리줄 · 첫 열(용어)은 낱말을 쪼개지 않는다 — 전엔 한 줄 고정(nowrap)이라 47자짜리 첫 칸이 표를 600px 로 늘렸다 */
.cv-table th { background: rgba(127,127,127,.07); font-weight: 800; word-break: keep-all; }
.cv-table td:first-child { word-break: keep-all; min-width: 3.2em; }
.cv-sp { height: 10px; }
.cv-qcode { font-size: 10.5px; font-weight: 800; letter-spacing: .5px; color: var(--mut);
  opacity: .8; align-self: center; margin-right: 7px; white-space: nowrap; }
.cv-qmark { position: relative; width: 34px; height: 34px; border-radius: 9999px; font-size: 15px; font-weight: 700;
  text-decoration: none; box-sizing: border-box;
  flex-shrink: 0; cursor: pointer; display: flex; align-items: center; justify-content: center;
  background: transparent; color: #14B8A6; border: 2px solid #2DD4BF; }
.cv-qmark.on { background: #0D9488; color: #fff; }
.cv-qbadge { position: absolute; top: -5px; right: -5px; width: 16px; height: 16px; border-radius: 9999px;
  background: #EF4444; color: #fff; font-size: 10px; display: flex; align-items: center; justify-content: center; }
.cv-bubblewrap { position: relative; margin-top: 12px; }
.cv-tail { position: absolute; top: -7px; right: 16px; width: 14px; height: 14px; transform: rotate(45deg); background: var(--bubble); }
.cv-bubble { border-radius: 12px; background: var(--bubble); color: var(--bubble-tx); padding: 16px; }
.cv-btag { font-size: 11px; letter-spacing: 1px; color: #5EEAD4; font-weight: 700; }
.cv-close { background: none; border: none; color: #94A3B8; cursor: pointer; font-size: 14px; padding: 2px 4px; }
.cv-q { font-weight: 700; font-size: 15px; margin: 0; } .cv-a { margin: 4px 0 12px; font-size: 14.5px; line-height: 1.7; opacity: .9; }
.cv-ask { display: flex; gap: 6px; margin-top: 10px; }
.cv-ask input { flex: 1; min-width: 0; background: rgba(255,255,255,.08); border: 1px solid rgba(255,255,255,.15);
  border-radius: 8px; color: inherit; font-size: 13px; padding: 8px 10px; outline: none; }
.cv-ask button { background: #0D9488; color: #fff; border: none; border-radius: 8px; font-size: 12.5px;
  font-weight: 700; padding: 8px 12px; cursor: pointer; }
.cv-btn { margin-top: 12px; padding: 8px 16px; border-radius: 8px; border: none; color: #fff;
  font-size: 13px; font-weight: 700; cursor: pointer; }
.cv-anschips { margin-top: 12px; display: flex; flex-wrap: wrap; gap: 8px; }
.cv-anschip { padding: 8px 12px; border-radius: 8px; border: 1px solid; font-size: 13.5px; max-width: 100%; box-sizing: border-box; }
.cv-footer { display: flex; justify-content: space-between; gap: 10px; font-size: 12px; color: var(--mut); padding-top: 4px; overflow-wrap: anywhere; }
mark.cv-hl { border-radius: 4px; padding: 1px 4px; }
/* ── 「🖥 화면」 ── 눕히기: 평소에는 상자를 만들지 않는 두 겹(display: contents)이, 눕히면 화면을 덮는 돌린 틀(바깥) ·
   그 안에서 스크롤되는 칸(안쪽)이 된다. 바깥이 돌아가 있어 안의 position: fixed(질문창 · 복습 하단 바 · 그림 크게 보기)도
   돌린 틀 기준으로 붙는다. 90° = 글 위쪽이 화면 오른쪽(모니터를 반시계로 세움), −90° = 글 위쪽이 화면 왼쪽(시계로 세움) */
.sv-frame, .sv-scroll { display: contents; }
.sv-frame.sv-rot { display: block; position: fixed; top: 0; left: 0; z-index: 1; overflow: hidden;
  width: 100vh; height: 100vw; width: 100dvh; transform-origin: 0 0; }
.sv-frame.sv-r90 { transform: translateX(100vw) rotate(90deg); }
.sv-frame.sv-r270 { transform: translateY(100vh) rotate(-90deg); transform: translateY(100dvh) rotate(-90deg); }
.sv-frame.sv-rot > .sv-scroll { display: block; position: absolute; inset: 0; overflow-x: hidden; overflow-y: auto;
  overscroll-behavior: contain; -webkit-overflow-scrolling: touch; outline: none; }
.sv-frame.sv-rot .cv-root { min-height: 100%; }
/* 넓게 보기: 본문 폭 제한을 풀고 단락을 모니터 폭에 맞춰 여러 줄(행 순서: 왼쪽 → 오른쪽, 다음 줄)로. 복습은 한 줄 그대로 */
.cv-root.cv-wide { padding: 24px 24px; }
.cv-wide .cv-wrap, .cv-wide .cv-pn, .cv-wide .cv-extwrap { max-width: 2560px; }
.cv-wide:not(.cv-review) .cv-main { grid-template-columns: repeat(auto-fill, minmax(min(100%, 460px), 1fr)); align-items: start; gap: 18px 20px; padding: 24px 22px; }
.cv-wide:not(.cv-review) .cv-main > .cv-full { grid-column: 1 / -1; }
.cv-wide.cv-review .cv-wrap { max-width: 980px; }
/* ── 읽기 길잡이 — 맨 위 읽은 만큼 막대 · 표지의 읽는 시간 · 이어 읽기 · 📖 단락 차례 · 끝 카드 ── */
.cv-prog { position: fixed; top: 0; left: 0; height: 3px; z-index: 70; pointer-events: none;
  background: linear-gradient(90deg, #14B8A6, #F59E0B); border-radius: 0 3px 3px 0; transition: width .25s linear; }
.cv-meta { display: flex; flex-wrap: wrap; gap: 6px; margin: 12px 0 0; }
.cv-meta span { font-size: 12.5px; font-weight: 700; color: #F0FDFA; background: rgba(255,255,255,.14);
  border: 1px solid rgba(255,255,255,.22); border-radius: 999px; padding: 4px 10px; }
.cv-meta span.done { background: rgba(250,204,21,.24); border-color: rgba(250,204,21,.65); }
.cv-resume { display: flex; align-items: center; gap: 8px 10px; flex-wrap: wrap; padding: 12px 14px; border-radius: 12px;
  border: 1.5px dashed #14B8A6; background: rgba(20,184,166,.08); color: var(--ink); font-size: 14.5px; line-height: 1.5; }
.cv-resume b { color: #0D9488; } .cv-dark .cv-resume b { color: #5EEAD4; }
.cv-resume .go { margin-left: auto; background: #0D9488; color: #fff; border: none; border-radius: 999px; padding: 9px 15px;
  font-size: 13.5px; font-weight: 800; cursor: pointer; }
.cv-resume .x { background: none; border: none; color: var(--mut); font-size: 15px; cursor: pointer; padding: 6px 8px; }
.cv-toc { position: fixed; right: 14px; bottom: 16px; z-index: 66; display: flex; flex-direction: column; align-items: flex-end; gap: 8px;
  font-family: 'Pretendard Variable', Pretendard, system-ui, sans-serif; }
.cv-tocbtn { display: inline-flex; align-items: center; gap: 7px; height: 44px; padding: 0 15px; border-radius: 999px; cursor: pointer;
  background: var(--surface); color: var(--ink); border: 1.5px solid var(--surface-bd); box-shadow: 0 6px 18px rgba(0,0,0,.18);
  font-size: 14px; font-weight: 800; font-family: inherit; }
.cv-tocbtn i { font-style: normal; color: #0D9488; } .cv-dark .cv-tocbtn i { color: #5EEAD4; }
.cv-tocbar { width: 48px; height: 5px; border-radius: 9px; background: rgba(127,127,127,.25); overflow: hidden; }
.cv-tocbar b { display: block; height: 100%; background: #14B8A6; transition: width .3s ease; }
.cv-toclist { width: min(300px, calc(100vw - 28px)); max-height: min(62vh, 520px); overflow-y: auto; padding: 8px;
  background: var(--surface); border: 1.5px solid var(--surface-bd); border-radius: 16px; box-shadow: 0 12px 32px rgba(0,0,0,.24); }
.cv-tochead { display: flex; justify-content: space-between; align-items: baseline; padding: 6px 8px 8px; font-size: 13px; color: var(--mut); font-weight: 700; }
.cv-tocit { display: flex; align-items: center; gap: 9px; width: 100%; min-height: 42px; padding: 8px 10px; border: none; border-radius: 10px;
  background: transparent; color: var(--ink); font-size: 14px; text-align: left; cursor: pointer; line-height: 1.35; font-family: inherit; }
.cv-tocit:hover { background: rgba(127,127,127,.1); }
.cv-tocit.cur { background: rgba(20,184,166,.13); font-weight: 800; }
.cv-tocit .st { flex: none; width: 24px; height: 24px; border-radius: 999px; display: inline-flex; align-items: center; justify-content: center;
  font-size: 12px; font-weight: 800; border: 1.5px solid rgba(127,127,127,.4); color: var(--mut); }
.cv-tocit .st.seen { background: #14B8A6; border-color: #14B8A6; color: #fff; }
.cv-tocit .lb { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.cv-fin { border-radius: 16px; padding: 20px 18px; border: 1.5px solid #14B8A6; color: var(--ink);
  background: linear-gradient(160deg, rgba(20,184,166,.10), rgba(245,158,11,.08)); }
.cv-fin-top { display: flex; align-items: center; gap: 16px; }
.cv-fin-ring { flex: none; width: 64px; height: 64px; }
.cv-fin h3 { margin: 0; font-size: 18px; font-weight: 800; line-height: 1.35; word-break: keep-all; }
.cv-fin p { margin: 4px 0 0; font-size: 14px; color: var(--mut); line-height: 1.55; word-break: keep-all; }
.cv-fin-acts { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 180px), 1fr)); gap: 8px; margin-top: 16px; }
.cv-fin-acts a, .cv-fin-acts button { display: flex; align-items: center; justify-content: center; gap: 6px; min-height: 50px; padding: 10px 12px;
  border-radius: 12px; font-size: 15px; font-weight: 800; text-decoration: none; cursor: pointer; border: 1.5px solid var(--surface-bd);
  background: var(--surface); color: var(--ink); text-align: center; line-height: 1.3; font-family: inherit; word-break: keep-all; }
.cv-fin-acts .pri { background: #0D9488; border-color: #0D9488; color: #fff; }
.cv-fin .cv-fin-tip { margin-top: 12px; font-size: 12.5px; }
@media (prefers-reduced-motion: reduce) { .cv-prog, .cv-tocbar b { transition: none; } }
@media print { .cv-prog, .cv-toc, .cv-resume { display: none; } }
`;

function Rich({ text, tn, theme }) {
  const t = tone(tn, theme);
  const parts = String(text).split(/(\*\*(?:(?!\*\*).)+\*\*|==(?:(?!==).)+==|\[\[\w+:[^\]]+\]\])/g);
  return (<>{parts.map((p, i) => {
    if (/^\*\*(?:(?!\*\*).)+\*\*$/.test(p)) return <b key={i} style={{ color: "var(--ink)" }}>{p.slice(2,-2)}</b>;
    if (/^==(?:(?!==).)+==$/.test(p)) return <mark key={i} className="cv-hl" style={{ background: t.hl, color: "var(--ink)" }}>{p.slice(2,-2)}</mark>;
    const m = p.match(/^\[\[(\w+):([^\]]+)\]\]$/);
    if (m && TONES[m[1]]) return <span key={i} style={{ fontWeight: 700, color: tone(m[1], theme).text }}>{m[2]}</span>;
    return <span key={i}>{p}</span>;
  })}</>);
}

function Panels({ panels, figure, conceptId, blockId, isAdmin, theme, sz }) {
  const [open, setOpen] = useState({});
  if (!panels?.length) return null;
  const PTONES = ["amber", "teal", "coral", "slate"];
  const toggle = (id) => setOpen((s) => ({ ...s, [id]: !s[id] }));
  return (
    <>
      <div className="cv-panelbar">
        {panels.map((p, pi) => {
          const t = tone(p.tone || PTONES[pi % PTONES.length], theme);
          const on = !!open[p.id];
          return (
            <button key={p.id} className={"cv-pbtn" + (on ? " on" : "")}
              style={{
                borderColor: on ? t.solid : t.border,
                borderWidth: on ? 2 : 1.5,
                color: on ? t.text : "var(--mut)",
                background: on ? t.bg : "transparent",
              }}
              onClick={() => toggle(p.id)}>
              {p.title} {on ? "▴" : "▾"}
            </button>
          );
        })}
      </div>
      {panels.map((p, pi) => {
        if (!open[p.id]) return null;
        const t = tone(p.tone || PTONES[pi % PTONES.length], theme);
        const icon = p.icon || p.title.trim().split(" ")[0];
        return (
          <div key={p.id} className="cv-panel" style={{ borderColor: t.solid, borderWidth: 1.5 }}>
            <div className="cv-ph">
              <span className="cv-picon" style={{ background: t.bg, borderColor: t.border }}>{icon}</span>
              <button className="cv-pfold" style={{ color: t.solid, borderColor: t.border }}
                aria-label="접기" title="접기" onClick={() => toggle(p.id)}>▲</button>
            </div>
            {(p.lines || []).map((l, i) => {
              if (l === "") return <div key={i} className="cv-sp" />;
              const fm = typeof l === "string" && l.match(/^\[\[fig:([\w-]+)\]\]$/);
              if (fm) return <AnimScene key={i} sceneId={fm[1]} figure={figure} conceptId={conceptId} blockId={blockId} isAdmin={isAdmin} theme={theme} />;
              const am = avMarker(l);
              if (am) return <AvSlot key={i} ids={am} theme={theme} />;
              return <p key={i} className="cv-p" style={{ fontSize: (sz?.body || 15) - 0.5, color: "var(--ink)" }}><Rich text={l} tn={p.tone || PTONES[pi % PTONES.length]} theme={theme} /></p>;
            })}
            {p.kind === "table" && p.table && (
              <div className="cv-twrap">
                <table className="cv-table">
                  <thead><tr>{p.table.headers.map((h, i) => <th key={i}>{h}</th>)}</tr></thead>
                  <tbody>
                    {p.table.rows.map((r, ri) => (
                      <tr key={ri}>{r.map((c, ci) => <td key={ci}><Rich text={String(c)} tn={p.tone || "slate"} theme={theme} /></td>)}</tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            {p.kind === "grid" && (
              <div className="cv-grid">{(p.items || []).map((it, i) => <span key={i} className="cv-gitem"><Rich text={it} tn={p.tone || "slate"} theme={theme} /></span>)}</div>
            )}
            {p.kind === "numline" && p.src && <NumLinePanel src={p.src} theme={theme} />}
            {p.links?.length > 0 && (
              <div className="cv-plinks">
                {p.links.map((lk) => (
                  <button key={lk.id} className="cv-plink" onClick={() => (location.hash = `#/c/${encodeURIComponent(lk.id)}`)}
                    style={{ borderColor: t.solid, color: t.text }}>
                    {lk.label} →
                  </button>
                ))}
              </div>
            )}
          </div>
        );
      })}
    </>
  );
}

function Figure({ figure, conceptId, blockId, isAdmin, theme }) {
  if (figure?.kind === "animset") return null; // animset은 본문 [[fig:씬id]] 마커 자리에서 렌더
  if (!figure?.src) return null;
  return (
    <figure className="cv-fig">
      <img src={figure.src} alt={figure.alt || ""} />
      {figure.caption && <figcaption>{figure.caption}</figcaption>}
    </figure>
  );
}

function TextBlock({ b, sz, t, theme, conceptId, isAdmin }) {
  return (
    <div className="cv-card" style={{ background: t.bg, borderColor: t.border, padding: sz.pad }}>
      {b.lines.map((l, i) => {
        if (l === "") return <div key={i} className="cv-sp" />;
        const fm = typeof l === "string" && l.match(/^\[\[fig:([\w-]+)\]\]$/);
        if (fm) return <AnimScene key={i} sceneId={fm[1]} figure={b.figure} conceptId={conceptId} blockId={b.id} isAdmin={isAdmin} theme={theme} />;
        const am = avMarker(l);
        if (am) return <AvSlot key={i} ids={am} theme={theme} />;
        return <p key={i} className="cv-p" style={{ fontSize: sz.body, color: "var(--ink)" }}><Rich text={l} tn={b.style?.tone} theme={theme} /></p>;
      })}
<Figure figure={b.figure} conceptId={conceptId} blockId={b.id} isAdmin={isAdmin} theme={theme} />
      <AvSlot ids={avForBlock(conceptId, b)} theme={theme} />
      <Panels panels={b.panels} figure={b.figure} conceptId={conceptId} blockId={b.id} isAdmin={isAdmin} theme={theme} sz={sz} />
    </div>
  );
}
function DefinitionBlock({ b, sz, t, theme, conceptId, isAdmin }) {
  return (
    <div className="cv-card" style={{ background: t.bg, borderColor: t.border, padding: sz.pad }}>
      <p style={{ fontSize: sz.head, lineHeight: 1.55, color: "var(--ink)", margin: 0, wordBreak: "keep-all", overflowWrap: "anywhere" }}>
        <b style={{ color: t.text }}>{b.term}</b>
        <span style={{ color: "var(--mut)", fontSize: 12, marginLeft: 4 }}>{b.hanja}</span>
        <span style={{ margin: "0 6px", color: "var(--mut)" }}>:</span>
        <Rich text={b.text} tn={b.style?.tone} theme={theme} />
      </p>
      <p className="cv-chiplab">{b.chipLabel}</p>
      <div className="cv-chips">{b.chips?.map((n) => <span key={n} className="cv-chip" style={{ background: t.solid }}>{n}</span>)}</div>
      {(b.lines || []).map((l, i) => {
        const fm = typeof l === "string" && l.match(/^\[\[fig:([\w-]+)\]\]$/);
        if (fm) return <AnimScene key={"f" + i} sceneId={fm[1]} figure={b.figure} conceptId={conceptId} blockId={b.id} isAdmin={isAdmin} theme={theme} />;
        const am = avMarker(l);
        return am ? <AvSlot key={"a" + i} ids={am} theme={theme} /> : null;
      })}
      <Figure figure={b.figure} conceptId={conceptId} blockId={b.id} isAdmin={isAdmin} theme={theme} />
      <AvSlot ids={avForBlock(conceptId, b)} theme={theme} />
      <Panels panels={b.panels} figure={b.figure} conceptId={conceptId} blockId={b.id} isAdmin={isAdmin} theme={theme} sz={sz} />
    </div>
  );
}
function WarningBlock({ b, sz, t, theme, conceptId, isAdmin }) {
  return (
    <div className="cv-card" style={{ background: t.bg, borderColor: t.border, padding: sz.pad }}>
      {b.items.map((it, i) => (
        <div key={i} className="cv-warn">
          <span className="cv-bang" style={{ background: t.solid }}>!</span>
          <p className="cv-p" style={{ fontSize: sz.body, margin: 0, color: "var(--ink)" }}><Rich text={it} tn={b.style?.tone} theme={theme} /></p>
        </div>
      ))}
      {(b.lines || []).map((l, i) => {
        const fm = typeof l === "string" && l.match(/^\[\[fig:([\w-]+)\]\]$/);
        if (fm) return <AnimScene key={"f" + i} sceneId={fm[1]} figure={b.figure} conceptId={conceptId} blockId={b.id} isAdmin={isAdmin} theme={theme} />;
        const am = avMarker(l);
        return am ? <AvSlot key={"a" + i} ids={am} theme={theme} /> : null;
      })}
      <Figure figure={b.figure} conceptId={conceptId} blockId={b.id} isAdmin={isAdmin} theme={theme} />
      <AvSlot ids={avForBlock(conceptId, b)} theme={theme} />
      <Panels panels={b.panels} figure={b.figure} conceptId={conceptId} blockId={b.id} isAdmin={isAdmin} theme={theme} sz={sz} />
    </div>
  );
}
function CheckBlock({ b, sz, t, theme, conceptId, isAdmin }) {
  const [show, setShow] = useState(false);
  return (
    <div className="cv-card" style={{ background: "var(--surface)", borderColor: t.border, padding: sz.pad }}>
      <p style={{ fontSize: sz.head, fontWeight: 600, color: "var(--ink)", margin: 0 }}><Rich text={b.question} tn={b.style?.tone} theme={theme} /></p>
      <button className="cv-btn" style={{ background: t.solid }} onClick={() => setShow((v) => !v)}>
        {show ? "정답 가리기" : "먼저 풀어 본 다음, 정답 보기"}
      </button>
      {show && (
        <div className="cv-anschips">
          {b.answer.map((a) => {
            const at = tone(a.tone, theme);
            return <span key={a.group} className="cv-anschip" style={{ background: at.bg, borderColor: at.border }}>
              <b style={{ color: at.text }}>{a.group}</b><span style={{ color: "var(--ink)", marginLeft: 8 }}>{a.nums}</span></span>;
          })}
        </div>
      )}
    </div>
  );
}
function ImageBlock({ b, sz, t }) {
  return (
    <div className="cv-card" style={{ background: "var(--surface)", borderColor: t.border, padding: sz.pad }}>
      {b.src ? <img src={b.src} alt={b.alt} style={{ width: "100%", maxHeight: 320, objectFit: "contain", borderRadius: 8, display: "block" }} />
        : <div style={{ height: 128, borderRadius: 8, border: `1px dashed ${t.border}`, background: t.bg,
            display: "flex", alignItems: "center", justifyContent: "center", fontSize: 13, color: "var(--mut)" }}>이미지 준비 중</div>}
      {b.caption && <p style={{ margin: "8px 0 0", fontSize: 12, color: "var(--mut)" }}>{b.caption}</p>}
    </div>
  );
}
const RENDER = { text: TextBlock, definition: DefinitionBlock, warning: WarningBlock, check: CheckBlock, image: ImageBlock };

// 관리자 도구용: 학생 화면과 동일한 단락 미리보기 (물음표·질문 말풍선 제외)
export function BlockPreview({ b, theme = "light", conceptId = "", isAdmin = false }) {
  if (!b) return null;
  const st = b.style || {};
  const t = tone(st.tone, theme);
  const sz = SIZES[st.size] || SIZES.md;
  const R = RENDER[b.type];
  return (
    <div className={"cv-" + theme} style={{ background: "transparent" }}>
      <style>{CSS}</style>
      <section>
        <div className="cv-bh">
          <div className="cv-bh-l">
            {b.icon && (b.icon.kind === "image" && b.icon.src
              ? <img className="cv-icon" src={b.icon.src} alt="" style={{ objectFit: "cover", borderColor: t.border }} />
              : <span className="cv-icon" style={{ background: t.bg, borderColor: t.border }}>{b.icon.value}</span>)}
            <h2 className="cv-label" style={{ color: t.text }}>{b.label}</h2>
          </div>
        </div>
        {R ? <R b={b} sz={sz} t={t} theme={theme} conceptId={conceptId} isAdmin={isAdmin} />
           : <p style={{ color: "var(--mut)", fontSize: 13 }}>알 수 없는 단락 유형: {String(b.type)}</p>}
      </section>
    </div>
  );
}

function BlockShell({ b, qna, theme, conceptId, isAdmin, onAsk }) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const [sent, setSent] = useState(false);
  const ref = useRef(null);
  useEffect(() => {
    if (!open) return;
    const h = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    document.addEventListener("mousedown", h);
    return () => document.removeEventListener("mousedown", h);
  }, [open]);

  const st = b.style || {};
  const t = tone(st.tone, theme);
  const sz = SIZES[st.size] || SIZES.md;
  const R = RENDER[b.type];
  if (!R) return null;

  const send = async () => {
    const text = q.trim();
    if (!text) return;
    try { await askQuestion(conceptId, b.id, text); setSent(true); setQ(""); }
    catch { /* 접수 실패 시 조용히 유지 */ }
  };

  return (
    <section ref={ref} data-bid={b.id} className={st.width === "half" ? "" : "cv-span2"} style={{ position: "relative" }}>
      <div className="cv-bh">
        <div className="cv-bh-l">
          {b.icon && (b.icon.kind === "image" && b.icon.src
            ? <img className="cv-icon" src={b.icon.src} alt="" style={{ objectFit: "cover", borderColor: t.border }} />
            : <span className="cv-icon" style={{ background: t.bg, borderColor: t.border }}>{b.icon.value}</span>)}
          <h2 className="cv-label" style={{ color: t.text }}>{b.label}</h2>
        </div>
        <span className="cv-qcode">{qcode(conceptId, b.id)}</span>
        <button className="cv-qmark" onClick={() => onAsk(b)} aria-label="질문하기">
          ?{qna.length > 1 && <span className="cv-qbadge">{qna.length}</span>}
        </button>
      </div>
      <R b={b} sz={sz} t={t} theme={theme} conceptId={conceptId} isAdmin={isAdmin} />
      {open && (
        <div className="cv-bubblewrap">
          <div className="cv-tail" />
          <div className="cv-bubble">
            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6 }}>
              <span className="cv-btag">친구들이 했던 질문</span>
              <button className="cv-close" onClick={() => setOpen(false)} aria-label="닫기">✕</button>
            </div>
            {qna.length === 0 && <p className="cv-a" style={{ margin: 0 }}>아직 채택된 질문이 없어요. 첫 질문의 주인공이 되어 볼까요?</p>}
            {qna.map((it) => (<div key={it.id}><p className="cv-q">Q. {it.question}</p><p className="cv-a">{it.answer}</p></div>))}
            {sent ? <p className="cv-a" style={{ margin: 0, color: "#5EEAD4" }}>질문이 접수됐어요! 선생님 확인 후 여기에 올라와요.</p> : (
              <div className="cv-ask">
                <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="이 부분에서 궁금한 점 물어보기"
                  onKeyDown={(e) => e.key === "Enter" && send()} />
                <button onClick={send}>질문 보내기</button>
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
}

// 해시가 #/c/<id>?review=1 이면 복습 모드로 연다 (conceptId 에 ?… 가 붙어 올 수도 있어 방어적으로 뗀다)
const wantsReview = (raw) => /[?&]review=1/.test(String(raw ?? "")) || /[?&]review=1/.test(typeof location !== "undefined" ? location.hash : "");

export default function ConceptViewer({ conceptId: rawId, theme = "light" }) {
  const conceptId = String(rawId ?? "").split("?")[0];
  const [concept, setConcept] = useState(null);
  const [qna, setQna] = useState([]);
  const [err, setErr] = useState("");
  const [isAdmin, setIsAdmin] = useState(false);
  const [uid, setUid] = useState(null);
  const [chatBlock, setChatBlock] = useState(null); // 질문챗이 열린 단락
  const [sibs, setSibs] = useState([]);             // 같은 학기 개념 목록 (이전/다음용)
  const [review, setReview] = useState(() => wantsReview(rawId));   // 복습 모드 (Ⓓ Drop 적립)
  const [recentBefore, setRecentBefore] = useState([]);              // 이 방문 전 최근 개념 (복습 순위·상한용)
  // 그림설명 모드는 테마에 귀속: 다크 = 컨셉 그림(감지과슈) / 라이트 = 수식 그림(한지)
  const figMode = theme === "dark" ? "art" : "math";
  // 「🖥 화면」 — 넓게 보기 · 눕히기 · 글자 크기는 기기에 기억, 전체 화면은 브라우저 상태
  const [view, setView] = useState(loadView);
  const [fs, setFs] = useState(() => fsActive());
  const [vp, setVp] = useState(() => ({ w: typeof window === "undefined" ? 0 : window.innerWidth, h: typeof window === "undefined" ? 0 : window.innerHeight }));
  const scrollRef = useRef(null);
  // 읽기 길잡이 — 본 단락 · 지금 단락 · 읽은 만큼(스크롤) · 차례 열림 · 이어 읽기 자리 · 끝까지 읽음
  const mainRef = useRef(null), finRef = useRef(null);
  const [seenIds, setSeenIds] = useState([]);
  const [curId, setCurId] = useState(null);
  const [prog, setProg] = useState(0);
  const [tocOpen, setTocOpen] = useState(false);
  const [resume, setResume] = useState(null);
  const [doneNow, setDoneNow] = useState(false);
  const guide = useRef({ blocks: [], cur: null, review: false });
  const changeView = useCallback((patch) => {
    setView((v) => { const n = normView({ ...v, ...patch }); saveView(n); return n; });
  }, []);
  const canWide = (view.rot ? vp.h : vp.w) >= WIDE_MIN;   // 눕히면 글의 폭 = 화면의 높이
  const wide = view.wide && canWide;
  useEffect(() => {
    const onFs = () => setFs(fsActive());
    const onResize = () => setVp({ w: window.innerWidth, h: window.innerHeight });
    document.addEventListener("fullscreenchange", onFs);
    document.addEventListener("webkitfullscreenchange", onFs);
    window.addEventListener("resize", onResize);
    return () => {
      document.removeEventListener("fullscreenchange", onFs);
      document.removeEventListener("webkitfullscreenchange", onFs);
      window.removeEventListener("resize", onResize);
    };
  }, []);
  // 눕히기를 켜고 끌 때 — 스크롤 칸이 문서 ↔ 돌린 틀로 바뀌므로, 읽던 자리(전체 길이의 몇 %)를 새 칸에서 이어 준다
  const readAt = useRef(0);
  const tocOpenRef = useRef(false);
  const prevRot = useRef(view.rot);
  useLayoutEffect(() => {
    const el = view.rot ? scrollRef.current : null;
    setScrollHost(el, view.rot);
    if (prevRot.current !== view.rot) {
      prevRot.current = view.rot;
      const frac = readAt.current;
      requestAnimationFrame(() => {
        const H = el ? el.scrollHeight - el.clientHeight : document.documentElement.scrollHeight - window.innerHeight;
        hostScrollTo(frac * Math.max(0, H));
        if (el) { try { el.focus({ preventScroll: true }); } catch { /* 무시 */ } }   // 키보드(PageDown · 화살표 · 발표용 리모컨)로 바로 내려가게
      });
    }
    return () => setScrollHost(null, 0);
  }, [view.rot, concept]);
  useEffect(() => {
    let raf = 0;
    const remember = () => {
      const el = view.rot ? scrollRef.current : null;
      const H = el ? el.scrollHeight - el.clientHeight : document.documentElement.scrollHeight - window.innerHeight;
      readAt.current = H > 0 ? Math.min(1, Math.max(0, hostScrollTop() / H)) : 0;
      if (!raf) raf = requestAnimationFrame(() => { raf = 0; setProg(readAt.current); });
    };
    window.addEventListener("scroll", remember, { passive: true, capture: true });
    return () => { window.removeEventListener("scroll", remember, { capture: true }); if (raf) cancelAnimationFrame(raf); };
  }, [view.rot]);
  // 단축키(입력칸 밖): F 전체 화면 · W 넓게 보기 · R 눕히기 · − / + 글자 크기.
  // 눕힌 화면에서는 문서가 스크롤되지 않으므로 PageDown · PageUp · 스페이스 · 화살표 · Home · End 를 돌린 틀의 칸에 넘긴다(발표용 리모컨 포함)
  useEffect(() => {
    const onKey = (e) => {
      if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey || e.isComposing) return;
      const t = e.target;
      const tag = t?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || t?.isContentEditable) return;
      const c = e.code;
      if (c === "KeyF" && fsSupported()) { e.preventDefault(); toggleFs(); return; }
      if (c === "KeyW") { e.preventDefault(); changeView({ wide: !view.wide }); return; }
      if (c === "KeyR") { e.preventDefault(); changeView({ rot: nextRot(view.rot) }); return; }
      if (c === "Equal" || c === "NumpadAdd") { e.preventDefault(); changeView({ scale: stepScale(view.scale, 1) }); return; }
      if (c === "Minus" || c === "NumpadSubtract") { e.preventDefault(); changeView({ scale: stepScale(view.scale, -1) }); return; }
      if ((c === "KeyJ" || c === "KeyK") && !guide.current.review && guide.current.blocks.length) {   // 다음 / 앞 단락
        e.preventDefault();
        const ids = guide.current.blocks.map((b) => b.id), i = Math.max(0, ids.indexOf(guide.current.cur));
        guide.current.jump?.(ids[Math.min(ids.length - 1, Math.max(0, i + (c === "KeyJ" ? 1 : -1)))]);
        return;
      }
      if (c === "Escape" && tocOpenRef.current) { setTocOpen(false); return; }
      if (!view.rot || !scrollRef.current) return;
      if (tag === "BUTTON" && (c === "Space" || c === "Enter")) return;   // 단추 누르기는 그대로
      const page = Math.round(hostViewH() * 0.85);
      const d = { PageDown: page, PageUp: -page, ArrowDown: 64, ArrowUp: -64, Space: e.shiftKey ? -page : page }[c];
      if (d) { e.preventDefault(); hostScrollTo(hostScrollTop() + d, true); return; }
      if (c === "Home") { e.preventDefault(); hostScrollTo(0, true); return; }
      if (c === "End") { e.preventDefault(); hostScrollTo(scrollRef.current.scrollHeight, true); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [view, changeView]);
  useEffect(() => { hostScrollTo(0); }, [conceptId]);
  useEffect(() => { setReview(wantsReview(rawId)); }, [rawId]);
  useEffect(() => {
    if (!concept?.unit_id) return;
    listConcepts().then((all) => {
      setSibs(all.filter((x) => x.unit_id === concept.unit_id).sort((a, b) => a.sort_order - b.sort_order));
    }).catch(() => {});
  }, [concept?.unit_id]);
  const goHome = () => { location.hash = "#/study/concept"; };
  useEffect(() => {
    supabase.auth.getUser().then(async ({ data }) => {
      if (!data?.user) return;
      setUid(data.user.id);
      const { data: prof } = await supabase.from("profiles").select("role").eq("id", data.user.id).maybeSingle();
      setIsAdmin(prof?.role === "admin");
    });
  }, []);

  const loadedId = useRef(null);   // 서버 자취가 늦게 와도 지금 연 개념에만 붙이려고
  const load = useCallback(async () => {
    try {
      // initReads — 자취를 이 계정 칸에서 읽도록(개념을 받는 동안 함께)
      const [c, q, def] = await Promise.all([getConcept(conceptId), getAdoptedQna(conceptId), defBlockFor(conceptId), initReads().catch(() => {})]);
      // 「📘 교과서 정의」 단락(public/concept-defs/<학기>.json — defgen 생성기)을 핵심 정의 뒤에 끼운다(lib/conceptDefs.js)
      const full = c && def ? { ...c, blocks: withDefBlock(c.blocks, def) } : c;
      setConcept(full); setQna(q);
      setCurId(null); setTocOpen(false); setProg(0);
      loadedId.current = full?.id ?? null;
      if (full) {
        const rec = getRead(full.id), ids = (full.blocks || []).map((b) => b.id);
        setSeenIds(rec ? rec.seen.filter((x) => ids.includes(x)) : []); setDoneNow(!!rec?.done);
        const lb = rec?.last && rec.last !== ids[0] && !rec.done ? full.blocks.find((b) => b.id === rec.last) : null;
        setResume(lb ? { id: lb.id, label: lb.label || "" } : null);
        // 서버 자취(다른 기기) — 본 단락 · 끝까지 읽음을 더하고, 더 나중에 읽던 자리면 아직 이 화면에서 움직이기 전에만 이어 읽기로 알린다
        pullRead(full.id).then((srv) => {
          if (!srv || loadedId.current !== full.id) return;
          const r = getRead(full.id);
          if (r) {
            const add = r.seen.filter((x) => ids.includes(x));
            setSeenIds((v) => (add.every((x) => v.includes(x)) ? v : [...v, ...add.filter((x) => !v.includes(x))]));
            if (r.done) setDoneNow(true);
          }
          const there = !srv.done && srv.last && srv.last !== ids[0] && srv.at > (rec?.at || 0) && readAt.current < 0.1
            ? full.blocks.find((b) => b.id === srv.last) : null;
          if (there) setResume((cur) => (cur && cur.id === there.id ? cur : { id: there.id, label: there.label || "" }));
        }).catch(() => {});
      }
      if (c) {
        // 홈 "이어서" 카드용 — 마지막으로 본 개념
        try { localStorage.setItem("ash.lastConcept", JSON.stringify({ id: c.id, title: c.title, at: Date.now() })); } catch { /* 무시 */ }
        // 복습 모드 대상 — 최근 읽은 개념 5개. 순위는 이 방문 전 목록으로 매긴다
        setRecentBefore(recentIds(getRecentConcepts()));
        pushRecentConcept(c.id, c.title);
      }
    } catch { setErr("개념을 불러오지 못했어요. 잠시 후 다시 시도해 주세요."); }
  }, [conceptId]);
  useEffect(() => { load(); }, [load]);

  // ── 읽기 길잡이 ──
  const stats = useMemo(() => readingStats(concept?.blocks), [concept]);
  tocOpenRef.current = tocOpen;
  guide.current.blocks = concept?.blocks || []; guide.current.cur = curId; guide.current.review = review;
  const jumpTo = useCallback((id) => {
    setTocOpen(false); setResume(null); setCurId(id);
    // 이어 읽기 알림이 접히면 본문이 위로 당겨지므로, 다시 그린 뒤에 자리를 잰다
    requestAnimationFrame(() => requestAnimationFrame(() => {
      const el = [...(mainRef.current?.querySelectorAll("section[data-bid]") || [])].find((x) => x.dataset.bid === id);
      if (el) hostScrollTo(localEdges(el).top - 76, true);
    }));
  }, []);
  guide.current.jump = jumpTo;
  // 화면에 반 넘게 든 단락 = 지금 단락(이어 읽기 자리로 기억), 반 넘게 1.5초 머문 단락 = 「봄」.
  // 넓이로 잰다 — 눕힌 화면(돌린 틀)에서도 가로 · 세로가 바뀔 뿐 넓이는 같다
  useEffect(() => {
    if (!concept || review || typeof IntersectionObserver === "undefined" || !mainRef.current) return;
    const els = [...mainRef.current.querySelectorAll("section[data-bid]")];
    const n = concept.blocks.length, vis = new Map(), dwell = new Map(), order = new Map(els.map((e, i) => [e.dataset.bid, i]));
    const area = (r) => Math.max(0, r.width) * Math.max(0, r.height);
    const io = new IntersectionObserver((ents) => {
      for (const e of ents) {
        const rb = e.rootBounds || { width: window.innerWidth, height: window.innerHeight };
        vis.set(e.target.dataset.bid, e.isIntersecting ? area(e.intersectionRect) / Math.max(1, Math.min(area(e.boundingClientRect), 0.7 * area(rb))) : 0);
      }
    }, { threshold: [0, 0.1, 0.25, 0.4, 0.55, 0.7, 0.85, 1] });
    els.forEach((el) => io.observe(el));
    let saved = null;
    const marked = new Set();   // 이번에 이미 적은(또는 전에 본) 단락 — 0.5초마다 저장 칸을 다시 열지 않게
    const tick = setInterval(() => {
      if (typeof document !== "undefined" && document.hidden) return;
      let best = null, bf = 0;
      for (const [id, f] of vis) if (f > bf + 0.02 || (best && Math.abs(f - bf) <= 0.02 && order.get(id) < order.get(best))) { best = id; bf = f; }
      if (best && bf >= 0.25) { setCurId(best); if (best !== saved) { saved = best; if (setLast(conceptId, best, n)) queuePush(conceptId); } }
      for (const [id, f] of vis) {
        if (f < 0.55 || marked.has(id)) continue;
        const ms = (dwell.get(id) || 0) + 500;
        dwell.set(id, ms);
        if (ms < 1500) continue;
        marked.add(id);
        if (markSeen(conceptId, id, n)) { setSeenIds((v) => (v.includes(id) ? v : [...v, id])); queuePush(conceptId); }
      }
    }, 500);
    return () => { io.disconnect(); clearInterval(tick); };
  }, [concept, review, conceptId, view.rot, wide]);
  // 끝 카드가 보일 때 단락의 60% 이상을 봤으면 「끝까지 읽음」
  useEffect(() => {
    if (!concept || review || !finRef.current || typeof IntersectionObserver === "undefined") return;
    const ids = concept.blocks.map((b) => b.id);
    const io = new IntersectionObserver((ents) => {
      if (!ents.some((e) => e.isIntersecting)) return;
      const p = progressOf(getRead(conceptId), ids);
      if (p.seen >= Math.ceil(DONE_FRAC * ids.length) && markDone(conceptId, ids.length)) { setDoneNow(true); queuePush(conceptId, 1500); }
    }, { threshold: 0.35 });
    io.observe(finRef.current);
    return () => io.disconnect();
  }, [concept, review, conceptId, seenIds.length]);
  // 이어 읽기 알림 — 12초가 지나거나 글의 30%를 넘게 내려가면 접는다
  useEffect(() => {
    if (!resume) return;
    const tm = setTimeout(() => setResume(null), 12000);
    return () => clearTimeout(tm);
  }, [resume]);
  useEffect(() => { if (resume && prog > 0.3) setResume(null); }, [prog, resume]);

  const frame = (children) => (
    <div className={"sv-frame" + (view.rot ? ` sv-rot ${view.rot === 90 ? "sv-r90" : "sv-r270"} cv-${theme}` : "")}>
      <div className="sv-scroll" ref={scrollRef} tabIndex={view.rot ? -1 : undefined}>{children}</div>
    </div>
  );
  const zoom = view.scale !== 1 ? { zoom: view.scale } : undefined;   // 글자 크기 — 본문만(상단 바는 그대로)
  if (err) return frame(<div className={`cv-root cv-${theme}`}><style>{CSS}</style><p style={{ color: "var(--mut)", textAlign: "center" }}>{err}</p></div>);
  if (!concept) return frame(<div className={`cv-root cv-${theme}`}><style>{CSS}</style></div>);

  const ids = concept.blocks.map((b) => b.id), N = ids.length;
  const seenN = seenIds.filter((x) => ids.includes(x)).length, pf = N ? seenN / N : 0;
  const curIdx = Math.max(0, ids.indexOf(curId));
  const sIdx = sibs.findIndex((x) => x.id === concept.id), nextC = sIdx >= 0 && sIdx < sibs.length - 1 ? sibs[sIdx + 1] : null;
  const byBlock = (id) => qna.filter((q) => q.block_id === id);
  const renderBlock = (b) => <BlockShell key={b.id} b={b} qna={byBlock(b.id)} theme={theme} conceptId={conceptId} isAdmin={isAdmin} onAsk={setChatBlock} />;
  const onReviewDone = ({ reward, drop_balance } = {}) => {
    try { window.dispatchEvent(new CustomEvent("ash:points", { detail: { currency: "drop", delta: reward || 0, balance: drop_balance ?? null } })); } catch { /* 무시 */ }
  };
  return (
    <FigModeContext.Provider value={figMode}>
    {frame(<>
    <FeatureBar theme={theme} title={concept.title} sub={CONCEPT_UNIT_NAMES[concept.unit_id] || concept.unit_id.toUpperCase()} back="#/study/concept"
      wide={wide}
      actions={<>
        <FbAct pri={!review} onClick={() => setReview((v) => !v)} title="순서대로 읽고 퀴즈를 맞히면 Ⓓ 를 받아요">
          🔁 {review ? "복습 끄기" : "복습"}</FbAct>
        <ScreenMenu view={view} onChange={changeView} fs={fs} onFs={toggleFs} canWide={canWide} />
      </>} />
    <div className={`cv-root cv-${theme}${review ? " cv-review" : ""}${wide ? " cv-wide" : ""}`}>
      <style>{CSS}</style>
      <div className="cv-prog" style={{ width: `${Math.round(prog * 1000) / 10}%` }} />
      {!review && N >= 3 && (
        <div className="cv-toc">
          {tocOpen && (
            <div className="cv-toclist" role="dialog" aria-label="단락 차례">
              <div className="cv-tochead"><span>단락 차례</span><span>{seenN}/{N} 봄</span></div>
              {concept.blocks.map((b, i) => {
                const sn = seenIds.includes(b.id);
                return (
                  <button key={b.id} type="button" className={"cv-tocit" + (b.id === curId ? " cur" : "")} onClick={() => jumpTo(b.id)}>
                    <span className={"st" + (sn ? " seen" : "")}>{sn ? "✓" : i + 1}</span>
                    <span className="lb">{b.icon && b.icon.kind !== "image" && b.icon.value ? `${b.icon.value} ` : ""}{b.label || "단락"}</span>
                  </button>
                );
              })}
              <button type="button" className="cv-tocit" onClick={() => { hostScrollTo(0, true); setTocOpen(false); }}>
                <span className="st">↑</span><span className="lb">맨 위로</span>
              </button>
            </div>
          )}
          <button type="button" className="cv-tocbtn" aria-expanded={tocOpen} aria-label={`단락 차례 — ${curIdx + 1}번째 단락, ${N}개 중 ${seenN}개 봄`}
            onClick={() => setTocOpen((v) => !v)}>
            📖 <span><i>{curIdx + 1}</i>/{N}</span><span className="cv-tocbar"><b style={{ width: `${pf * 100}%` }} /></span>
          </button>
        </div>
      )}
      <div className="cv-wrap" style={zoom}>
        <header className="cv-cover">
          {concept.cover?.src && <img src={concept.cover.src} alt="" style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover", opacity: .45 }} />}
          <div className="cv-cover-body">
            <p className="cv-eyebrow">
              <span className="cv-crumb" onClick={goHome}>{CONCEPT_UNIT_NAMES[concept.unit_id] || concept.unit_id.toUpperCase()}</span>
              {" · "}
              <span className="cv-crumb" onClick={goHome}>개념 {String(concept.sort_order).padStart(2, "0")}</span>
            </p>
            <h1 className="cv-title">{concept.title}</h1>
            <p className="cv-subtitle">{concept.subtitle}</p>
            <div className="cv-meta">
              <span>⏱ 약 {stats.min}분</span><span>📑 단락 {N}개</span>
              {stats.figs > 0 && <span>🎞 움직이는 그림 {stats.figs}</span>}
              {doneNow ? <span className="done">✓ 끝까지 읽은 개념</span> : seenN > 0 ? <span>👀 {seenN}/{N} 단락 봄</span> : null}
            </div>
          </div>
        </header>
        <main className="cv-main" ref={mainRef}>
          {review ? (
            <ReviewMode key={concept.id} concept={concept} blocks={concept.blocks} renderBlock={renderBlock} uid={uid} theme={theme}
              recent={recentBefore} onExit={() => setReview(false)} onCompleted={onReviewDone} />
          ) : (
            <>
              {resume && (
                <div className="cv-resume cv-span2 cv-full" role="status">
                  <span>📌 지난번엔 <b>「{resume.label || "단락"}」</b>까지 봤어요</span>
                  <button type="button" className="go" onClick={() => jumpTo(resume.id)}>이어 읽기</button>
                  <button type="button" className="x" aria-label="닫기" onClick={() => setResume(null)}>✕</button>
                </div>
              )}
              {concept.blocks.map(renderBlock)}
              <section ref={finRef} className="cv-fin cv-span2 cv-full" aria-label="다 읽었으면">
                <div className="cv-fin-top">
                  <svg className="cv-fin-ring" viewBox="0 0 64 64" aria-hidden="true">
                    <circle cx="32" cy="32" r="26" fill="none" stroke="rgba(127,127,127,.25)" strokeWidth="6" />
                    <circle cx="32" cy="32" r="26" fill="none" stroke={doneNow ? "#F59E0B" : "#14B8A6"} strokeWidth="6" strokeLinecap="round"
                      strokeDasharray="163.36" strokeDashoffset={163.36 * (1 - (doneNow ? 1 : pf))} transform="rotate(-90 32 32)" style={{ transition: "stroke-dashoffset .6s ease" }} />
                    <text x="32" y={doneNow ? 39 : 37} textAnchor="middle" fontSize={doneNow ? 22 : 14} fontWeight="800" fill="currentColor">{doneNow ? "✓" : `${Math.round(pf * 100)}%`}</text>
                  </svg>
                  <div>
                    <h3>{doneNow ? "끝까지 읽었어요!" : seenN >= N - 1 ? "거의 다 왔어요" : `단락 ${seenN}/${N}개를 봤어요`}</h3>
                    <p>{doneNow ? "읽은 걸 바로 써 보면 오래 남아요 — 다음 걸음을 골라 보세요." : "건너뛴 단락은 오른쪽 아래 📖 차례에서 골라 볼 수 있어요."}</p>
                  </div>
                </div>
                <div className="cv-fin-acts">
                  <a className="pri" href={`#/p/${encodeURIComponent(concept.id)}`}>✏️ 예제·유제 풀기</a>
                  <button type="button" onClick={() => { setReview(true); hostScrollTo(0); }}>🔁 복습 퀴즈로 Ⓓ 받기</button>
                  {nextC && <button type="button" onClick={() => (location.hash = `#/c/${encodeURIComponent(nextC.id)}`)}>다음 개념 → {nextC.title}</button>}
                </div>
                <p className="cv-fin-tip">헷갈린 단락은 단락 이름 옆 <b>?</b> 를 눌러 질문을 남겨 두세요.</p>
              </section>
              <footer className="cv-footer cv-span2 cv-full">
                <span>물음표 ? 를 누르면 질문을 보거나 보낼 수 있어요</span><span>{concept.id}</span>
              </footer>
            </>
          )}
        </main>
      </div>
      {sibs.length > 0 && (() => {
        const idx = sibs.findIndex((s) => s.id === concept.id);
        const prev = idx > 0 ? sibs[idx - 1] : null;
        const next = idx >= 0 && idx < sibs.length - 1 ? sibs[idx + 1] : null;
        return (
          <div className="cv-pn cv-span2" style={{ marginTop: 4, ...zoom }}>
            <button className="cv-pnbtn" disabled={!prev}
              onClick={() => prev && (location.hash = `#/c/${encodeURIComponent(prev.id)}`)}>
              {prev ? <>← <b>{String(prev.sort_order).padStart(2, "0")}</b>{prev.title}</> : "첫 개념이에요"}
            </button>
            <button className="cv-pnbtn r" disabled={!next}
              onClick={() => next && (location.hash = `#/c/${encodeURIComponent(next.id)}`)}>
              {next ? <><b>{String(next.sort_order).padStart(2, "0")}</b>{next.title} →</> : "마지막 개념이에요"}
            </button>
          </div>
        );
      })()}
      {concept.ext_panels?.length > 0 && (
        <div className="cv-extwrap" style={zoom}>
          <Panels panels={concept.ext_panels} figure={concept.ext_figure || null}
            conceptId={conceptId} blockId="ext" isAdmin={isAdmin} theme={theme} />
        </div>
      )}
      {chatBlock && (
        <QuestionChat conceptId={conceptId} block={chatBlock} theme={theme} isAdmin={isAdmin}
          answered={byBlock(chatBlock.id)} onClose={() => setChatBlock(null)} />
      )}
    </div>
    </>)}
    </FigModeContext.Provider>
  );
}
