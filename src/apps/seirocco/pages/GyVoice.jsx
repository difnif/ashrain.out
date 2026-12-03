// 시록고 — 격언 녹음 창고 (#/gyvoice)
// 강의실 모니터 녹음 모드에서 녹음한 격언을 모아 둔다. 녹음이 끝난 격언(완료) · 하다 만 격언(진행 중)을 찾아 듣고, 컷마다 다시 녹음하러 갈 수 있다.
// 목소리 학습용 내려받기(직접 녹음 → zip: WAV · 학습 목록 · 1,009개 대본 · 생성 스크립트) → 집 컴퓨터에서 GPT-SoVITS로 학습 · 생성 →
// 「AI 목소리 올리기」로 out 폴더(<격언>__<컷>.mp3)를 통째로 올리면 모니터가 그 목소리로 읽는다(직접 녹음이 먼저).
import { useEffect, useMemo, useRef, useState } from "react";
import { Page, Card, Row, Chip } from "../../../shared/demo";
import { loadGyeokeon } from "../gyeokeon/data";
import { voiceCuts, parseVoiceName } from "../monitor/gyVoice";
import { loadVoiceIndex, loadEntryStatus, signedUrls, deleteClip, saveClip, audioDurMs, markEntry } from "../monitor/voiceStore";
import { buildTrainZip } from "../monitor/voiceExport";

const CUT = (c) => (c.key === "title" ? "표제" : c.key === "eum" ? "원문 음" : c.key === "mean" ? "뜻" : c.key === "kid" ? "아이에게" : `고사 ${c.i + 1}`);

export default function GyVoice() {
  const [data, setData] = useState(null);
  const [vidx, setVidx] = useState(null);
  const [status, setStatus] = useState(null);
  const [q, setQ] = useState("");
  const [tab, setTab] = useState("done");
  const [open, setOpen] = useState(null);
  const [busy, setBusy] = useState("");
  const [msg, setMsg] = useState("");
  const player = useRef(null);
  const fileRef = useRef(null), dirRef = useRef(null);

  const reload = () => Promise.all([loadVoiceIndex(), loadEntryStatus()]).then(([v, s]) => { setVidx(v); setStatus(s); });
  useEffect(() => { loadGyeokeon().then(setData).catch(() => setMsg("격언을 불러오지 못했어요")); reload(); }, []);

  const byId = useMemo(() => new Map((data?.entries || []).map((e) => [e.id, e])), [data]);
  const stats = useMemo(() => {
    if (!vidx || !status) return null;
    let rec = 0, ai = 0;
    for (const m of vidx.values()) for (const v of Object.values(m)) { if (v.rec) rec++; if (v.ai) ai++; }
    const done = [...status.values()].filter((r) => r.status === "done").length;
    return { rec, ai, done, partial: [...status.values()].filter((r) => r.status === "partial").length };
  }, [vidx, status]);

  const list = useMemo(() => {
    if (!data || !status || !vidx) return [];
    const ids = tab === "ai" ? [...vidx.keys()].filter((id) => Object.values(vidx.get(id)).some((v) => v.ai))
      : [...status.values()].filter((r) => r.status === tab).sort((a, b) => String(b.updated_at || b.done_at).localeCompare(String(a.updated_at || a.done_at))).map((r) => r.entry_id);
    const t = q.trim();
    return ids.map((id) => byId.get(id)).filter(Boolean).filter((e) => !t || [e.id, e.label, e.label_eum, e.book_ko].some((x) => String(x || "").includes(t)));
  }, [data, status, vidx, tab, q, byId]);

  const play = async (row) => {
    try { const u = await signedUrls([row.path]); const a = player.current || (player.current = new Audio()); a.src = u[row.path]; a.play(); }
    catch (x) { setMsg(x.message); }
  };

  const exportZip = async () => {
    const rows = [];
    for (const m of vidx.values()) for (const v of Object.values(m)) if (v.rec) rows.push(v.rec);
    if (!rows.length) { setMsg("아직 녹음이 없어요 — 강의실 모니터 › 녹음 모드에서 먼저 녹음해 주세요."); return; }
    setBusy("묶는 중…"); setMsg("");
    try {
      const zip = await buildTrainZip(rows, data.entries, (d, n) => setBusy(`묶는 중… ${d}/${n}`));
      const url = URL.createObjectURL(new Blob([zip], { type: "application/zip" }));
      const a = document.createElement("a");
      a.href = url; a.download = `gyeokeon-voice-train-${new Date().toISOString().slice(0, 10)}.zip`; a.click();
      setTimeout(() => URL.revokeObjectURL(url), 60000);
      setMsg(`내려받았어요 — 녹음 ${rows.length}컷 · 대본 · 생성 스크립트(README.txt에 순서).`);
    } catch (x) { setMsg("내려받기 실패: " + (x.message || x)); }
    setBusy("");
  };

  const uploadAi = async (files) => {
    const arr = [...files];
    const jobs = [];
    let bad = 0;
    for (const f of arr) {
      const p = parseVoiceName(f.webkitRelativePath || f.name);
      const e = p && byId.get(p.entryId);
      const cut = e && voiceCuts(e).find((c) => c.key === p.key);
      if (!cut) { bad++; continue; }
      jobs.push({ f, e, cut });
    }
    if (!jobs.length) { setMsg(`올릴 파일이 없어요 — 이름이 「격언번호__컷.mp3」 꼴이어야 해요${bad ? ` (맞지 않는 파일 ${bad}개)` : ""}.`); return; }
    setMsg("");
    let done = 0, fail = 0;
    const touched = new Set();
    const worker = async () => {
      while (jobs.length) {
        const j = jobs.shift();
        try {
          const blob = j.f.type ? j.f : new Blob([j.f], { type: /\.wav$/i.test(j.f.name) ? "audio/wav" : "audio/mpeg" });
          const durMs = await audioDurMs(blob);
          await saveClip({ entryId: j.e.id, key: j.cut.key, blob, text: j.cut.text, durMs, source: "ai" });
          touched.add(j.e.id);
        } catch { fail++; }
        done++;
        setBusy(`AI 목소리 올리는 중… ${done}/${done + jobs.length}`);
      }
    };
    await Promise.all([worker(), worker(), worker(), worker()]);
    setBusy("");
    setMsg(`AI 목소리 ${done - fail}개를 올렸어요(격언 ${touched.size}개)${fail ? ` · 실패 ${fail}개 — 다시 올리면 이어서 돼요` : ""}${bad ? ` · 이름이 맞지 않아 건너뛴 파일 ${bad}개` : ""}.`);
    reload();
  };

  const removeClip = async (row) => {
    if (!window.confirm("이 컷의 녹음을 지울까요? 되돌릴 수 없어요.")) return;
    try { await deleteClip(row); if (row.source === "rec") await markEntry(row.entry_id, "partial").catch(() => {}); await reload(); }
    catch (x) { setMsg(x.message); }
  };

  return (
    <Page title="격언 녹음 창고" right={<button className="d-btn" onClick={() => (location.hash = "#/mon/rec")}>● 녹음 이어 하기</button>}>
      <Card>
        {!stats ? <p className="d-note">불러오는 중…</p> : (
          <>
            <p style={{ margin: 0, fontSize: 15 }}>
              녹음 완료 <b>{stats.done.toLocaleString("en-US")}</b> / {(data?.entries.length || 1009).toLocaleString("en-US")} 격언 · 진행 중 {stats.partial} · 직접 녹음 {stats.rec}컷 · AI 목소리 {stats.ai.toLocaleString("en-US")}컷
            </p>
            <div className="gv-acts">
              <button className="d-btn" disabled={!!busy || !data} onClick={exportZip}>목소리 학습용 내려받기</button>
              <button className="d-btn" disabled={!!busy || !data} onClick={() => dirRef.current?.click()}>AI 목소리 올리기(폴더)</button>
              <button className="d-btn" disabled={!!busy || !data} onClick={() => fileRef.current?.click()}>AI 목소리 올리기(파일)</button>
              <input ref={dirRef} type="file" webkitdirectory="" directory="" multiple hidden onChange={(ev) => { uploadAi(ev.target.files); ev.target.value = ""; }} />
              <input ref={fileRef} type="file" accept="audio/*" multiple hidden onChange={(ev) => { uploadAi(ev.target.files); ev.target.value = ""; }} />
            </div>
            {busy && <p className="d-note">{busy}</p>}
            {msg && <p className="d-note" style={{ color: "var(--ac, #A8321F)" }}>{msg}</p>}
            <p className="d-note">내려받은 묶음의 README.txt 순서대로 집 컴퓨터에서 학습 · 생성한 뒤, out 폴더를 「AI 목소리 올리기(폴더)」로 올리면 돼요. 모니터는 직접 녹음한 컷을 먼저 틀어요.</p>
          </>
        )}
      </Card>
      <div className="d-tabs gv-tabs">
        {[["done", "녹음 완료"], ["partial", "진행 중"], ["ai", "AI 목소리"]].map(([k, l]) => (
          <button key={k} className={"d-tab" + (tab === k ? " on" : "")} onClick={() => { setTab(k); setOpen(null); }}>{l}</button>
        ))}
      </div>
      <input className="d-in gv-q" placeholder="표제 · 음 · 번호 · 책으로 찾기" value={q} onChange={(ev) => setQ(ev.target.value)} />
      <Card>
        {!list.length && <p className="d-note">{stats ? "아직 없어요." : "불러오는 중…"}</p>}
        {list.map((e) => {
          const m = vidx.get(e.id) || {};
          const cuts = voiceCuts(e);
          const recN = cuts.filter((c) => m[c.key]?.rec).length, aiN = cuts.filter((c) => m[c.key]?.ai).length;
          return (
            <div key={e.id}>
              <Row main={`${e.label} ${e.label_eum}`} sub={`${e.id} · ${e.book_ko || ""} · 녹음 ${recN}/${cuts.length}${aiN ? ` · AI ${aiN}` : ""}`}
                right={<Chip tone={status.get(e.id)?.status === "done" ? "ok" : ""}>{status.get(e.id)?.status === "done" ? "완료" : recN ? "진행 중" : "AI"}</Chip>}
                onClick={() => setOpen(open === e.id ? null : e.id)} />
              {open === e.id && (
                <div className="gv-cuts">
                  {cuts.map((c) => {
                    const v = m[c.key] || {};
                    return (
                      <div key={c.key} className="gv-cut">
                        <b>{CUT(c)}</b>
                        <span className="gv-text">{c.text}</span>
                        <span className="gv-btns">
                          {v.rec && <button className="d-btn" onClick={() => play(v.rec)}>▶ 녹음 {(v.rec.dur_ms / 1000).toFixed(1)}초</button>}
                          {v.ai && <button className="d-btn" onClick={() => play(v.ai)}>▶ AI {(v.ai.dur_ms / 1000).toFixed(1)}초</button>}
                          {v.rec && <button className="d-btn" onClick={() => removeClip(v.rec)}>녹음 지우기</button>}
                          {v.ai && <button className="d-btn" onClick={() => removeClip(v.ai)}>AI 지우기</button>}
                        </span>
                      </div>
                    );
                  })}
                  <div className="gv-acts">
                    <button className="d-btn" onClick={() => (location.hash = `#/mon/rec/${e.id}`)}>● 이 격언 다시 녹음</button>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </Card>
      <style>{`
.gv-acts{display:flex;flex-wrap:wrap;gap:8px;margin:10px 0 4px}
.gv-tabs{margin:12px 0 8px}
.gv-q{width:100%;box-sizing:border-box;margin-bottom:8px}
.gv-cuts{padding:4px 4px 12px 12px;border-left:3px solid var(--line,#ddd);margin:0 0 8px 6px}
.gv-cut{display:flex;flex-wrap:wrap;align-items:baseline;gap:6px 10px;padding:6px 0;border-bottom:1px dashed var(--line,#e5e0d5);font-size:14px}
.gv-cut b{flex:0 0 64px}
.gv-text{flex:1;min-width:200px;line-height:1.5}
.gv-btns{display:flex;gap:6px;flex-wrap:wrap}
`}</style>
    </Page>
  );
}
