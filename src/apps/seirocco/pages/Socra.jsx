// 시록고 소크라테스 — 튜터(산파술) · 이데아(논박술) · 질문평가(탐문) + 대화 흐름 평가 (#/socra, 더보기에서)
// 서버: api/ai.js task "socra" (강사 · 관리자). 숨은 인물 카드는 서버에만 있고, 평가가 끝나야 화면에 나온다.
import { useEffect, useRef, useState } from "react";
import { Page, Card, Row, Chip, Tabs } from "../../../shared/demo";
import { api } from "../../../lib/authx";
import { MODES, IDEA_TOPICS, TUTOR_EXAMPLES, PROBE_CARDS, IDEA_OPENING, splitEnd } from "../socra/cards";

const KEY = "ashrain.socra.v1";
const load = () => { try { return JSON.parse(localStorage.getItem(KEY) || "null"); } catch { return null; } };
const save = (v) => { try { v ? localStorage.setItem(KEY, JSON.stringify(v)) : localStorage.removeItem(KEY); } catch { /* 저장 못 해도 대화는 계속 */ } };

const CSS = `
.so-log{display:flex;flex-direction:column;gap:8px;max-height:56vh;max-height:56dvh;overflow-y:auto;padding:2px}
.so-m{max-width:86%;border:1px solid var(--bd);border-radius:13px;padding:9px 12px;font-size:13.5px;line-height:1.65;white-space:pre-wrap;word-break:break-word}
.so-m.me{align-self:flex-end;background:var(--in)}
.so-m.ai{align-self:flex-start;background:var(--card)}
.so-n{display:block;font-size:10.5px;font-weight:800;color:var(--mut);margin-bottom:2px}
.so-think{font-size:12.5px;color:var(--mut)}
.so-err{font-size:12.5px;color:var(--down);margin:6px 0 0}
.so-bar{display:flex;gap:8px;align-items:flex-end;margin-top:10px}
.so-bar textarea{min-height:44px;max-height:140px}
.so-bar .d-btn{white-space:nowrap;flex:none}
.so-acts{display:flex;gap:8px;flex-wrap:wrap;margin-top:8px}
.so-end{border:1.5px solid var(--ac);color:var(--ac);border-radius:12px;padding:10px 12px;font-size:13px;font-weight:800;margin-top:10px}
.so-ax{margin-bottom:10px}
.so-ax-h{display:flex;justify-content:space-between;font-size:13px;font-weight:700;margin-bottom:4px}
.so-ax-w{font-size:12px;color:var(--mut);line-height:1.6;margin-top:4px}
.so-tot{font-size:28px;font-weight:800;color:var(--ac)}
.so-fact{display:flex;gap:8px;align-items:flex-start;padding:8px 0;border-bottom:1px solid var(--bd);font-size:12.5px;line-height:1.6}
.so-fact:last-child{border-bottom:0}
.so-turn{display:flex;gap:8px;align-items:baseline;font-size:12.5px;padding:4px 0}
.so-turn b{min-width:30px}
.so-tk{font-size:11px;font-weight:800;border:1px solid var(--bd);border-radius:999px;padding:1px 8px;color:var(--mut);white-space:nowrap}
.so-mo{font-size:12.5px;line-height:1.6;padding:6px 0}
`;

const userNo = (hist, idx) => hist.slice(0, idx + 1).filter((m) => m.role === "user" && !m.content.startsWith("[시작]")).length;

export default function Socra() {
  const saved = load();
  const [mode, setMode] = useState(saved?.mode || "idea");
  const [topic, setTopic] = useState(saved?.topic || "");
  const [card, setCard] = useState(saved?.card || "");
  const [hist, setHist] = useState(saved?.hist || []);       // 모델에 가는 대화 { role, content }
  const [ended, setEnded] = useState(saved?.ended || null);  // 「도달」 · 「아포리아」 · 「정의 통과」 · 「결론」
  const [review, setReview] = useState(saved?.review || null);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const endRef = useRef(null);

  const started = hist.length > 0;
  const turns = hist.filter((m) => m.role === "user" && !m.content.startsWith("[시작]")).length;

  useEffect(() => { save(started ? { mode, topic, card, hist, ended, review } : null); }, [mode, topic, card, hist, ended, review, started]);
  useEffect(() => { endRef.current?.scrollIntoView({ block: "end" }); }, [hist, busy]);

  const call = async (h, extra = {}) => api("ai", { task: "socra", mode, topic, card, messages: h, ...extra }, { auth: true });

  const reply = async (h) => {
    setBusy(true); setErr("");
    try {
      const r = await call(h);
      const { text, end } = splitEnd(r.reply);
      const h2 = [...h, { role: "assistant", content: text }];
      setHist(h2);
      if (end) setEnded(end);
      return h2;
    } catch (e) { setErr(e.message); return null; }
    finally { setBusy(false); }
  };

  const start = async () => {
    setErr(""); setReview(null); setEnded(null);
    if (mode === "tutor") {
      const t = topic.trim(); if (!t) return setErr("배우고 싶은 문제나 개념을 적어 주세요");
      const h = [{ role: "user", content: "[시작] 주제: " + t }];
      setHist(h); await reply(h);
    } else if (mode === "idea") {
      const t = topic.trim(); if (!t) return setErr("안다고 생각하는 개념을 하나 골라 주세요");
      setHist([{ role: "user", content: "[시작] 개념: " + t }, { role: "assistant", content: IDEA_OPENING(t) }]);
    } else {
      const c = PROBE_CARDS.find((x) => x.id === card); if (!c) return setErr("인물을 골라 주세요");
      setHist([{ role: "user", content: "[시작]" }, { role: "assistant", content: c.opening }]);
    }
  };

  const send = async (prefix = "") => {
    const t = input.trim();
    if (!t || busy) return;
    setInput("");
    const h = [...hist, { role: "user", content: prefix + t }];
    setHist(h);
    const h2 = await reply(h);
    if (h2 && prefix === "[결론] ") { setEnded("결론"); runReview(h2); }
  };

  const runReview = async (h = hist) => {
    setBusy(true); setErr("");
    try { const r = await call(h, { phase: "review" }); setReview(r.review); }
    catch (e) { setErr(e.message); }
    finally { setBusy(false); }
  };

  const reset = () => { setHist([]); setEnded(null); setReview(null); setInput(""); setErr(""); };
  const switchMode = (m) => { if (started) return; setMode(m); setTopic(""); setCard(""); setErr(""); };

  const modeInfo = MODES.find((m) => m[0] === mode);
  const cardInfo = PROBE_CARDS.find((c) => c.id === card);
  const headline = mode === "probe" ? cardInfo?.title : topic;

  return (
    <Page title="소크라테스" right={<Chip tone="ac">베타</Chip>}>
      <style>{CSS}</style>

      {!started && (
        <>
          <Tabs items={MODES.map(([k, l]) => [k, l])} cur={mode} onSel={switchMode} />
          <Card title={modeInfo[1] + " 모드"}>
            <p className="d-note" style={{ margin: "0 0 10px" }}>{modeInfo[2]}</p>
            {mode === "tutor" && (
              <>
                <p className="d-lbl">배우고 싶은 문제나 개념</p>
                <textarea className="d-in" value={topic} onChange={(e) => setTopic(e.target.value)} placeholder="문제를 붙여 넣거나, 궁금한 것을 적어 주세요" />
                <div className="so-acts">{TUTOR_EXAMPLES.map((x) => <button key={x} className="d-tab" onClick={() => setTopic(x)}>{x}</button>)}</div>
              </>
            )}
            {mode === "idea" && (
              <>
                <p className="d-lbl">안다고 생각하는 개념 하나</p>
                <input className="d-in" value={topic} onChange={(e) => setTopic(e.target.value)} placeholder="예: 함수" />
                <div className="so-acts">{IDEA_TOPICS.map((x) => <button key={x} className={"d-tab" + (topic === x ? " on" : "")} onClick={() => setTopic(x)}>{x}</button>)}</div>
                <p className="d-note" style={{ margin: "10px 0 0" }}>정의가 정당한 반례를 세 번 버티면 「정의 통과」, 무너져 더 나아가지 못하면 「아포리아」 — 모른다는 걸 알게 된 것도 도달이에요.</p>
              </>
            )}
            {mode === "probe" && (
              <>
                {PROBE_CARDS.map((c) => (
                  <Row key={c.id} main={c.title} sub={c.brief} onClick={() => setCard(c.id)}
                    right={card === c.id ? <Chip tone="ac">선택</Chip> : null} />
                ))}
                <p className="d-note" style={{ margin: "10px 0 0" }}>질문만으로 진짜 원인을 찾아 「결론 제출」하세요. 개별 질문이 아니라 대화 흐름 — 앞 답을 받아 깊어지는지, 그럴듯한 단서에 매달리지 않는지까지 평가해요.</p>
              </>
            )}
            {err && <p className="so-err">{err}</p>}
            <div className="so-acts"><button className="d-btn pri full" onClick={start} disabled={busy}>시작하기</button></div>
          </Card>
        </>
      )}

      {started && (
        <Card title={`${modeInfo[1]} · ${headline || ""}`}>
          <div className="so-log">
            {hist.map((m, i) => m.content.startsWith("[시작]") ? null : (
              <div key={i} className={"so-m " + (m.role === "user" ? "me" : "ai")}>
                {m.role === "user" && <span className="so-n">U{userNo(hist, i)}{m.content.startsWith("[결론]") ? " · 결론" : ""}</span>}
                {m.content.replace(/^\[결론\]\s*/, "")}
              </div>
            ))}
            {busy && <div className="so-think">{review === null && ended && turns > 1 ? "대화를 되짚어 평가하는 중…" : "생각하는 중…"}</div>}
            <div ref={endRef} />
          </div>
          {ended && <div className="so-end">〔{ended === "결론" ? "결론 제출" : ended}〕{ended === "아포리아" ? " — 모른다는 것을 알게 되었어요" : ""}</div>}
          {err && <p className="so-err">{err}</p>}
          {!ended && (
            <div className="so-bar">
              <textarea className="d-in" value={input} onChange={(e) => setInput(e.target.value)}
                placeholder={mode === "probe" ? "질문해 보세요" : mode === "idea" ? "정의하거나, 고치거나, 반론해 보세요" : "생각한 것을 말해 보세요"}
                onKeyDown={(e) => { if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) send(); }} />
              <button className="d-btn pri" onClick={() => send()} disabled={busy || !input.trim()}>보내기</button>
            </div>
          )}
          <div className="so-acts">
            {mode === "probe" && !ended && (
              <button className="d-btn" disabled={busy || !input.trim() || turns < 1} onClick={() => send("[결론] ")}
                title="입력한 문장을 결론으로 제출해요">결론 제출</button>
            )}
            {!review && turns >= 2 && (mode !== "probe" || ended) && (
              <button className="d-btn" disabled={busy} onClick={() => runReview()}>평가 받기</button>
            )}
            <span className="d-sp" />
            <button className="d-btn" onClick={reset} disabled={busy}>새로 시작</button>
          </div>
          {mode === "probe" && !ended && <p className="d-note" style={{ margin: "8px 0 0" }}>결론은 입력창에 적은 뒤 「결론 제출」을 누르세요 — 제출하면 바로 평가해요.</p>}
        </Card>
      )}

      {review && <Review r={review} />}
    </Page>
  );
}

function Review({ r }) {
  const turnsBy = Object.fromEntries((r.turns || []).map((t) => [t.n, t]));
  return (
    <>
      <Card title="평가">
        <div style={{ display: "flex", alignItems: "baseline", gap: 8, marginBottom: 12 }}>
          <span className="so-tot">{r.total}</span><span className="d-note">/ 100 · 내 말 {r.userTurns}번</span>
        </div>
        {r.axes.map((a) => (
          <div key={a.key} className="so-ax">
            <div className="so-ax-h"><span>{a.label}</span><span>{a.score} / 5</span></div>
            <div className="d-bar"><i style={{ width: `${a.score * 20}%` }} /></div>
            {a.why && <div className="so-ax-w">{a.why}</div>}
          </div>
        ))}
        {r.summary && <p className="d-note" style={{ margin: "8px 0 0", color: "var(--ink)" }}>{r.summary}</p>}
        {r.next && <p className="d-note" style={{ margin: "6px 0 0" }}>다음엔 — {r.next}</p>}
      </Card>

      {r.facts && (
        <Card title="숨은 사실 — 어디까지 알아냈나">
          {r.facts.map((f) => (
            <div key={f.id} className="so-fact">
              <Chip tone={f.found ? "ok" : "down"}>{f.found ? (f.at ? `U${f.at}` : "찾음") : "못 찾음"}</Chip>
              <div><b>{f.depth}{f.root && f.depth !== "근본" ? " · 근본" : ""}</b> — {f.text}</div>
            </div>
          ))}
          <p className="d-note" style={{ margin: "8px 0 0" }}>함정 단서: {r.trap}</p>
        </Card>
      )}

      {r.moments?.length > 0 && (
        <Card title="짚을 순간">
          {r.moments.map((m, i) => (
            <div key={i} className="so-mo"><Chip tone={m.tone === "good" ? "ok" : "warn"}>U{m.n}</Chip> {m.text}</div>
          ))}
        </Card>
      )}

      {r.turns?.length > 0 && (
        <Card title="대화 흐름 — 각 턴이 무엇을 받아 이어 갔나">
          {Object.keys(turnsBy).map(Number).sort((a, b) => a - b).map((n) => {
            const t = turnsBy[n];
            return (
              <div key={n} className="so-turn">
                <b>U{n}</b><span className="so-tk">{t.kind}</span>
                <span className="d-note">{t.builds_on.length ? "↳ " + t.builds_on.map((x) => "U" + x).join(" · ") + " " : "새 갈래 "}{t.note && "— " + t.note}</span>
              </div>
            );
          })}
        </Card>
      )}
    </>
  );
}
