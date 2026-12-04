// 개념 장면(「움직이는 그림」 · features/concept-scenes) 눈 확인판 — 장면마다 두 그림체 × 여러 순간을 한 장의 사진으로 늘어놓는다.
//   node tests/smoke/concept-scenes.smoke.mjs <학기 m2-1> [씬 거르기 "07:g,12:k"] [순간 수 5] [그림체 art|math]
//   → tests/smoke/shots/scenes/<학기>[-거르기][-그림체].png (칸마다 아래에 시각 · 그때 자막)
//   가까이 볼 때는 DSF=2(화면 배율)로 — 칸 하나가 960 × 640 이 된다.
// 글자 폭이 실제와 같도록 브라우저(Chromium)에서 그린다 — 준비: playwright(전역) · public/fonts 의 새론체 · 시스템 Pretendard.
// 새 학기를 옮길 때: 장면 파일을 쓰고 → 이 사진으로 겹침 · 화면 밖 · 어색한 움직임을 보고 → 고친다(tests/concept-scenes.test.mjs 는 숫자 검산만 한다).
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath, pathToFileURL } from "node:url";

const require = createRequire(import.meta.url);
let chromium;
try { ({ chromium } = require("playwright")); }
catch { try { ({ chromium } = require("/home/claude/.npm-global/lib/node_modules/playwright")); } catch { ({ chromium } = require("/opt/npm-tools/node_modules/playwright")); } }

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, "../..");
const unit = process.argv[2] || "m2-1";
const only = process.argv[3] || "";
const NT = +(process.argv[4] || 5);
const LOOKS = process.argv[5] ? [process.argv[5]] : ["art", "math"];
const OUT = path.join(HERE, "shots", "scenes");
const tmp = path.join(OUT, "build");
fs.mkdirSync(tmp, { recursive: true });

const { build } = await import(pathToFileURL(path.join(ROOT, "node_modules/esbuild/lib/main.js")).href);
const entry = path.join(tmp, "entry.jsx");
fs.writeFileSync(entry, `
import { createRoot } from "react-dom/client";
import { SCENES } from ${JSON.stringify(path.join(ROOT, `src/features/concept-scenes/${unit}.jsx`))};
import { kit, PALETTE, Paper, SW, SH } from ${JSON.stringify(path.join(ROOT, "src/features/concept-scenes/kit.jsx"))};
const ONLY = ${JSON.stringify(only)}, NT = ${NT}, LOOKS = ${JSON.stringify(LOOKS)};
const keys = Object.keys(SCENES).filter((k) => !ONLY || ONLY.split(",").some((o) => k.includes(o)));
function App() {
  return <div>{keys.flatMap((k) => LOOKS.map((look) => {
    const sc = SCENES[k][look], C = PALETTE[look], d = kit(look, C);
    const ts = Array.from({ length: NT }, (_, i) => Math.round((sc.dur * (i + 1)) / NT) - (i === NT - 1 ? 1 : 0));
    return <div className="row" key={k + look}><div className="k">{k}<br />{look}<br /><small>{sc.title}</small></div>
      {ts.map((t) => { const cap = [...sc.caps].reverse().find((c) => c[0] <= t)?.[1] || "";
        return <div className="cell" key={t}><svg viewBox={"0 0 " + SW + " " + SH} width="480" height="320"><Paper C={C} uid={k.replace(/[^a-z0-9]/gi, "") + look + t} />{sc.draw(t, d)}</svg><div className="cap">{t}ms — {cap}</div></div>; })}
    </div>;
  }))}</div>;
}
createRoot(document.getElementById("root")).render(<App />);
`);
await build({ entryPoints: [entry], bundle: true, platform: "browser", format: "iife", jsx: "automatic", outfile: path.join(tmp, "bundle.js"),
  nodePaths: [path.join(ROOT, "node_modules")], logLevel: "error", define: { "process.env.NODE_ENV": '"production"' } });
const html = path.join(tmp, "index.html");
fs.writeFileSync(html, `<!doctype html><html><head><meta charset="utf-8"><style>
@font-face{font-family:"EBS Hunminjeongeum Saeron";src:url("${pathToFileURL(path.join(ROOT, "public/fonts/EBSHunminjeongeumSaeronR.ttf")).href}");}
body{margin:0;background:#888;font:13px Pretendard,sans-serif} .row{display:flex;gap:6px;padding:6px;align-items:flex-start} .k{width:110px;color:#fff;font-weight:700}
.cell{display:flex;flex-direction:column;gap:2px} .cap{font-size:12px;color:#fff;max-width:480px}</style></head><body><div id="root"></div><script src="bundle.js"></script></body></html>`);
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 120 + NT * 486, height: 400 }, deviceScaleFactor: +(process.env.DSF || 1) });
const errs = [];
page.on("pageerror", (e) => errs.push(e.message));
page.on("console", (m) => { if (m.type() === "error") errs.push(m.text()); });
await page.goto(pathToFileURL(html).href);
await page.waitForTimeout(900);
const name = path.join(OUT, `${unit}${only ? "-" + only.replace(/[^a-z0-9]/gi, "").slice(0, 40) : ""}${LOOKS.length === 1 ? "-" + LOOKS[0] : ""}.png`);
await page.screenshot({ path: name, fullPage: true });
await browser.close();
console.log(errs.length ? `오류 ${errs.length}: ${errs.slice(0, 5).join(" | ")}` : "오류 없음", "→", name);
if (errs.length) process.exit(1);
