// ashrain.out — 로그인 없이 「서술형 대비」 (#/guest, Park 2026-12-09 — 12월 16일까지)
// 학교별 모의고사 가운데 판이 「서술형」인 시험만 — 누르면 시험 화면(#/mock/<id>: 바로 풀기 · 한 문제씩 · 해설지 · 해설 영상 · 자료 받기 · 📮 채점 요청).
// 로그인한 학생도 같은 목록을 본다(가입을 다 마치기 전이어도). 날짜 · 열리는 주소: lib/guest.js
import { useEffect, useState } from "react";
import FeatureBar from "../../components/FeatureBar";
import { loadMockIndex } from "../../lib/mockexams";
import { GUEST_ED, GUEST_UNTIL_KO, guestEssayOpen } from "../../lib/guest";
import { supabase } from "../../supabaseClient";
import "./mock.css";

const CSS = `
.ge-wrap { max-width:720px; margin:0 auto; padding:14px 14px 40px; }
.ge-hero { border:1px solid var(--border); background:var(--surface2); border-radius:16px; padding:16px; margin-bottom:14px; }
.ge-hero h1 { margin:0 0 6px; font-size:20px; }
.ge-hero p { margin:0; font-size:13px; line-height:1.7; color:var(--muted); }
.ge-hero .until { display:inline-block; margin-top:8px; padding:4px 10px; border-radius:999px; font-size:12px; font-weight:800; background:color-mix(in srgb, var(--accent) 14%, transparent); color:var(--accent); }
.ge-sec { margin:16px 2px 8px; font-size:13px; font-weight:800; color:var(--muted); }
.ge-list { display:flex; flex-direction:column; gap:8px; }
.ge-ex { display:flex; align-items:center; gap:12px; text-align:left; width:100%; padding:13px 14px; border-radius:14px; border:1px solid var(--border); background:var(--surface); color:var(--text); font-family:inherit; cursor:pointer; }
.ge-ex .ic { font-size:26px; }
.ge-ex .tx { flex:1; min-width:0; }
.ge-ex b { display:block; font-size:15px; }
.ge-ex small { display:block; font-size:12px; color:var(--muted); line-height:1.5; margin-top:2px; }
.ge-ex .go { font-size:20px; color:var(--muted); }
.ge-empty { padding:16px; border:1px dashed var(--border); border-radius:12px; font-size:13px; color:var(--muted); text-align:center; }
.ge-login { margin-top:18px; font-size:12.5px; color:var(--muted); text-align:center; line-height:1.7; }
.ge-login a { color:var(--accent); font-weight:800; }
`;

export default function GuestEssay({ theme }) {
  const [idx, setIdx] = useState(null);
  const [err, setErr] = useState("");
  const [signed, setSigned] = useState(false);
  useEffect(() => {
    loadMockIndex().then(setIdx).catch((e) => setErr(e.message || "불러오지 못했어요"));
    supabase.auth.getSession().then(({ data }) => setSigned(!!data?.session)).catch(() => {});
  }, []);
  const open = guestEssayOpen();
  const exams = (idx?.exams || []).filter((e) => e.ed === GUEST_ED);
  const schools = new Map((idx?.schools || []).map((s) => [s.id, s]));
  const bySchool = [...new Set(exams.map((e) => e.school))];
  return (
    <>
      <style>{CSS}</style>
      <FeatureBar theme={theme} title="서술형 대비" sub={signed ? "" : "로그인 없이"} back="#/" />
      <div className="ge-wrap">
        <div className="ge-hero">
          <h1>✍️ 서술형 대비</h1>
          <p>풀이 과정까지 쓰는 서답형만 모은 시험이에요. 바로 풀기 · 한 문제씩 · 해설지 · 해설 영상 · 자료 받기, 종이에 푼 답안을 찍어 보내는 「📮 채점 요청」까지 쓸 수 있어요.</p>
          {!signed && <span className="until">로그인 없이 {GUEST_UNTIL_KO}까지</span>}
        </div>
        {!open && !signed ? (
          <div className="ge-empty">로그인 없이 쓰는 기간({GUEST_UNTIL_KO}까지)이 끝났어요. 로그인하면 계속 쓸 수 있어요.</div>
        ) : err ? (
          <div className="ge-empty">목록을 불러오지 못했어요 — 연결을 확인해 주세요. ({err})</div>
        ) : !idx ? (
          <div className="ge-empty">불러오는 중…</div>
        ) : !exams.length ? (
          <div className="ge-empty">서술형 대비 시험을 올리는 중이에요 — 조금만 기다려 주세요.</div>
        ) : bySchool.map((sid) => (
          <div key={sid}>
            <div className="ge-sec">{schools.get(sid)?.name || sid}</div>
            <div className="ge-list">
              {exams.filter((e) => e.school === sid).map((e) => (
                <button key={e.id} type="button" className="ge-ex" onClick={() => (location.hash = `#/mock/${e.id}`)}>
                  <span className="ic" aria-hidden="true">✍️</span>
                  <span className="tx"><b>{e.title}</b>
                    <small>{[e.sub, `${e.year}학년도 ${e.grade} ${e.term}`, e.n?.sa ? `서답형 ${e.n.sa}문항` : "", e.code ? `코드 ${e.code}` : ""].filter(Boolean).join(" · ")}</small></span>
                  <span className="go" aria-hidden="true">›</span>
                </button>
              ))}
            </div>
          </div>
        ))}
        {!signed && <p className="ge-login">다른 공부 기능은 <a href="#/">로그인</a>하면 쓸 수 있어요.</p>}
      </div>
    </>
  );
}
