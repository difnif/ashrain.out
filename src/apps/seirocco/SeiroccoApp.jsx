// src/apps/seirocco/SeiroccoApp.jsx — 시록고 셸 v3 (기록 중심 재편)
// 본질: 기록. 서고(장서고·문서고·기록고) · 사무(행정, 무료) · 서무(코퍼스, 유료) + 공통 광장(하소·방).
// 내부 해시: #/ 홈 · #/seogo(/:tab) · #/samu(/:id) · #/seomu(/:tab) · #/more
//           #/haso · #/bang · #/my · #/support · #/fonts(관리자) · #/tt(/…) 강사도구(PC 강사도구의 웹판)
//           #/games 게임(강사가 해 보며 다듬는 게임 — 무제(예전 굴뚝새) 1막 베타, 더보기에서)
//           #/haeuso 해우소(근심을 푸는 곳 — 스며듦(가제) v0.1, 상담용 보이스가 있는 건축 · 재배 게임, 더보기에서)
//           #/gyvoice 격언 녹음 창고(모니터 녹음 모드에서 녹음한 격언 · 목소리 학습용 내려받기 · AI 목소리 올리기)
//           #/gyeok 격언 도우미(PRZ-1 코드 → 그달 격언 · 보고서 문장, 격언 1,009개 찾아보기 — 더보기에서)
//           #/jbh(/:단원) 정반합(질문으로 배우기 — 정 · 반 · 합 질문을 인지 → 이해 → 응용 → 풀이 단계로, 과학 30단원 — 더보기에서)
//           #/mon 강의실 모니터(켜면 바로 재생 · 끝없이 — 모드 1 원 · 2 격언 · 3 원+격언, 격언 도우미에서 격언 고정. 시록고 틀 없이 화면 전체)
//           #/socra 소크라테스(튜터 · 이데아 · 질문평가 문답 + 대화 흐름 평가 — AI 대화, 더보기에서)
import { lazy, Suspense, useEffect, useState } from "react";
import { supabase } from "../../supabaseClient";
import RoleSwitch from "../../shared/RoleSwitch";
import LogoTrigger from "../../shared/LogoTrigger";
import { getMemberships, navigatePath, studentPath } from "../../shared/roles";
import { Kit, useAppHash } from "../../shared/demo";
import Haso from "../../shared/spaces/Haso";
import Bang from "../../shared/spaces/Bang";
import Home from "./pages/Home";
import Seogo from "./pages/Seogo";
import Samu from "./pages/Samu";
import Seomu from "./pages/Seomu";
import My from "./pages/My";
import Support from "./pages/Support";
import Fonts from "./pages/Fonts";
import More from "./pages/More";
const TeacherTool = lazy(() => import("./TeacherTool"));
const Games = lazy(() => import("./pages/Games"));
const Haeuso = lazy(() => import("./pages/Haeuso"));
const Gyeokeon = lazy(() => import("./pages/Gyeokeon"));
const GyVoice = lazy(() => import("./pages/GyVoice"));
const Jeongbanhap = lazy(() => import("./pages/Jeongbanhap"));
const Socra = lazy(() => import("./pages/Socra"));
const Monitor = lazy(() => import("./monitor/Monitor"));

const NAV = [["", "홈"], ["seogo", "서고"], ["samu", "사무"], ["seomu", "서무"], ["tt", "강사도구"], ["more", "더보기"]];
const MORE_SET = ["haso", "bang", "my", "support", "fonts", "games", "haeuso", "gyeok", "gyvoice", "jbh", "socra", "mon", "more"];

export default function SeiroccoApp() {
  const [ms, setMs] = useState(null);
  const [adm, setAdm] = useState(false);
  const [page, param] = useAppHash();

  useEffect(() => {
    let alive = true;
    (async () => {
      const m = await getMemberships();
      let ad = false;
      const { data: s } = await supabase.auth.getSession();
      const uid = s?.session?.user?.id;
      if (uid) {
        const { data: p } = await supabase.from("profiles").select("role").eq("id", uid).maybeSingle();
        ad = p?.role === "admin";
      }
      if (alive) { setMs(m); setAdm(ad); }
    })();
    return () => { alive = false; };
  }, []);

  const roles = (ms || []).map((m) => m.role);
  const isInstructor = roles.includes("instructor") || adm;
  const isAssistant = !isInstructor && roles.includes("assistant");
  const allowed = isInstructor || isAssistant;

  const PAGES = { "": Home, seogo: Seogo, samu: Samu, seomu: Seomu,
    haso: Haso, bang: Bang, my: My, support: Support, fonts: Fonts, more: More, tt: TeacherTool, games: Games, haeuso: Haeuso, gyeok: Gyeokeon, gyvoice: GyVoice, jbh: Jeongbanhap, socra: Socra };
  // 조교 제한 모드: 광장과 문의만
  const AST = { "": Home, haso: Haso, bang: Bang, support: Support };
  const Cmp = (isAssistant ? AST[page] : PAGES[page]) || Home;
  const navCur = MORE_SET.includes(page) ? "more" : page;

  // 강의실 모니터: 시록고 틀 없이 화면 전체(강사만)
  if (page === "mon" && ms !== null && isInstructor) {
    return <Suspense fallback={null}><Monitor /></Suspense>;
  }

  return (
    <div className="ap-shell">
      <Kit />
      <div className={"ap-wrap" + (page === "tt" && !isAssistant ? " tt-wide" : (page === "games" || page === "haeuso") && !isAssistant ? " g-wide" : "")}>
        <header style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 12 }}>
          <LogoTrigger handle={<span className="lt-tile">시</span>}
            right={{ tag: "모", label: "학부모앱", go: () => navigatePath("/jongseong") }}
            down={{ tag: <img src="/brand/ashrain_logo.png" alt="학생" />, label: "학생앱",
              go: async () => navigatePath(await studentPath()) }}
            onLogoClick={() => (location.hash = "")} />
          <h1 style={{ fontSize: 19, margin: 0, letterSpacing: ".02em", cursor: "pointer" }}
            onClick={() => (location.hash = "")}>시록고 <span style={{ fontSize: 15, color: "var(--mut)", fontWeight: 400 }}>SEIROCCO</span></h1>
          {isAssistant && (
            <span style={{ fontSize: 11, fontWeight: 800, color: "var(--ac)",
              border: "1px solid var(--ac)", borderRadius: 999, padding: "3px 9px" }}>조교 모드</span>
          )}
          <span style={{ flex: 1 }} />
          <button className="ap-btn" onClick={async () => { await supabase.auth.signOut(); navigatePath("/"); }}>
            로그아웃
          </button>
        </header>

        <RoleSwitch current={isAssistant ? "assistant" : "instructor"} />

        {ms === null ? null : allowed ? (
          <>
            <div className="d-tabs" style={{ marginBottom: 10 }}>
              {(isAssistant ? [["", "홈"], ["haso", "하소"], ["bang", "방"], ["support", "문의"]] : NAV).map(([k, l]) => (
                <button key={k} className={"d-tab" + (navCur === k ? " on" : "")}
                  onClick={() => (location.hash = "#/" + k + (k === "tt" ? "/grade" : ""))}>{l}</button>
              ))}
            </div>
            <Suspense fallback={<div className="ap-card">불러오는 중…</div>}>
              <Cmp param={param} isAssistant={isAssistant} isAdmin={adm} />
            </Suspense>
          </>
        ) : (
          <div className="ap-card">
            <p className="ap-sec">안내</p>
            <p style={{ fontSize: 14.5, margin: "0 0 6px", fontWeight: 700 }}>강사 권한이 아직 없어요</p>
            <p style={{ fontSize: 13.5, color: "var(--mut)", lineHeight: 1.7, margin: "0 0 14px" }}>
              운영자가 권한을 부여하면 이곳이 열려요.
            </p>
            <button className="ap-btn pri" onClick={async () => navigatePath(await studentPath())}>학생앱으로 가기</button>
          </div>
        )}
      </div>
    </div>
  );
}
