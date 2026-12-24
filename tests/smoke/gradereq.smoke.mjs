// 선생님께 채점 요청 스모크 — 학생앱 화면(#/solve/photo/ask) · 강사도구 채점 요청 탭(#/tt/requests) · 학생 화면 「학생앱 계정」 카드
//   학생: 우물 → 「선생님께 채점 요청」 → 이름 · 코드 → 없는 코드면 「프린트 이름」으로 바뀜 → 이름으로 찾은 후보를 고름
//         → 앨범 · 파일 여러 장(책상 위 기울어진 종이 사진 + 2쪽 PDF) → 사진은 찍은 그대로(펴지 않음 · 긴 변만 줄임) · PDF 는 쪽마다 → 둘씩 올림
//         → 이름 칸 사진을 올리면 이름 대조 → 🖍 빨간 색연필 지우기(넣은 사진을 다시 보정해 다시 올림) → 사진 지우기(drop)
//         → 📸 사진 찍기(휴대폰 기본 카메라 — 앱 안 자동 스캔은 뺌, 2026-12-24): 한 장 더 · 어두운 사진이면 알림만 → 확인 → 결과
//         — /api/photo 는 모의(task gradereq, op start · page · drop · finish · mine). 보낸 사진은 JPEG base64 · 4 MB 아래인지 본다
//   강사: 채점 요청 탭 — 받은 요청 · 「확인할 n문항 매기기」 · 보류(이름이 다름) → 학생 골라 넣기(rpc tt_req_assign) · 「모두 확인함」 · 탭 뱃지
//         · 채점 결과 화면의 📮 채점 요청 표시
//   밝은 · 어두운, 휴대폰 폭 430(학생) · 1280(강사).   node tests/smoke/gradereq.smoke.mjs   (준비: npx vite build)
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
let chromium;
try { ({ chromium } = require("playwright")); }
catch { ({ chromium } = require("/home/claude/.npm-global/lib/node_modules/playwright")); }
const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, "../..");
const DIST = path.join(ROOT, "dist");
const SHOTS = process.env.SMOKE_SHOTS || path.join(HERE, "shots");
fs.mkdirSync(SHOTS, { recursive: true });
// 찍은 사진 대신 — 책상 위에 기울여 놓은 종이(3000×4000, 실제 폰 사진 크기) · 같은 장면을 어둡게(불 끈 방) · 2쪽 PDF
const PHOTO = path.join(SHOTS, "gr-photo.jpg"), PDF = path.join(SHOTS, "gr-scan.pdf"), DARK = path.join(SHOTS, "gr-dark.jpg");
execFileSync("python3", ["-c", `
from PIL import Image, ImageDraw
def scene(W, H):
    im = Image.new('RGB', (W, H), (92, 70, 52))
    pw, ph = int(W*0.70), int(W*0.70*1.414)
    pg = Image.new('RGB', (pw, ph), (246, 244, 236)); d = ImageDraw.Draw(pg)
    for y in range(int(ph*0.12), ph, int(ph*0.045)): d.line((int(pw*0.08), y, int(pw*0.92), y), fill=(35,35,35), width=max(2, W//500))
    d.line((int(pw*0.1), int(ph*0.3), int(pw*0.6), int(ph*0.33)), fill=(225,70,70), width=max(3, W//300))
    pg = pg.rotate(7, expand=True, fillcolor=(92,70,52))
    im.paste(pg, ((W-pg.width)//2, (H-pg.height)//2)); return im
scene(3000, 4000).save(${JSON.stringify(PHOTO)}, quality=90)
scene(1500, 2000).point(lambda v: v * 0.36).save(${JSON.stringify(DARK)}, quality=90)
p1 = Image.new('RGB', (1240, 1754), 'white'); ImageDraw.Draw(p1).text((100, 100), 'p1', fill='black')
p2 = Image.new('RGB', (1240, 1754), 'white'); ImageDraw.Draw(p2).text((100, 100), 'p2', fill='black')
p1.save(${JSON.stringify(PDF)}, save_all=True, append_images=[p2])
`]);
const PDFJS_DIR = process.env.PDFJS_DIR || "/tmp/pdfjs/node_modules/pdfjs-dist/build";

const MIME = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".png": "image/png", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".webp": "image/webp" };
function serve() {
  return new Promise((resolve) => {
    const srv = http.createServer((req, res) => {
      const u = new URL(req.url, "http://x");
      let f = path.join(DIST, decodeURIComponent(u.pathname));
      if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) f = path.join(DIST, "index.html");
      res.writeHead(200, { "content-type": MIME[path.extname(f)] || "application/octet-stream" });
      fs.createReadStream(f).pipe(res);
    });
    srv.listen(0, "127.0.0.1", () => resolve({ srv, port: srv.address().port }));
  });
}
const b64u = (o) => Buffer.from(JSON.stringify(o)).toString("base64url");
const mkUser = (id, meta = {}) => ({ id, aud: "authenticated", role: "authenticated", email: "s@example.com", app_metadata: { provider: "email", providers: ["email"] }, user_metadata: meta, factors: [], created_at: "2026-01-01T00:00:00Z" });
const sessOf = (user) => {
  const JWT = `${b64u({ alg: "HS256", typ: "JWT" })}.${b64u({ sub: user.id, aud: "authenticated", role: "authenticated", email: user.email, exp: 9999999999, iat: 1700000000, aal: "aal1", amr: [{ method: "password", timestamp: 1700000000 }], app_metadata: user.app_metadata, user_metadata: user.user_metadata, session_id: "s" })}.sig`;
  return { access_token: JWT, token_type: "bearer", expires_in: 3600, expires_at: 9999999999, refresh_token: "r", user };
};
let pass = 0, fail = 0;
const ok = (c, m) => { if (c) { pass++; console.log("ok   - " + m); } else { fail++; console.log("FAIL - " + m); } };

const RESULTS = [
  { seq: 1, label: "1", read: "③", result: "O", why: "" },
  { seq: 2, label: "2", read: "21", result: "X", why: "" },
  { seq: 3, label: "3 (1)", read: "", result: "U", why: "답을 쓰지 않았어요" },
  { seq: 4, label: "3 (2)", read: "12", result: "?", why: "단위가 빠졌어요 (정답 cm)" },
];
async function student(browser, port, theme) {
  const user = mkUser("00000000-0000-4000-8000-0000000000a1");
  const SESSION = sessOf(user);
  const ctx = await browser.newContext({ viewport: { width: 430, height: 900 }, hasTouch: true });
  const page = await ctx.newPage();
  const errs = [], sent = [], live = new Set();
  await ctx.route("https://cdnjs.cloudflare.com/ajax/libs/pdf.js/**", (route) => route.fulfill({ status: 200, contentType: "text/javascript", body: fs.readFileSync(path.join(PDFJS_DIR, path.basename(new URL(route.request().url()).pathname))) }));
  page.on("pageerror", (e) => errs.push(String(e)));
  await ctx.route("https://placeholder.supabase.co/**", (route) => {
    const req = route.request(); const u = new URL(req.url()); const accept = req.headers()["accept"] || "";
    const json = (o, h = {}) => route.fulfill({ status: 200, contentType: "application/json", headers: h, body: JSON.stringify(o) });
    if (u.pathname.startsWith("/auth/v1/user")) return json(user);
    if (u.pathname.startsWith("/auth/v1/token")) return json(SESSION);
    if (u.pathname.startsWith("/auth/v1/")) return json({});
    if (u.pathname.startsWith("/rest/v1/")) {
      const table = u.pathname.replace("/rest/v1/", "").split("/")[0], obj = accept.includes("pgrst.object");
      if (req.method() === "HEAD") return route.fulfill({ status: 200, headers: { "content-range": "*/0", "access-control-expose-headers": "content-range" }, body: "" });
      const prof = { id: user.id, role: "student", member_code: "AB2CD3", trial_expires_at: null, merged_into: null, phone_verified: true, is_minor: false, birth_date: "2011-03-01", settings: {}, name: "학생", nickname: "별" };
      if (table === "profiles") return json(obj ? prof : [prof]);
      return json(obj ? null : [], { "content-range": "0-0/0" });
    }
    return json({});
  });
  await ctx.route("**/api/photo", async (route) => {
    const b = JSON.parse(route.request().postData() || "{}");
    sent.push({ op: b.op, shot: b.shot, len: (b.image || "").length, jpeg: (b.image || "").startsWith("/9j/"), print_id: b.print_id, name: b.name, code: b.code, title: b.title });
    const json = (o, status = 200) => route.fulfill({ status, contentType: "application/json", body: JSON.stringify(o) });
    if (b.task !== "gradereq") return json({ error: "task" }, 400);
    if (b.op === "mine") return json({ ready: true, requests: [] });
    if (b.op === "start" && b.code === "Q7W8E9") return json({ error: "선생님 강사도구에 없는 코드예요", no_code: true }, 404);
    if (b.op === "start" && b.title && !b.print_id) return json({ pick: [{ print_id: 13, code: "MFX234", title: "중2 2학기 기말 대비 1회", sub: "매쓰플랫" }, { print_id: 14, code: "MFX235", title: "중2 2학기 기말 대비 2회", sub: "" }] });
    if (b.op === "start") return json({ id: 9, code: "MFX234", title: "중2 2학기 기말 대비 1회", teacher: "박재우", name: b.name, name_found: true, plan: { kind: "solve", round: 1, pages: [1, 2], n: 4, labels: ["1", "2", "3 (1)", "3 (2)"], known: true, max: 30 } });
    if (b.op === "page") { await new Promise((r) => setTimeout(r, 250)); live.add(b.shot); return json({ shot: b.shot, n: 4, read: 2, other: false, name: live.has(1) ? { written: "김지민", match: true, ok: true, why: "" } : null, found: Math.min(4, live.size * 2), total: 4, shots: live.size }); }
    if (b.op === "drop") { live.delete(b.shot); return json({ ok: true, name: live.has(1) ? { written: "김지민", match: true, ok: true, why: "" } : null, found: Math.min(4, live.size * 2), total: 4, shots: live.size }); }
    if (b.op === "finish") return json({ id: 9, code: "MFX234", status: "done", registered: true, round: 1, results: RESULTS, summary: { n: 4, O: 1, X: 1, U: 1, check: 1 } });
    if (b.op === "cancel") return json({ ok: true });
    return json({ error: "op" }, 400);
  });
  await ctx.route("https://cdn.jsdelivr.net/**", (route) => route.fulfill({ status: 200, contentType: "text/css", body: "" }));
  await ctx.addInitScript(([k, s, th]) => { localStorage.setItem(k, JSON.stringify(s)); localStorage.setItem("ashrain-theme", th); }, ["sb-placeholder-auth-token", SESSION, theme]);
  await page.goto(`http://127.0.0.1:${port}/#/study/concept`);
  await page.locator(".wl-btn").first().click();
  await page.locator(".wl-ask").click();
  await page.waitForFunction(() => location.hash === "#/solve/photo/ask");
  const nameIn = page.locator(".ag-f input").nth(0);
  await nameIn.waitFor();
  await nameIn.fill("김지민");
  const box = page.locator(".ag-f .cbx-in");
  await box.fill("q7w8e9");
  ok((await page.locator(".ag-f .cbx .b").allTextContents()).join("") === "Q7W8E9" && (await page.locator(".ag-f .cbx .d").count()) === 1 && (await box.inputValue()) === "Q7W8E9", `[${theme}] 코드 칸 — 6칸(3 - 3) · 대문자`);
  await page.locator(".ag-f button[type=submit]").click();
  await page.locator(".ag-f input[placeholder*='제목']").waitFor();
  ok(true, `[${theme}] 없는 코드 → 「프린트 이름」 칸으로`);
  await page.locator(".ag-f input[placeholder*='제목']").fill("기말 대비 1회");
  await page.locator(".ag-f button[type=submit]").click();
  await page.locator(".ag-pick button").first().waitFor();
  ok((await page.locator(".ag-pick button").count()) === 2, `[${theme}] 이름으로 찾은 후보 둘`);
  await page.screenshot({ path: path.join(SHOTS, `gr-0-pick-${theme}.png`) });
  await page.locator(".ag-pick button").first().click();
  await page.locator(".ag-add .main").waitFor();
  ok((await page.locator(".ag-pg").count()) === 0 && (await page.locator(".sv-card").first().textContent()).includes("4문항"), `[${theme}] 시작 — 쪽 칸 없이 · 4문항`);
  ok(sent.find((x) => x.op === "start" && x.print_id === 13 && x.name === "김지민"), `[${theme}] 고른 프린트 · 이름으로 시작`);
  ok(await page.locator("button", { hasText: "채점받기" }).isDisabled(), `[${theme}] 사진 없으면 확인 꺼짐`);
  // 앨범 · 파일 여러 장 — 사진 한 장 + PDF 두 쪽
  await page.locator(".ag-add input[multiple]").setInputFiles([PHOTO, PDF]);
  await page.locator(".ag-pg").nth(2).waitFor({ timeout: 30000 });
  await page.waitForFunction(() => document.querySelectorAll(".ag-pg.ok").length === 3, null, { timeout: 30000 });
  const dims = await page.locator(".ag-pg img").evaluateAll((ims) => ims.map((im) => [im.naturalWidth, im.naturalHeight]));
  ok(dims[0][0] === 1950 && dims[0][1] === 2600, `[${theme}] 책상 위 종이 사진 → 찍은 그대로(펴지 않음 · 긴 변만 2600 으로) ${dims[0].join("×")}`);
  ok(dims.length === 3 && dims[1][1] > 1500, `[${theme}] PDF 두 쪽도 한 장씩 (${dims.slice(1).map((d) => d.join("×")).join(" · ")})`);
  const ink = await page.locator(".ag-pg img").first().evaluate((im) => { const c = document.createElement("canvas"); c.width = im.naturalWidth; c.height = im.naturalHeight; const x = c.getContext("2d"); x.drawImage(im, 0, 0); const d = x.getImageData(0, 0, c.width, c.height).data; let desk = 0, red = 0, n = 0; for (let i = 0; i < d.length; i += 4 * 97) { n++; if (d[i] < 130 && d[i + 2] < 90) desk++; if (d[i] - Math.max(d[i + 1], d[i + 2]) > 60) red++; } return { desk: desk / n, red }; });
  ok(ink.desk > 0.3 && ink.red > 0, `[${theme}] 책상도 그대로 보임(${Math.round(ink.desk * 100)}% — 자르거나 하얗게 하지 않음) · 빨간 줄은 아직 남음`);
  ok((await page.locator(".ag-pg .sw").count()) === 0 && !/스캔하기|테두리|펴는 중/.test(await page.locator(".sv-card").first().textContent()) && (await page.locator(".ag-tip").textContent()).includes("밝은 곳"), `[${theme}] 스캔 단추 · 보정 말 없음 — 「밝은 곳에서」 안내만`);
  ok((await page.locator(".ag-who").count()) === 0, `[${theme}] 이름이 맞으면 따로 안내 없음(간소화)`);
  ok((await page.locator(".ag-cov").textContent()).includes("4문항 다 찾았어요"), `[${theme}] 찾은 문항 수`);
  let pg = sent.filter((x) => x.op === "page");
  ok(pg.length === 3 && pg.map((x) => x.shot).sort().join() === "1,2,3" && pg.every((x) => x.jpeg && x.len > 1000 && x.len < 4_000_000), `[${theme}] 사진마다 번호 · JPEG base64 · 4 MB 아래 (${pg.map((x) => Math.round(x.len / 1024) + " KB").join(" · ")})`);
  await page.screenshot({ path: path.join(SHOTS, `gr-1-shots-${theme}.png`), fullPage: true });
  // 빨간 색연필 지우기 — 넣은 사진을 다시 보정해 다시 올림
  await page.locator(".ag-opt button").click();
  await page.waitForFunction(() => document.querySelectorAll(".ag-pg.ok").length === 3 && !document.querySelector(".ag-opt button:disabled"), null, { timeout: 30000 });
  const red2 = await page.locator(".ag-pg img").first().evaluate((im) => new Promise((ok) => { const f = () => { const c = document.createElement("canvas"); c.width = im.naturalWidth; c.height = im.naturalHeight; const x = c.getContext("2d"); x.drawImage(im, 0, 0); const d = x.getImageData(0, 0, c.width, c.height).data; let red = 0; for (let i = 0; i < d.length; i += 4 * 97) if (d[i] - Math.max(d[i + 1], d[i + 2]) > 60) red++; ok(red); }; im.complete ? f() : (im.onload = f); }));
  ok(red2 === 0, `[${theme}] 빨간 색연필 지움 (남은 빨간 점 ${red2})`);
  ok(sent.filter((x) => x.op === "page").length >= 6, `[${theme}] 다시 보정한 사진을 다시 올림 (올림 ${sent.filter((x) => x.op === "page").length}번)`);
  // 지우기
  await page.locator(".ag-pg .x").nth(2).click();
  await page.waitForFunction(() => document.querySelectorAll(".ag-pg").length === 2);
  ok(sent.some((x) => x.op === "drop" && x.shot === 3), `[${theme}] 지운 사진은 서버에서도 뺌`);
  // 사진 찍기 — 휴대폰 기본 카메라(앱 안 스캔 화면은 뜨지 않음). 어둡게 찍힌 사진은 알림만 하고 그대로 받는다
  const cam = page.locator(".ag-add .main input");
  ok((await cam.getAttribute("capture")) === "environment" && (await cam.getAttribute("accept")) === "image/*" && /한 장 더 찍기/.test(await page.locator(".ag-add .main").textContent()), `[${theme}] 「사진 찍기」 = 기본 카메라(capture) · 넣은 뒤에는 「한 장 더 찍기」`);
  await cam.setInputFiles([DARK]);
  await page.waitForFunction(() => document.querySelectorAll(".ag-pg").length === 3 && document.querySelectorAll(".ag-pg.ok").length === 3, null, { timeout: 30000 });
  ok((await page.locator(".dsc").count()) === 0, `[${theme}] 앱 안 스캔 화면은 뜨지 않음`);
  ok(/어둡게 찍혔어요/.test(await page.locator(".ag-pg").nth(2).textContent()) && (await page.locator(".ag-pg .tp").count()) === 1, `[${theme}] 어두운 사진 — 「더 밝은 곳에서」 알림만(올리기는 됨) · 밝은 사진에는 없음`);
  await cam.setInputFiles([PHOTO]);
  await page.waitForFunction(() => document.querySelectorAll(".ag-pg").length === 4 && document.querySelectorAll(".ag-pg.ok").length === 4, null, { timeout: 30000 });
  await page.screenshot({ path: path.join(SHOTS, `gr-1b-camera-${theme}.png`), fullPage: true });
  ok(sent.filter((x) => x.op === "page").map((x) => x.shot).includes(3), `[${theme}] 지운 번호(3)를 다시 씀 — 30장 안`);
  await page.locator("button", { hasText: "채점받기" }).click();
  await page.locator(".ag-row").nth(3).waitFor();
  const tags = await page.locator(".ag-tag").allTextContents();
  ok(tags.join(",") === "맞음,틀림,안 풂,선생님 확인", `[${theme}] 결과 — ${tags.join(" · ")}`);
  ok((await page.locator(".ag-who.ok").textContent()).includes("선생님께 보냈어요"), `[${theme}] 선생님께 보냄(강사도구 말 없이)`);
  ok((await page.locator(".ag-row").nth(3).textContent()).includes("단위가 빠졌어요"), `[${theme}] 선생님 확인 문항은 까닭`);
  ok(!/12cm|정답 cm/.test(await page.locator(".sv-wrap").textContent()), `[${theme}] 정답 · 정답 단위는 보여 주지 않음`);
  await page.screenshot({ path: path.join(SHOTS, `gr-2-result-${theme}.png`), fullPage: true });
  ok(!/강사도구|보관함/.test(await page.locator("body").textContent()), `[${theme}] 학생 화면에 강사도구 · 보관함 말 없음`);
  ok(errs.length === 0, `[${theme}] 학생 화면 오류 없음 ${errs.join(" | ")}`);
  await ctx.close();
}

async function teacher(browser, port, theme) {
  const user = mkUser("00000000-0000-4000-8000-0000000000b2", { last_role: "instructor" });
  const SESSION = sessOf(user);
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const page = await ctx.newPage();
  const errs = [], writes = [];
  page.on("pageerror", (e) => errs.push(String(e)));
  const REQS = [
    { id: 9, student_id: 5, print_id: 10, code: "X3K56Q", status: "done", plan: { kind: "solve", round: 1 }, results: RESULTS, grading_id: 77, round: 1, n_items: 4, n_ok: 1, n_check: 1, error: "", seen_at: null, created_at: "2026-12-09T09:00:00Z", done_at: "2026-12-09T09:01:00Z", pages: [{ page: 1, path: "X3K56Q/req/9/p01.jpg" }, { page: 2, path: "X3K56Q/req/9/p02.jpg" }] },
    { id: 7, student_id: null, print_id: 10, code: "X3K56Q", status: "hold", plan: { kind: "solve", round: 1 }, results: RESULTS, grading_id: null, round: null, n_items: 4, n_ok: 1, n_check: 1, error: "", seen_at: null, created_at: "2026-12-09T08:00:00Z", done_at: "2026-12-09T08:01:00Z", pages: [{ page: 1, path: "X3K56Q/req/7/p01.jpg" }], name_typed: "김지민", name_written: "이가원", name_why: "종이에 적힌 이름이 「이가원」로 읽혀요 — 입력한 이름과 달라요", title_typed: "" },
    { id: 4, student_id: null, print_id: 10, code: "X3K56Q", status: "hold", plan: { kind: "solve", round: 1, seqs: [1, 2], guest: "f".repeat(32) }, results: [], grading_id: null, round: null, n_items: 2, n_ok: 0, n_check: 0, error: "", seen_at: "2026-12-09T09:00:00Z", created_at: "2026-12-09T07:00:00Z", done_at: "2026-12-09T07:01:00Z", pages: [{ page: 1, path: "X3K56Q/req/4/p01.jpg" }, { page: 2, path: "X3K56Q/req/4/p02.jpg" }], name_typed: "손님이름", name_written: "", name_why: "로그인 없이 보낸 요청 — 채점 요청함에서 선생님이 채점", title_typed: "" },
    { id: 8, student_id: 5, print_id: 10, code: "X3K56Q", status: "failed", plan: { kind: "solve", round: 1 }, results: [], grading_id: null, round: null, n_items: 4, n_ok: 0, n_check: 0, error: "강사도구에 적지 못했어요", seen_at: null, created_at: "2026-12-08T09:00:00Z", done_at: null, pages: [] },
  ];
  await ctx.route("https://placeholder.supabase.co/**", (route) => {
    const req = route.request(); const u = new URL(req.url()); const accept = req.headers()["accept"] || "";
    const json = (o, h = {}) => route.fulfill({ status: 200, contentType: "application/json", headers: { "access-control-expose-headers": "content-range", ...h }, body: JSON.stringify(o) });
    if (u.pathname.startsWith("/auth/v1/user")) return json(user);
    if (u.pathname.startsWith("/auth/v1/token")) return json(SESSION);
    if (u.pathname.startsWith("/auth/v1/")) return json({});
    if (u.pathname.startsWith("/storage/v1/object/teacher-tool/")) return route.fulfill({ status: 200, contentType: "image/jpeg", body: Buffer.from([0xff, 0xd8, 0xff, 0xd9]) });
    if (u.pathname.startsWith("/storage/v1/")) return json([]);
    if (u.pathname.startsWith("/rest/v1/rpc/")) {
      const fn = u.pathname.split("/").pop();
      writes.push({ fn, body: req.postData() });
      if (fn === "tt_req_assign") return json({ grading: 78, round: 1, marked: 3, left: 1, status: "open" });
      return json(null);
    }
    if (u.pathname.startsWith("/rest/v1/")) {
      const table = u.pathname.replace("/rest/v1/", "").split("/")[0], obj = accept.includes("pgrst.object");
      const prof = { id: user.id, role: "teacher", member_code: "TCHR22", trial_expires_at: null, merged_into: null, phone_verified: true, is_minor: false, birth_date: "1985-03-01", settings: {} };
      if (req.method() === "PATCH") { writes.push({ table, q: u.search, body: req.postData() }); return json(obj ? {} : []); }
      if (req.method() === "HEAD") {
        const n = table === "tt_grade_requests" ? REQS.filter((r) => ["done", "hold"].includes(r.status) && !r.seen_at).length : 0;
        return route.fulfill({ status: 200, headers: { "content-range": `*/${n}`, "access-control-expose-headers": "content-range" }, body: "" });
      }
      if (table === "profiles") return json(obj ? prof : [prof]);
      if (table === "memberships") return json([{ role: "instructor", academy_code: "SMK", rank: null, status: "active" }]);
      if (table === "tt_grade_requests") { const m = /id=eq\.(\d+)/.exec(u.search); const rows = m ? REQS.filter((r) => r.id === Number(m[1])) : /id=in\./.test(u.search) ? REQS.filter((r) => decodeURIComponent(u.search).match(/id=in\.\(([^)]*)\)/)[1].split(",").map(Number).includes(r.id)) : REQS; return json(obj ? rows[0] || null : rows); }
      if (table === "tt_students") { const st = [{ id: 5, owner: user.id, name: "김지민", grade: "중2", memo: "", active: true }, { id: 6, owner: user.id, name: "이가원", grade: "중2", memo: "", active: true }]; return json(obj ? st[0] : st); }
      if (table === "tt_prints") return json([{ id: 10, code: "X3K56Q", title: "분수 프린트" }]);
      return json(obj ? null : [], { "content-range": "0-0/0" });
    }
    return json({});
  });
  await ctx.route("https://cdn.jsdelivr.net/**", (route) => route.fulfill({ status: 200, contentType: "text/css", body: "" }));
  await ctx.addInitScript(([k, s, th]) => { localStorage.setItem(k, JSON.stringify(s)); localStorage.setItem("ashrain-theme", th); }, ["sb-placeholder-auth-token", SESSION, theme]);
  await page.goto(`http://127.0.0.1:${port}/seirocco#/tt/requests`);
  await page.locator(".card[data-req]").first().waitFor({ timeout: 30000 });
  ok((await page.locator(".card[data-req]").count()) === 3, `[${theme}] 채점 요청 세 줄(넣은 것 · 보류 · 못 적은 것)`);
  ok((await page.locator(".card.req-new").count()) === 2, `[${theme}] 안 본 요청은 강조`);
  ok((await page.locator(".card[data-req='7']").textContent()).includes("종이 「이가원」"), `[${theme}] 보류 — 입력 · 종이 이름`);
  ok((await page.locator("[data-stu='7']").inputValue()) === "6", `[${theme}] 보류 — 종이에 적힌 이름의 학생을 먼저 골라 둠`);
  const a = page.locator(".card[data-req='9'] a", { hasText: "확인할 1문항 매기기" });
  ok((await a.getAttribute("href")) === "#/tt/grade/X3K56Q/5", `[${theme}] 「확인할 1문항 매기기」 → 그 학생 채점 화면`);
  ok((await page.locator(".card[data-req='9']").textContent()).includes("단위가 빠졌어요"), `[${theme}] 확인할 까닭 · 읽은 답`);
  ok((await page.locator(".card[data-req='8']").textContent()).includes("못 적음"), `[${theme}] 못 적은 요청 표시`);
  await page.waitForFunction(() => /채점 요청 2/.test(document.querySelector("#tt-reqTab")?.textContent || ""), null, { timeout: 5000 }).then(() => ok(true, `[${theme}] 탭 뱃지 「채점 요청 2」`), () => ok(false, `[${theme}] 탭 뱃지`));
  await page.screenshot({ path: path.join(SHOTS, `gr-3-tt-requests-${theme}.png`), fullPage: true });
  // 채점 요청함 — 로그인 없이 온 것은 따로 · 압축 파일로 받기 · 결과 넣기
  ok((await page.locator("[data-greq='4']").count()) === 1 && (await page.locator(".card[data-req='4']").count()) === 0, `[${theme}] 로그인 없이 온 요청은 채점 요청함에 따로`);
  ok((await page.locator("[data-greq='4']").textContent()).includes("확인 안 된 이름"), `[${theme}] 손님 이름은 「확인 안 된 이름」`);
  const [dl] = await Promise.all([page.waitForEvent("download", { timeout: 20000 }), page.locator("#gZip").click()]);
  const zp = path.join(SHOTS, `gr-guest-${theme}.zip`); await dl.saveAs(zp);
  const ls = execFileSync("python3", ["-c", `import zipfile,sys;print("\\n".join(zipfile.ZipFile(sys.argv[1]).namelist()))`, zp]).toString();
  ok(/README\.md/.test(ls) && /요청\.json/.test(ls) && /결과 양식\.json/.test(ls) && /요청 4 손님이름\/사진 01\.jpg/.test(ls) && /사진 02\.jpg/.test(ls), `[${theme}] 압축 파일 — 안내 · 요청 · 결과 양식 · 사진 (${dl.suggestedFilename()})`);
  await page.locator("#gPaste").click();
  await page.locator("#gPasteText").fill('```json\n[{"id": 4, "results": [{"seq": 1, "label": "1", "read": "3", "result": "O", "score": 4, "why": ""}, {"seq": 2, "label": "2", "read": "", "result": "U", "why": ""}]}]\n```');
  await page.locator("#gPasteGo").click();
  await page.waitForTimeout(600);
  const gw = writes.find((w) => w.table === "tt_grade_requests" && /id=eq\.4/.test(w.q || ""));
  ok(gw && /"status":"done"/.test(gw.body || "") && /"n_ok":1/.test(gw.body || ""), `[${theme}] 결과 넣기 → 그 요청이 「채점함」으로(손님 화면에 뜸)`);
  await page.locator("[data-assign='7']").click();
  await page.waitForTimeout(500);
  const asg = writes.find((w) => w.fn === "tt_req_assign");
  ok(asg && JSON.parse(asg.body).p_request === 7 && JSON.parse(asg.body).p_student === 6, `[${theme}] 이 학생으로 넣기 → tt_req_assign(7, 6)`);
  await page.locator("#reqAllSeen").click();
  await page.waitForTimeout(400);
  ok(writes.some((w) => w.table === "tt_grade_requests" && /seen_at=is\.null/.test(w.q)), `[${theme}] 모두 확인함 → 안 본 것만 확인`);
  ok(errs.length === 0, `[${theme}] 강사도구 오류 없음 ${errs.join(" | ")}`);
  await ctx.close();
}

// 보관함(등록 전) 프린트로 온 요청 — 강사도구를 열면 저절로 등록(문항이 나뉘어 있으면 꺼내기만) · 이름이 맞았던 요청은 그 학생에게 넣음
async function teacherAutoLib(browser, port, theme) {
  const user = mkUser("00000000-0000-4000-8000-0000000000b1", { role: "teacher" });
  const SESSION = sessOf(user);
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const page = await ctx.newPage();
  const errs = [], writes = [];
  page.on("pageerror", (e) => errs.push(String(e)));
  const PR = [{ id: 11, owner: user.id, code: "MNF234", title: "서술형 연습 50", sub: "", shelf: "library", options: {}, files: {}, n_items: 50, created_at: "2026-12-01T00:00:00Z" }];
  const REQS = [
    { id: 6, student_id: 5, print_id: 11, code: "MNF234", status: "hold", plan: { kind: "solve", round: 1, src: "manifest", name_ok: true }, results: RESULTS, grading_id: null, round: null, n_items: 4, n_ok: 1, n_check: 1, error: "", seen_at: null, created_at: "2026-12-09T08:00:00Z", done_at: "2026-12-09T08:01:00Z", pages: [], name_typed: "김지민", name_written: "김지민", name_why: "선생님이 아직 등록하지 않은 프린트예요 — 선생님이 확인한 뒤 마무리돼요", title_typed: "" },
    // 로그인 없이 온 방학 숙제(plan.hw) — 서술형 대비 손님과 달리 이름을 맞댄 것이라 여느 요청처럼 넣는다(2026-12-23)
    { id: 4, student_id: 5, print_id: 11, code: "MNF234", status: "hold", plan: { kind: "solve", round: 1, src: "manifest", name_ok: true, guest: "f".repeat(32), hw: true }, results: RESULTS, grading_id: null, round: null, n_items: 4, n_ok: 1, n_check: 1, error: "", seen_at: null, created_at: "2026-12-22T08:00:00Z", done_at: "2026-12-22T08:01:00Z", pages: [], name_typed: "김지민", name_written: "김지민", name_why: "선생님이 아직 등록하지 않은 프린트예요 — 선생님이 확인한 뒤 마무리돼요", title_typed: "" },
    { id: 3, student_id: null, print_id: 11, code: "MNF234", status: "hold", plan: { kind: "solve", round: 1, guest: "e".repeat(32) }, results: [], grading_id: null, round: null, n_items: 4, n_ok: 0, n_check: 0, error: "", seen_at: null, created_at: "2026-12-12T08:00:00Z", done_at: "2026-12-12T08:01:00Z", pages: [], name_typed: "김지민", name_written: "", name_why: "로그인 없이 보낸 요청 — 채점 요청함에서 선생님이 채점", title_typed: "" },
    { id: 5, student_id: null, print_id: 11, code: "MNF234", status: "hold", plan: { kind: "solve", round: 1, src: "manifest" }, results: RESULTS, grading_id: null, round: null, n_items: 4, n_ok: 1, n_check: 1, error: "", seen_at: null, created_at: "2026-12-09T07:00:00Z", done_at: "2026-12-09T07:01:00Z", pages: [], name_typed: "박없음", name_written: "박없음", name_why: "선생님 명단에 「박없음」 학생이 없어요", title_typed: "" },
  ];
  await ctx.route("https://placeholder.supabase.co/**", (route) => {
    const req = route.request(); const u = new URL(req.url()); const accept = req.headers()["accept"] || "";
    const json = (o, h = {}) => route.fulfill({ status: 200, contentType: "application/json", headers: { "access-control-expose-headers": "content-range", ...h }, body: JSON.stringify(o) });
    if (u.pathname.startsWith("/auth/v1/user")) return json(user);
    if (u.pathname.startsWith("/auth/v1/token")) return json(SESSION);
    if (u.pathname.startsWith("/auth/v1/")) return json({});
    if (u.pathname.startsWith("/storage/v1/")) return json([]);
    if (u.pathname.startsWith("/rest/v1/rpc/")) {
      const fn = u.pathname.split("/").pop();
      writes.push({ fn, body: req.postData() });
      if (fn === "tt_req_assign") return json({ grading: 78, round: 1, marked: 3, left: 1, status: "open" });
      return json(null);
    }
    if (u.pathname.startsWith("/rest/v1/")) {
      const table = u.pathname.replace("/rest/v1/", "").split("/")[0], obj = accept.includes("pgrst.object");
      const prof = { id: user.id, role: "teacher", member_code: "TCHR22", trial_expires_at: null, merged_into: null, phone_verified: true, is_minor: false, birth_date: "1985-03-01", settings: {} };
      if (req.method() === "PATCH") {
        writes.push({ table, q: u.search, body: req.postData() });
        if (table === "tt_prints") { const b = JSON.parse(req.postData() || "{}"); PR.forEach((p) => Object.assign(p, b)); }
        return json(obj ? {} : []);
      }
      if (req.method() === "HEAD") return route.fulfill({ status: 200, headers: { "content-range": "*/2", "access-control-expose-headers": "content-range" }, body: "" });
      if (table === "profiles") return json(obj ? prof : [prof]);
      if (table === "memberships") return json([{ role: "instructor", academy_code: "SMK", rank: null, status: "active" }]);
      if (table === "tt_grade_requests") return json(REQS);
      if (table === "tt_students") { const st = [{ id: 5, owner: user.id, name: "김지민", grade: "중2", memo: "", active: true }]; return json(obj ? st[0] : st); }
      if (table === "tt_prints") return json(obj ? PR[0] : PR);
      if (table === "tt_print_items") return json([{ seq: 1, print_id: 11, answer: "3", answer_png: null, sol_png: null }]);      // 옮겨 오기 때 문항을 나눠 둔 프린트
      return json(obj ? null : [], { "content-range": "0-0/0" });
    }
    return json({});
  });
  await ctx.route("https://cdn.jsdelivr.net/**", (route) => route.fulfill({ status: 200, contentType: "text/css", body: "" }));
  await ctx.addInitScript(([k, s, th]) => { localStorage.setItem(k, JSON.stringify(s)); localStorage.setItem("ashrain-theme", th); }, ["sb-placeholder-auth-token", SESSION, theme]);
  await page.goto(`http://127.0.0.1:${port}/seirocco#/tt/requests`);
  await page.waitForFunction(() => /저절로 등록/.test(document.body.textContent), null, { timeout: 30000 }).catch(() => {});
  const asg = writes.filter((w) => w.fn === "tt_req_assign").map((w) => JSON.parse(w.body));
  ok(writes.some((w) => w.table === "tt_prints" && /"shelf":"active"/.test(w.body)), `[${theme}] 강사도구를 열면 보관함 프린트를 저절로 등록`);
  ok(asg.length === 2 && asg.map((x) => x.p_request).sort().join() === "4,6" && asg.every((x) => x.p_student === 5), `[${theme}] 이름이 맞았던 요청(로그인 없이 온 방학 숙제까지)만 그 학생에게 넣음 (${JSON.stringify(asg)})`);
  ok(/보관함 프린트 1개 저절로 등록 · 채점 요청 2건 넣음/.test(await page.locator("body").textContent()), `[${theme}] 알림`);
  ok(errs.length === 0, `[${theme}] 오류 없음 ${errs.join(" | ")}`);
  await ctx.close();
}

// 알림(#/tt/alerts) — 방학 숙제 채점이 들어올 때마다: n차 결과 · 이름 확인 · 오답 풀이 끝 · 탭 뱃지 · 새 알림 안내 · 확인 · 오늘 화면 카드 (2026-12-23)
async function teacherAlerts(browser, port, theme) {
  const user = mkUser("00000000-0000-4000-8000-0000000000b1", { role: "teacher" });
  const SESSION = sessOf(user);
  const ctx = await browser.newContext({ viewport: { width: theme === "dark" ? 430 : 1180, height: 900 } });
  const page = await ctx.newPage();
  const errs = [];
  page.on("pageerror", (e) => errs.push(String(e)));
  const ev = (id, detail, sid = 5) => ({ id, at: `2026-12-28T0${id % 10}:00:00Z`, kind: "hw_notice", student_id: sid, print_id: 10, detail: { code: "X3K56Q", title: "근호 숙제 200제", request: id, n: 200, name: "홍길동", ...detail } });
  const EV = [ev(1, { round: 1, O: 180, X: 15, U: 5, check: 0, left: 20, stage: "retry", seen: "2026-12-28T03:00:00Z" }), ev(2, { round: 2, O: 0, X: 0, U: 0, check: 0, hold: "종이에 적힌 이름이 「이몽룡」로 읽혀요 — 입력한 이름과 달라요" }), ev(3, { round: 3, O: 4, X: 0, U: 0, check: 0, left: 0, stage: "done", done: true })];
  await ctx.route("https://placeholder.supabase.co/**", (route) => {
    const req = route.request(); const u = new URL(req.url()); const accept = req.headers()["accept"] || "", qs = decodeURIComponent(u.search);
    const json = (o, h = {}) => route.fulfill({ status: 200, contentType: "application/json", headers: { "access-control-expose-headers": "content-range", ...h }, body: JSON.stringify(o) });
    if (u.pathname.startsWith("/auth/v1/user")) return json(user);
    if (u.pathname.startsWith("/auth/v1/token")) return json(SESSION);
    if (u.pathname.startsWith("/auth/v1/") || u.pathname.startsWith("/storage/v1/")) return json([]);
    if (u.pathname.startsWith("/rest/v1/rpc/")) return json(null);
    const table = u.pathname.replace("/rest/v1/", "").split("/")[0], obj = accept.includes("pgrst.object");
    if (table === "tt_events" && /kind=eq\.hw_notice|id=eq/.test(qs)) {
      let rows = EV.slice().sort((a, b) => b.id - a.id);
      if (/detail->>seen=is\.null/.test(qs)) rows = rows.filter((r) => !r.detail.seen);
      const gt = /id=gt\.(\d+)/.exec(qs), eq = /[?&]id=eq\.(\d+)/.exec(qs);
      if (gt) rows = rows.filter((r) => r.id > Number(gt[1]));
      if (eq) rows = rows.filter((r) => r.id === Number(eq[1]));
      if (req.method() === "PATCH") { rows.forEach((r) => Object.assign(r, JSON.parse(req.postData()))); return json([]); }
      if (req.method() === "HEAD") return route.fulfill({ status: 200, headers: { "content-range": `*/${rows.length}`, "access-control-expose-headers": "content-range" }, body: "" });
      return json(rows);
    }
    if (req.method() === "HEAD") return route.fulfill({ status: 200, headers: { "content-range": "*/0", "access-control-expose-headers": "content-range" }, body: "" });
    const prof = { id: user.id, role: "teacher", member_code: "TCHR22", trial_expires_at: null, merged_into: null, phone_verified: true, is_minor: false, birth_date: "1985-03-01", settings: {} };
    if (table === "profiles") return json(obj ? prof : [prof]);
    if (table === "memberships") return json([{ role: "instructor", academy_code: "SMK", rank: null, status: "active" }]);
    if (table === "tt_students") { const st = [{ id: 5, owner: user.id, name: "홍길동", grade: "중2", memo: "", active: true }]; return json(obj ? st[0] : st); }
    if (table === "tt_prints") return json([{ id: 10, code: "X3K56Q", title: "근호 숙제 200제" }]);
    return json(obj ? null : [], { "content-range": "0-0/0" });
  });
  await ctx.route("https://cdn.jsdelivr.net/**", (route) => route.fulfill({ status: 200, contentType: "text/css", body: "" }));
  await ctx.addInitScript(([k, s, th]) => { localStorage.setItem(k, JSON.stringify(s)); localStorage.setItem("ashrain-theme", th); }, ["sb-placeholder-auth-token", SESSION, theme]);
  await page.goto(`http://127.0.0.1:${port}/seirocco#/tt/alerts`);
  await page.locator("[data-alert]").first().waitFor({ timeout: 30000 });
  const t = await page.locator("#tt-view").innerText();
  ok((await page.locator("[data-alert]").count()) === 3 && /1차 채점/.test(t) && /맞음 180 · 틀림 15 · 안 풂 5/.test(t), `[${theme}] 알림 — n차 채점 결과`);
  ok(/이름 확인 필요/.test(t) && /채점 요청에서 확인하기/.test(t) && /오답 풀이 끝/.test(t) && /3차까지 해서 모두 맞음/.test(t), `[${theme}] 이름 확인 · 오답 풀이 끝`);
  await page.waitForFunction(() => document.querySelector("#tt-alertTab")?.textContent === "알림 2", null, { timeout: 5000 }).then(() => ok(true, `[${theme}] 탭 뱃지 「알림 2」`), () => ok(false, `[${theme}] 탭 뱃지`));
  await page.screenshot({ path: path.join(SHOTS, `gr-5-alerts-${theme}.png`), fullPage: true });
  EV.push(ev(4, { round: 1, O: 29, X: 1, U: 0, check: 0, left: 1, stage: "retry", screen: true, title: "혼합 계산 30제" }));
  await page.evaluate(() => { location.hash = "#/tt/today"; });
  await page.waitForFunction(() => /1차 채점 — 홍길동 · 혼합 계산 30제/.test(document.querySelector("#tt-toast")?.textContent || ""), null, { timeout: 8000 }).then(() => ok(true, `[${theme}] 새 알림이 오면 화면 아래에 뜸`), () => ok(false, `[${theme}] 새 알림 안내`));
  await page.locator("#tAlerts [data-alert]").first().waitFor({ timeout: 8000 });
  ok((await page.locator("#tAlerts [data-alert]").count()) === 3, `[${theme}] 「오늘」 첫 화면에 안 본 알림`);
  await page.locator("#tAlerts [data-aseen='4']").click();
  await page.waitForFunction(() => document.querySelectorAll("#tAlerts [data-alert]").length === 2, null, { timeout: 5000 }).then(() => ok(true, `[${theme}] 확인 → 안 본 것에서 빠짐`), () => ok(false, `[${theme}] 확인`));
  await page.evaluate(() => { location.hash = "#/tt/alerts"; });
  await page.locator("#alAll").click();
  await page.waitForFunction(() => document.querySelector("#tt-alertTab")?.textContent === "알림" && document.querySelectorAll("[data-alert]").length === 4, null, { timeout: 5000 }).then(() => ok(true, `[${theme}] 모두 확인함 → 뱃지는 없어지고 알림은 그대로 쌓여 있음`), () => ok(false, `[${theme}] 모두 확인함`));
  // AI 가 사진의 답을 읽지 못한 까닭(크레딧 · 결제)도 알림에 — 학생 화면에는 「선생님께 알려 주세요」만 보이므로(2026-12-24)
  EV.push(ev(5, { ai: "credit", why: "AI(Anthropic API) 크레딧 · 결제 문제로 사진의 답을 읽지 못했어요. platform.claude.com 의 결제(Billing)에서 충전하면 코드 수정 없이 바로 다시 돼요.", msg: "Your credit balance is too low to access the Anthropic API." }));
  await page.evaluate(() => { location.hash = "#/tt/today"; });
  await page.locator("#tAlerts [data-alert='5']").waitFor({ timeout: 8000 });
  await page.evaluate(() => { location.hash = "#/tt/alerts"; });
  await page.locator("#alL [data-alert='5']").waitFor({ timeout: 8000 });
  const at = await page.locator("#alL [data-alert='5']").innerText();
  ok(/AI 채점 읽기 멈춤/.test(at) && /크레딧/.test(at) && /받은 오류: Your credit balance/.test(at) && !/맞음 0/.test(at)
    && (await page.locator("#alL [data-alert='5'] a[href='https://platform.claude.com/spending/billing']").count()) === 1, `[${theme}] AI 읽기가 멈춘 까닭이 알림에 — 「결제 화면 열기」`);
  await page.screenshot({ path: path.join(SHOTS, `gr-5b-alerts-ai-${theme}.png`), fullPage: true });
  ok(errs.length === 0, `[${theme}] 알림 화면 오류 없음 ${errs.join(" | ")}`);
  await ctx.close();
}

// 로그인 없이 서술형 대비(12월 16일까지) — 로그인 화면 단추 → 목록(서술형 판만) → 다른 판 시험은 로그인 안내 → 채점 요청은 손님 표로(로그인 표 없이)
async function guestEssay(browser, port, theme) {
  const ctx = await browser.newContext({ viewport: { width: 430, height: 900 }, hasTouch: true });
  const page = await ctx.newPage();
  const errs = [], sent = [];
  page.on("pageerror", (e) => errs.push(String(e)));
  const INDEX = { v: 1, schools: [{ id: "munjeong", name: "문정중학교", short: "문정중" }], exams: [
    { id: "munjeong-2026-2f-w01", school: "munjeong", ed: "서술형", grade: "중2", year: 2026, term: "2학기 기말", no: 1, title: "서술형 연습 50", sub: "풀이 과정까지", code: "GN6-RFH", n: { mc: 0, sa: 50 } },
    { id: "munjeong-2026-2f-f01", school: "munjeong", ed: "융합", grade: "중2", year: 2026, term: "2학기 기말", no: 1, title: "실전 모의고사 1회", code: "D94-HS6", n: { mc: 15, sa: 5 } }] };
  await ctx.route("https://ueohwmjtfmvqunjgfrhx.supabase.co/storage/v1/object/public/mock-exams/**", (route) => {
    const u = new URL(route.request().url());
    if (u.pathname.endsWith("/index.json")) return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(INDEX) });
    if (u.pathname.endsWith("munjeong-2026-2f-f01/exam.json")) return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ ...INDEX.exams[1], docs: [], items: [] }) });
    return route.fulfill({ status: 404, body: "" });
  });
  await ctx.route("https://placeholder.supabase.co/**", (route) => route.fulfill({ status: 200, contentType: "application/json", body: "{}" }));
  await ctx.route("**/api/photo", async (route) => {
    const rq = route.request(), b = JSON.parse(rq.postData() || "{}");
    sent.push({ op: b.op, guest: b.guest, auth: rq.headers()["authorization"] || "" });
    const json = (o) => route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(o) });
    if (b.op === "mine") return json({ ready: true, requests: [] });
    if (b.op === "start") return json({ id: 3, code: "GN6RFH", title: "서술형 연습 50", name: b.name, name_found: false, plan: { kind: "solve", round: 1, pages: [1], n: 50, labels: [], known: true, max: 30 } });
    if (b.op === "page") return json({ shot: b.shot, queued: true, shots: 1 });
    if (b.op === "finish") return json({ id: 3, code: "GN6RFH", status: "queued", results: [], queued: true });
    return json({});
  });
  await ctx.route("https://cdn.jsdelivr.net/**", (route) => route.fulfill({ status: 200, contentType: "text/css", body: "" }));
  await ctx.addInitScript((th) => localStorage.setItem("ashrain-theme", th), theme);
  await page.clock.setFixedTime(new Date("2026-12-15T12:00:00+09:00"));      // 12월 16일에 닫힌 기능 — 열려 있던 때로 시계를 맞춰 본다
  await page.goto(`http://127.0.0.1:${port}/`);
  await page.locator(".ge-gate").waitFor({ timeout: 20000 });
  ok((await page.locator(".ge-gate").textContent()).includes("로그인 없이"), `[${theme}] 첫 화면(역할 고르기)에 「서술형 대비 — 로그인 없이」`);
  await page.goto(`http://127.0.0.1:${port}/walking#/`);
  await page.locator(".ar-guest").waitFor({ timeout: 20000 }).catch(async (e) => { await page.screenshot({ path: path.join(SHOTS, `gr-4-guest-fail-${theme}.png`) }); console.log("errs", errs, await page.locator("body").innerHTML().then((h) => h.slice(0, 600))); throw e; });
  ok((await page.locator(".ar-guest").textContent()).includes("12월 16일"), `[${theme}] 로그인 화면에 「서술형 대비 — 로그인 없이」`);
  await page.locator(".ar-guest").click();
  await page.locator(".ge-ex").first().waitFor();
  ok((await page.locator(".ge-ex").count()) === 1 && (await page.locator(".ge-ex").textContent()).includes("서술형 연습 50"), `[${theme}] 목록엔 서술형 판만`);
  await page.screenshot({ path: path.join(SHOTS, `gr-4-guest-${theme}.png`) });
  await page.goto(`http://127.0.0.1:${port}/#/mock/munjeong-2026-2f-f01`);      // 관문(/) 주소로 받아도 학생앱으로
  await page.locator(".sv-empty").waitFor();
  ok((await page.locator(".sv-empty").textContent()).includes("로그인해야"), `[${theme}] 다른 판 시험은 로그인 안내`);
  await page.goto(`http://127.0.0.1:${port}/walking#/solve/photo/ask/GN6RFH`);
  const nameIn = page.locator(".ag-f input").nth(0);
  await nameIn.waitFor();
  await nameIn.fill("김지민");
  await page.locator(".ag-f button[type=submit]").click();
  await page.locator(".ag-add .main").waitFor();
  const st = sent.find((x) => x.op === "start");
  ok(st && /^[a-f0-9]{32}$/.test(st.guest) && !st.auth, `[${theme}] 채점 요청 — 로그인 표 없이 손님 표로`);
  ok(!/강사도구|보관함/.test(await page.locator("body").textContent()), `[${theme}] 손님 화면에도 강사도구 말 없음`);
  await page.locator(".ag-add input[multiple]").setInputFiles([PHOTO]);
  await page.locator(".ag-pg.ok").first().waitFor({ timeout: 30000 });
  ok((await page.locator(".ag-pg").first().textContent()).includes("올렸어요") && !(await page.locator(".ag-cov").count()), `[${theme}] 손님 — 사진만 올림(읽기 · 채점은 선생님이)`);
  await page.screenshot({ path: path.join(SHOTS, `gr-5-guest-ask-${theme}.png`) });
  await page.locator("button", { hasText: "채점받기" }).click();
  await page.locator("text=선생님께 보냈어요").waitFor();
  ok((await page.locator(".sv-card").first().textContent()).includes("최근에 보낸 것"), `[${theme}] 손님 — 「보냈어요 · 채점되면 최근에 보낸 것에서」`);
  ok(errs.length === 0, `[${theme}] 손님 화면 오류 없음 ${errs.join(" | ")}`);
  await ctx.close();
}

const { srv, port } = await serve();
const browser = await chromium.launch({ headless: true });
try {
  for (const th of ["light", "dark"]) { await student(browser, port, th); await teacher(browser, port, th); await teacherAutoLib(browser, port, th); await teacherAlerts(browser, port, th); await guestEssay(browser, port, th); }
} catch (e) {
  fail++; console.log("FAIL -", e.stack || e);
} finally {
  await browser.close(); srv.close();
}
console.log(`\n${pass} ok · ${fail} fail`);
process.exit(fail ? 1 : 0);
