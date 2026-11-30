// 컨셉 문제 초등부(elem — 수업 프린트, 시청각 해설 꼴) 스모크 — 폴더 · 묶음 → 세트(OMR · 종이처럼 풀기 없음) → 한 문제씩(보기 · 수 · 틀림 → 해설)
//   → 3단 해설(방침 · 움직이는 전개 · 확인) → 이름 자리(보는 사람 이름 「세은이가」) → 해설지 바로 보기(문항에서 바로) → 바로 인쇄 → 해설 영상(해설 액자 판)
//   node tests/smoke/elem-sets.smoke.mjs [--headed]   (준비: npx vite build · playwright + Chromium)
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
let chromium;
try { ({ chromium } = require("playwright")); }
catch { ({ chromium } = require("/home/claude/.npm-global/lib/node_modules/playwright")); }

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, "../..");
const DIST = path.join(ROOT, "dist");
const HEADED = process.argv.includes("--headed");
const THEME = process.env.SMOKE_THEME === "dark" ? "dark" : "light";
const SHOTS = process.env.SMOKE_SHOTS || path.join(HERE, "shots");
const IDX = JSON.parse(fs.readFileSync(path.join(ROOT, "public/concept-sets/elem/index.json"), "utf8")).categories[0];
const S1 = JSON.parse(fs.readFileSync(path.join(ROOT, "public/concept-sets/elem/01.json"), "utf8"));
const FILES = "https://ueohwmjtfmvqunjgfrhx.supabase.co/storage/v1/object/public/concept-sets/";

// ── 정적 서버 (dist + SPA fallback) ──────────────────────────────────────────
const MIME = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".png": "image/png", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".ico": "image/x-icon", ".webmanifest": "application/manifest+json" };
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

// ── Supabase 모의 (practice.smoke 와 같은 꼴) ────────────────────────────────
const b64u = (o) => Buffer.from(JSON.stringify(o)).toString("base64url");
const USER = { id: "00000000-0000-4000-8000-000000000001", aud: "authenticated", role: "authenticated", email: "smoke@example.com", app_metadata: { provider: "email", providers: ["email"] }, user_metadata: {}, factors: [], created_at: "2026-01-01T00:00:00Z" };
const JWT = `${b64u({ alg: "HS256", typ: "JWT" })}.${b64u({ sub: USER.id, aud: "authenticated", role: "authenticated", email: USER.email, exp: 9999999999, iat: 1700000000, aal: "aal1", amr: [{ method: "password", timestamp: 1700000000 }], app_metadata: USER.app_metadata, user_metadata: {}, session_id: "s1" })}.sig`;
const SESSION = { access_token: JWT, token_type: "bearer", expires_in: 3600, expires_at: 9999999999, refresh_token: "r1", user: USER };
const PROFILE = { role: "student", name: "김세은", nickname: "세은쌤", member_code: "SMOKE", trial_expires_at: null, merged_into: null, phone_verified: true, is_minor: false, birth_date: "2011-03-01", settings: {} };
let storageMode = "ok";        // ok | missing | nocors(CORS 헤더 없음 → 앱이 ?download= 링크로)
const PDF = (doc) => {
  const p = path.join(ROOT, ".concept-files/prob/01", `${doc}.pdf`);
  return fs.existsSync(p) ? fs.readFileSync(p) : Buffer.from(`%PDF-1.4\n% fake ${doc}\n%%EOF\n`);
};

async function mockAll(ctx, page) {
  // 가로채기는 첫 화면(page)에만 — 컨텍스트에 걸면 window.open("") 인쇄 창의 하위 자원이 Playwright 에서 멈춘다
  await page.route("https://placeholder.supabase.co/**", (route) => {
    const req = route.request(); const u = new URL(req.url()); const accept = req.headers()["accept"] || "";
    const json = (obj, headers = {}) => route.fulfill({ status: 200, contentType: "application/json", headers, body: JSON.stringify(obj) });
    if (u.pathname.startsWith("/auth/v1/user")) return json(USER);
    if (u.pathname.startsWith("/auth/v1/token")) return json(SESSION);
    if (u.pathname.startsWith("/auth/v1/")) return json({});
    if (u.pathname.startsWith("/rest/v1/")) {
      const table = u.pathname.replace("/rest/v1/", "").split("/")[0];
      const wantObj = accept.includes("pgrst.object");
      if (req.method() === "HEAD") return route.fulfill({ status: 200, headers: { "content-range": "*/0", "access-control-expose-headers": "content-range" }, body: "" });
      if (table === "profiles") return json(wantObj ? { id: USER.id, ...PROFILE } : [{ id: USER.id, ...PROFILE }]);
      if (req.method() === "POST") return json(wantObj ? {} : []);
      return json(wantObj ? null : [], { "content-range": "0-0/0" });
    }
    return json({});
  });
  await page.route(FILES + "**", (route) => {
    const u = new URL(route.request().url());
    const doc = (u.pathname.match(/\/(problems|solutions|omr)\.pdf$/) || [])[1];
    const cors = { "access-control-allow-origin": "*" };
    // nocors: 앱의 fetch 가 막힌 상황(브라우저가 CORS 로 막으면 fetch 는 네트워크 오류) — route.fulfill 은 CORS 를 검사하지 않아 abort 로 흉내
    if (storageMode === "nocors" && !u.searchParams.has("download")) return route.abort("failed");
    if (storageMode === "missing" || !doc) return route.fulfill({ status: 400, contentType: "application/json", headers: cors, body: JSON.stringify({ statusCode: "404", error: "not_found" }) });
    const h = { ...cors, "content-type": "application/pdf" };
    if (u.searchParams.has("download")) h["content-disposition"] = `attachment; filename*=UTF-8''${encodeURIComponent(u.searchParams.get("download"))}`;
    return route.fulfill({ status: 200, headers: h, body: PDF(doc) });
  });
  await ctx.addInitScript(([key, sess, theme]) => {
    localStorage.setItem(key, JSON.stringify(sess));
    localStorage.setItem("ashrain-theme", theme);
  }, ["sb-placeholder-auth-token", SESSION, THEME]);
  // 인쇄 대화상자 대신 횟수만 센다 (새 창에도 적용)
  await ctx.addInitScript(() => { window.print = () => { window.__printed = (window.__printed || 0) + 1; }; });
}


let pass = 0, fail = 0;
const ok = (c, name) => { if (c) { pass++; console.log("ok   -", name); } else { fail++; console.log("FAIL -", name); } };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

(async () => {
  if (!fs.existsSync(path.join(DIST, "index.html"))) { console.error("dist/ 가 없다 — npx vite build 먼저"); process.exit(2); }
  const { srv, port } = await serve();
  const base = `http://127.0.0.1:${port}/`;
  const browser = await chromium.launch({ headless: !HEADED, env: { ...process.env, LANG: "C.UTF-8", LC_ALL: "C.UTF-8" } });
  const ctx = await browser.newContext({ viewport: { width: 420, height: 860 }, deviceScaleFactor: 2 });
  const page = await ctx.newPage();
  // 답 칸은 문항이 뜬 30 ms 뒤 첫 칸에 저절로 포커스(common.AnswerInput) — 그 전에 둘째 칸을 채우면 글자가 첫 칸으로 갈 수 있어 기다린다
  const settled = () => page.waitForFunction(() => document.activeElement?.classList?.contains("cs-ii"), null, { timeout: 3000 }).catch(() => sleep(200));
  await mockAll(ctx, page);
  await page.route(/https:\/\/(fonts\.googleapis\.com|fonts\.gstatic\.com|cdn\.jsdelivr\.net|cdnjs\.cloudflare\.com)\//, (r) => r.abort());
  const errors = [];
  page.on("pageerror", (e) => errors.push("pageerror: " + e.message));
  page.on("console", (m) => { if (m.type() === "error" && !/net::ERR_FAILED|Failed to load resource/.test(m.text())) errors.push("console: " + m.text()); });
  fs.mkdirSync(SHOTS, { recursive: true });
  const shot = async (name, p = page, full = true) => { try { await p.screenshot({ path: path.join(SHOTS, name + (THEME === "dark" ? "-dark" : "") + ".png"), fullPage: full }); } catch { /* */ } };
  const text = async () => (await page.locator("body").innerText()).replace(/\s+/g, " ");
  const nItems = IDX.sets.reduce((a, s) => a + s.n, 0);

  try {
    // A. 폴더 · 묶음
    await page.goto(base + "#/study/sets");
    await page.locator(".st-folder", { hasText: "초등부" }).waitFor({ timeout: 20000 });
    await page.locator(".st-folder", { hasText: "종 ·" }).nth(2).waitFor({ timeout: 10000 }).catch(() => {});
    const f = (await page.locator(".st-folder", { hasText: "초등부" }).innerText()).replace(/\s+/g, " ");
    ok(new RegExp(`${IDX.sets.length}종 · ${nItems.toLocaleString("ko-KR")}문항`).test(f), `A1 초등부 폴더 · ${IDX.sets.length}종 · ${nItems}문항 (${f})`);
    await page.locator(".st-folder", { hasText: "초등부" }).click();
    await page.locator(".st-ic").first().waitFor({ timeout: 10000 });
    ok(await page.locator(".st-ic").count() === IDX.sets.length, `A2 세트 아이콘 ${IDX.sets.length}개`);
    const groups = await page.locator(".st-sec").allInnerTexts();
    ok(groups.length === IDX.groups.length && groups.some((g) => /학력평가/.test(g)), `A3 묶음 ${groups.join(" | ")}`);
    await shot("el-icons");

    // B. 세트 화면 — OMR · 종이처럼 풀기 없음, 자료는 문제지 · 해설지
    await page.locator(".st-ic").first().click();
    await page.locator(".cs-hero").waitFor({ timeout: 10000 });
    let t = await text();
    ok(new RegExp(S1.title).test(t) && (await page.locator(".cs-row").count()) === S1.items.length, `B1 세트 머리 · 문항 ${S1.items.length}`);
    ok((await page.locator(".cs-omrcard").count()) === 0 && !/OMR/.test(t) && !/문제지 그대로/.test(t), "B2 OMR · 종이처럼 풀기 없음");
    ok((await page.locator(".cs-dchip").count()) === 2, "B3 자료 칩 둘(문제지 · 해설지)");
    await shot("el-set");

    // C. 한 문제씩 — 보기(틀림 → 해설) · 3단 해설 · 움직이는 전개 · 이름 자리
    const optIt = S1.items.find((it) => it.a.k === "opt" && it.av.fig && /＿＿/.test(JSON.stringify(it)));
    await page.goto(base + `#/sets/elem/01/q/${optIt.no}`);
    await page.locator(".cs-oin .cs-opt").first().waitFor({ timeout: 10000 });
    t = await text();
    ok(!/＿＿/.test(t) && /세은/.test(t), `C1 이름 자리 → 보는 사람 이름(세은) — ${optIt.lab}번`);
    ok((await page.locator(".cs-q svg.cs-dsl").count()) === 1, "C2 문제 그림(그림 DSL)");
    await shot("el-q");
    const wrong = optIt.a.o.find((o) => o.m !== optIt.a.v).m;
    await page.locator(".cs-opt", { hasText: wrong }).first().click();
    await page.locator(".cs-sub").click();
    await page.locator(".iv-banner.bad").waitFor({ timeout: 5000 });
    ok(/아쉬워요/.test(await text()), "C3 틀린 보기 → 아쉬워요");
    await page.locator(".iv-row .sv-btn", { hasText: "해설 보기" }).click();
    await page.locator(".cs-elsol").waitFor({ timeout: 5000 });
    ok((await page.locator(".cs-elsol .cs-tg").count()) === 3, "C4 3단 해설(방침 · 전개 · 확인)");
    await page.locator(".cs-dslplay").scrollIntoViewIfNeeded();
    await sleep(2600);
    const on1 = await page.locator(".cs-dslplay .fig-line.on").count();
    await sleep(2600);
    const on2 = await page.locator(".cs-dslplay .fig-line.on").count();
    ok(on1 >= 1 && on2 >= on1, `C5 전개가 한 줄씩 나온다 (${on1} → ${on2} / ${optIt.av.lines.length})`);
    await shot("el-solution");
    await page.locator(".cs-retry").click();
    await page.locator(".cs-opt", { hasText: optIt.a.v }).first().click();
    await page.locator(".cs-sub").click();
    await page.locator(".iv-banner.ok").waitFor({ timeout: 5000 });
    ok(/정답!/.test(await text()), "C6 맞는 보기 → 정답");

    // D. 수 답(단답)
    const intIt = S1.items.find((it) => it.a.k === "int");
    await page.goto(base + `#/sets/elem/01/q/${intIt.no}`);
    await page.locator(".cs-ii").waitFor({ timeout: 10000 });
    await settled();
    await page.locator(".cs-ii").fill(String(intIt.a.v));
    await page.locator(".cs-sub").click();
    await page.locator(".iv-banner.ok").waitFor({ timeout: 5000 });
    ok(true, `D1 단답 ${intIt.lab}번 ${intIt.a.v} → 정답`);

    // D2. 칸 여럿(multi) — 긴 문장 1번: ‘보다’ 앞 · 더 많은 쪽 · 식 · 답
    const S6 = JSON.parse(fs.readFileSync(path.join(ROOT, "public/concept-sets/elem/06.json"), "utf8"));
    const mu = S6.items.find((it) => it.a.k === "multi");
    await page.goto(base + `#/sets/elem/06/q/${mu.no}`);
    await page.locator(".cs-min .cs-ii").first().waitFor({ timeout: 10000 });
    await settled();
    const ins = page.locator(".cs-min .cs-ii");
    for (let i = 0; i < mu.a.parts.length; i++) {
      const p = mu.a.parts[i];
      await ins.nth(i).fill(String(p.k === "int" ? p.v : Array.isArray(p.v) ? p.v[0] : p.v));
    }
    await page.locator(".cs-sub").click();
    await page.locator(".iv-banner.ok").waitFor({ timeout: 5000 });
    ok(true, `D2 칸 여럿 ${mu.lab}번 (${mu.a.parts.map((p) => p.l).join(" · ")}) → 정답`);
    await shot("el-multi");
    // D3. 스스로 확인(open) — 미션
    await page.goto(base + "#/sets/elem/13/q/1");
    await page.locator(".cs-openin").waitFor({ timeout: 10000 });
    await page.locator(".cs-sub").click();
    await page.locator(".cs-selfbox").waitFor({ timeout: 5000 });
    ok((await page.locator(".cs-elsol").count()) === 1, "D3 스스로 확인 — 해설이 열리고 맞았어요 · 틀렸어요");
    await page.locator(".cs-selfbox .sv-btn", { hasText: "맞았어요" }).click();
    await sleep(300);
    ok(/맞았어요/.test(await text()), "D4 스스로 매김 저장");
    // D5. 보기(글) — 낱말 읽기
    await page.goto(base + "#/sets/elem/17/q/3");
    await page.locator(".cs-opt").first().waitFor({ timeout: 10000 });
    await page.locator(".cs-opt", { hasText: "cm²" }).click();
    await page.locator(".cs-sub").click();
    await page.locator(".iv-banner.ok").waitFor({ timeout: 5000 });
    ok(true, "D5 낱말 보기 cm² → 정답");

    // E. 진도
    await page.goto(base + "#/sets/elem/01");
    await page.locator(".cs-hero").waitFor();
    ok(/푼 문항 2\/30/.test(await text()), "E1 진도 2/30");

    // S. 해설지 바로 보기 — 문항에서 바로 만든 해설지
    await page.locator(".cs-go2 .sv-btn", { hasText: "해설지 보기" }).click();
    await page.locator(".cs-paperhost .keyt td.n").first().waitFor({ timeout: 20000 });
    const nk = await page.locator(".cs-paperhost .keyt td.n").count();
    ok(nk === S1.items.length, `S1 빠른 정답 ${nk}칸`);
    const shadowTxt = await page.evaluate(() => document.querySelector(".cs-paperhost").shadowRoot.textContent);
    ok(!/＿＿/.test(shadowTxt) && /세은/.test(shadowTxt) && (shadowTxt.match(/<svg|방침/g) || []).length > 0, "S2 해설지에도 이름 · 방침");
    await shot("el-sol-view");

    // P. 바로 인쇄 — 문제지 · 해설지
    await page.goto(base + "#/sets/elem/01");
    await page.locator(".cs-dchip").first().waitFor();
    if (!(await page.locator(".cs-dchip.on", { hasText: "해설지" }).count())) await page.locator(".cs-dchip", { hasText: "해설지" }).click();
    const [pop] = await Promise.all([ctx.waitForEvent("page"), page.locator(".cs-dbtns .sv-btn", { hasText: "바로 인쇄" }).click()]);
    await pop.waitForFunction(() => document.querySelector(".av-p") && document.querySelector(".av-s"), null, { timeout: 30000 });
    const pt = await pop.evaluate(() => ({ q: document.querySelectorAll(".av-p .q").length, s: document.querySelectorAll(".av-s .sol").length, svg: document.querySelectorAll("svg").length, slot: /＿＿/.test(document.body.textContent) }));
    ok(pt.q === S1.items.length && pt.s === S1.items.length && pt.svg > 5 && !pt.slot, `P1 인쇄 창: 문제 ${pt.q} · 해설 ${pt.s} · 그림 ${pt.svg} · 이름 자리 없음`);
    await pop.setViewportSize({ width: 840, height: 1100 });
    await shot("el-print", pop, false);
    await pop.close();

    // V. 해설 영상 — 해설 액자 판(L10Art)
    await page.goto(base + `#/sets/elem/04/video?no=3`);
    await page.locator(".dsp-root svg").first().waitFor({ timeout: 20000 });
    await sleep(6000);
    const vt = (await page.locator(".dsp-root").innerText()).replace(/\s+/g, " ");
    ok(/유형별 유사 1차/.test(vt) || (await page.locator(".dsp-root svg text").count()) > 10, "V1 해설 영상이 돈다");
    await page.setViewportSize({ width: 1280, height: 720 });
    await sleep(1500);
    await shot("el-video", page, false);
    ok(errors.length === 0, `Z 오류 없음 ${errors.slice(0, 3).join(" / ")}`);
  } catch (e) {
    fail++; console.log("FAIL - 예외:", e.message);
    await shot("el-fail");
  } finally {
    await browser.close(); srv.close();
    console.log(`\n${pass} passed, ${fail} failed`);
    process.exit(fail ? 1 : 0);
  }
})();
