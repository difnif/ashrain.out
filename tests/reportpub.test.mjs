// 학부모 상세 보고서(웹 · /r#<표>) — 표 · 묶음 검사 · 서버 읽기 · 화면용 함수 · 격언 그림 다시 그리기 · 종이 3쪽의 QR (node --test tests/reportpub.test.mjs)
// 자료는 모두 지어낸 것(본보기 「강하늘」 · 합성 코드 줄) — 실제 학생이 아니다.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { newToken, normToken, pubUrl, pubDir, imgRefs, bundleList, checkBundle, dataUrlBytes, TOKEN_RE, BUNDLE_KIND, BUNDLES_KIND, PUB_BASE,
  publishBundle, closePub, pubState, pubRowsHtml, PUB_CARD_HTML } from "../src/apps/seirocco/tt/reportpub.js";
import { reportPubCore, reportPubHandler, PubError, SIGN_TTL } from "../api/_lib/reportpub.js";
import { parseHash, withImages, chaptersOf, guideItems, res2Of, ymKo, gradeKo, josa, linksStale, exShape, groupByShape, splitCols, zoomStep, zoomSize, ZOOMS,
  parasOf, dateKo, glue, opinionOf, correctionsOf, fixedMarks, briefingOf, briefingStamp } from "../src/pages/report/rvDoc.js";
import { demoReport } from "../src/pages/report/demoDoc.js";
import { gyeokeonOf, pubSceneOpts, pubMonths } from "../src/apps/seirocco/tt/reportgy.js";
import { drawScene, ringGeom } from "../src/apps/seirocco/gyeokeon/gyScene.js";
import { reportHtml } from "../src/apps/seirocco/tt/reportdoc.js";
import { qrSvg } from "../src/lib/qrmatrix.js";

const JPG = "data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2Q==";
const TOK = "7K2M9XQ4TD3VHB8N";
const bundle = (over = {}) => { const doc = demoReport(); doc.excerpts = doc.excerpts.map((e, i) => ({ ...e, img: `img:ex0${i + 1}` })); doc.mainPrints = doc.mainPrints.map((m, i) => ({ ...m, thumb: `img:mp${i + 1}` }));
  return { kind: BUNDLE_KIND, v: 1, reportId: 7, token: TOK, doc, images: { ex01: JPG, ex02: JPG, ex03: JPG, mp1: JPG, mp2: JPG }, ...over }; };

test("표 — 16자 · 헷갈리는 글자 없음 · 주소", () => {
  const seen = new Set();
  for (let i = 0; i < 200; i++) { const t = newToken(); assert.match(t, TOKEN_RE); assert.ok(!/[ILOU]/.test(t)); seen.add(t); }
  assert.equal(seen.size, 200);
  assert.equal(newToken((a) => a.fill(0)), "0000000000000000");
  assert.equal(normToken(" 7k2m-9xq4 td3v hb8n "), TOK);
  assert.equal(normToken("7K2M9XQ4TD3VHB8"), "");                    // 15자
  assert.equal(normToken("7K2M9XQ4TD3VHB8I"), "");                   // 없는 글자 I
  assert.equal(pubUrl(TOK), `${PUB_BASE}/r#${TOK}`);
  assert.equal(pubUrl(TOK, "http://localhost:5173/"), `http://localhost:5173/r#${TOK}`);
  assert.equal(pubDir(12), "reportpub/12");
});

test("묶음 — 그림 이름 찾기 · 검사", () => {
  const b = bundle();
  assert.deepEqual(imgRefs(b.doc), ["mp1", "mp2", "ex01", "ex02", "ex03"]);
  assert.deepEqual(checkBundle(b), []);
  assert.deepEqual(bundleList(b), [b]);
  assert.equal(bundleList({ kind: BUNDLES_KIND, items: [b, b] }).length, 2);
  assert.deepEqual(bundleList({ hello: 1 }), []); assert.deepEqual(bundleList(null), []);
  assert.match(checkBundle({ kind: "x" })[0], /묶음 파일이 아니에요/);
  assert.ok(checkBundle(bundle({ token: "abc" })).some((e) => /주소 표/.test(e)));
  assert.ok(checkBundle(bundle({ reportId: 0 })).some((e) => /보고서 번호/.test(e)));
  assert.ok(checkBundle(bundle({ v: 2 })).some((e) => /판/.test(e)));
  const noImg = bundle(); delete noImg.images.ex02;
  assert.ok(checkBundle(noImg).some((e) => /ex02/.test(e)));
  assert.ok(checkBundle(bundle({ images: { ...bundle().images, "BAD name": JPG } })).some((e) => /그림 이름/.test(e)));
  assert.ok(checkBundle(bundle({ images: { ...bundle().images, ex01: "data:image/png;base64,AAAA" } })).some((e) => /JPEG/.test(e)));
  const inl = bundle(); inl.doc.excerpts[0].img = JPG;                // 내용 안에 그림을 통째로 넣으면 안 됨
  assert.ok(checkBundle(inl).some((e) => /통째로/.test(e)));
  assert.equal(dataUrlBytes(JPG)[0], 0xff); assert.equal(dataUrlBytes(JPG)[1], 0xd8);
});

// 가짜 저장소 · 표 — 게시 · 닫기의 차례를 본다
function fakeIo(row) {
  const log = [], files = new Map();
  const io = { log, files, row,
    get: async (id) => { log.push(["get", id]); return io.row && io.row.id === id ? JSON.parse(JSON.stringify(io.row)) : null; },
    put: async (rel, body, type) => { log.push(["put", rel, type]); files.set(rel, body); },
    setOptions: async (id, options) => { log.push(["set", id]); io.row = { ...io.row, options }; },
    removeDir: async (rel) => { log.push(["rm", rel]); for (const k of [...files.keys()]) if (k.startsWith(rel + "/")) files.delete(k); } };
  return io;
}
test("게시 — 그림 먼저 · 내용 맨 뒤 · 표에 적기(다른 칸은 그대로) · 다른 주소 · 다른 학생은 올리지 않는다", async () => {
  const b = bundle(), nameOf = (sid) => ({ 3: "강하늘", 4: "다른이" })[sid] || null;
  const io = fakeIo({ id: 7, student_id: 3, options: { teacherNote: "메모", share: { token: TOK, v: 1 } } });
  assert.equal(pubState(io.row.options), "wait");
  const steps = [];
  const res = await publishBundle(b, io, { nameOf, onStep: (k, n) => steps.push(`${k}/${n}`), now: () => "2026-12-22T06:00:00Z" });
  assert.deepEqual(io.log.map((x) => x[0]), ["get", "put", "put", "put", "put", "put", "put", "get", "set"]);
  assert.deepEqual(io.log.filter((x) => x[0] === "put").map((x) => x[1]), ["reportpub/7/ex01.jpg", "reportpub/7/ex02.jpg", "reportpub/7/ex03.jpg", "reportpub/7/mp1.jpg", "reportpub/7/mp2.jpg", "reportpub/7/doc.json"]);
  assert.deepEqual(steps, ["1/6", "2/6", "3/6", "4/6", "5/6", "6/6"]);
  assert.equal(io.files.get("reportpub/7/ex01.jpg")[0], 0xff); assert.equal(JSON.parse(io.files.get("reportpub/7/doc.json")).student.name, "강하늘");
  assert.deepEqual(io.row.options, { teacherNote: "메모", share: { token: TOK, v: 1, at: "2026-12-22T06:00:00Z", n: 5 } });
  assert.equal(res.url, pubUrl(TOK)); assert.equal(pubState(io.row.options), "on");
  // 올리는 사이 다른 창에서 고친 칸을 덮지 않는다
  const io2 = fakeIo({ id: 7, student_id: 3, options: { a: 1 } });
  const put0 = io2.put; io2.put = async (...a) => { if (a[0].endsWith("doc.json")) io2.row = { ...io2.row, options: { ...io2.row.options, changed: true } }; return put0(...a); };
  await publishBundle(b, io2, { nameOf, now: () => "T" });
  assert.deepEqual(io2.row.options, { a: 1, changed: true, share: { token: TOK, v: 1, at: "T", n: 5 } });
  // 막는 경우 — 아무것도 올리지 않는다
  const refuse = async (row, bb, re, opts = { nameOf }) => { const x = fakeIo(row); await assert.rejects(() => publishBundle(bb, x, opts), re); assert.ok(!x.log.some((l) => l[0] === "put" || l[0] === "set"), "올린 것이 없어야 한다"); };
  await refuse({ id: 7, student_id: 3, options: { share: { token: "0123456789ABCDEF" } } }, b, /다른 주소가 이미/);
  await refuse({ id: 7, student_id: 4, options: {} }, b, /학생\(강하늘\)이 이 보고서의 학생\(다른이\)과 달라요/);
  await refuse({ id: 7, student_id: 99, options: {} }, b, /학생을 찾지 못했어요/);
  await refuse({ id: 8, student_id: 3, options: {} }, b, /보고서 7번이 이 계정에 없어요/);
  await refuse({ id: 7, student_id: 3, options: {} }, bundle({ token: "x" }), /주소 표가 올바르지/);
  // 닫은 주소에 같은 묶음을 다시 올리면 같은 표로 다시 열린다
  const io3 = fakeIo({ id: 7, student_id: 3, options: { share: { token: TOK, v: 1, off: true, at: null } } });
  assert.equal(pubState(io3.row.options), "off");
  await publishBundle(b, io3, { nameOf, now: () => "T2" });
  assert.deepEqual(io3.row.options.share, { token: TOK, v: 1, at: "T2", n: 5 });
});
test("닫기 — 닫힘을 먼저 적고 게시본을 지운다 · 표는 남는다", async () => {
  const io = fakeIo({ id: 7, student_id: 3, options: { keep: 1, share: { token: TOK, v: 1, at: "T", n: 2 } } });
  io.files.set("reportpub/7/doc.json", "{}"); io.files.set("reportpub/7/ex01.jpg", "x"); io.files.set("reportpub/70/doc.json", "{}");
  assert.deepEqual(await closePub(7, io), { token: TOK, v: 1, off: true, at: null });
  assert.deepEqual(io.log.map((x) => x[0]), ["get", "set", "rm"]);
  assert.deepEqual([...io.files.keys()], ["reportpub/70/doc.json"]);     // 다른 보고서(70번) 것은 그대로
  assert.deepEqual(io.row.options, { keep: 1, share: { token: TOK, v: 1, off: true, at: null } });
  const io2 = fakeIo({ id: 7, student_id: 3, options: { share: { token: TOK, at: "T" } } });
  io2.removeDir = async () => { throw new Error("지우기 실패"); };
  assert.equal((await closePub(7, io2)).off, true); assert.equal(pubState(io2.row.options), "off");   // 파일이 남아도 닫힘
  assert.equal(await closePub(7, fakeIo({ id: 7, options: {} })), null); assert.equal(await closePub(9, fakeIo({ id: 7, options: {} })), null);
  assert.equal(pubState({}), null); assert.equal(pubState(null), null);
});

test("강사도구 게시 카드 — 상태마다 줄 · 버튼 · 글자 속 꺾쇠", () => {
  const rows = [{ id: 1, name: "강하늘", title: "11~12월 <보고서>", options: { share: { token: TOK, v: 1, at: "2026-12-22T06:00:00Z", n: 5 } } },
    { id: 2, name: 'A"B', title: "t2", options: { share: { token: "0123456789ABCDEF", v: 1 } } },
    { id: 3, name: "닫은이", title: "t3", options: { share: { token: TOK, off: true, at: null } } },
    { id: 4, name: "주소없음", title: "t4", options: {} }];
  const h = pubRowsHtml(rows, { origin: "http://localhost:5173" });
  assert.equal((h.match(/class="rp-pubrow"/g) || []).length, 3);       // 주소 표가 없는 보고서는 안 보인다
  assert.match(h, /게시됨<\/span> <span class="small sub">12\/22</);
  assert.ok(h.includes(`href="http://localhost:5173/r#${TOK}"`));
  assert.equal((h.match(/data-poff=/g) || []).length, 1); assert.equal((h.match(/data-pq=/g) || []).length, 3);   // 「닫기」 · 「열기」는 열려 있는 것만
  assert.ok(h.includes("11~12월 &lt;보고서&gt;") && h.includes("A&quot;B") && !h.includes("<보고서>"));
  assert.match(h, /주소만 있음/); assert.match(h, /닫힘/); assert.ok(!h.includes("주소없음"));
  assert.match(pubRowsHtml([]), /아직 주소가 있는 보고서가 없어요/); assert.match(pubRowsHtml(null), /아직 주소가/);
  assert.match(PUB_CARD_HTML, /id="rpPubFile" accept="\.json,application\/json" multiple hidden/); assert.match(PUB_CARD_HTML, /href="\/r#demo"/);
  assert.match(PUB_CARD_HTML, /로그인 없이/); assert.match(PUB_CARD_HTML, /1월 보고서부터는 로그인한 뒤에/); assert.match(PUB_CARD_HTML, /id="rpPubList"/);
});

// 가짜 서버 클라이언트 — 보고서 표 한 줄 + 저장 공간
function fakeSvc({ rows, files = {}, fail = false }) {
  const calls = { eq: null, signed: null, dl: null };
  return { calls,
    from: (t) => ({ select: () => ({ eq: (col, val) => { calls.eq = [t, col, val]; return { limit: async () => (fail ? { data: null, error: { message: "boom" } } : { data: rows.filter((r) => r.options?.share?.token === val), error: null }) }; } }) }),
    storage: { from: (bk) => ({
      download: async (p) => { calls.dl = [bk, p]; return p in files ? { data: { text: async () => files[p] }, error: null } : { data: null, error: { message: "not found" } }; },
      createSignedUrls: async (paths, ttl) => { calls.signed = [paths, ttl]; return { data: paths.map((p) => ({ signedUrl: `https://signed.example/${p}?t=1` })), error: null }; } }) } };
}
test("서버 — 표가 맞고 게시돼 있을 때만 내용과 그림 주소를 준다", async () => {
  const b = bundle(), row = { id: 7, owner: "uid-1", options: { share: { token: TOK, at: "2026-12-22T05:00:00Z", v: 1 }, teacherNote: "비공개" } };
  const svc = fakeSvc({ rows: [row], files: { "uid-1/tt/reportpub/7/doc.json": JSON.stringify(b.doc) } });
  const out = await reportPubCore({ svc, body: { token: TOK.toLowerCase() } });
  assert.deepEqual(svc.calls.eq, ["tt_reports", "options->share->>token", TOK]);
  assert.deepEqual(svc.calls.dl, ["teacher-tool", "uid-1/tt/reportpub/7/doc.json"]);
  assert.equal(out.doc.student.name, "강하늘"); assert.equal(out.ttl, SIGN_TTL); assert.equal(out.at, "2026-12-22T05:00:00Z");
  assert.deepEqual(Object.keys(out.img).sort(), ["ex01", "ex02", "ex03", "mp1", "mp2"]);
  assert.equal(svc.calls.signed[0][0], "uid-1/tt/reportpub/7/mp1.jpg");
  assert.ok(!JSON.stringify(out).includes("비공개"), "보고서 표의 다른 칸은 나가지 않는다");
  assert.deepEqual(out.doc.opinion, b.doc.opinion); assert.deepEqual(out.doc.corrections, b.doc.corrections);      // 더한 글 · 수정 안내는 게시본에 실린 그대로 나간다
  const fails = async (svc2, body, status, re) => { await assert.rejects(() => reportPubCore({ svc: svc2, body }), (e) => e instanceof PubError && e.status === status && re.test(e.message)); };
  // 서명 주소가 경로와 함께, 차례가 뒤바뀌어 와도 이름에 맞게 끼운다 · 못 만든 그림과 폴더 밖 경로는 빠진다
  const svc3 = fakeSvc({ rows: [row], files: { "uid-1/tt/reportpub/7/doc.json": JSON.stringify(b.doc) } });
  const st3 = svc3.storage.from("teacher-tool");
  svc3.storage.from = () => ({ ...st3, createSignedUrls: async (paths) => ({ data: [...paths].reverse().map((p) => ({ path: p, signedUrl: /ex02/.test(p) ? null : `https://signed.example/${p}` })).concat([{ path: "uid-9/tt/other.jpg", signedUrl: "https://signed.example/x" }]), error: null }) });
  const out3 = await reportPubCore({ svc: svc3, body: { token: TOK } });
  assert.deepEqual(Object.keys(out3.img).sort(), ["ex01", "ex03", "mp1", "mp2"]);
  assert.equal(out3.img.mp1, "https://signed.example/uid-1/tt/reportpub/7/mp1.jpg"); assert.equal(out3.img.ex03, "https://signed.example/uid-1/tt/reportpub/7/ex03.jpg");
  await fails(svc, { token: "짧음" }, 400, /주소가 올바르지/);
  await fails(svc, {}, 400, /주소가 올바르지/);
  await fails(fakeSvc({ rows: [] }), { token: TOK }, 404, /찾지 못했어요/);
  await fails(fakeSvc({ rows: [{ ...row, options: { share: { token: TOK, off: true } } }] }), { token: TOK }, 404, /찾지 못했어요/);      // 닫은 주소
  await fails(fakeSvc({ rows: [row, { ...row, id: 8 }] }), { token: TOK }, 404, /찾지 못했어요/);                                         // 표가 겹치면 열지 않는다
  await fails(fakeSvc({ rows: [row] }), { token: TOK }, 404, /준비하고 있어요/);                                                          // 주소만 있고 아직 안 올림
  await fails(fakeSvc({ rows: [row], files: { "uid-1/tt/reportpub/7/doc.json": "{깨짐" } }), { token: TOK }, 500, /읽지 못했어요/);
  await fails(fakeSvc({ rows: [row], fail: true }), { token: TOK }, 500, /서버 오류/);
});

test("화면 — 발췌를 모양에 맞춰 늘어놓기 · 크게 보기의 확대 단계", () => {
  // 가로로 긴 띠 = 한 줄을 다 씀, 세로로 긴(네모에 가까운) 조각이 잇달아 나오면 두 단, 하나뿐이면 혼자. 크기를 모르면 한 줄
  assert.equal(exShape({ w: 1000, h: 224 }), "wide"); assert.equal(exShape({ w: 978, h: 1370 }), "tall"); assert.equal(exShape({ w: 1000, h: 1000 }), "tall");
  assert.equal(exShape({ w: 1450, h: 1000 }), "wide"); assert.equal(exShape({}), "wide"); assert.equal(exShape(null), "wide");
  const L = [{ w: 1, h: 2 }, { w: 3, h: 1 }, { w: 1, h: 1 }, { w: 1, h: 1.2 }, { w: 2, h: 3 }, {}, { w: 1, h: 3 }];
  const g = groupByShape(L);
  assert.deepEqual(g.map((x) => [x.kind, x.items.map((y) => y.i)]), [["solo", [0]], ["wide", [1]], ["cols", [2, 3, 4]], ["wide", [5]], ["solo", [6]]]);
  assert.deepEqual(g.flatMap((x) => x.items.map((y) => y.i)), [0, 1, 2, 3, 4, 5, 6], "차례는 그대로");
  assert.equal(g[2].items[1].e, L[3]); assert.deepEqual(groupByShape([]), []); assert.deepEqual(groupByShape(null), []);
  // 두 단: 차례대로 더 짧은 단에(왼쪽부터) — 같은 모양이면 왼 · 오 · 왼 · 오, 긴 것 뒤에는 짧은 단을 먼저 채움
  const sq = (i, h = 1, cap = "") => ({ i, e: { w: 1, h, cap } });
  assert.deepEqual(splitCols([sq(0), sq(1), sq(2), sq(3), sq(4)]).map((c) => c.map((x) => x.i)), [[0, 2, 4], [1, 3]]);
  assert.deepEqual(splitCols([sq(0, 3), sq(1), sq(2), sq(3), sq(4)]).map((c) => c.map((x) => x.i)), [[0, 4], [1, 2, 3]]);
  assert.deepEqual(splitCols([]).map((c) => c.length), [0, 0]); assert.deepEqual(splitCols(null), [[], []]);
  assert.deepEqual(splitCols([{ ...sq(0), note: "분석" }, sq(1), sq(2)]).map((c) => c.map((x) => x.i)), [[0], [1, 2]]);   // 「선생님 분석」이 붙은 칸은 더 길다
  assert.deepEqual(splitCols([sq(0), sq(1), sq(2)]).map((c) => c.map((x) => x.i)), [[0, 2], [1]]);
  assert.deepEqual(splitCols([sq(0), sq(1), sq(2)], 3).map((c) => c.map((x) => x.i)), [[0], [1], [2]]);
  // 확대: 그림을 누르면 1 → 2 → 3.5 → 1, 단추는 끝에서 멈춤
  assert.deepEqual(ZOOMS, [1, 2, 3.5]);
  assert.deepEqual([zoomStep(1), zoomStep(2), zoomStep(3.5)], [2, 3.5, 1]);
  assert.deepEqual([zoomStep(1, 1), zoomStep(2, 1), zoomStep(3.5, 1)], [2, 3.5, 3.5]); assert.deepEqual([zoomStep(1, -1), zoomStep(2, -1), zoomStep(3.5, -1)], [1, 1, 2]);
  // 작은 그림도 칸에 맞게 키운다(가로 391 → 390칸에 꽉) · 세로로 긴 그림은 높이에 맞춤 · 2배
  assert.deepEqual(zoomSize({ w: 391, h: 107 }, { w: 390, h: 600 }), { w: 390, h: 107 });
  assert.deepEqual(zoomSize({ w: 200, h: 100 }, { w: 800, h: 600 }), { w: 800, h: 400 });
  assert.deepEqual(zoomSize({ w: 500, h: 1000 }, { w: 400, h: 600 }), { w: 300, h: 600 }); assert.deepEqual(zoomSize({ w: 500, h: 1000 }, { w: 400, h: 600 }, 2), { w: 600, h: 1200 });
  assert.equal(zoomSize(null, { w: 1, h: 1 }), null); assert.equal(zoomSize({ w: 0, h: 5 }, { w: 1, h: 1 }), null);
});

test("서버 응답 — 상태 값 · 저장하지 않게 하는 머리글 · 서비스 키가 없을 때", async () => {
  const b = bundle(), row = { id: 7, owner: "uid-1", options: { share: { token: TOK, at: "T", v: 1 } } };
  const svc = fakeSvc({ rows: [row], files: { "uid-1/tt/reportpub/7/doc.json": JSON.stringify(b.doc) } });
  const res = () => { const r = { code: 0, body: null, head: {}, setHeader: (k, v) => { r.head[k] = v; }, status: (c) => { r.code = c; return r; }, json: (j) => { r.body = j; return r; } }; return r; };
  const ok = res(); await reportPubHandler({ body: { task: "report", token: TOK } }, ok, { svc });
  assert.equal(ok.code, 200); assert.equal(ok.body.doc.student.name, "강하늘"); assert.equal(ok.head["Cache-Control"], "private, no-store");
  const nf = res(); await reportPubHandler({ body: { token: "0123456789ABCDEF" } }, nf, { svc });
  assert.equal(nf.code, 404); assert.match(nf.body.error, /찾지 못했어요/); assert.ok(!("doc" in nf.body));
  const bad = res(); await reportPubHandler({ body: null }, bad, { svc }); assert.equal(bad.code, 400);
  const no = res(); await reportPubHandler({ body: { token: TOK } }, no, { svc: null }); assert.equal(no.code, 500); assert.match(no.body.error, /서버 설정/);
  const boom = res(); await reportPubHandler({ body: { token: TOK } }, boom, { svc: { from: () => { throw new Error("비밀 내용"); } } });
  assert.equal(boom.code, 500); assert.ok(!/비밀/.test(boom.body.error), "안쪽 오류 글은 내보내지 않는다");
});

test("화면 — 주소 읽기 · 그림 주소 끼우기 · 장 · 읽는 법", () => {
  assert.deepEqual(parseHash(`#${TOK}`), { token: TOK, chap: "", demo: false });
  assert.deepEqual(parseHash(`#${TOK.toLowerCase()}/pic`), { token: TOK, chap: "pic", demo: false });
  assert.deepEqual(parseHash("#demo/units"), { token: "", chap: "units", demo: true });
  assert.equal(parseHash("#/hw").token, ""); assert.equal(parseHash("").token, "");
  const b = bundle(), d = withImages(b.doc, { ex01: "u1", ex03: "u3", mp1: "m1" });
  assert.deepEqual(d.excerpts.map((e) => e.img), ["u1", "u3"]);       // 주소를 못 받은 발췌는 빠진다
  assert.deepEqual(d.mainPrints.map((m) => m.thumb), ["m1", null]);
  assert.equal(withImages(demoReport()).excerpts.length, 3);          // 본보기는 그림이 내용 안에(그대로 둔다)
  const ids = chaptersOf(demoReport()).map((c) => c.id);
  assert.deepEqual(ids, ["top", "pic", "comment", "change", "units", "errors", "excerpts", "prints", "class", "guide"]);
  const bare = { ...demoReport(), gy: null, comment: "", analysis: {}, excerpts: [], printLog: [], mainPrints: [], teacherNote: "", months: [] };
  bare.summary = { ...bare.summary, grades: { band: [], units: [] } };
  assert.deepEqual(chaptersOf(bare).map((c) => c.id), ["top", "guide"]);
  assert.equal(res2Of({ resolved: 100, fixedN: 86 }), 86); assert.equal(res2Of({ resolved: 0, fixedN: 0 }), null); assert.equal(res2Of({ resolved: 4, fixedN: 4 }), null); assert.equal(res2Of(null), null);
  const g = guideItems(demoReport());
  assert.ok(g.some(([t, x]) => /1월/.test(t) && /로그인한 뒤/.test(x)));
  assert.ok(g.some(([, x]) => /하늘의 기록/.test(x)));
  // 그림 주소가 곧 끊길 때(6시간 중 5시간 50분이 지남)에만 새로 받는다 · 본보기(ttl 없음)는 받지 않는다
  assert.equal(linksStale(0, SIGN_TTL, (SIGN_TTL - 601) * 1000), false); assert.equal(linksStale(0, SIGN_TTL, (SIGN_TTL - 600) * 1000), true);
  assert.equal(linksStale(0, 0, 9e12), false); assert.equal(linksStale(1000, 300, 1000), true);
  assert.equal(ymKo("2026.5", true), "2026년 5월"); assert.equal(ymKo("2026.12"), "12월"); assert.equal(gradeKo("초3"), "초등학교 3학년"); assert.equal(gradeKo("중1"), "중학교 1학년");
  assert.equal(josa("반쯤 열린 둥근 문", "이에요", "예요"), "이에요"); assert.equal(josa("강과 바다", "이에요", "예요"), "예요"); assert.equal(josa("「흘러드는 물줄기 수」", "은", "는"), "는");
});

test("화면 — 종이 보고서 뒤에 달라진 것: 선생님 종합 의견 · 수정 안내 · 열 때 알림", () => {
  const demo = demoReport();
  // 본보기에는 둘 다 실려 있다 · 묶음 검사는 그대로 통과한다(새 칸은 있어도 없어도 된다)
  assert.deepEqual(checkBundle(bundle()), []);
  const bare = { ...demo }; delete bare.opinion; delete bare.corrections;
  assert.equal(opinionOf(bare), null); assert.deepEqual(correctionsOf(bare), []); assert.deepEqual(briefingOf(bare), []); assert.equal(briefingStamp(bare), ""); assert.equal(fixedMarks(bare).size, 0);
  assert.equal(chaptersOf(bare).find((c) => c.id === "comment").s, "선생님이 쓴 이번 기간 이야기");
  assert.match(chaptersOf(demo).find((c) => c.id === "comment").s, /선생님 종합 의견 · 두 글이 다른 까닭/);
  // 선생님 종합 의견 — 문단으로 나누고, 빈 것은 뺀다. 글이 없으면 통째로 없는 것
  const op = opinionOf(demo);
  assert.equal(op.date, "2026-12-23"); assert.equal(op.paras.length, 3); assert.equal(op.why.lead.length, 1); assert.equal(op.why.items.length, 2); assert.ok(op.why.tail);
  // 갈래(수업에서 본 것 / 기록에서 더 보인 것 / 종합 판단) — 있으면 화면은 갈래로 보이고, text 는 갈래를 모르는 화면용으로 같은 글을 담는다
  assert.deepEqual(op.parts.map((x) => [x.t, x.paras.length, x.main]), [["수업에서 본 것", 1, false], ["기록에서 더 보인 것", 1, false], ["종합 판단", 1, true]]);
  assert.equal(op.paras.join("\n\n"), op.parts.map((x) => `${x.t}\n${x.paras.join("\n\n")}`).join("\n\n"));
  assert.deepEqual(opinionOf({ opinion: { parts: [{ t: "갈래", b: "글\n\n둘째" }, { t: "빈 갈래", b: " " }, null] } }).parts, [{ t: "갈래", paras: ["글", "둘째"], main: false }]);   // 갈래만 있어도 된다
  assert.equal(opinionOf({ opinion: { parts: [{ t: "빈 갈래" }] } }), null);
  assert.equal(opinionOf({ opinion: { text: "  ", why: { lead: "까닭" } } }), null);
  assert.equal(opinionOf({ opinion: "글" }), null); assert.equal(opinionOf(null), null);
  assert.deepEqual(opinionOf({ opinion: { text: "한 문단\n이어지는 줄\n\n\n둘째", why: { items: [{ t: " ", b: "" }, { t: "제목" }, null] } } }),
    { date: "", brief: "", paras: ["한 문단\n이어지는 줄", "둘째"], parts: [], why: { lead: [], items: [{ t: "제목", b: "" }], tail: "" } });
  assert.equal(opinionOf({ opinion: { text: "글", why: { lead: " ", items: [], tail: "" } } }).why, null);
  // 수정 안내 — 글도 표도 없는 것, 이름이나 값이 빈 줄은 뺀다
  const cs = correctionsOf(demo);
  assert.equal(cs.length, 1); assert.equal(cs[0].rows.length, 2); assert.deepEqual(cs[0].rows[0], { label: "두 달 동안 푼 문항", before: "1,290문항", after: "1,284문항" });
  assert.deepEqual(correctionsOf({ corrections: [null, {}, { text: " " }, { rows: [{ label: "", before: "1", after: "2" }, { label: "빈 값" }] }, { rows: [{ label: "푼 문항", before: "10", after: "9" }] }] }),
    [{ date: "", title: "", brief: "", paras: [], rows: [{ label: "푼 문항", before: "10", after: "9" }] }]);
  assert.deepEqual(correctionsOf({ corrections: "글" }), []);
  assert.deepEqual([...fixedMarks(demo)].sort(), ["first", "month:11월", "print:꺾은선그래프 읽기 40", "total"]);
  assert.equal(fixedMarks({ corrections: [{ marks: [" total ", "", 3, null] }, { marks: "first" }] }).size, 1);
  // 열 때 알림 — 더한 글이 먼저, 그다음 바로잡은 수치. 누르면 갈 장을 함께 준다
  const br = briefingOf(demo);
  assert.deepEqual(br.map((x) => [x.kind, x.tag, x.go]), [["add", "더한 글", "comment"], ["fix", "바로잡음", "top"]]);
  assert.match(br[0].title, /선생님 종합 의견/); assert.match(br[1].text, /6문항/);
  assert.match(briefingOf({ opinion: { text: "글" } })[0].text, /수업에서 직접 지켜본/);                         // 한 줄 소개가 없으면 기본 글
  assert.equal(briefingOf({ corrections: [{ rows: [{ label: "푼 문항", before: "10", after: "9" }] }] })[0].text, "푼 문항 10 → 9");   // 글이 없으면 표를 한 줄로
  // 이미 본 기기인지 가리는 표 — 같은 내용이면 같고, 알림의 내용이 바뀌면 달라진다(그때 한 번 더 보여 준다)
  const s1 = briefingStamp(demo), again = briefingStamp(demoReport());
  assert.ok(s1); assert.equal(s1, again);
  assert.notEqual(briefingStamp({ ...demo, corrections: [{ ...demo.corrections[0], brief: "다른 글" }] }), s1);
  assert.notEqual(briefingStamp({ ...demo, corrections: [] }), s1);
  assert.equal(briefingStamp({ ...demo, opinion: { ...demo.opinion, text: demo.opinion.text + "\n\n덧붙인 문단" } }), s1);   // 본문만 고친 것은 다시 알리지 않는다
  // 작은 도우미
  assert.deepEqual(parasOf(" 가\n\n\n 나 \n다 \n\n"), ["가", "나 \n다"]); assert.deepEqual(parasOf(null), []);
  assert.equal(dateKo("2026-12-23"), "2026년 12월 23일"); assert.equal(dateKo("2026-01-05T00:00:00Z"), "2026년 1월 5일"); assert.equal(dateKo("내일"), ""); assert.equal(dateKo(null), "");
  assert.equal(glue("94%로 남았고 100% 맞힘, 5%p"), "94%\u2060로 남았고 100% 맞힘, 5%p"); assert.equal(glue(null), "");
});

// 합성 코드 줄(실제 학생 아님) — 격언 도우미와 같은 고르기
const CODES = ["PRZ1 하늘·중2 2609#01 │ 4320○30 │ P1 │ 55C0·110100 │ 000F00000 │ 000000000 │ 000000000 │ Σ005",
  "PRZ1 하늘·중2 2610#02 │ 4321↑30 │ E0 │ ---0·000000 │ 000F00000 │ 000000000 │ 000000000 │ Σ011",
  "PRZ1 하늘·중2 2611#03 │ 4321↑40 │ O1 │ 55C0·110100 │ 100257000 │ 000000000 │ 000000000 │ Σ021"].join("\n");
test("격언 그림 — 게시본만으로 같은 그림을 다시 그린다 · 코드 줄은 싣지 않는다 · 원 뼈대", () => {
  const entries = JSON.parse(readFileSync(new URL("../public/gyeokeon/gyeokeon.v2.json", import.meta.url), "utf8")).entries;
  const g = gyeokeonOf(CODES, entries);
  assert.equal(g.nMonths, 3); assert.equal(g.firstLabel, "2026.9"); assert.equal(g.monthLabel, "2026.11"); assert.equal(g.cum, 2100);
  assert.deepEqual(g.months.map((m) => [m.who, m.type, m.seen]), [["P", "steady", true], ["E", "steady", false], ["O", "cue", true]]);
  assert.equal(drawScene(g.pub.entry, pubSceneOpts(g.pub)), g.svg, "게시본의 격언 항목 + 달 기록으로 같은 그림");
  assert.notEqual(drawScene(g.pub.entry, pubSceneOpts(g.pub, "dark")), g.svg);
  const pubJson = JSON.stringify(g.pub);
  assert.ok(!/PRZ1|│|Σ/.test(pubJson) && !/"S"|dacc|"vb"|"code"/.test(pubJson), "코드 줄 · 정답률 밴드 · 스펙트럼은 게시본에 없다");
  assert.ok(!("report" in g.pub.entry) && !("check" in g.pub.entry) && g.pub.entry.scene);
  assert.deepEqual(pubMonths(g.pub.months).map((m) => m.S), [{ steady: 1 }, { steady: 1 }, { cue: 1 }]);
  // 원 뼈대: 그린 원(g.ring)의 겹마다 점들의 평균 반지름과 같다
  const paths = [...g.ring.matchAll(/<path d="(M[^"]+)Z" fill="none"/g)].map((m) => m[1]);
  assert.equal(paths.length, 3); assert.equal(g.geom.rings.length, 3);
  paths.forEach((d, j) => { const pts = d.slice(1).split("L").map((p) => p.split(/[ ,]/).map(Number)), r = g.geom.rings[j];
    const mean = pts.reduce((a, [x, y]) => a + Math.hypot(x - r.ox, y - r.oy), 0) / pts.length; assert.ok(Math.abs(mean - r.q) < 0.05, `겹 ${j}`); });
  assert.ok(g.geom.rings[0].q < g.geom.rings[1].q && g.geom.rings[1].q < g.geom.rings[2].q && g.geom.rings[2].q < g.geom.R);
  assert.equal(ringGeom({}).rings.length, 0);
});

test("종이 보고서 3쪽 — 원 읽는 법 · QR(주소가 있을 때만) · 1월 로그인 안내", () => {
  const entries = JSON.parse(readFileSync(new URL("../public/gyeokeon/gyeokeon.v2.json", import.meta.url), "utf8")).entries;
  const demo = demoReport(), url = pubUrl(TOK);
  const base = { title: demo.title, code: "7KQ3MP", student: demo.student, period: demo.period, summary: { ...demo.summary, vol: { total: 1284 }, types: [], focus: [], mainPrints: [] }, months: [], mainPrints: [], excerpts: [],
    comment: "안녕하세요.", gyeokeon: gyeokeonOf(CODES, entries), cover: true, roomy: true, mono: true, academy: "본보기 학원" };
  const html = reportHtml({ ...base, share: { url } });
  assert.ok(html.includes(qrSvg(url, { level: "M", margin: 2, title: "상세 보고서 QR" })), "3쪽에 그 주소의 QR");
  assert.match(html, /가운데 원 읽는 법/); assert.match(html, /한 겹이 한 달/); assert.match(html, /첫 달\(2026년 9월\)/); assert.match(html, /지금 3겹이에요/);
  assert.match(html, /끊은 선은 다른 선생님이 본 달/); assert.match(html, /점선은 코멘트 없이 넘어간 달/); assert.match(html, /첫 달부터 약 2,100문항/);
  assert.match(html, /1월 보고서부터는 로그인한 뒤에 볼 수 있게 바뀔 예정이에요/); assert.match(html, /그림 속 이야기/);
  assert.match(html, /3쪽의 QR로 들어가/);                              // 「읽는 법」 섹션도 QR을 가리킨다
  const plain = reportHtml(base);
  assert.ok(!plain.includes("c3-qr\"") && !/QR/.test(plain.replace(/<style>[\s\S]*?<\/style>/, "")), "주소가 없으면 QR도 안내도 없다");
  assert.match(plain, /가운데 원 읽는 법/); assert.match(plain, /웹페이지에서 바로 읽어 보실 수 있게 할 예정/);
  assert.ok(!/정답률|%/.test(base.gyeokeon.svg + base.gyeokeon.ring), "그림에는 정답률이 없다");
});
