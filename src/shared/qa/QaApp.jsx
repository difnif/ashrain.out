// src/shared/qa/QaApp.jsx — 정반합(질문으로 배우기): 지도 · 라벨로 찾기 · 내 기록 → 단원
// 정(수용 · 확장) · 반(반례 · 근원) · 합(재해석 · 새 가능성) 세 갈래의 질문을, 인지 → 이해 → 응용 → 풀이 단계로 익힌다(연구 단계는 준비 중).
// 콘텐츠는 팩 글 파일(<과목>/packs/*.txt)이고 필요할 때만 불러온다. 진행은 이 기기에, 응답은 서버 qa_responses 표에 쌓는다(store.js).
import { useEffect, useMemo, useRef, useState } from "react";
import { Page, Card, Row, Chip, Tabs, Stat } from "../demo";
import { supabase } from "../../supabaseClient";
import INDEX from "./sci/index.gen.json";
import { TYPES, LEVELS, parsePack } from "./format.js";
import { STAGES, TYPE_INFO, openStage } from "./tasks.js";
import { SUBJECTS, subject, labelName, labelNote } from "./registry.js";
import { PEOPLE, ERAS, EVENTS } from "./labels.js";
import { loadState, saveState, makeRow, enqueue, flush } from "./store.js";
import { QA_CSS } from "./QaVisual";
import QaUnit from "./QaUnit";

const SID = "sci";
const SUB = subject(SID);
const UNITS = INDEX.units;
const PENDING = INDEX.pending || {};   // 아직 안 쓴 단원(backlog + 시드): id → [제목, 분야]
const BY_ID = Object.fromEntries(UNITS.map((u) => [u.id, u]));
const uniq = (a) => [...new Set(a)];
const branchOf = (u) => SUB.branches.find((b) => (u.labels.field[0] || "").startsWith(b)) || "";

// 팩은 눌렀을 때 불러와 읽는다 → { units: { id: 단원 }, qs: 그 팩의 질문 전체(맞추기의 바탕) }
const PACKS = import.meta.glob("./sci/packs/*.txt", { query: "?raw", import: "default" });
const packCache = new Map();
function loadPack(name) {
  if (!packCache.has(name)) {
    const get = PACKS[`./sci/packs/${name}.txt`];
    packCache.set(name, (get ? get() : Promise.reject(new Error("팩이 없어요: " + name))).then((text) => {
      const { units } = parsePack(text, name);
      return { units: Object.fromEntries(units.map((u) => [u.id, u])), qs: units.flatMap((u) => u.qs) };
    }));
  }
  return packCache.get(name);
}
const look = (id) => (BY_ID[id] ? { title: BY_ID[id].title, ready: true }
  : PENDING[id] ? { title: PENDING[id][0], ready: false } : { title: id, ready: false });
const stageOf = (p) => (!p ? -1 : p.solve?.done ? 4 : openStage(p));

export default function QaApp({ app = "seirocco", route = "jbh", param = "" }) {
  const [uid, setUid] = useState(undefined);       // undefined 확인 중 · null 로그인 없음
  const [st, setSt] = useState(null);
  const [sync, setSync] = useState(null);          // { error } — 마지막으로 올려 본 결과
  const stRef = useRef(null);
  stRef.current = st;
  const busy = useRef(false), blocked = useRef(false);

  useEffect(() => {
    let alive = true;
    supabase.auth.getSession().then(({ data }) => {
      if (!alive) return;
      const id = data?.session?.user?.id || null;
      setUid(id); setSt(loadState(id));
    });
    return () => { alive = false; };
  }, []);
  useEffect(() => { if (st) saveState(uid, st); }, [uid, st]);

  // 대기열 올리기 — 표가 없거나 끊겨 있으면 그대로 두고, 이 화면에서는 「지금 올리기」를 누를 때만 다시 해 본다
  const push = async (force) => {
    if (busy.current || (!force && blocked.current) || !uid) return;
    const q = stRef.current?.queue || [];
    if (!q.length) return;
    busy.current = true;
    const r = await flush(supabase, q).catch((e) => ({ sent: 0, error: String(e?.message || e) }));
    busy.current = false;
    blocked.current = !!r.error;
    const gone = new Set(q.slice(0, r.sent).map((x) => x.client_id));
    setSt((s) => ({ ...s, queue: s.queue.filter((x) => !gone.has(x.client_id)), sent: (s.sent || 0) + r.sent }));
    setSync({ error: r.error });
  };
  const queued = st?.queue.length || 0;
  useEffect(() => { if (uid && queued) push(false); }, [uid, queued]);   // eslint-disable-line react-hooks/exhaustive-deps

  const go = (id) => { location.hash = "#/" + route + (id ? "/" + id : ""); };
  if (!st) return <Page title="정반합"><Card>불러오는 중…</Card></Page>;

  const id = param && BY_ID[param] ? param : "";
  if (param && !id) return (
    <Page title="정반합">
      <Card><p className="d-note" style={{ margin: "0 0 10px" }}>없는 단원이에요.</p><button className="d-btn" onClick={() => go("")}>목록으로</button></Card>
    </Page>
  );
  if (id) return (
    <UnitPage key={id} id={id} go={go} prog={st.units[id]}
      setProg={(fn) => setSt((s) => ({ ...s, last: id, units: { ...s.units, [id]: fn(s.units[id]) } }))}
      log={(stage, f) => setSt((s) => ({ ...s, queue: enqueue(s.queue, makeRow(SID, app, id, stage, f)) }))} />
  );
  return <Home st={st} sync={sync} go={go} onPush={() => push(true)} />;
}

function UnitPage({ id, go, prog, setProg, log }) {
  const meta = BY_ID[id];
  const [pack, setPack] = useState(null);
  const [err, setErr] = useState("");
  useEffect(() => {
    let alive = true;
    loadPack(meta.pack).then((p) => alive && setPack(p)).catch((e) => alive && setErr(String(e?.message || e)));
    return () => { alive = false; };
  }, [meta.pack]);
  const L = meta.labels;
  const chips = [
    ...L.field.slice(0, 2).map((v) => labelName(SID, "field", v)), L.level.join(" · "),
    ...L.eras.map((v) => labelName(SID, "eras", v)), ...L.people.slice(0, 3).map((v) => labelName(SID, "people", v)),
  ];
  return (
    <Page title="정반합" right={<button className="d-btn" style={{ whiteSpace: "nowrap" }} onClick={() => go("")}>목록</button>}>
      <style>{QA_CSS}</style>
      <h3 className="qa-title">{meta.title}</h3>
      <div className="qa-chips">{chips.map((c, i) => <Chip key={i} tone={i === 0 ? "ac" : ""}>{c}</Chip>)}{L.people.length > 3 && <Chip>외 {L.people.length - 3}명</Chip>}</div>
      {err ? <Card><p className="d-note" style={{ margin: 0 }}>단원을 불러오지 못했어요 — {err}</p></Card>
        : !pack ? <Card>불러오는 중…</Card>
        : <QaUnit unit={pack.units[id]} bg={pack.qs} prog={prog} setProg={setProg} log={log} look={look} go={go} />}
    </Page>
  );
}

function UnitRow({ u, p, go, note }) {
  const s = stageOf(p);
  return (
    <Row main={u.title} onClick={() => go(u.id)}
      sub={`${labelName(SID, "field", u.labels.field[0])} · ${u.labels.level.join(" · ")}${note ? " · " + note : ""}`}
      right={s === 4 ? <Chip tone="ok">풀이까지</Chip> : s >= 0 ? <Chip tone="ac">{STAGES[s].name}</Chip> : null} />
  );
}

function Home({ st, sync, go, onPush }) {
  const [tab, setTab] = useState("map");
  const prog = st.units;
  const started = UNITS.filter((u) => prog[u.id]);
  return (
    <Page title="정반합" right={<Chip tone="ac">베타</Chip>}>
      <style>{QA_CSS}</style>
      <div className="qa-chips">
        {SUBJECTS.map((s) => <Chip key={s.id} tone={s.id === SID ? "ac" : ""}>{s.ready ? s.name : s.name + " · 준비 중"}</Chip>)}
      </div>
      <Card title="질문으로 배우기">
        <details open={!started.length}>
          <summary className="d-note" style={{ cursor: "pointer" }}>제시문을 읽고, 세 갈래의 질문을 다섯 단계로 익혀요</summary>
          <div className="qa-three" style={{ marginTop: 10 }}>
            {TYPES.map((t) => <div key={t}><span className="qa-type">{t}</span><span><b>{TYPE_INFO[t].tag}</b> — {TYPE_INFO[t].write} ({TYPE_INFO[t].role})</span></div>)}
          </div>
          <p className="d-note" style={{ margin: "10px 0 0" }}>
            {STAGES.map((s) => s.name).join(" → ")} — 인지 · 이해는 확인 문항, 응용은 알맞은 질문을 골라 이유 쓰기, 풀이는 질문을 직접 쓰기예요. 연구 단계는 준비 중이에요.
          </p>
        </details>
      </Card>
      <Tabs items={[["map", "지도"], ["label", "라벨로 찾기"], ["me", "내 기록"]]} cur={tab} onSel={setTab} />
      {tab === "map" && <MapTab st={st} go={go} />}
      {tab === "label" && <LabelTab prog={prog} go={go} />}
      {tab === "me" && <MeTab st={st} started={started} sync={sync} onPush={onPush} />}
    </Page>
  );
}

// 지도 — 기초에서 시작해 가지별로. 내 질문이 닿은 곳을 먼저 보여 준다.
function MapTab({ st, go }) {
  const [all, setAll] = useState(false);
  const prog = st.units;
  const reach = uniq(Object.values(prog).flatMap((p) => [...(p.apply?.reach || []), ...(p.solve?.reach || [])])).filter((id) => !prog[id]);
  const last = st.last && BY_ID[st.last] && stageOf(prog[st.last]) < 4 ? BY_ID[st.last] : null;
  const wait = useMemo(() => {
    const n = {};
    for (const u of UNITS) for (const to of u.to) if (PENDING[to]) n[to] = (n[to] || 0) + 1;
    return Object.keys(PENDING).sort((a, b) => (n[b] || 0) - (n[a] || 0));
  }, []);
  return (
    <>
      {last && <Card title="이어서 하기"><UnitRow u={last} p={prog[last.id]} go={go} /></Card>}
      {reach.length > 0 && (
        <Card title="내 질문이 닿은 곳">
          {reach.slice(0, 8).map((id) => (BY_ID[id]
            ? <UnitRow key={id} u={BY_ID[id]} p={null} go={go} />
            : <Row key={id} main={look(id).title} sub={labelName(SID, "field", PENDING[id]?.[1])} right={<Chip>준비 중</Chip>} />))}
        </Card>
      )}
      {SUB.branches.map((b) => {
        const us = UNITS.filter((u) => branchOf(u) === b).sort((x, y) => LEVELS.indexOf(x.labels.level[0]) - LEVELS.indexOf(y.labels.level[0]));
        if (!us.length) return null;
        return (
          <Card key={b} title={`${SUB.fields[b]} · ${us.length}${b === SUB.root ? " — 여기서 시작" : ""}`}>
            {us.map((u) => <UnitRow key={u.id} u={u} p={prog[u.id]} go={go} />)}
          </Card>
        );
      })}
      <Card title={`뻗어 나갈 갈래 · 준비 중 ${wait.length}`}>
        <p className="d-note" style={{ margin: "0 0 8px" }}>단원의 질문이 가리키고 있지만 아직 쓰지 않은 곳이에요. 가리키는 질문이 많은 것부터 채워요.</p>
        <div className="qa-chips">{(all ? wait : wait.slice(0, 12)).map((id) => <Chip key={id}>{PENDING[id][0]}</Chip>)}</div>
        {!all && wait.length > 12 && <button className="d-btn" onClick={() => setAll(true)}>모두 보기</button>}
      </Card>
    </>
  );
}

// 라벨로 찾기 — 인물 · 시대 · 사건 · 국가 · 학파 · 단체 · 개념 · 탐구 · 수준 · 분야
const AX = [["people", "인물"], ["eras", "시대"], ["events", "사건"], ["countries", "국가"], ["schools", "학파"],
  ["orgs", "단체"], ["concept", "개념"], ["method", "탐구"], ["level", "수준"], ["field", "분야"]];
const ORDER = { people: (v) => PEOPLE[v]?.[1] ?? 0, eras: (v) => ERAS[v]?.[1] ?? 0, events: (v) => EVENTS[v]?.[1] ?? 0, level: (v) => LEVELS.indexOf(v) };
function LabelTab({ prog, go }) {
  const [ax, setAx] = useState("people");
  const [sel, setSel] = useState(null);
  const [all, setAll] = useState(false);
  const groups = useMemo(() => {
    const m = new Map();
    for (const u of UNITS) for (const v of u.labels[ax]) { if (!m.has(v)) m.set(v, []); m.get(v).push(u); }
    const arr = [...m.entries()], key = ORDER[ax];
    return key ? arr.sort((a, b) => key(a[0]) - key(b[0]))
      : arr.sort((a, b) => b[1].length - a[1].length || labelName(SID, ax, a[0]).localeCompare(labelName(SID, ax, b[0]), "ko"));
  }, [ax]);
  const list = all ? groups : groups.slice(0, 24);
  return (
    <>
      <Tabs items={AX} cur={ax} onSel={(k) => { setAx(k); setSel(null); setAll(false); }} />
      <Card title={`${AX.find((a) => a[0] === ax)[1]} · ${groups.length}`}>
        {list.map(([v, us]) => (
          <div key={v}>
            <Row main={labelName(SID, ax, v)} sub={[labelNote(ax, v), `단원 ${us.length}`].filter(Boolean).join(" · ")}
              right={sel === v ? <Chip tone="ac">닫기</Chip> : null} onClick={() => setSel(sel === v ? null : v)} />
            {sel === v && <div style={{ padding: "0 0 6px 12px" }}>{us.map((u) => <UnitRow key={u.id} u={u} p={prog[u.id]} go={go} />)}</div>}
          </div>
        ))}
        {!all && groups.length > 24 && <div className="qa-acts"><button className="d-btn" onClick={() => setAll(true)}>나머지 {groups.length - 24}개 보기</button></div>}
      </Card>
    </>
  );
}

// 내 기록 — 단계 · 유형별 결과, 직접 쓴 질문, 서버에 올린 기록
function MeTab({ st, started, sync, onPush }) {
  const ps = Object.entries(st.units);
  const picks = ps.flatMap(([, p]) => p.apply?.picks || []);
  const mine = ps.flatMap(([id, p]) => (p.solve?.items || []).map((x) => ({ ...x, unit: id })));
  const rate = (t) => { const a = picks.filter((x) => x.type === t); return a.length ? `${a.filter((x) => x.correct).length} / ${a.length}` : "–"; };
  return (
    <>
      <Card title="단계">
        <div className="d-stats">
          <Stat label="시작한 단원" value={`${started.length} / ${UNITS.length}`} />
          {["cog", "comp", "apply", "solve"].map((k, i) => <Stat key={k} label={`${STAGES[i].name} 통과`} value={ps.filter(([, p]) => p[k]?.done).length} />)}
        </div>
      </Card>
      <Card title="응용 — 유형별로 알맞게 고른 횟수 (가장 최근 판)">
        <div className="d-stats">{TYPES.map((t) => <Stat key={t} label={`${t} · ${TYPE_INFO[t].tag}`} value={rate(t)} />)}</div>
      </Card>
      <Card title={`풀이 — 직접 쓴 질문 ${mine.length}`}>
        {mine.length === 0 && <p className="d-note" style={{ margin: 0 }}>풀이 단계에서 쓴 질문이 여기에 모여요.</p>}
        {mine.length > 0 && <p className="d-note" style={{ margin: "0 0 8px" }}>은행의 질문과 통한 것 {mine.filter((x) => x.qid).length} · 새 질문 {mine.filter((x) => !x.qid).length}</p>}
        {mine.slice(-12).reverse().map((x, i) => (
          <div key={i} className="qa-mine"><b>{look(x.unit).title} · {x.type}{x.qid ? "" : " · 새 질문"}</b>{x.text}</div>
        ))}
      </Card>
      <Card title="기록">
        <p className="d-note" style={{ margin: 0 }}>
          고른 질문과 이유, 직접 쓴 질문은 다음에 질문을 더 만들 때 쓰려고 모아요. 서버에 올린 기록 {st.sent || 0}건 · 이 기기에서 기다리는 기록 {st.queue.length}건.
          {sync?.error && st.queue.length > 0 && " 지금은 서버에 올리지 못했어요(기록 표가 아직 없거나 연결이 끊겼어요). 기록은 이 기기에 두었다가 다음에 올려요."}
        </p>
        {st.queue.length > 0 && <div className="qa-acts"><button className="d-btn" onClick={onPush}>지금 올리기</button></div>}
      </Card>
    </>
  );
}
