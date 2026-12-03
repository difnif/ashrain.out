// 시록고 강사도구 — 문서에서 글자 읽기(문제 공장 시드): docx · pptx · hwpx(압축 XML) · hwp(한글 5.0 복합 문서) · txt
// 글자만 읽는다(그림 · 수식 개체는 빠짐). 의존성 없음 — 압축은 브라우저 · Node 의 DecompressionStream.
import { readZip } from "../../../lib/unzip.js";

const dec = new TextDecoder("utf-8");
const unxml = (s) => s.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n)).replace(/&amp;/g, "&");
const natKey = (s) => String(s).replace(/\d+/g, (d) => d.padStart(6, "0"));

// XML 문단마다 한 줄: 문단 태그(p · a:p · hp:p)를 줄바꿈으로, 글자 태그(t · a:t · hp:t) 안만 모은다
function xmlParas(xml, paraTag, textTag) {
  const out = [];
  const pr = new RegExp(`<${paraTag}[\\s>][\\s\\S]*?</${paraTag}>`, "g"), tr = new RegExp(`<${textTag}(?:\\s[^>]*)?>([\\s\\S]*?)</${textTag}>`, "g");
  for (const m of xml.match(pr) || []) {
    let line = "";
    for (const t of m.matchAll(tr)) line += unxml(t[1].replace(/<[^>]+>/g, ""));
    out.push(line);
  }
  return out;
}

async function zipText(bytes, kind) {
  const files = await readZip(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength));
  const get = (re) => files.filter((f) => re.test(f.name)).sort((a, b) => (natKey(a.name) < natKey(b.name) ? -1 : 1));
  if (kind === "docx") return get(/^word\/document\.xml$/).flatMap((f) => xmlParas(dec.decode(f.data), "w:p", "w:t")).join("\n");
  if (kind === "pptx") return get(/^ppt\/slides\/slide\d+\.xml$/).map((f) => xmlParas(dec.decode(f.data), "a:p", "a:t").join("\n")).join("\n\n");
  if (kind === "hwpx") return get(/^Contents\/section\d+\.xml$/).flatMap((f) => xmlParas(dec.decode(f.data), "hp:p", "hp:t")).join("\n");
  return "";
}

// ── HWP 5.0: OLE 복합 문서 → BodyText/Section* 스트림(압축이면 풀고) → 문단 글자 레코드(HWPTAG_PARA_TEXT = 67)
function cfbStreams(u8) {
  const dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength);
  if (dv.getUint32(0, true) !== 0xe011cfd0 || dv.getUint32(4, true) !== 0xe11ab1a1) throw new Error("HWP 파일이 아니에요(한글 5.0 이상만 읽어요)");
  const ss = 1 << dv.getUint16(30, true), mss = 1 << dv.getUint16(32, true);
  const nFat = dv.getUint32(44, true), dirStart = dv.getUint32(48, true), cutoff = dv.getUint32(56, true);
  const miniFatStart = dv.getUint32(60, true), difStart = dv.getUint32(68, true);
  const sec = (i) => 512 + i * ss;
  const fatSecs = [];
  for (let i = 0; i < 109 && fatSecs.length < nFat; i++) fatSecs.push(dv.getUint32(76 + i * 4, true));
  for (let d = difStart; fatSecs.length < nFat && d < 0xfffffffa;) {
    for (let i = 0; i < ss / 4 - 1 && fatSecs.length < nFat; i++) fatSecs.push(dv.getUint32(sec(d) + i * 4, true));
    d = dv.getUint32(sec(d) + ss - 4, true);
  }
  const fat = [];
  for (const s of fatSecs) for (let i = 0; i < ss / 4; i++) fat.push(dv.getUint32(sec(s) + i * 4, true));
  const chain = (start, tbl) => { const out = []; for (let s = start, n = 0; s < 0xfffffffa && n < 1e6; s = tbl[s], n++) out.push(s); return out; };
  const readBig = (start, size) => {
    const out = new Uint8Array(size); let o = 0;
    for (const s of chain(start, fat)) { if (o >= size) break; const n = Math.min(ss, size - o); out.set(u8.subarray(sec(s), sec(s) + n), o); o += n; }
    return out;
  };
  const dirBytes = (() => { const cs = chain(dirStart, fat), b = new Uint8Array(cs.length * ss); cs.forEach((s, i) => b.set(u8.subarray(sec(s), sec(s) + ss), i * ss)); return b; })();
  const ddv = new DataView(dirBytes.buffer);
  const ents = [];
  for (let i = 0; i * 128 < dirBytes.length; i++) {
    const p = i * 128, nl = ddv.getUint16(p + 64, true);
    const name = nl > 2 ? new TextDecoder("utf-16le").decode(dirBytes.subarray(p, p + nl - 2)) : "";
    ents.push({ name, type: dirBytes[p + 66], left: ddv.getUint32(p + 68, true), right: ddv.getUint32(p + 72, true), child: ddv.getUint32(p + 76, true),
      start: ddv.getUint32(p + 116, true), size: ddv.getUint32(p + 120, true) });
  }
  const root = ents[0];
  const miniStream = root && root.size ? readBig(root.start, root.size) : new Uint8Array(0);
  const miniFat = [];
  if (miniFatStart < 0xfffffffa) for (const s of chain(miniFatStart, fat)) for (let i = 0; i < ss / 4; i++) miniFat.push(dv.getUint32(sec(s) + i * 4, true));
  const read = (e) => {
    if (e.size >= cutoff) return readBig(e.start, e.size);
    const out = new Uint8Array(e.size); let o = 0;
    for (const s of chain(e.start, miniFat)) { if (o >= e.size) break; const n = Math.min(mss, e.size - o); out.set(miniStream.subarray(s * mss, s * mss + n), o); o += n; }
    return out;
  };
  // 이름 → 스트림 (저장소 아래는 「저장소/이름」)
  const out = new Map();
  const walk = (idx, prefix, seen = new Set()) => {
    if (idx >= ents.length || idx === 0xffffffff || seen.has(idx)) return;
    seen.add(idx);
    const e = ents[idx];
    walk(e.left, prefix, seen); walk(e.right, prefix, seen);
    if (e.type === 2) out.set(prefix + e.name, () => read(e));
    if (e.type === 1) walk(e.child, prefix + e.name + "/", seen);
  };
  if (root) walk(root.child, "");
  return out;
}
// 압축 풀기 — 크롬은 압축 끝 뒤에 남은 바이트가 있으면 오류를 내므로, 그때까지 풀린 것을 쓴다
async function inflateRaw(bytes) {
  const rd = new Blob([bytes]).stream().pipeThrough(new DecompressionStream("deflate-raw")).getReader();
  const parts = [];
  let n = 0;
  try { for (;;) { const { done, value } = await rd.read(); if (done) break; parts.push(value); n += value.length; } }
  catch (e) { if (!n) throw new Error("HWP 본문을 풀지 못했어요"); }
  const out = new Uint8Array(n);
  let o = 0;
  for (const p of parts) { out.set(p, o); o += p.length; }
  return out;
}
// 글자 레코드 → 글자. 0~31은 조종 문자: 글자 조종(0 · 10 · 13 · 24~31)은 1칸, 나머지(묶음 · 개체)는 8칸
function paraText(rec) {
  let s = "";
  for (let i = 0; i + 1 < rec.length;) {
    const c = rec[i] | (rec[i + 1] << 8);
    if (c < 32) {
      if (c === 10 || c === 13) s += "\n";
      else if (c === 9) s += "\t";
      i += [0, 10, 13, 24, 25, 26, 27, 28, 29, 30, 31].includes(c) ? 2 : 16;
      continue;
    }
    s += String.fromCharCode(c);
    i += 2;
  }
  return s;
}
async function hwpText(u8) {
  const st = cfbStreams(u8);
  const fh = st.get("FileHeader");
  if (!fh) throw new Error("HWP 파일이 아니에요");
  const head = fh();
  if (new TextDecoder("ascii").decode(head.subarray(0, 17)) !== "HWP Document File") throw new Error("HWP 파일이 아니에요");
  const flags = new DataView(head.buffer, head.byteOffset).getUint32(36, true);
  if (flags & 2) throw new Error("암호가 걸린 HWP는 읽지 못해요");
  const compressed = !!(flags & 1);
  const secs = [...st.keys()].filter((k) => /^BodyText\/Section\d+$/.test(k)).sort((a, b) => (natKey(a) < natKey(b) ? -1 : 1));
  const lines = [];
  for (const k of secs) {
    let b = st.get(k)();
    if (compressed) b = await inflateRaw(b);
    const dv = new DataView(b.buffer, b.byteOffset, b.byteLength);
    for (let p = 0; p + 4 <= b.length;) {
      const h = dv.getUint32(p, true); p += 4;
      const tag = h & 0x3ff;
      let size = (h >>> 20) & 0xfff;
      if (size === 0xfff) { size = dv.getUint32(p, true); p += 4; }
      if (tag === 67) lines.push(paraText(b.subarray(p, p + size)).replace(/\n+$/, ""));
      p += size;
    }
  }
  return lines.join("\n");
}

// 파일 → 글자
export async function docText(name, bytes) {
  const ext = (/\.([a-z0-9]+)$/i.exec(name || "") || [])[1]?.toLowerCase() || "";
  if (ext === "txt" || ext === "md") return dec.decode(bytes);
  if (ext === "docx" || ext === "pptx" || ext === "hwpx") return zipText(bytes, ext);
  if (ext === "hwp") return hwpText(bytes);
  throw new Error(`${ext ? "." + ext : "이 파일"}은 읽지 못해요 — docx · pptx · hwp · hwpx · txt`);
}
export const DOC_EXT = /\.(docx|pptx|hwp|hwpx|txt|md)$/i;

// 글자 → 문항 덩이: 줄머리 번호(1. · 1) · ① 말고 · 문제 1)로 자른다. 번호가 없으면 빈 줄 두 개로, 그것도 없으면 통째로 하나
export function splitProblems(text) {
  const lines = String(text || "").replace(/\r/g, "").split("\n");
  const HEAD = /^\s*(?:\[?\s*(?:문제|문항)\s*)?(\d{1,3})\s*(?:[.)]|번\b|\])\s*/;
  const out = [];
  let cur = null;
  for (const l of lines) {
    const m = HEAD.exec(l);
    if (m) { if (cur) out.push(cur); cur = { no: m[1], lines: [l.slice(m[0].length)] }; continue; }
    if (cur) cur.lines.push(l);
  }
  if (cur) out.push(cur);
  const clean = (ls) => ls.join("\n").replace(/\n{3,}/g, "\n\n").trim();
  if (out.length >= 2) return out.map((x) => ({ no: x.no, body: clean(x.lines) })).filter((x) => x.body);
  const blocks = String(text || "").replace(/\r/g, "").split(/\n\s*\n\s*\n/).map((b) => b.trim()).filter(Boolean);
  if (blocks.length >= 2) return blocks.map((b, i) => ({ no: String(i + 1), body: b }));
  const all = String(text || "").trim();
  return all ? [{ no: "1", body: all }] : [];
}
