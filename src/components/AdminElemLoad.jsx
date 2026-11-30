// 관리자 › 문항 검토 위 — ⛏ 채굴 광맥 관리 (2026-11-30)
//   ① 초등 문항 적재: elemitems/build.py 가 만든 학기별 JSON(데이터 브랜치 claude/elem-data, 커밋 고정)을 GitHub 원본 주소에서 읽어
//      test_items 에 item_key 기준 upsert(200행씩, 실패한 묶음은 한 행씩 다시) → 그 학기 광맥 차례 · 기본 개방(250)을 맞춘다.
//   ② 광맥 다시 맞추기: 새 시드를 올린 뒤(push-items) 학기마다 mine_rank_unit → mine_open_unit 을 돌린다(몇 번 눌러도 같다).
// 무거운 일은 학기 하나씩 — 한꺼번에 돌리면 DB 디스크가 찬다(2026-11-30 사고, supabase/2026-11_mining.sql 머리말).
import { useState } from "react";
import { supabase } from "../supabaseClient";
import { CONCEPT_UNIT_ORDER } from "../lib/items";
import { bustStudyCache } from "../lib/studyCache";

export const ELEM_DATA_SHA = "023b6a207bbd2d41ea83604a97b8313607621dba";
const RAW = `https://raw.githubusercontent.com/difnif/ashrain.out/${ELEM_DATA_SHA}/elemitems/data`;
const ELEM_TERMS = ["e1-1", "e1-2", "e2-1", "e2-2", "e3-1", "e3-2", "e4-1", "e4-2", "e5-1", "e5-2", "e6-1", "e6-2"];
const BASE = 250;
const CHUNK = 200;

async function upsertRows(rows, log) {
  let ok = 0, bad = 0;
  for (let i = 0; i < rows.length; i += CHUNK) {
    const part = rows.slice(i, i + CHUNK);
    const { error } = await supabase.from("test_items").upsert(part, { onConflict: "item_key" });
    if (!error) { ok += part.length; continue; }
    for (const r of part) {                       // 묶음이 실패하면 한 행씩 — 걸린 행만 건너뛴다
      const { error: e1 } = await supabase.from("test_items").upsert([r], { onConflict: "item_key" });
      if (e1) { bad++; if (bad <= 3) log(`  건너뜀 ${r.item_key}: ${e1.message}`); } else ok++;
    }
  }
  return { ok, bad };
}

async function syncUnit(term) {
  const a = await supabase.rpc("mine_rank_unit", { p_unit: term });
  if (a.error) throw a.error;
  const b = await supabase.rpc("mine_open_unit", { p_unit: term, p_base: BASE });
  if (b.error) throw b.error;
  return { ranked: a.data, opened: b.data };
}

export default function AdminElemLoad() {
  const [busy, setBusy] = useState(false);
  const [lines, setLines] = useState([]);
  const log = (s) => setLines((l) => [...l, s]);

  const loadElem = async () => {
    if (busy) return;
    setBusy(true); setLines([]);
    let total = 0, skipped = 0;
    try {
      for (const t of ELEM_TERMS) {
        const res = await fetch(`${RAW}/${t}.json`);
        if (!res.ok) { log(`${t}: 데이터를 못 읽음 (${res.status})`); continue; }
        const rows = await res.json();
        const r = await upsertRows(rows, log);
        const s = await syncUnit(t);
        total += r.ok; skipped += r.bad;
        log(`${t}: ${r.ok}문항 적재${r.bad ? ` · 건너뜀 ${r.bad}` : ""} · 차례 +${s.ranked} · 새로 열림 ${s.opened}`);
      }
      bustStudyCache();
      log(`끝 — 초등 ${total}문항${skipped ? ` (건너뜀 ${skipped})` : ""}`);
    } catch (e) {
      log(`멈춤: ${e?.message || e}`);
    }
    setBusy(false);
  };

  const resync = async () => {
    if (busy) return;
    setBusy(true); setLines([]);
    try {
      for (const t of CONCEPT_UNIT_ORDER) {
        const s = await syncUnit(t);
        if (s.ranked || s.opened) log(`${t}: 차례 +${s.ranked} · 새로 열림 ${s.opened}`);
      }
      bustStudyCache();
      log("끝 — 모든 학기 광맥을 맞췄어요");
    } catch (e) {
      log(`멈춤: ${e?.message || e}`);
    }
    setBusy(false);
  };

  return (
    <div style={{ border: "1px solid var(--border, #ccc)", borderRadius: 10, padding: "10px 12px", margin: "10px 0", fontSize: 13 }}>
      <b>⛏ 채굴 광맥</b>
      <span style={{ opacity: 0.7 }}> · 개념마다 기본 {BASE}문항 열림, 90 % 이상 세트마다 10문항씩 캐냄</span>
      <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginTop: 8 }}>
        <button className="irv-btn go" disabled={busy} onClick={loadElem}>초등 문항 적재 (69개념 · 20,466문항)</button>
        <button className="irv-btn" disabled={busy} onClick={resync}>광맥 다시 맞추기 (새 시드 올린 뒤)</button>
      </div>
      {lines.length > 0 && <pre style={{ whiteSpace: "pre-wrap", margin: "8px 0 0", fontSize: 12, lineHeight: 1.5 }}>{lines.join("\n")}</pre>}
      {busy && <div style={{ marginTop: 6, opacity: 0.7 }}>진행 중 — 창을 닫지 마세요(학기 하나씩, 몇 분 걸려요)</div>}
    </div>
  );
}
