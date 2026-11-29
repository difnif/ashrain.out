// 시록고 — 해우소(#/haeuso) · 근심을 푸는 곳. 강사(와 관리자)만 — 조교 모드에서는 열리지 않는다(SeiroccoApp 의 AST).
// 지금은 스며듦(가제 · v0.1) 하나 — 상담용 보이스가 있는 건축 · 재배 게임의 '내 땅' 1장. src/features/games/seumyeodeum.html
// 설계 문서는 BG-보드게임 프로젝트의 claude/건축재배게임.md. 강사 앱이라 성인 전용으로 시작한다는 결정과도 맞는다.
// 게임은 HTML 한 장이다. 이 화면이 열릴 때만 내려받고(따로 나뉜 파일), 샌드박스 iframe(allow-scripts — 앱의 저장소 · 로그인 세션에 닿지 않는다)에 띄운다.
// 게임(Games.jsx) · 관리자 게임(AdminGames.jsx)과 같은 약속을 쓴다:
//   테마 — 처음엔 문서에 data-theme 으로 심고, 앱 테마가 바뀌면 { type: "ash-theme", theme } 을 넘긴다(판이 새로 시작되지 않는다).
//   전체 화면 — 게임이 Fullscreen API 를 먼저 쓰고, 막힌 기기에서는 { type: "ash-immersive", on } 을 보내면 iframe 을 화면 가득 띄운다.
//   저장 — { type: "ash-store-get" | "ash-store-set", key, data } 를 받아 이 기기의 localStorage("ashrain.games.<key>")에 맡아 두고
//          { type: "ash-store", key, data } 로 돌려준다(이 iframe 에서 온 것만, 20KB 까지).
// 그림: 미드저니 그림을 public/haeuso/ 에 정해진 이름으로 두면 게임이 코드 그림 대신 쓴다(없으면 코드 그림).
import { useEffect, useMemo, useRef, useState } from "react";
import { useTheme } from "../../../lib/theme";

const GAME = { key: "seumyeodeum", title: "스며듦", sub: "가제 · v0.1 — 목소리가 스며드는 작은 섬",
  load: () => import("../../../features/games/seumyeodeum.html?raw") };
const STORE_PREFIX = "ashrain.games.";
const themeOf = (t) => (t === "light" ? "light" : "dark");

export default function Haeuso() {
  const { theme } = useTheme();
  const [html, setHtml] = useState(null);
  const [err, setErr] = useState("");
  const [imm, setImm] = useState(false);
  const frame = useRef(null);
  const themeNow = useRef(theme);
  themeNow.current = theme;

  useEffect(() => {
    let alive = true;
    GAME.load()
      .then((m) => { if (alive) setHtml(m.default); })
      .catch(() => { if (alive) setErr("해우소를 불러오지 못했어요. 새로고침해 주세요."); });
    return () => { alive = false; };
  }, []);

  // 게임이 보내는 전체 화면 · 저장 요청 — 이 iframe 에서 온 것만
  useEffect(() => {
    const on = (e) => {
      if (!frame.current || e.source !== frame.current.contentWindow) return;
      const d = e.data;
      if (!d || typeof d !== "object") return;
      if (d.type === "ash-immersive") { setImm(!!d.on); return; }
      if ((d.type !== "ash-store-get" && d.type !== "ash-store-set") || !/^[a-z0-9-]{1,40}$/.test(d.key || "")) return;
      const k = STORE_PREFIX + d.key;
      if (d.type === "ash-store-set") {
        try { const s = JSON.stringify(d.data ?? null); if (s.length <= 20000) localStorage.setItem(k, s); } catch { /* 저장소가 막혀도 게임은 돈다 */ }
        return;
      }
      let data = null;
      try { data = JSON.parse(localStorage.getItem(k) || "null"); } catch { data = null; }
      e.source.postMessage({ type: "ash-store", key: d.key, data }, "*");
    };
    window.addEventListener("message", on);
    return () => window.removeEventListener("message", on);
  }, []);

  // 문서가 처음 올 때의 테마를 심는다 — 이후 테마가 바뀌어도 srcDoc 은 그대로(다시 읽히지 않게)
  const doc = useMemo(() => html && html.replace('<html lang="ko">', `<html lang="ko" data-theme="${themeOf(themeNow.current)}">`), [html]);
  const post = () => frame.current?.contentWindow?.postMessage({ type: "ash-theme", theme: themeOf(themeNow.current) }, "*");
  useEffect(() => { post(); }, [theme]);

  return (
    <div className={"hs-root" + (imm ? " hs-imm" : "")}>
      <style>{CSS}</style>
      <div className="hs-head">
        <b>해우소</b>
        <span className="hs-sub">근심을 푸는 곳 · {GAME.title}({GAME.sub}) · 강사가 해 보며 다듬는 중</span>
      </div>
      {err ? <p className="hs-note">{err}</p>
        : !doc ? <p className="hs-note">여는 중…</p>
        : <iframe ref={frame} className="hs-frame" title={GAME.title} srcDoc={doc} sandbox="allow-scripts"
            allow="fullscreen; autoplay" allowFullScreen onLoad={post} />}
    </div>
  );
}

const CSS = `
.ap-wrap.g-wide { max-width: 1280px; }
.hs-root { display: flex; flex-direction: column; gap: 8px; }
.hs-head { display: flex; align-items: baseline; gap: 8px; flex-wrap: wrap; font-size: 14px; color: var(--ink); }
.hs-sub { color: var(--mut); font-size: 12.5px; }
.hs-frame { width: 100%; height: calc(100vh - 200px); height: calc(100dvh - 200px); min-height: 560px;
  border: 1px solid var(--bd); border-radius: 14px; display: block; background: #1B2040; }
.hs-imm .hs-frame { position: fixed; inset: 0; width: 100vw; height: 100vh; height: 100dvh; min-height: 0;
  border: 0; border-radius: 0; z-index: 1000; }
.hs-note { text-align: center; padding: 48px 16px; margin: 0; font-size: 14px; color: var(--mut); }
`;
