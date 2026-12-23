import { lazy, Suspense, useEffect, useState } from "react";
import { guestEssayOpen, guestRoute, hwRoute } from "./lib/guest";
import { backHash } from "./lib/hwdesk";      // 숙제 화면에서 로그인하러 갔으면 끝난 뒤 그 화면으로
import { supabase } from "./supabaseClient";
import { useTheme } from "./lib/theme";
import { ThemeDock } from "./components/ThemeToggle";
import SplashAuth from "./components/SplashAuth";
import HomeDash from "./components/HomeDash";
// P0 셸 — 관문·경로층 라우터
import Gate from "./gate/Gate";
import { rolePath } from "./shared/roles";
import { learnAccess } from "./lib/learnAccess";
import { setViewer } from "./lib/viewer";
// 학생앱 베타 — 문제풀이 허브(#/solve/*, 내부에서 화면별 분할)
import SolveRouter from "./pages/solve/SolveRouter";
// ui-v3 셸 — 하단 탭바 4개(대시보드·공부하기·학습 도구·게시판) + 상단 서브탭, 기능 화면은 FeatureBar
import { ShellTop, ShellTabs, shellMode } from "./components/Shell";
import FeatureBar from "./components/FeatureBar";
import Study from "./pages/Study";
import Tools from "./pages/Tools";

// ── 로딩 개선: 첫 화면에 필요 없는 것들은 전부 지연 로딩 — 메인 번들을 줄인다 ──
const ConceptViewer = lazy(() => import("./components/ConceptViewer"));
const MyPage = lazy(() => import("./components/MyPage"));
const PortraitStudio = lazy(() => import("./features/portrait/PortraitStudio"));
const Philosophy = lazy(() => import("./components/Philosophy"));
const GuardianConsent = lazy(() => import("./components/GuardianConsent"));
const Board = lazy(() => import("./pages/board/Board"));
const Records = lazy(() => import("./pages/Records"));
const ToolLeaf = lazy(() => import("./pages/ToolLeaf"));
const PracticeViewer = lazy(() => import("./pages/PracticeViewer"));
const Library = lazy(() => import("./pages/Library"));
const News = lazy(() => import("./pages/News"));
const Duty = lazy(() => import("./pages/Duty"));
// raindrop (v0.4.0) — 가입·인증 흐름
const Signup = lazy(() => import("./pages/Signup"));
const FindAccount = lazy(() => import("./pages/FindAccount"));
const Onboarding = lazy(() => import("./pages/Onboarding"));
const TrialStart = lazy(() => import("./pages/TrialStart"));
const StaffJoin = lazy(() => import("./pages/StaffJoin"));
const QrApprove = lazy(() => import("./pages/QrApprove"));
const QrLogin = lazy(() => import("./pages/QrLogin"));
// 관리자 화면들 — 학생 첫 로딩과 무관
const AdminQna = lazy(() => import("./components/AdminQna"));
const AdminConcepts = lazy(() => import("./components/AdminConcepts"));
const AdminCodes = lazy(() => import("./pages/AdminCodes"));
const AdminUsers = lazy(() => import("./pages/AdminUsers"));
const AdminPractice = lazy(() => import("./pages/AdminPractice"));
const AdminContest = lazy(() => import("./pages/AdminContest"));
const AdminChats = lazy(() => import("./components/AdminChats"));
const AdminImages = lazy(() => import("./components/AdminImages"));
const AdminItemGen = lazy(() => import("./components/AdminItemGen"));
const AdminItemReview = lazy(() => import("./components/AdminItemReview"));
const AdminCorpus = lazy(() => import("./components/AdminCorpus"));
const AdminMonitor = lazy(() => import("./components/AdminMonitor"));
const AdminSchemas = lazy(() => import("./components/AdminSchemas"));
const AdminGuardians = lazy(() => import("./components/AdminGuardians"));
const AdminSignups = lazy(() => import("./components/AdminSignups"));
const AdminCalendar = lazy(() => import("./components/AdminCalendar"));
const AdminWell = lazy(() => import("./pages/AdminWell"));
const AdminDisplay = lazy(() => import("./pages/AdminDisplay"));   // 교실 모니터(가로 화면 도형 애니메이션)
const AdminGames = lazy(() => import("./pages/AdminGames"));       // 게임 — 기울기 샷(일차함수) · 포의 민족(이차함수) · 선빵스타즈(직선 레일 난투) · 관리자 전용
const PrintFindPage = lazy(() => import("./pages/PrintFindPage"));   // 프린트 찾기 — 코드 → 놓인 곳(#/print/<코드>, 2026-12-09)
const AvPlayer = lazy(() => import("./pages/AvPlayer"));   // 공부하기 › 시청각 학습 — 교실 모니터 콘텐츠를 학생이 직접(#/av/<key>)
const SeiroccoApp = lazy(() => import("./apps/seirocco/SeiroccoApp"));
const JongseongApp = lazy(() => import("./apps/jongseong/JongseongApp"));
const AnswerKey = lazy(() => import("./pages/AnswerKey"));
const Silcheon = lazy(() => import("./pages/Silcheon")); // 예상문제 /seirocco/silcheonlon · medicbok · disablebok — 로그인 없이 · 링크를 아는 사람만
const Gldacon = lazy(() => import("./pages/Gldacon")); // 글다콘 토론 · 논술 대비 /seirocco/gldacon — 같은 방식(로그인 없이 · 링크를 아는 사람만)
const Addict = lazy(() => import("./pages/Addict")); // 중독과 사회복지 주관식 · 약술 대비 /seirocco/addictbok — 같은 방식
const SC_SLUGS = ["silcheonlon", "medicbok", "disablebok"]; // 사회복지실천론 · 의료사회복지론 · 장애인복지론 (pages/subjects.js)
const SetsRouter = lazy(() => import("./pages/sets/SetsRouter"));   // 공부하기 › 컨셉 문제 (#/sets/*)
const MockRouter = lazy(() => import("./pages/mock/MockRouter"));
const GuestEssay = lazy(() => import("./pages/mock/GuestEssay"));       // 로그인 없이 서술형 대비(#/guest, 12월 16일까지 — lib/guest.js)
const AskGrade = lazy(() => import("./pages/photo/AskGrade"));
const Homework = lazy(() => import("./pages/hw/Homework"));     // 방학 숙제 검사 · 질문하기(#/hw, 로그인 없이 — 프린트 마지막 쪽 QR)   // 공부하기 › 시험 보기 › 학교별 모의고사 (#/mock/*)
const SpecialRouter = lazy(() => import("./pages/special/SpecialRouter"));   // 공부하기 › 시험 보기 › 스페셜(설문) (#/special/*)
// 서술형 평가 — /e(/코드) 단독 페이지(로그인 무관) · 관리자 등록 화면
const AssessApp = lazy(() => import("./pages/assess/AssessApp"));
const ReportView = lazy(() => import("./pages/report/ReportView"));   // 학부모 상세 보고서(/r#<표>, 로그인 없이 — 종이 보고서 3쪽의 QR · 강사도구가 게시한 것만)
const AdminAssess = lazy(() => import("./pages/assess/AdminAssess"));

/** 지연 청크가 오는 동안의 얇은 자리 표시 */
function PageFall() {
  return <div style={{ padding: "56px 0 40px", textAlign: "center", color: "#8A929C", fontSize: 13 }}>여는 중…</div>;
}

function useHash() {
  const [hash, setHash] = useState(location.hash);
  useEffect(() => {
    const h = () => setHash(location.hash);
    window.addEventListener("hashchange", h);
    return () => window.removeEventListener("hashchange", h);
  }, []);
  return hash;
}

// raindrop 신규 화면용 테마 변수 매핑 (페이지들은 var(--text) 등만 사용)
const RX_CSS = `
.rx-shell{min-height:100vh;color:var(--text)}
.rx-light{background:#EDEFF2;--text:#1F2937;--muted:#6B7480;--surface:#FFFFFF;--surface2:#F1F2F4;--surface3:#E4E7EB;--border:#D9DEE4;--accent:#0DA95F;--good:#16A34A;--bad:#DC2626}
.rx-dark{background:#0B0C0F;--text:#E2E8F0;--muted:#8A929C;--surface:#15171C;--surface2:#1C1F26;--surface3:#23262D;--border:#2B2E36;--accent:#5B8DEF;--good:#4ADE80;--bad:#F87171}
`;
function Rx({ theme, children }) {
  return (
    <div className={`rx-shell rx-${theme}`}>
      <style>{RX_CSS}</style>
      {children}
    </div>
  );
}

// ── 간편인증(TOTP) 게이트: 등록된 기기가 있으면 로그인 직후 6자리 요구 ──
function MfaGate({ theme, onPass }) {
  const [factor, setFactor] = useState(null);
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  useEffect(() => {
    supabase.auth.mfa.listFactors().then(({ data }) => {
      const f = (data?.totp || []).find((x) => x.status === "verified");
      setFactor(f || null);
    });
  }, []);

  const verify = async () => {
    if (!factor || busy) return;
    setBusy(true); setErr("");
    try {
      const { data: ch, error: e1 } = await supabase.auth.mfa.challenge({ factorId: factor.id });
      if (e1) throw e1;
      const { error: e2 } = await supabase.auth.mfa.verify({
        factorId: factor.id, challengeId: ch.id, code: code.trim(),
      });
      if (e2) throw new Error("인증번호가 맞지 않아요. 앱의 최신 번호로 다시 시도해주세요.");
      onPass();
    } catch (e) { setErr(e.message || String(e)); }
    setBusy(false);
  };

  return (
    <Rx theme={theme}>
      <div style={{ maxWidth: 380, margin: "0 auto", padding: "56px 16px", color: "var(--text)" }}>
        <h2 style={{ fontSize: 20, margin: "0 0 8px" }}>간편인증</h2>
        <p style={{ fontSize: 14, color: "var(--muted)", margin: "0 0 14px" }}>
          인증 앱(Google Authenticator 등)에 표시된 6자리 번호를 입력해주세요.
        </p>
        <input value={code} onChange={(e) => setCode(e.target.value)} inputMode="numeric" maxLength={6}
          placeholder="123456" onKeyDown={(e) => e.key === "Enter" && verify()}
          style={{ width: "100%", boxSizing: "border-box", padding: 14, fontSize: 20, letterSpacing: 6,
            textAlign: "center", borderRadius: 12, border: "1px solid var(--border)",
            background: "var(--surface)", color: "var(--text)" }} />
        <button onClick={verify} disabled={busy || code.length !== 6}
          style={{ width: "100%", marginTop: 10, padding: 13, borderRadius: 12, border: "none",
            background: "var(--accent)", color: "#fff", fontSize: 15, fontWeight: 700,
            opacity: busy || code.length !== 6 ? 0.6 : 1 }}>확인</button>
        {err && <p style={{ color: "var(--bad)", fontSize: 13 }}>{err}</p>}
        <button onClick={async () => { await supabase.auth.signOut(); location.hash = ""; }}
          style={{ marginTop: 18, background: "none", border: "none", color: "var(--muted)",
            fontSize: 13, textDecoration: "underline", cursor: "pointer" }}>다른 계정으로 로그인</button>
      </div>
    </Rx>
  );
}

function VerifyGate({ theme, prof }) {
  const minor = prof?.is_minor;
  const trial = prof?.role === "trial";
  const noBirth = !trial && !prof?.birth_date;
  return (
    <Rx theme={theme}>
      <div style={{ maxWidth: 400, margin: "0 auto", padding: "72px 16px", textAlign: "center", color: "var(--text)" }}>
        <h2 style={{ fontSize: 20 }}>🔒 지금은 개념 열람만 가능해요</h2>
        <p style={{ fontSize: 14, color: "var(--muted)", lineHeight: 1.7 }}>
          {trial ? "체험 계정은 개념 열람만 가능해요. 정식 가입 후 모든 기능을 쓸 수 있어요."
            : noBirth ? "나이 확인이 아직 안 됐어요. 생년월일 확인과 본인 인증을 마치면 모든 기능이 열려요."
            : minor ? "만 14세 미만 학생은 보호자(법정대리인) 동의가 확인되면 모든 기능이 열려요."
            : "본인 인증(휴대폰)이 확인되면 모든 기능이 열려요. 마이페이지에서 인증할 수 있어요."}
        </p>
        {trial ? (
          <button onClick={async () => { await supabase.auth.signOut(); location.hash = "#/signup"; }}
            style={{ marginTop: 8, padding: "12px 20px", borderRadius: 12, border: "none",
              background: "var(--accent)", color: "#fff", fontSize: 15, fontWeight: 700 }}>회원가입 하러 가기</button>
        ) : (
          <button onClick={() => (location.hash = noBirth ? "#/onboarding" : minor ? "#/guardian" : "#/me")}
            style={{ marginTop: 8, padding: "12px 20px", borderRadius: 12, border: "none",
              background: "var(--accent)", color: "#fff", fontSize: 15, fontWeight: 700 }}>
            {noBirth ? "확인 이어서 하기" : minor ? "보호자 동의 진행하기" : "마이페이지로 이동"}</button>
        )}
        <p style={{ marginTop: 14 }}>
          <a href="#/" style={{ color: "var(--muted)", fontSize: 13 }}>개념 학습 계속하기</a>
        </p>
      </div>
    </Rx>
  );
}

function TrialExpired({ theme }) {
  return (
    <Rx theme={theme}>
      <div style={{ maxWidth: 380, margin: "0 auto", padding: "72px 16px", textAlign: "center", color: "var(--text)" }}>
        <h2 style={{ fontSize: 20 }}>체험 시간이 끝났어요</h2>
        <p style={{ fontSize: 14, color: "var(--muted)", lineHeight: 1.7 }}>
          24시간 체험이 만료됐어요. 계속 쓰고 싶다면 학원 선생님께 정식 고유번호를 요청한 뒤
          회원가입을 진행해주세요. 체험 중 기록은 보관돼요.
        </p>
        <button onClick={async () => { await supabase.auth.signOut(); location.hash = "#/signup"; }}
          style={{ marginTop: 8, padding: "12px 20px", borderRadius: 12, border: "none",
            background: "var(--accent)", color: "#fff", fontSize: 15, fontWeight: 700 }}>회원가입 하러 가기</button>
      </div>
    </Rx>
  );
}

function AppRoutes() {
  const { theme, toggle } = useTheme();
  const hash = useHash();
  const [session, setSession] = useState(undefined); // undefined = 로딩 중
  const [prof, setProf] = useState(undefined);       // undefined = 미조회
  const [aalOk, setAalOk] = useState(undefined);     // undefined = 확인 중
  const [gOk, setGOk] = useState(undefined);         // 미성년 보호자 동의: true 활성 | false 미완 | null 해당없음
  const [gStarted, setGStarted] = useState(false);   // 보호자 동의 신청 이력
  const [granted, setGranted] = useState(false);     // 운영자 학습 허용(learn_grants) — 동의·인증 기록과 별개

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session ?? null));
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => setSession(s));
    return () => sub.subscription.unsubscribe();
  }, []);

  // 로그인 시 프로필 + 간편인증 수준 조회 (+ 가입 확정, 미성년 보호자 동의 상태)
  useEffect(() => {
    if (!session) { setProf(undefined); setAalOk(undefined); setGOk(undefined); setGranted(false); setViewer(null); return; }
    let alive = true;
    (async () => {
      // 가입 예약 확정 — 이메일 인증 후 첫 로그인 1회 (예약된 전화·고유번호를 프로필에 반영)
      const st = session.user.user_metadata?.signup_token;
      if (st) {
        try {
          await fetch("/api/account", {
            method: "POST",
            headers: { "content-type": "application/json", authorization: `Bearer ${session.access_token}` },
            body: JSON.stringify({ action: "finalize", signup_token: st }),
          });
          await supabase.auth.updateUser({ data: { signup_token: null } });
        } catch { /* 실패 시 다음 로그인에서 재시도 */ }
      }
      const [{ data: p }, { data: aal }, { data: lg }] = await Promise.all([
        supabase.from("profiles")
          .select("role, member_code, trial_expires_at, merged_into, phone_verified, is_minor, birth_date, name, nickname")
          .eq("id", session.user.id).maybeSingle(),
        supabase.auth.mfa.getAuthenticatorAssuranceLevel(),
        // 표가 없거나 조회가 실패하면 data 가 null → 허용 없음(기존 동작)
        supabase.from("learn_grants").select("user_id").eq("user_id", session.user.id).maybeSingle(),
      ]);
      if (!alive) return;
      setGranted(!!lg);
      setProf(p ?? null);
      setViewer(p);      // 프린트 해설 · 컨셉 문제 초등부의 이름 자리(lib/viewer.js)
      setAalOk(!(aal && aal.nextLevel === "aal2" && aal.currentLevel !== "aal2"));
      if (p?.is_minor && p?.role !== "admin") {
        const { data: gs } = await supabase.from("guardian_consents")
          .select("status").eq("student_id", session.user.id);
        if (!alive) return;
        setGStarted((gs || []).length > 0);
        setGOk((gs || []).some((g) => g.status === "active"));
      } else {
        setGOk(null); setGStarted(false);
      }
    })();
    return () => { alive = false; };
  }, [session?.user?.id]);

  // 숙제 화면에서 「로그인하기」로 나왔던 것이면 로그인이 끝나자마자 그 숙제로(소셜 로그인은 첫 화면으로 돌아오므로 여기서)
  useEffect(() => { if (session) { const b = backHash(); if (b) location.hash = b; } }, [session?.user?.id]);   // eslint-disable-line react-hooks/exhaustive-deps

  if (session === undefined) return null;

  // ── 방학 숙제 검사 · 질문하기(Park 12-21) — 로그인 여부와 상관없이 같은 화면(어느 프린트가 열리는지는 서버가 프린트 등록 정보로 가림) ──
  if (hwRoute(hash)) return <Rx theme={theme}><Suspense fallback={null}><Homework hash={hash} /></Suspense></Rx>;

  // ── 로그인 없이 서술형 대비(Park 12-09, 12월 16일까지) — 로그인 안 했거나 가입을 다 마치기 전이면 손님으로 ──
  const guestView = (verifiedNow) => {
    if (!guestEssayOpen() && !verifiedNow) return null;
    if (hash.startsWith("#/guest")) return <Rx theme={theme}><GuestEssay theme={theme} /></Rx>;
    if (verifiedNow || !guestEssayOpen()) return null;
    if (hash.startsWith("#/mock/")) return <Rx theme={theme}><MockRouter hash={hash} theme={theme} guest /></Rx>;
    if (hash.startsWith("#/solve/photo/ask")) return <Rx theme={theme}><Suspense fallback={null}><AskGrade guest initial={decodeURIComponent(hash.split("?")[0].split("/")[4] || "")} /></Suspense></Rx>;
    return null;
  };

  // ── 비로그인 라우트 ──
  if (!session) {
    if (guestRoute(hash)) { const g = guestView(false); if (g) return g; }
    if (hash.startsWith("#/signup")) return <Rx theme={theme}><Signup /></Rx>;
    if (hash.startsWith("#/find")) return <Rx theme={theme}><FindAccount /></Rx>;
    if (hash.startsWith("#/trial")) return <Rx theme={theme}><TrialStart /></Rx>;
    if (hash.startsWith("#/staff-join")) return <Rx theme={theme}><StaffJoin /></Rx>;
    if (hash.startsWith("#/qr-approve")) return <Rx theme={theme}><QrApprove /></Rx>;
    if (hash.startsWith("#/qr")) return <Rx theme={theme}><QrLogin /></Rx>;
    return <SplashAuth theme={theme} onToggleTheme={toggle} onSuccess={() => (location.hash = backHash())} />;
  }

  // ── 로그인 공통 게이트 ──
  if (prof === undefined || aalOk === undefined) return null;
  if (!aalOk) return <MfaGate theme={theme} onPass={() => setAalOk(true)} />;

  if (prof?.role === "trial" && prof.trial_expires_at && new Date(prof.trial_expires_at) < new Date()) {
    return <TrialExpired theme={theme} />;
  }

  // 가입을 끝까지 마쳤으면 승인 없이 전부 연다 — 규칙은 src/lib/learnAccess.js 한 곳 (AI 관문·가입 로그와 같음)
  //  · 만 14세 미만: 보호자 동의(문자 인증 + 제출 = 즉시 활성) 전까지 개념 열람만
  //  · 만 14세 이상: 전화 인증 또는 이메일 가입 확인 전까지 개념 열람만
  //  · 체험(trial): 개념 열람만
  //  · 운영자 학습 허용(learn_grants 행): 위 확인 없이 학습 기능을 연다(관리자 화면은 그대로 관리자만)
  if (prof?.is_minor && prof?.role !== "admin" && gOk === undefined) return null;
  const provider = session.user.app_metadata?.provider || "email";

  // 소셜 첫 로그인 — 생년월일(나이 확인)이 없으면 온보딩부터
  // 소셜 미온보딩: 세션당 1회만 온보딩으로 안내 — 이후엔 자유 이동(기능 잠금은 VerifyGate 담당)
  if (prof && prof.role !== "admin" && provider !== "email" && !prof.birth_date
      && !hash.startsWith("#/onboarding") && !hash.startsWith("#/qr-approve")
      && !sessionStorage.getItem("ob_nudged")) {
    sessionStorage.setItem("ob_nudged", "1");
    location.hash = "#/onboarding";
  }
  const verified = learnAccess({ ...prof, provider, granted, guardianActive: gOk === true }).ok;

  // 미성년이 보호자 동의를 아직 시작하지 않았으면 동의 화면으로 안내
  if (prof?.is_minor && prof?.role !== "admin" && !verified && !gStarted
      && !hash.startsWith("#/guardian") && !hash.startsWith("#/me")) {
    location.hash = "#/guardian";
  }

  const LOCKED = ["#/learn/calc", "#/learn/wrong", "#/learn/hint", "#/board", "#/p/", "#/solve",
    "#/study/practice", "#/study/sets", "#/sets/", "#/study/exam", "#/mock/", "#/special/", "#/tools", "#/records"];
  if (guestRoute(hash)) { const g = guestView(verified); if (g) return g; }
  if (!verified && LOCKED.some((x) => hash.startsWith(x))) {
    return <VerifyGate theme={theme} prof={prof} />;
  }

  // ── 로그인 라우트 ──
  if (hash.startsWith("#/onboarding")) return <Rx theme={theme}><Onboarding /></Rx>;
  if (hash.startsWith("#/qr-approve")) return <Rx theme={theme}><QrApprove /></Rx>;
  if (hash.startsWith("#/find")) return <Rx theme={theme}><FindAccount /></Rx>;
  const pm = hash.match(/^#\/p\/(.+)$/);
  if (pm) {
    const cid = decodeURIComponent(pm[1].split("?")[0]);
    return <Rx theme={theme}>
      <FeatureBar theme={theme} title="예제·유제" sub={cid} back={`#/c/${encodeURIComponent(cid)}`} />
      <PracticeViewer conceptId={cid} />
    </Rx>;
  }
  if (hash.startsWith("#/admin/contest")) return <Rx theme={theme}><AdminContest /></Rx>;
  if (hash.startsWith("#/admin/practice")) return <Rx theme={theme}><AdminPractice /></Rx>;
  if (hash.startsWith("#/admin/codes")) return <Rx theme={theme}><AdminCodes /></Rx>;
  if (hash.startsWith("#/admin/users")) return <Rx theme={theme}><AdminUsers /></Rx>;
  if (hash.startsWith("#/admin/assess")) return <Rx theme={theme}><AdminAssess theme={theme} /></Rx>;

  // 기록 탭(구 게시판 자리) — 촬영 학습 기록. 게시판 라우트는 잠들어 있음(종성 때 재공개).
  if (hash.startsWith("#/records")) return <Rx theme={theme}><Records /></Rx>;
  if (hash.startsWith("#/board")) {
    const sub = hash.replace(/^#\/board\/?/, "");
    return <Rx theme={theme}><Board sub={sub} hash={hash} theme={theme} /></Rx>;
  }
  if (hash.startsWith("#/study")) {
    const sub = hash.replace(/^#\/study\/?/, "");
    return <Rx theme={theme}><Study sub={sub} theme={theme} /></Rx>;
  }
  if (hash.startsWith("#/tools")) {
    const sub = hash.replace(/^#\/tools\/?/, "");
    return <Rx theme={theme}><Tools sub={sub} theme={theme} /></Rx>;
  }
  if (hash === "#/admin/chats") return <Rx theme={theme}><AdminChats theme={theme} /></Rx>;
  if (hash === "#/admin/images") return <Rx theme={theme}><AdminImages theme={theme} /></Rx>;
  if (hash === "#/admin/itemgen") return <Rx theme={theme}><AdminItemGen theme={theme} /></Rx>;
  if (hash === "#/admin/items") return <Rx theme={theme}><AdminItemReview /></Rx>;
  if (hash === "#/admin/corpus") return <Rx theme={theme}><AdminCorpus /></Rx>;
  if (hash === "#/admin/monitor") return <Rx theme={theme}><AdminMonitor /></Rx>;
  if (hash === "#/admin/schemas") return <Rx theme={theme}><AdminSchemas /></Rx>;
  if (hash === "#/admin/guardians") return <Rx theme={theme}><AdminGuardians /></Rx>;
  if (hash === "#/admin/signups") return <Rx theme={theme}><AdminSignups /></Rx>;
  if (hash.startsWith("#/guardian")) return <Rx theme={theme}><GuardianConsent /></Rx>;
  if (hash === "#/admin/calendar") return <Rx theme={theme}><AdminCalendar theme={theme} /></Rx>;
  if (hash === "#/admin/well") return <Rx theme={theme}><AdminWell theme={theme} /></Rx>;
  if (hash === "#/admin/display") return <AdminDisplay />;
  if (hash === "#/admin/games" || hash === "#/admin/games/po" || hash === "#/admin/games/sb") return <AdminGames theme={theme} game={hash === "#/admin/games/po" ? "po" : hash === "#/admin/games/sb" ? "sb" : "slope"} />;
  if (hash.startsWith("#/av/")) return <AvPlayer hash={hash} />;
  const c = hash.match(/^#\/c\/(.+)$/);
  if (c) return <ConceptViewer conceptId={decodeURIComponent(c[1])} theme={theme} />;
  if (hash.startsWith("#/portrait")) {
    return (
      <PortraitStudio onDone={async (blob) => {
        const uid = session.user.id;
        const { error } = await supabase.storage.from("avatars")
          .upload(`${uid}/portrait.png`, blob, { upsert: true, contentType: "image/png" });
        if (!error) {
          const { data } = supabase.storage.from("avatars").getPublicUrl(`${uid}/portrait.png`);
          await supabase.from("profiles").update({ avatar_url: data.publicUrl }).eq("id", uid);
          alert("초상화가 프로필에 저장됐어요!");
          location.hash = "";
        } else alert("저장에 실패했어요. 잠시 후 다시 시도해 주세요.");
      }} />
    );
  }
  if (hash.startsWith("#/philosophy")) return <Philosophy theme={theme} />;
  if (hash.startsWith("#/admin/qna")) return <AdminQna theme={theme} />;
  if (hash.startsWith("#/admin/concepts")) return <AdminConcepts theme={theme} />;
  if (hash.startsWith("#/me")) return <>
    <FeatureBar theme={theme} title="마이페이지" back="#/" />
    <MyPage theme={theme} onToggleTheme={toggle} />
  </>;
  if (hash.startsWith("#/library")) return <Library hash={hash} />;
  if (hash.startsWith("#/news")) return <News hash={hash} />;
  if (hash.startsWith("#/duty")) return <Duty />;
  if (hash.startsWith("#/learn")) {
    const sub = (hash.split("?")[0].split("/")[2] || "").trim();
    // ui-v3: 오답노트·사진 힌트·스피드 연산은 도구함 리프(FeatureBar)로 단독 진입
    if (sub === "wrong" || sub === "hint" || sub === "calc") return <Rx theme={theme}><ToolLeaf kind={sub} theme={theme} /></Rx>;
    // 개념 목록은 공부하기 탭으로 (리다이렉트는 StudentApp 에서 — 여기는 안전망)
    return <Rx theme={theme}><Study sub="concept" theme={theme} /></Rx>;
  }
  if (hash.startsWith("#/print")) return <Rx theme={theme}><PrintFindPage hash={hash} theme={theme} /></Rx>;
  if (hash.startsWith("#/solve")) return <Rx theme={theme}><SolveRouter hash={hash} theme={theme} /></Rx>;
  if (hash.startsWith("#/sets/")) return <Rx theme={theme}><SetsRouter hash={hash} theme={theme} /></Rx>;
  if (hash.startsWith("#/mock/")) return <Rx theme={theme}><MockRouter hash={hash} theme={theme} /></Rx>;
  if (hash.startsWith("#/special/")) return <Rx theme={theme}><SpecialRouter hash={hash} theme={theme} /></Rx>;
  return <HomeDash theme={theme} onToggleTheme={toggle} />;
}


// ── 학생앱(기존 전체) — 경로층 아래서 무수정 동작 ──
function StudentApp() {
  const hash = useHash();
  const { theme } = useTheme();

  // ui-v3 리다이렉트 — 옛 허브 해시를 새 카테고리로 (딥링크·기능 화면은 그대로)
  useEffect(() => {
    const h = hash.split("?")[0].replace(/\/$/, "");
    const R = {
      "#/learn": "#/study/concept",
      "#/learn/concept": "#/study/concept",
      "#/solve": "#/study/practice",
      "#/solve/practice": "#/study/practice",
      "#/solve/test": "#/study/exam",
    };
    if (R[h]) location.replace(R[h]);
    else if (h.startsWith("#/learn/concept/")) location.replace("#/study/concept");
  }, [hash]);

  const mode = shellMode(hash);
  return (
    <>
      {mode === "browse" && <ShellTop theme={theme} hash={hash} />}
      <Suspense fallback={<PageFall />}><AppRoutes /></Suspense>
      {mode === "browse" && <ShellTabs theme={theme} hash={hash} />}
    </>
  );
}

const KNOWN_SEGS = ["", "walking", "running", "seirocco", "jongseong", "answers", "answerswebview", "e", "r"];

function usePathSeg() {
  const read = () => location.pathname.split("/")[1] || "";
  const [seg, setSeg] = useState(read);
  useEffect(() => {
    const h = () => setSeg(read());
    window.addEventListener("popstate", h);
    window.addEventListener("pathchange", h);
    return () => { window.removeEventListener("popstate", h); window.removeEventListener("pathchange", h); };
  }, []);
  return [seg, setSeg];
}

// ── 경로층 라우터(P0): pathname 1단계 = 앱 선택, 해시 = 앱 내부(현행 그대로) ──
function PathRouter() {
  const { theme, toggle } = useTheme();
  const hash = useHash();
  const [seg, setSeg] = usePathSeg();
  const [session, setSession] = useState(undefined);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session ?? null));
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => setSession(s ?? null));
    return () => sub.subscription.unsubscribe();
  }, []);

  // 경로 → 테마 스코프(신규 셸·향후 공용 컴포넌트용)
  useEffect(() => {
    document.documentElement.dataset.app =
      seg === "seirocco" ? "seirocco" : seg === "jongseong" ? "jongseong" : "ashrain";
  }, [seg]);

  // 시험판 주소 /answerswebview → 정식 /answers (2026-10-06, 웹 해설을 정식으로 교체)
  useEffect(() => {
    if (seg === "answerswebview") {
      history.replaceState(null, "", "/answers" + location.search + location.hash);
      setSeg("answers");
    }
  }, [seg, setSeg]);

  // 미지의 경로 → 관문으로 정리
  useEffect(() => {
    if (!KNOWN_SEGS.includes(seg)) {
      history.replaceState(null, "", "/" + location.hash);
      setSeg("");
    }
  }, [seg, setSeg]);

  // 관문(/) + 로그인 → 마지막 역할 경로로 (주소만 교체, 리로드 없음)
  useEffect(() => {
    if (seg !== "" || !session) return;
    const last = session.user.user_metadata?.last_role || "student";
    const to = rolePath(last);
    history.replaceState(null, "", to + location.search + location.hash);
    setSeg(to.slice(1));
  }, [seg, session, setSeg]);

  // /walking ↔ /running 무음 동기화 — honor_path 기준. 컬럼 미존재·조회 실패는 조용히 통과.
  // 합격 공지 없음: 자격이 생기면 다음 접속부터 주소만 바뀌고, 미자격 /running 진입은 잠금 화면 없이 치환.
  useEffect(() => {
    if (!session || (seg !== "walking" && seg !== "running")) return;
    let alive = true;
    supabase.from("profiles").select("honor_path").eq("id", session.user.id).maybeSingle()
      .then(({ data, error }) => {
        if (!alive || error) return;
        const honor = !!data?.honor_path;
        if (seg === "running" && !honor) { history.replaceState(null, "", "/walking" + location.hash); setSeg("walking"); }
        else if (seg === "walking" && honor) { history.replaceState(null, "", "/running" + location.hash); setSeg("running"); }
      })
      .catch(() => {});
    return () => { alive = false; };
  }, [seg, session?.user?.id, setSeg]);

  // 빠른 정답지 — 로그인 여부와 무관하게 열람(학생앱 셸 밖 단독 페이지)
  if (seg === "answers" || seg === "answerswebview")   // answerswebview = 시험판 시절 주소 — 위 효과가 /answers 로 바꿔 준다
    return <Suspense fallback={null}><AnswerKey theme={theme} web /></Suspense>;

  // 서술형 평가 — QR(/e/<코드>)·앱 알림이 여는 단독 페이지. 로그인돼 있으면 계정에, 아니면 기기·2쪽 이름으로 남는다
  if (seg === "e") return <Suspense fallback={<PageFall />}><AssessApp theme={theme} /></Suspense>;

  // 학부모 상세 보고서 — 종이 보고서 3쪽의 QR(/r#<표>)이 여는 단독 페이지. 로그인 여부와 상관없이 같은 화면(강사가 게시한 것만 서버가 읽어 준다)
  if (seg === "r") return <Suspense fallback={<PageFall />}><ReportView /></Suspense>;

  if (seg === "walking" || seg === "running") return <StudentApp />;

  // 예상문제(사회복지실천론 · 의료사회복지론 · 장애인복지론) — 시록고 주소 밑이지만 로그인 없이 여는 단독 페이지(시록고 화면 · 메뉴에는 없음, 지인에게 링크만 공유)
  if (seg === "seirocco" && location.pathname.split("/")[2] === "gldacon")
    return <Suspense fallback={<PageFall />}><Gldacon theme={theme} /></Suspense>;
  if (seg === "seirocco" && location.pathname.split("/")[2] === "addictbok")
    return <Suspense fallback={<PageFall />}><Addict theme={theme} /></Suspense>;
  if (seg === "seirocco" && SC_SLUGS.includes(location.pathname.split("/")[2]))
    return <Suspense fallback={<PageFall />}><Silcheon theme={theme} subject={location.pathname.split("/")[2]} /></Suspense>;

  if (seg === "seirocco" || seg === "jongseong") {
    if (session === undefined) return null;
    if (!session) return <SplashAuth theme={theme} onToggleTheme={toggle} onSuccess={() => {}} />;
    const Shell = seg === "seirocco" ? SeiroccoApp : JongseongApp;
    return <Suspense fallback={null}><Shell /></Suspense>;
  }

  if (!KNOWN_SEGS.includes(seg)) return null;

  // seg === "" — 관문
  if (session === undefined) return null;
  if (session) return null; // 위 효과가 역할 경로로 옮기는 중
  // pushState는 hashchange를 발생시키지 않으므로 상태(hash) 대신 실제 값을 읽는다
  const liveHash = location.hash;
  if (liveHash && liveHash !== "#" && liveHash !== "#/") return <StudentApp />; // 레거시 비로그인 해시(#/signup, #/qr 등)
  return <Gate />;
}

export default function App() {
  return (
    <>
      <PathRouter />
      <ThemeDock />{/* 위 막대가 없는 화면에만 오른쪽 위 다크/라이트 단추 (components/ThemeToggle.jsx) */}
    </>
  );
}
