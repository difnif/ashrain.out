// 주차별 기초 다지기 문제지 전수조사 — 모든 회차(학년 12 × 104)의 문제지를 Chromium 에 그려 쪽 배치를 잰다
//
//   node scripts/week-print-audit.mjs [--grades e1,e2] [--pdf 13] [--out /tmp/week-audit.json] [--shots <폴더>]
//
//   · 쪽 수 · 쪽마다 문항 수(6 · 6 · 4 · 4) · 문항 칸이 넘치는지(글 · 그림이 잘림) · 쪽이 넘치는지 · 쪽에서 문항 칸이 차지하는 높이(윗부분 몰림 검사)
//   · --pdf n: n 회차마다 하나씩 실제 PDF 로 찍어 쪽 수가 계산과 같은지(기본 13)
//   · 문서 HTML 은 앱과 같은 함수(frames/avprint.js · avfig.jsx)로 Chromium 안에서 만든다(scripts/av-files.mjs 와 같은 방식).
//   문제가 하나라도 있으면 exit 1.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath, pathToFileURL } from "node:url";

const require = createRequire(import.meta.url);
const need = (name) => { try { return require(name); } catch { return require(`/home/claude/.npm-global/lib/node_modules/${name}`); } };
const { chromium } = need("playwright");
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
const GRADES = (arg("--grades", "") || fs.readdirSync(path.join(ROOT, "public/av-weeks")).sort().join(",")).split(",").filter(Boolean);
const PDF_EVERY = Number(arg("--pdf", "13"));
const OUT = arg("--out", "");
const SHOTS = arg("--shots", "");
const FONT_DIRS = (process.env.FONTSOURCE ?? "/tmp/fonts/node_modules/@fontsource").split(":").filter((d) => d && fs.existsSync(d));
const pdfPages = (buf) => (Buffer.from(buf).toString("latin1").match(/\/Type\s*\/Page(?![s\w])/g) || []).length;
function localFont(url) {
  const m = url.match(/^https:\/\/cdn\.jsdelivr\.net\/npm\/@fontsource\/([^@/]+)@[^/]+\/(.+)$/);
  if (!m) return null;
  for (const d of FONT_DIRS) { const p = path.join(d, m[1], m[2]); if (fs.existsSync(p)) return p; }
  return null;
}

const { build } = await import(pathToFileURL(path.join(ROOT, "node_modules/esbuild/lib/main.js")).href);
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "week-audit-"));
const S = (p) => JSON.stringify(path.join(ROOT, p));
fs.writeFileSync(path.join(tmp, "entry.jsx"), `
import { avDocHtml, problemPages, flowSizes } from ${S("src/features/display/frames/avprint.js")};
import { figSvg } from ${S("src/features/display/frames/avfig.jsx")};
window.AVW = {
  doc: (meta, set) => avDocHtml(meta, set, "problems", figSvg),
  pages: (set) => problemPages(set).map((p) => p.items.length),
  sizes: (n) => flowSizes(n),
};`);
const bundle = path.join(tmp, "avw.js");
await build({ entryPoints: [path.join(tmp, "entry.jsx")], bundle: true, platform: "browser", format: "iife", jsx: "automatic", outfile: bundle,
  nodePaths: [path.join(ROOT, "node_modules")], logLevel: "silent", define: { "process.env.NODE_ENV": '"production"' }, minify: true });

const browser = await chromium.launch();
const route = async (pg) => pg.route("https://cdn.jsdelivr.net/**", (r) => {
  const p = FONT_DIRS.length ? localFont(r.request().url()) : null;
  if (!p) return r.continue();
  return r.fulfill({ status: 200, body: fs.readFileSync(p), headers: { "content-type": p.endsWith(".css") ? "text/css" : "font/woff2", "access-control-allow-origin": "*" } });
});
const FONT_LINKS = ["noto-sans-kr@5.3.1/400.css", "noto-sans-kr@5.3.1/500.css", "noto-sans-kr@5.3.1/700.css", "noto-serif@5.3.0/400-italic.css"].map((x) => `https://cdn.jsdelivr.net/npm/@fontsource/${x}`);
const maker = await browser.newPage();
await route(maker);
await maker.setContent(`<!doctype html><html lang="ko"><head><meta charset="utf-8">${FONT_LINKS.map((u) => `<link rel="stylesheet" href="${u}">`).join("")}</head><body></body></html>`, { waitUntil: "networkidle" });
await maker.addScriptTag({ path: bundle });
const page = await browser.newPage({ viewport: { width: 794, height: 1123 } });
await route(page);
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });

console.log("이어 싣기 쪽 문항 수:", [20, 18, 12, 7, 2].map((n) => `${n} → ${JSON.stringify(n)}`.replace(/→ \d+/, "→")).join(" "), JSON.stringify(await maker.evaluate(() => [20, 18, 12, 7, 2].map((n) => window.AVW.sizes(n)))));
const rows = [], bad = [];
let k = 0;
for (const gk of GRADES) {
  const idx = JSON.parse(fs.readFileSync(path.join(ROOT, "public/av-weeks", gk, "index.json"), "utf8"));
  let gbad = 0;
  for (const meta of idx.sessions) {
    const set = JSON.parse(fs.readFileSync(path.join(ROOT, "public/av-weeks", gk, `${meta.id}.json`), "utf8"));
    const chars = [...new Set(set.items.flatMap((it) => (it.fig?.els || []).filter((e) => e.k === "T").map((e) => e.s)).join(""))].join("");
    if (chars) await maker.evaluate(async (c) => { await Promise.all(["400 30px 'Noto Sans KR'", "700 30px 'Noto Sans KR'", "italic 400 30px 'Noto Serif'"].map((f) => document.fonts.load(f, c).catch(() => null))); }, chars);
    const html = await maker.evaluate(([m, s]) => window.AVW.doc(m, s), [meta, set]);
    const want = await maker.evaluate((s) => window.AVW.pages(s), set);
    await page.setContent(html, { waitUntil: "load" });
    await page.evaluate(() => document.fonts.ready);
    const r = await page.evaluate(() => [...document.querySelectorAll("section.pg")].map((pg) => {
      const b = pg.getBoundingClientRect(), qs = [...pg.querySelectorAll(".q")];
      const lastQ = Math.max(...qs.map((q) => q.getBoundingClientRect().bottom));
      return {
        n: qs.length, h: b.height, over: pg.scrollHeight - pg.clientHeight,
        fill: (lastQ - b.top) / b.height,                                   // 마지막 문항 칸의 아래 끝이 쪽의 어디까지 — 윗부분 몰림이면 작다
        minQ: Math.min(...qs.map((q) => q.getBoundingClientRect().height)),
        clip: qs.filter((q) => q.scrollHeight - q.clientHeight > 1.5 || [...q.children].some((c) => c.getBoundingClientRect().bottom > q.getBoundingClientRect().bottom + 1.5)).map((q) => q.querySelector(".no").textContent),
        tight: qs.filter((q) => { const ab = q.querySelector(".ab").getBoundingClientRect(), prev = q.querySelector(".ab").previousElementSibling.getBoundingClientRect(); return ab.top - prev.bottom < 38; }).length,   // 풀이 자리 1 cm 미만
      };
    }));
    const row = { id: meta.id, gk, pp: set.pp, figs: set.items.filter((it) => it.qf).length, pages: r.length, per: r.map((x) => x.n), fill: Math.min(...r.map((x) => x.fill)), minQ: Math.min(...r.map((x) => x.minQ)), tight: r.reduce((a, x) => a + x.tight, 0), err: [] };
    if (JSON.stringify(row.per) !== JSON.stringify(want)) row.err.push(`쪽 문항 수 ${row.per} ≠ 계산 ${want}`);
    if (set.items.length === 20 && JSON.stringify(row.per) !== "[6,6,4,4]") row.err.push(`20문항인데 ${row.per}`);
    r.forEach((x, i) => {
      if (x.over > 1.5) row.err.push(`${i + 1}쪽 넘침 ${x.over}px`);
      if (x.clip.length) row.err.push(`${i + 1}쪽 잘린 문항 ${x.clip.join(" ")}`);
      if (x.fill < 0.9) row.err.push(`${i + 1}쪽 윗부분 몰림(${Math.round(x.fill * 100)}%)`);
    });
    if ((PDF_EVERY > 0 && k % PDF_EVERY === 0) || (arg("--shot-ids", "") || "").split(",").includes(meta.id)) {
      const n = pdfPages(await page.pdf({ preferCSSPageSize: true, printBackground: true }));
      row.pdf = n;
      if (n !== r.length) row.err.push(`PDF ${n}쪽 ≠ ${r.length}쪽`);
      if (SHOTS && (k % (PDF_EVERY * 12) === 0 || (arg("--shot-ids", "") || "").split(",").includes(meta.id))) fs.writeFileSync(path.join(SHOTS, `${meta.id}.pdf`), await page.pdf({ preferCSSPageSize: true, printBackground: true }));
    }
    k++;
    rows.push(row);
    if (row.err.length) { gbad++; bad.push(row); }
  }
  const G = rows.filter((x) => x.gk === gk);
  console.log(`${gk}: ${G.length}회차 · 쪽 ${[...new Set(G.map((x) => x.pages))]} · 가장 낮은 문항 칸 ${(Math.min(...G.map((x) => x.minQ)) / 3.7795).toFixed(0)}mm · 풀이 자리 좁은 문항 ${G.reduce((a, x) => a + x.tight, 0)} · 문제 ${gbad}`);
}
await browser.close();
fs.rmSync(tmp, { recursive: true, force: true });
if (OUT) fs.writeFileSync(OUT, JSON.stringify(rows));
for (const b of bad.slice(0, 40)) console.log(`✗ ${b.id} (pp ${b.pp} · 그림 ${b.figs}): ${b.err.join(" · ")}`);
console.log(`\n${rows.length}회차 · PDF ${rows.filter((x) => x.pdf != null).length}개 · 문제 ${bad.length}`);
process.exit(bad.length ? 1 : 0);
