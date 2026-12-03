// 시록고 강사도구 — 「공장」의 서버 자리: 템플릿 옷장(tt_templates) · 문제 공장 시드(tt_seeds) · 변주 가이드(tt_guides) · 압축 내보내기.
// 파일은 저장 공간 teacher-tool/<uid>/tt/factory/… 에. 매쓰플랫 변환 프린트의 문항은 시드로 가져오지 않는다(등록 프린트만).
import { T, all, must, put, bytes, remove } from "./sb";
import { nowIso, todayStr } from "./logic";
import { docText, splitProblems, DOC_EXT } from "./doctext.js";
import { zipStore } from "../../../lib/zipstore";
import { STD_GUIDE } from "./factoryguide.js";

const engine = () => import("./engine/index.js");
const SEED_COLS = "id,kind,title,body,answer,note,tags,source,files,created_at,updated_at";
const TPL_COLS = "id,name,kind,spec,preview,source,in_converter,created_at,updated_at";
const cut = (s, n) => String(s ?? "").slice(0, n);
const tagsOf = (v) => [...new Set((Array.isArray(v) ? v : String(v || "").split(/[,\n#]+/)).map((t) => String(t).trim()).filter(Boolean))].slice(0, 20).map((t) => t.slice(0, 40));
const IMG_EXT = /\.(png|jpe?g|webp|gif)$/i;
const extOf = (name) => (/\.([a-z0-9]{1,5})$/i.exec(name || "") || [])[1]?.toLowerCase() || "bin";
const MIME = { png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg", webp: "image/webp", gif: "image/gif" };

// 표가 아직 없을 때(supabase/2026-12_tt_factory.sql 전) 알아듣는 말로
const noTable = (e) => /tt_(seeds|templates|guides)/.test(String(e && e.message)) && /does not exist|schema cache|relation/i.test(String(e && e.message));
const TABLE_MSG = "공장 표가 아직 없어요 — supabase/2026-12_tt_factory.sql 을 먼저 넣어 주세요";
const ok = (res) => { if (res.error && noTable(res.error)) throw new Error(TABLE_MSG); return must(res); };

async function newSeed(row) {
  const r = ok(await T("tt_seeds").insert({ kind: row.kind, title: cut(row.title, 200), body: cut(row.body, 20000), answer: cut(row.answer, 4000), note: cut(row.note, 4000),
    tags: tagsOf(row.tags), source: row.source || {}, files: [] }).select(SEED_COLS));
  return r[0];
}
async function attach(seed, files) {         // files: [{role, name, data, type}]
  const out = [];
  for (const f of files) {
    const rel = `factory/seeds/${seed.id}/${f.role}.${extOf(f.name)}`;
    await put(rel, f.data, f.type || MIME[extOf(f.name)] || "application/octet-stream");
    out.push({ path: rel, role: f.role, name: cut(f.name, 120) });
  }
  if (!out.length) return seed;
  return ok(await T("tt_seeds").update({ files: out, updated_at: nowIso() }).eq("id", seed.id).select(SEED_COLS))[0];
}

// ── 시드 넣기: 프린트함 문항
async function seedsFromPrint(code, seqs) {
  const pr = ok(await T("tt_prints").select("id,code,title,kind").eq("code", String(code || "").toUpperCase()).limit(1))[0];
  if (!pr) throw new Error("프린트를 찾지 못했어요");
  if (pr.kind !== "registered") throw new Error("등록한 프린트의 문항만 시드로 가져와요 (매쓰플랫 변환 · 오답 모음 프린트는 빼요)");
  const want = new Set((seqs || []).map(Number));
  const items = (await all(() => T("tt_print_items").select("seq,label,answer,png,tag").eq("print_id", pr.id).order("seq"))).filter((it) => want.has(it.seq));
  const made = [];
  for (const it of items) {
    const s = await newSeed({ kind: "item", title: `${pr.title} ${it.label || it.seq}번`, answer: it.answer || "", tags: it.tag ? [it.tag] : [],
      source: { print: pr.code, title: pr.title, seq: it.seq, label: it.label || String(it.seq) } });
    let f = [];
    if (it.png) { try { f = [{ role: "q", name: "q.png", data: await bytes(`${pr.code}/${it.png}`), type: "image/png" }]; } catch { f = []; } }
    made.push(await attach(s, f));
  }
  return made;
}
// 고를 수 있는 프린트 · 문항(등록 프린트만)
async function pickPrints(q) {
  let x = T("tt_prints").select("code,title,sub,n_items,created_at").eq("kind", "registered").eq("shelf", "active").order("id", { ascending: false }).limit(60);
  if (q) { const s = q.replace(/[%,()]/g, " ").trim(); x = x.or(`title.ilike.%${s}%,code.ilike.%${s.toUpperCase().replace(/-/g, "")}%,sub.ilike.%${s}%`); }
  return must(await x);
}
async function pickItems(code) {
  const pr = must(await T("tt_prints").select("id,code,title,kind").eq("code", String(code || "").toUpperCase()).limit(1))[0];
  if (!pr || pr.kind !== "registered") throw new Error("등록한 프린트만 골라요");
  const items = await all(() => T("tt_print_items").select("seq,label,answer,png,tag").eq("print_id", pr.id).order("seq"));
  return { code: pr.code, title: pr.title, items: items.map((it) => ({ ...it, png: it.png ? `${pr.code}/${it.png}` : null })) };
}

// ── 시드 넣기: 올린 파일(그림 하나 = 시드 하나 · PDF = 문항마다 잘라서 · 문서 = 번호로 나눠서)
async function seedsFromUpload(up, ctx, pick = null) {
  const f = await ctx.takeUpload(up);
  const name = f.name || "파일";
  if (IMG_EXT.test(name)) {
    const s = await newSeed({ kind: "image", title: name.replace(/\.[^.]+$/, ""), source: { file: name } });
    return { made: [await attach(s, [{ role: "q", name, data: f.bytes }])] };
  }
  if (/\.pdf$/i.test(name)) {
    const E = await engine();
    const r = await E.registerAnalyze({ sheet: { id: up, name } }, ctx);       // 이름 지운 판에서 문항 번호를 찾아 자름
    try {
      if (r.method === "pages" || !r.items.length) throw new Error("PDF에서 문항 번호를 찾지 못했어요 — 문항 그림을 하나씩 올리거나 글로 적어 주세요");
      const made = [];
      for (const it of r.items) {
        const png = it.png ? E.draftFile(r.draft, it.png) : null;
        const s = await newSeed({ kind: "image", title: `${r.title || name} ${it.label || it.seq}번`, answer: it.answer_guess || it.answer || "",
          source: { file: r.sheet_name || name, seq: it.seq, label: it.label || String(it.seq), page: it.page != null ? it.page + 1 : null } });
        made.push(await attach(s, png ? [{ role: "q", name: "q.png", data: png, type: "image/png" }] : []));
      }
      return { made };
    } finally { E.dropDraft(r.draft); }
  }
  if (DOC_EXT.test(name)) {
    const text = await docText(name, f.bytes);
    const parts = splitProblems(text);
    if (!parts.length) throw new Error("문서에서 글자를 찾지 못했어요");
    if (!pick) return { preview: { file: name, parts: parts.map((p) => ({ no: p.no, body: cut(p.body, 20000) })) } };       // 먼저 보여 주고 고르게
    const made = [];
    for (const p of parts.filter((x, i) => pick.includes(i))) made.push(await newSeed({ kind: "doc", title: `${name.replace(/\.[^.]+$/, "")} ${p.no}번`, body: p.body, source: { file: name, no: p.no } }));
    return { made };
  }
  throw new Error(`${name}: 그림(png · jpg) · PDF · 문서(docx · pptx · hwp · hwpx · txt)만 넣을 수 있어요`);
}

// ── 압축 내보내기: seeds.json + 그림 + 가이드 + 읽어 보기
async function exportZip(ids, guideId) {
  const seeds = ok(await T("tt_seeds").select(SEED_COLS).in("id", ids.map(Number)).eq("deleted", false).order("id"));
  if (!seeds.length) throw new Error("내보낼 시드를 골라 주세요");
  let guide = { name: STD_GUIDE.name, body: STD_GUIDE.body };
  if (guideId && guideId !== "std") guide = ok(await T("tt_guides").select("name,body").eq("id", Number(guideId)).limit(1))[0] || guide;
  const files = [], list = [];
  for (const s of seeds) {
    const pics = [];
    for (const f of s.files || []) {
      try { const name = `images/seed-${s.id}-${f.role}.${extOf(f.path)}`; files.push({ name, data: await bytes(f.path) }); pics.push(name); } catch { /* 지워진 파일 */ }
    }
    list.push({ id: s.id, title: s.title, question: s.body || null, question_images: pics, answer: s.answer || null, note: s.note || null, tags: s.tags || [] });
  }
  const enc = new TextEncoder();
  const readme = [`# 시드 묶음 (${todayStr()})`, "", `- seeds.json — 시드 ${list.length}개(문제 글 · 문제 그림 · 정답 · 메모)`, "- images/ — 문제 그림", `- guide.md — 변주 가이드: ${guide.name}`, "",
    "쓰는 법: 쓰고 있는 AI에 이 묶음을 통째로 주고 「guide.md 대로 seeds.json 의 시드를 변주해 줘」라고 하세요.", "결과는 강사가 검토한 뒤 수업에 씁니다."].join("\n");
  files.unshift({ name: "README.md", data: enc.encode(readme) }, { name: "guide.md", data: enc.encode(`# ${guide.name}\n\n${guide.body}`) },
    { name: "seeds.json", data: enc.encode(JSON.stringify({ kind: "ashrain.seeds", version: 1, made: nowIso(), guide: guide.name, seeds: list }, null, 1)) });
  return { blob: new Blob([zipStore(files)], { type: "application/zip" }), name: `시드묶음_${list.length}개_${todayStr()}.zip` };
}

export async function factoryApi(p, q, body, post, ctx) {
  let m;
  // 템플릿 옷장
  if (p === "factory/templates" && !post) return ok(await T("tt_templates").select(TPL_COLS).eq("deleted", false).order("id", { ascending: false }));
  if ((m = /^factory\/templates\/(\d+)$/.exec(p)) && post) {
    const up = { updated_at: nowIso() };
    if ("name" in body) { const n = String(body.name || "").replace(/\s+/g, " ").trim(); if (!n) throw new Error("이름을 적어 주세요"); up.name = cut(n, 80); }
    if ("in_converter" in body) up.in_converter = !!body.in_converter;
    if (body.delete) up.deleted = true;
    return ok(await T("tt_templates").update(up).eq("id", Number(m[1])).select(TPL_COLS))[0];
  }
  // 문제 공장 — 시드
  if (p === "factory/seeds" && !post) {
    let x = T("tt_seeds").select(SEED_COLS).eq("deleted", false).order("id", { ascending: false }).limit(500);
    if (q.q) { const s = q.q.replace(/[%,()]/g, " ").trim(); x = x.or(`title.ilike.%${s}%,body.ilike.%${s}%,note.ilike.%${s}%`); }
    return ok(await x);
  }
  if (p === "factory/seeds" && post) {
    if (body.print) return { made: await seedsFromPrint(body.print, body.seqs) };
    if (body.upload) return seedsFromUpload(body.upload, ctx, body.pick || null);
    if (!String(body.body || "").trim() && !String(body.title || "").trim()) throw new Error("문제 글이나 제목을 적어 주세요");
    return { made: [await newSeed({ kind: "text", title: body.title || cut(String(body.body).split("\n")[0], 60), body: body.body, answer: body.answer, note: body.note, tags: body.tags, source: {} })] };
  }
  if ((m = /^factory\/seeds\/(\d+)$/.exec(p)) && post) {
    const id = Number(m[1]);
    if (body.delete) {
      const s = ok(await T("tt_seeds").select("files").eq("id", id).limit(1))[0];
      ok(await T("tt_seeds").update({ deleted: true, updated_at: nowIso() }).eq("id", id).select("id"));
      try { if (s && (s.files || []).length) await remove(s.files.map((f) => f.path)); } catch { /* 파일은 남아도 됨 */ }
      return { ok: true };
    }
    const up = { updated_at: nowIso() };
    for (const [k, n] of [["title", 200], ["body", 20000], ["answer", 4000], ["note", 4000]]) if (k in body) up[k] = cut(body[k], n);
    if ("tags" in body) up.tags = tagsOf(body.tags);
    return ok(await T("tt_seeds").update(up).eq("id", id).select(SEED_COLS))[0];
  }
  if (p === "factory/pick/prints") return pickPrints(q.q || "");
  if ((m = /^factory\/pick\/prints\/([A-Za-z0-9-]+)$/.exec(p))) return pickItems(m[1].replace(/-/g, ""));
  // 변주 가이드 (표준은 화면에 들어 있음)
  if (p === "factory/guides" && !post) return { std: STD_GUIDE, mine: ok(await T("tt_guides").select("id,name,body,updated_at").order("updated_at", { ascending: false })) };
  if (p === "factory/guides" && post) {
    if (body.delete && body.id) { ok(await T("tt_guides").delete().eq("id", Number(body.id)).select("id")); return { ok: true }; }
    const name = cut(String(body.name || "").replace(/\s+/g, " ").trim(), 80), text = cut(body.body, 50000);
    if (!name) throw new Error("가이드 이름을 적어 주세요");
    if (body.id) return ok(await T("tt_guides").update({ name, body: text, updated_at: nowIso() }).eq("id", Number(body.id)).select("id,name,body,updated_at"))[0];
    return ok(await T("tt_guides").insert({ name, body: text }).select("id,name,body,updated_at"))[0];
  }
  if (p === "factory/export") return exportZip(body.ids || [], body.guide || "std");
  throw new Error("없는 공장 주소예요: " + p);
}
