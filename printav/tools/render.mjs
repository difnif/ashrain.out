// printav — 만든 문항(JSON)을 앱의 해설 그림(frames/lin10.jsx 의 L10Art)으로 그려 한 장에 모아 찍는다(눈으로 확인용).
//   node printav/tools/render.mjs <items.json> <out.png> [--t end|q|plan] [--th dark|light] [--cols 2] [--from 0] [--n 8] [--pane]
// items.json: 문항 목록(배열) 또는 { items: [...] }.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { createRequire } from "node:module";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, "..", "..");
const args = process.argv.slice(2);
const opt = (k, d) => { const i = args.indexOf(`--${k}`); return i >= 0 ? args[i + 1] : d; };
const flag = (k) => args.includes(`--${k}`);
const [inFile, outPng] = args.filter((a, i) => !a.startsWith("--") && !(i > 0 && args[i - 1].startsWith("--") && !["--pane"].includes(args[i - 1])));
const when = opt("t", "end"), th = opt("th", "dark"), cols = +opt("cols", 2), from = +opt("from", 0), n = +opt("n", 8);

const tmp = path.join(os.tmpdir(), "printav-render");
fs.mkdirSync(tmp, { recursive: true });
const out = path.join(tmp, "bundle.mjs");
const src = ["frames/lin10.jsx", "frames/figdsl.jsx", "lin10.js", "board.js", "draw.jsx", "frames/board.jsx"].map((p) => path.join(ROOT, "src/features/display", p));
const stale = !fs.existsSync(out) || src.some((p) => fs.existsSync(p) && fs.statSync(p).mtimeMs > fs.statSync(out).mtimeMs);
if (stale) {
  const { build } = await import(pathToFileURL(path.join(ROOT, "node_modules/esbuild/lib/main.js")).href);
  const entry = path.join(tmp, "entry.jsx");
  const F = (p) => JSON.stringify(path.join(ROOT, "src/features/display", p));
  fs.writeFileSync(entry, `
import { renderToStaticMarkup } from "react-dom/server";
import { PALETTE } from ${F("draw.jsx")};
import { L10Art } from ${F("frames/lin10.jsx")};
import { PANE_REGION } from ${F("board.js")};
export { l10Plan } from ${F("lin10.js")};
export const art = (it, t, th, pane) => renderToStaticMarkup(<L10Art it={it} t={t} C={PALETTE[th]} uid="r" region={pane ? PANE_REGION : undefined} />);
export const bg = (th) => PALETTE[th].bg;
`);
  await build({
    entryPoints: [entry], bundle: true, platform: "node", format: "esm", jsx: "automatic", outfile: out,
    nodePaths: [path.join(ROOT, "node_modules")], logLevel: "silent", loader: { ".js": "jsx" },
    define: { "process.env.NODE_ENV": '"production"' },
    banner: { js: "import { createRequire as __cr } from 'module'; const require = __cr(import.meta.url);" },
  });
}
globalThis.localStorage = { getItem: () => null, setItem: () => {}, removeItem: () => {} };
const m = await import(pathToFileURL(out).href + `?v=${fs.statSync(out).mtimeMs}`);
let items = JSON.parse(fs.readFileSync(inFile, "utf8"));
if (!Array.isArray(items)) items = items.items;
items = items.slice(from, from + n);
const pane = flag("pane");
const W = pane ? 800 : 1600, H = 900;
const cells = items.map((it) => {
  const P = m.l10Plan(it);
  const t = when === "q" ? Math.max(0, P.plan[0] - 1) : when === "plan" ? P.lines[0]?.a ?? P.ans : P.ans + 2500;
  const g = m.art(it, t, th, pane);
  const bg = m.bg(th);
  return `<div class="c"><svg viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg"><defs><linearGradient id="bgg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${bg[0]}"/><stop offset="0.5" stop-color="${bg[1]}"/><stop offset="1" stop-color="${bg[2]}"/></linearGradient></defs><rect width="${W}" height="${H}" fill="url(#bgg)"/>${g}</svg><div class="k">${it._tag || ""} #${it.no} · ${it.st}단계 · ${String(it.ans).replace(/</g, "&lt;")}</div></div>`;
});
const cw = pane ? 560 : 960, ch = Math.round((cw * H) / W);
const html = `<!doctype html><meta charset="utf-8"><style>
@font-face{font-family:'EBS Hunminjeongeum Saeron';src:url('${pathToFileURL(path.join(ROOT, "public/fonts/EBSHunminjeongeumSaeronSB.woff2")).href}')}
body{margin:0;background:#888;font-family:'Noto Sans CJK KR',sans-serif}.g{display:grid;grid-template-columns:repeat(${cols},${cw}px);gap:8px;padding:8px}
.c{position:relative;width:${cw}px}.c svg{width:${cw}px;height:${ch}px;display:block}.k{position:absolute;left:6px;top:4px;color:#ff0;font-size:13px;text-shadow:0 0 3px #000}</style>
<div class="g">${cells.join("")}</div>`;
const htmlFile = path.join(tmp, "page.html");
fs.writeFileSync(htmlFile, html);
const require = createRequire(import.meta.url);
const { chromium } = require("playwright");
const br = await chromium.launch();
const pg = await br.newPage({ viewport: { width: cols * (cw + 8) + 8, height: 600 }, deviceScaleFactor: 1 });
await pg.goto(pathToFileURL(htmlFile).href);
await pg.waitForTimeout(150);
await pg.screenshot({ path: outPng, fullPage: true });
await br.close();
console.log(`${items.length}문항 → ${outPng}`);
