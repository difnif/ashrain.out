// ashrain.out — 학교별 모의고사 「해설 영상」(#/mock/<id>/video[?i=N&from=av])
// 시험의 문항 해설을 교실 모니터처럼 끝없이 돌린다 — 시청각 해설(교실 모니터 해설 액자) · 컨셉 문제 해설 영상과 같은 틀
// (features/display/frames/lesson.jsx):
//   · 문항 하나 = 장면 하나(mockScenes.jsx): 문제(시험지에서 그 칸) → 방침 → 풀이 줄이 하나씩 → 답. 끝나면 다음 문항, 마지막 다음은 처음.
//   · 조작 막대(화면을 건드리면 뜨고 3.6초 뒤 숨는다): 이전 · 멈춤 · 다음 · 이 문항 반복 · 밝기 · 전체 화면 · 번호 · 단계 목록 · 나가기
//     둘째 줄: 「보기 단일 | 듀얼」 · 「시험」(학교별 모의고사 전부 — 목록) · 「빠르기 0.75× ~ 2×」 · 「해설 1단 · 2단 · 3단」
//     아래 긴 막대 = 문항 이동(선택형 · 서답형 눈금) · 옆 짧은 막대 = 풀이 이동(문제 · 방침 · 줄 · 답) · 오른쪽 위 📄 = 이 시험 자료 받기.
//     키보드 ←/→ · 스페이스 · R(반복) · F(전체 화면) · L(목록) · U(시험 목록) · B(다음 시험) · S(빠르기) · H(해설 단) · D(단일 | 듀얼) · X · Esc.
//   · 벽시계로 흐른다 — 새로고침하거나 나갔다 와도 그 자리에서. ?i=N 으로 들어오면 그 문항부터(단일 모드).
//   · 단일 모드에서 시험을 바꾸면 주소 · 제목 · 나가기도 그 시험으로. from=av(공부하기 › 시청각 학습 › 학교별 모의고사)면 나가기가 그 목록으로.
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { PALETTE, clearMeasureCache } from "../../features/display/draw.jsx";
import { LessonFrame } from "../../features/display/frames/lesson.jsx";
import { DSP_CSS, Btn, Ic, FrameIc } from "../../features/display/stage-ui.jsx";
import { LESSON_PAGE_CSS } from "../../features/display/frames/lessonpage.js";
import { DOC_CSS, saveBlob, clickLink, wait } from "../../features/display/frames/docsmenu.jsx";
import { zipStore } from "../../lib/zipstore.js";
import { loadMockExam, fileUrl, downloadName, fmtBytes } from "../../lib/mockexams.js";
import { useMockIndex } from "./parts";
import { mockVideoSpec, MOCK_VIDEO_LSK } from "./mockVideoSpec.js";
import { bumpMockFonts, sceneNo } from "./mockScenes.jsx";
import { DOC_IC } from "./MockDocs";

const IDLE_MS = 3600;
const UI = { Btn, Ic, FrameIc };
const TK = "ash.mock.video.theme";
const PRETENDARD = "https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css";
const lsGet = (k, d) => { try { return localStorage.getItem(k) ?? d; } catch { return d; } };
const lsSet = (k, v) => { try { localStorage.setItem(k, String(v)); } catch { /* 사생활 모드 등 */ } };
const lsJson = (k) => { try { return JSON.parse(localStorage.getItem(k) || "null"); } catch { return null; } };

/** 들여온 시험(id → exam.json) — 화면을 나갔다 와도 남는다(lib/mockexams 도 같은 것을 기억한다) */
const EXAMS = new Map();
const SRC = {
  get: (k) => EXAMS.get(k),
  load: (k) => loadMockExam(k).then((ex) => { EXAMS.set(k, ex); return ex; }),
};

/* ── 오른쪽 위 📄 — 이 시험 자료(문제지 · 답안지 · OMR · 정답 · 해설지 …) 골라 받기(개별 · 압축) ── */
const PICK_KEY = "ash.mock.video.docs";
function MockDocsTop({ exam, school, open, onOpen, poke }) {
  const docs = exam?.docs || [];
  const [picks, setPicks] = useState(() => {
    const v = lsJson(PICK_KEY);
    return Array.isArray(v) && v.length ? v : ["problems", "solutions"];
  });
  const [step, setStep] = useState("pick");
  const [msg, setMsg] = useState("");
  useEffect(() => { if (open) { setStep("pick"); setMsg(""); } }, [open, exam?.id]);
  if (!exam) return null;
  const order = docs.filter((d) => picks.includes(d.id));
  const tog = (id) => setPicks((p) => { const n = p.includes(id) ? p.filter((x) => x !== id) : [...p, id]; lsSet(PICK_KEY, JSON.stringify(n)); return n; });
  const name = (d) => downloadName(exam, d, school?.short || "");
  const down = async (how) => {
    setStep("busy"); setMsg("");
    try {
      const out = [];
      for (let i = 0; i < order.length; i++) {
        setMsg(`받는 중… ${i + 1}/${order.length}`);
        let r;
        try { r = await fetch(fileUrl(exam, order[i].pdf)); } catch { throw new Error("NET"); }
        if (!r.ok) throw new Error("NOFILE");
        out.push({ name: name(order[i]), data: new Uint8Array(await r.arrayBuffer()) });
      }
      if (how === "zip") {
        saveBlob(new Blob([zipStore(out)], { type: "application/zip" }), `${name({ label: "자료" }).replace(/\.pdf$/, "")}.zip`);
        setMsg(`${out.length}개 자료를 압축 파일 하나로 받았어요`);
      } else {
        for (let i = 0; i < out.length; i++) { saveBlob(new Blob([out[i].data], { type: "application/pdf" }), out[i].name); if (i < out.length - 1) await wait(800); }
        setMsg(out.length > 1 ? `${out.length}개 파일을 하나씩 받았어요 — 브라우저가 물으면 「여러 파일 받기」를 허용해 주세요` : "파일을 받았어요");
      }
      setStep("done");
    } catch (e) {
      if (e.message === "NET") {
        for (let i = 0; i < order.length; i++) { clickLink(`${fileUrl(exam, order[i].pdf)}?download=${encodeURIComponent(name(order[i]))}`); await wait(900); }
        setMsg(`${order.length}개 파일을 하나씩 받아요`);
        setStep("done");
      } else { setMsg("자료를 받지 못했어요 — 잠시 뒤 다시 해 주세요"); setStep("done"); }
    }
  };
  const stop = (e) => e.stopPropagation();
  return (
    <div className="gdoc" onPointerDown={stop}>
      <style>{DOC_CSS}</style>
      <button type="button" className={"dsp-fbtn gdoc-btn" + (open ? " on" : "")} title="이 시험 자료 — 문제지 · 답안지 · 정답 · 해설지" aria-label="자료"
        aria-expanded={open} onClick={() => { onOpen(!open); poke?.(); }}>
        <svg viewBox="0 0 24 24" width="52%" height="52%" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z" /><path d="M14 3v5h5M9 13h6M9 17h6" />
        </svg>
      </button>
      {open && (
        <div className="gdoc-pop" role="dialog" aria-label="이 시험 자료 받기">
          <div className="gdoc-h"><b>{exam.title} · {exam.ed}</b><small>{school?.name || ""}{exam.code ? ` · 코드 ${exam.code}` : ""}</small></div>
          {step === "pick" && (<>
            <div className="gdoc-list" role="group" aria-label="받을 자료 고르기">
              {docs.map((d) => {
                const on = picks.includes(d.id);
                return (
                  <button key={d.id} type="button" className={"gdoc-row" + (on ? " on" : "")} role="checkbox" aria-checked={on} onClick={() => tog(d.id)}>
                    <span className="ck" aria-hidden="true">{on ? "✓" : ""}</span>
                    <span className="nm">{DOC_IC[d.id] || "📄"} {d.label}</span>
                    <small>{d.pages?.length ? `${d.pages.length}쪽` : ""}{d.bytes ? ` · ${fmtBytes(d.bytes)}` : ""}</small>
                  </button>
                );
              })}
            </div>
            <button type="button" className="gdoc-ok" disabled={!order.length} onClick={() => setStep("how")}>확인</button>
          </>)}
          {step === "how" && (<>
            <p className="gdoc-p">{order.map((d) => d.label).join(" · ")} — 어떻게 받을까요?</p>
            <div className="gdoc-two">
              <button type="button" className="gdoc-ok" onClick={() => down("each")}>개별 다운</button>
              <button type="button" className="gdoc-ok alt" onClick={() => down("zip")}>압축 다운</button>
            </div>
            <button type="button" className="gdoc-back" onClick={() => setStep("pick")}>← 다시 고르기</button>
          </>)}
          {step === "busy" && <p className="gdoc-p">{msg || "받는 중…"}</p>}
          {step === "done" && (<>
            <p className="gdoc-p">{msg}</p>
            <button type="button" className="gdoc-back" onClick={() => setStep("pick")}>← 다른 자료 받기</button>
          </>)}
        </div>
      )}
    </div>
  );
}

export default function MockLesson({ exam, school, at, from }) {
  const [thm, setThm] = useState(() => (lsGet(TK, "dark") === "light" ? "light" : "dark"));
  const [ctl, setCtl] = useState(true);
  const [isFs, setIsFs] = useState(false);
  const rootRef = useRef(null);
  EXAMS.set(exam.id, exam);
  const { index, err } = useMockIndex();
  const schools = useMemo(() => new Map((index?.schools || []).map((s) => [s.id, s])), [index]);
  const top = useCallback(({ set, open, onOpen, poke }) => {
    const ex = EXAMS.get(set);
    return ex ? <MockDocsTop exam={ex} school={schools.get(ex.school) || (ex.id === exam.id ? school : null)} open={open} onOpen={onOpen} poke={poke} /> : null;
  }, [schools, exam.id, school]);
  const spec = useMemo(() => {
    // 목록을 못 받았으면(연결 · 아직 안 올라감) 이 시험 하나로
    const idx = index && index.exams?.some((e) => e.id === exam.id) ? index
      : { schools: school ? [school] : [], exams: [{ id: exam.id, school: exam.school, ed: exam.ed, grade: exam.grade, year: exam.year, term: exam.term, no: exam.no, title: exam.title, sub: exam.sub, n: exam.n }] };
    if (!index && !err) return null;
    return mockVideoSpec(idx, SRC, top);
  }, [index, err, exam, school, top]);
  // 처음 한 번: 다른 시험으로 들어왔거나 ?i=N 이면 그 시험을 단일 모드로 — 같은 시험으로 다시 들어오면 마지막 보기(단일 · 듀얼) 그대로
  const start = useRef(null);
  if (!start.current) {
    const o = lsJson(MOCK_VIDEO_LSK) || {};
    const it = at != null ? exam.items.find((x) => x.i === at) : null;
    start.current = { pick: it || o.set !== exam.id ? exam.id : null, no: it ? sceneNo(it) : null };
  }
  const cur = useRef(exam.id);                            // 단일 모드에서 보던 시험 — 나가기 · 주소 · 제목
  const tail = from === "av" ? "?from=av" : "";

  useEffect(() => { lsSet(TK, thm); }, [thm]);
  // ?i=N 은 들어올 때 한 번만 — 새로고침하면 벽시계 자리에서 이어지도록 주소에서 지운다
  const setUrl = useCallback((id) => {
    try {
      const h = `#/mock/${id}/video${tail}`;
      if (location.hash !== h) history.replaceState(history.state, "", `${location.pathname}${location.search}${h}`);
    } catch { /* 무시 */ }
  }, [tail]);
  useEffect(() => { if (at != null) setUrl(exam.id); }, [at, exam.id, setUrl]);

  /* ── 글꼴: Pretendard(판서) — 늦게 오면 글자 폭을 다시 잰다 ── */
  useEffect(() => {
    if (!document.getElementById("pretendard-css")) {
      const l = document.createElement("link");
      l.id = "pretendard-css"; l.rel = "stylesheet"; l.href = PRETENDARD;
      document.head.appendChild(l);
    }
    const fonts = document.fonts;
    const onDone = () => { clearMeasureCache(); bumpMockFonts(); };
    fonts?.ready?.then(onDone).catch(() => {});
    fonts?.addEventListener?.("loadingdone", onDone);
    return () => fonts?.removeEventListener?.("loadingdone", onDone);
  }, []);

  /* ── 화면 꺼짐 방지 ── */
  useEffect(() => {
    let lock = null;
    const req = async () => {
      try { if (document.visibilityState === "visible" && navigator.wakeLock) lock = await navigator.wakeLock.request("screen"); }
      catch { /* 지원 안 함 · 거부 */ }
    };
    req();
    const onVis = () => { if (document.visibilityState === "visible") req(); };
    document.addEventListener("visibilitychange", onVis);
    return () => { document.removeEventListener("visibilitychange", onVis); try { lock?.release?.(); } catch { /* 무시 */ } };
  }, []);

  /* ── 문서 제목 · 전체 화면 ── */
  useEffect(() => {
    const prev = document.title;
    document.title = `해설 영상 · ${exam.title} ${exam.ed}`;
    const onFs = () => setIsFs(!!document.fullscreenElement);
    document.addEventListener("fullscreenchange", onFs);
    return () => { document.title = prev; document.removeEventListener("fullscreenchange", onFs); };
  }, [exam]);
  const toggleFs = useCallback(async () => {
    try {
      if (!document.fullscreenElement) {
        await rootRef.current?.requestFullscreen?.({ navigationUI: "hide" });
        try { await screen.orientation?.lock?.("landscape"); } catch { /* 고정 불가 기기 */ }
      } else await document.exitFullscreen();
    } catch { /* 전체 화면 불가 */ }
  }, []);

  /* ── 조작 막대: 움직이면 잠깐 보이고 스스로 숨는다 ── */
  const idleT = useRef(0);
  const poke = useCallback(() => {
    setCtl(true);
    clearTimeout(idleT.current);
    idleT.current = setTimeout(() => setCtl(false), IDLE_MS);
  }, []);
  useEffect(() => { poke(); return () => clearTimeout(idleT.current); }, [poke]);

  /** 단일 모드에서 장면이 바뀔 때 — 보던 시험이 바뀌었으면 주소 · 제목 · 나가기도 그 시험으로 */
  const onSeen = useCallback((k) => {
    if (!k || cur.current === k) return;
    cur.current = k;
    setUrl(k);
    const ex = EXAMS.get(k);
    if (ex) document.title = `해설 영상 · ${ex.title} ${ex.ed}`;
  }, [setUrl]);
  const exit = useCallback(() => {
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    location.hash = from === "av" ? "#/study/av/mock" : `#/mock/${cur.current}`;
  }, [from]);
  const toggleThm = useCallback(() => { setThm((v) => (v === "dark" ? "light" : "dark")); poke(); }, [poke]);
  const noop = useCallback(() => {}, []);

  return (
    <div ref={rootRef} className={`dsp-root dsp-${thm} csv mxl` + (ctl ? "" : " dsp-idle")} onPointerMove={poke} onPointerDown={poke}>
      <style>{DSP_CSS + LESSON_PAGE_CSS}</style>
      <div className="dsp-frame">
        <div className="dsp-paper" />
        {spec ? (
          <LessonFrame spec={spec} pick={start.current.pick} pickNo={start.current.no} onSeen={onSeen}
            C={PALETTE[thm]} mode="m" onMode={noop} ctl={ctl} poke={poke} isFs={isFs} toggleFs={toggleFs} onTheme={toggleThm}
            onGallery={null} noGallery onExit={exit} exitTitle={from === "av" ? "나가기 — 시청각 학습 목록으로" : "나가기 — 시험으로"} inert={false} ui={UI} />
        ) : <div className="csv-wait">해설 영상 불러오는 중…</div>}
      </div>
      <div className="csv-rot" aria-hidden="true">가로로 돌리면 크게 보여요</div>
    </div>
  );
}
