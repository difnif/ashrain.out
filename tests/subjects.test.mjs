// node tests/subjects.test.mjs — 의료사회복지론(/seirocco/medicbok) · 장애인복지론(/seirocco/disablebok) 예상문제 검사
// 세트(기본 · 실전)마다 200문항 = 객관식 150(한 개 고르기 + 모두 고르기) + 단답 50 · 8회분 × 25 · 콘텐츠(대제목별 카드 · 목차 · 말풍선)
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { modesFor, MODES, pick, fileGroups, keyOf, glossFor, isChoice, answerSet, checkChoice, answerText, chosenText, wrongKey, CIRCLED, parseMarks } from "../src/lib/silcheon.js";
import { SUBJECTS, SUBJECT_SLUGS, SWITCH, ENDED } from "../src/pages/subjects.js";

const load = (dir, f) => JSON.parse(readFileSync(new URL(`../src/data/${dir}/${f}.json`, import.meta.url), "utf8"));

let n = 0, failed = 0;
function test(name, fn) {
  n++;
  try { fn(); console.log("ok   -", name); }
  catch (e) { failed++; console.log("FAIL -", name); console.log("      " + String(e?.message || e)); }
}

test("과목 설정 — 세 과목 · 새 두 과목은 대제목 단위 · 25문항 회차 · 기본/실전 세트 · 저장 키가 과목마다 다름", () => {
  assert.deepEqual(SUBJECT_SLUGS, ["silcheonlon", "medicbok", "disablebok"]);
  assert.equal(SUBJECTS.silcheonlon.roundN, 40, "실천론은 그대로 40");
  assert.equal(SUBJECTS.silcheonlon.store, "silcheon", "실천론 저장 키는 예전 그대로");
  for (const s of ["medicbok", "disablebok"]) {
    const c = SUBJECTS[s];
    assert.equal(c.unit, "chapter"); assert.equal(c.roundN, 25); assert.equal(c.randN, 25); assert.equal(c.store, s);
    assert.deepEqual(c.sets.map((x) => x.k), ["basic", "real"]);
    assert.equal(c.sets[1].roundTitle({ r: 3 }), "3회 모의고사");
  }
  assert.equal(new Set(Object.values(SUBJECTS).map((c) => wrongKey(c.store))).size, 3);
  assert.deepEqual(SUBJECT_SLUGS.map((x) => SUBJECTS[x].mark), ["실", "의", "장"], "제목 옆 과목 단추 글자");
});

test("보기 방식 이름 — 25문항 기준(8회분 · 25 · 랜덤 25 · 대제목별) · 실천론 이름은 그대로", () => {
  assert.deepEqual(modesFor({ total: 200, roundN: 25, randN: 25, unit: "chapter" }).map((m) => m.label), ["전체 200", "8회분 · 25", "랜덤 25", "대제목별"]);
  assert.deepEqual(MODES.map((m) => m.label), ["전체 200", "5회분 · 40", "랜덤 40", "파일별"]);
  assert.deepEqual(MODES.map((m) => m.id), ["all", "round", "rand", "file"]);
});

test("객관식 채점 — 한 개 고르기 · 모두 고르기(빠짐없이 · 더하지 않고) · 안 고르면 틀림 · 정답 표시", () => {
  const mc = { t: "mc", o: ["가", "나", "다", "라"], a: 2 };
  const ms = { t: "ms", o: ["가", "나", "다", "라", "마"], a: [3, 0, 1] };
  const sh = { t: "short", a: "효과성" };
  assert.ok(isChoice(mc) && isChoice(ms) && !isChoice(sh) && !isChoice({ a: "x" }));
  assert.equal(checkChoice(mc, 2), true); assert.equal(checkChoice(mc, 1), false); assert.equal(checkChoice(mc, undefined), false);
  assert.deepEqual(answerSet(ms), [0, 1, 3]);
  assert.equal(checkChoice(ms, [1, 3, 0]), true, "고른 순서는 상관없음");
  assert.equal(checkChoice(ms, [0, 1, 3, 3]), true, "같은 번호 두 번은 한 번으로");
  assert.equal(checkChoice(ms, [0, 1]), false, "하나 빠짐");
  assert.equal(checkChoice(ms, [0, 1, 3, 4]), false, "하나 더함");
  assert.equal(checkChoice(ms, []), false); assert.equal(checkChoice(ms, undefined), false);
  assert.equal(answerText(mc), "③ 다"); assert.equal(answerText(ms), "①, ②, ④"); assert.equal(answerText(sh), "효과성");
  assert.equal(chosenText(mc, 0), "①"); assert.equal(chosenText(mc, null), "(고르지 않음)");
  assert.equal(chosenText(ms, [3, 0]), "①, ④"); assert.equal(chosenText(ms, []), "(고르지 않음)");
  assert.equal(CIRCLED.length >= 6, true);
});

test("약술 글 표시 — **굵게** · ==형광펜== 조각, 짝 없는 표시는 글자 그대로", () => {
  assert.deepEqual(parseMarks("가 **나** 다 ==라=="), [{ t: "", x: "가 " }, { t: "b", x: "나" }, { t: "", x: " 다 " }, { t: "m", x: "라" }]);
  assert.deepEqual(parseMarks("그냥 글"), [{ t: "", x: "그냥 글" }]);
  assert.deepEqual(parseMarks("<b>x</b> ** 하나"), [{ t: "", x: "<b>x</b> ** 하나" }]);
});

for (const slug of ["medicbok", "disablebok"]) {
  const cfg = SUBJECTS[slug];
  const CT = load(slug, "content");
  const CH = { medicbok: 13, disablebok: 11 }[slug];

  for (const k of ["basic", "real"]) {
    const set = load(slug, k);
    const items = set.items;
    const tag = `${cfg.title} ${k === "basic" ? "기본" : "실전"}`;

    test(`${tag}: 200문항 · 번호 1~200 · 객관식 150(한 개 + 모두 고르기) + 단답 50 · 문제/정답/해설/자료 있음`, () => {
      assert.equal(items.length, 200);
      assert.deepEqual(items.map((x) => x.n), Array.from({ length: 200 }, (_, i) => i + 1));
      assert.equal(items.filter(isChoice).length, 150);
      assert.equal(items.filter((x) => x.t === "short").length, 50);
      assert.ok(items.filter((x) => x.t === "ms").length >= 10, "모두 고르기 10문항 이상");
      for (const x of items) {
        assert.ok(x.q.trim() && x.x.trim() && x.src.length, `#${x.n}`);
        if (x.t === "short") assert.ok(String(x.a).trim(), `#${x.n} 정답`);
      }
      assert.equal(new Set(items.map((x) => `${x.stem || ""}|${x.q}`)).size, 200, "같은 문제 없음(사례 글 + 묻는 말)");
    });

    test(`${tag}: 보기 4~6개 · 정답 번호가 보기 안 · 모두 고르기는 정답 2개 이상이고 문제에 「모두」`, () => {
      for (const x of items.filter(isChoice)) {
        assert.ok(x.o.length >= 4 && x.o.length <= 6, `#${x.n} 보기 ${x.o.length}개`);
        assert.equal(new Set(x.o).size, x.o.length, `#${x.n} 같은 보기`);
        for (const o of x.o) assert.ok(String(o).trim(), `#${x.n} 빈 보기`);
        if (x.t === "mc") assert.ok(Number.isInteger(x.a) && x.a >= 0 && x.a < x.o.length, `#${x.n}`);
        else {
          assert.ok(Array.isArray(x.a) && x.a.length >= 2 && new Set(x.a).size === x.a.length, `#${x.n}`);
          for (const a of x.a) assert.ok(Number.isInteger(a) && a >= 0 && a < x.o.length, `#${x.n}`);
          assert.match(x.q, /모두/u, `#${x.n}`);
        }
      }
    });

    test(`${tag}: 한 개 고르기 정답 자리가 한쪽으로 몰리지 않음(어느 번호도 30% 이하)`, () => {
      const mc = items.filter((x) => x.t === "mc");
      const cnt = {};
      for (const x of mc) cnt[x.a] = (cnt[x.a] || 0) + 1;
      for (const [a, c] of Object.entries(cnt)) assert.ok(c / mc.length <= 0.3, `${CIRCLED[a]} ${c}/${mc.length}`);
    });

    test(`${tag}: 8회분 — 회차마다 25문항, 겹침 없음 · 랜덤 25 겹침 없음 · 대제목별 묶음이 200문항을 모두 덮음`, () => {
      assert.equal(set.rounds.length, 8);
      const seen = new Set();
      for (let r = 1; r <= 8; r++) {
        const l = pick(items, { mode: "round", round: r });
        assert.equal(l.length, 25, `${r}회`);
        l.forEach((x) => { assert.ok(!seen.has(x.n)); seen.add(x.n); });
      }
      const r25 = pick(items, { mode: "rand", seed: 7, n: cfg.randN });
      assert.equal(r25.length, 25); assert.equal(new Set(r25.map((x) => x.n)).size, 25);
      const gs = fileGroups(items, CT.files);
      assert.deepEqual(gs.map((g) => g.f), CT.files.filter((f) => gs.some((g) => g.f === f)), "대제목 순서");
      assert.equal(new Set(gs.flatMap((g) => g.ns)).size, 200);
      for (const f of CT.files) assert.ok(pick(items, { mode: "file", file: f }).length >= 5, `${f} 5문항 이상`);
    });

    test(`${tag}: 자료(대제목 · 요약본 쪽)가 콘텐츠의 대제목 · 쪽 범위 안`, () => {
      for (const x of items) for (const s of x.src) {
        const i = CT.files.indexOf(s.f);
        assert.ok(i >= 0, `#${x.n} ${s.f}`);
        assert.match(s.p, /^p\.\d+$/u, `#${x.n}`);
      }
    });

    if (k === "real") test(`${tag}: 모의고사 회차마다 객관식 18~19 · 단답 6~7 · 대제목이 고르게 섞임`, () => {
      for (let r = 1; r <= 8; r++) {
        const l = pick(items, { mode: "round", round: r });
        const c = l.filter(isChoice).length;
        assert.ok(c >= 18 && c <= 19, `${r}회 객관식 ${c}`);
        assert.ok(new Set(l.map((x) => x.src[0].f)).size >= CH - 2, `${r}회 대제목 수`);
      }
    });
  }

  test(`${cfg.title} 콘텐츠: 대제목 ${CH}개 · 주소 키 · 쪽 · 대제목마다 카드 3장 이상`, () => {
    assert.equal(CT.files.length, CH);
    assert.deepEqual(CT.keys, CT.files.map((_, i) => `c${i + 1}`));
    assert.equal(CT.short.length, CH); assert.equal(CT.pages.length, CH);
    for (const p of CT.pages) assert.match(p, /^p\.\d+(~\d+)?$/u);
    for (const f of CT.files) assert.ok(CT.cards.filter((c) => c.f === f).length >= 3, f);
    for (const c of CT.cards) assert.ok(CT.files.includes(c.f), c.t);
  });

  test(`${cfg.title} 콘텐츠: 첫음절 암기 — 굵게 할 글자가 낱말 안 · 외우는 말과 차례대로 같음`, () => {
    for (const c of CT.cards.filter((x) => x.type === "mnemo")) {
      for (const it of c.items) assert.ok(it.w.includes(keyOf(it)), `${c.t} · ${it.w}`);
      assert.equal(c.items.map(keyOf).join(""), c.hook.replace(/[^가-힣A-Za-z]/gu, ""), c.t);
    }
  });

  test(`${cfg.title} 콘텐츠: 카드 모양별 필수 칸 · 비교표 칸 수 · id 고유 · 스티커 이모지`, () => {
    const need = { mnemo: ["items", "hook"], tree: ["root", "kids"], flow: ["steps"], cycle: ["steps"], ladder: ["steps", "top", "bottom"],
      compare: ["cols", "rows"], case: ["who", "scenes", "hook", "links"] };
    for (const c of CT.cards) {
      assert.ok(need[c.type], `${c.t}: 모르는 모양 ${c.type}`);
      for (const f of need[c.type]) assert.ok(c[f] && (!Array.isArray(c[f]) || c[f].length), `${c.t}: ${f}`);
      if (c.type === "compare") for (const r of c.rows) assert.equal(r.length, c.cols.length + 1, `${c.t}: 칸 수`);
      assert.ok(c.e, c.t);
      assert.match(c.id, /^c\d+-\d\d$/u, c.t);
    }
    assert.equal(new Set(CT.cards.map((c) => c.id)).size, CT.cards.length);
    assert.equal(new Set(CT.cards.map((c) => c.t)).size, CT.cards.length, "카드 제목 고유(그림 지도 열쇠)");
  });

  test(`${cfg.title} 콘텐츠: 한 번에 보기 목차 — 대제목마다 소제목 · 쪽이 범위 안 · 이어지는 카드가 있음`, () => {
    const ids = new Set(CT.cards.map((c) => c.id));
    assert.deepEqual(Object.keys(CT.toc), CT.keys);
    CT.keys.forEach((key, i) => {
      const [a, b = a] = CT.pages[i].slice(2).split("~").map(Number);
      assert.ok(CT.toc[key].length >= 3, key);
      for (const t of CT.toc[key]) {
        const p = Number(t.p.slice(2));
        assert.ok(p >= a && p <= b, `${key} ${t.t} ${t.p}`);
        if (t.id) { assert.ok(ids.has(t.id), `${key} ${t.t}`); assert.ok(t.id.startsWith(`${key}-`), `${key} ${t.t} → 다른 대제목 카드`); }
      }
    });
  });

  test(`${cfg.title} 콘텐츠: 말풍선 — 이어지는 카드 · 150~250자 · 다른 카드 속에 실제로 누를 낱말`, () => {
    const texts = [];
    for (const c of CT.cards) {
      if (c.type === "tree") for (const b of c.kids) for (const k of b.kids || []) texts.push([c.id, k.h]);
      if (["flow", "cycle", "ladder"].includes(c.type)) for (const s of c.steps) texts.push([c.id, s.h]);
      if (c.type === "compare") for (const r of c.rows) texts.push([c.id, r[0]]);
      if (c.type === "mnemo") for (const it of c.items) texts.push([c.id, it.w]);
    }
    const ids = new Set(CT.cards.map((c) => c.id));
    let taps = 0;
    for (const g of CT.gloss) {
      assert.ok(ids.has(g.id), g.k[0]);
      const len = [...g.m].length + [...g.ex].length + [...(g.cf || "")].length;
      assert.ok(len >= 150 && len <= 250, `${g.k[0]}: ${len}자`);
      const hits = texts.filter(([id, x]) => id !== g.id && glossFor(x, [g]));
      assert.ok(hits.length, `${g.k[0]}: 누를 곳이 없음`);
      taps += hits.length;
    }
    assert.ok(CT.gloss.length >= 20 && taps >= 25, `말풍선 ${CT.gloss.length} · 누를 곳 ${taps}`);
  });

  test(`${cfg.title} 약술: 사례 문항 ${slug === "medicbok" ? 27 : 30}문 · 섹션 6 · 질문마다 「약술하시오」 · 한 줄 암기 · 만화 1~2컷 · 세 관점 답(요약 · 연결 · 개입) · 표시 짝 · 쪽이 대제목 범위 안`, () => {
    const ES = load(slug, "essay");
    const N = slug === "medicbok" ? 27 : 30;
    assert.equal(ES.items.length, N);
    assert.deepEqual(ES.items.map((x) => x.n), Array.from({ length: N }, (_, i) => i + 1));
    assert.equal(ES.sections.length, 6);
    ES.sections.forEach((sec, i) => { assert.ok(sec.t && sec.e); assert.ok(ES.items.filter((x) => x.s === i).length >= 2, sec.t); });
    assert.equal(new Set(ES.items.map((x) => x.q)).size, N, "같은 질문 없음");
    const left = (t) => parseMarks(t).filter((x) => !x.t).map((x) => x.x).join("");
    for (const it of ES.items) {
      const tag = `Q${it.n}`;
      const fi = CT.files.indexOf(it.f);
      assert.ok(fi >= 0, `${tag} 대제목`);
      const [a, b = a] = CT.pages[fi].slice(2).split("~").map(Number), pg = Number(it.p.slice(2));
      assert.ok(pg >= a && pg <= b, `${tag} 쪽 ${it.p} / ${CT.pages[fi]}`);
      assert.ok(it.q.trim() && it.hook.trim(), tag);
      assert.match(it.q, /(사례|사건|케이스|판례).*약술|약술.*(사례|사건)/u, `${tag} 사례를 약술하게 하는 질문`);
      assert.equal(it.a.length, 3, tag);
      assert.ok(!it.a[0].startsWith("• ") && it.a[0].length >= 100, `${tag} 사례 요약은 문장`);
      assert.ok(it.a.every((t) => t.length >= 60), `${tag} 답 길이`);
      assert.ok(it.toon.length >= 1 && it.toon.length <= 2, `${tag} 만화 칸`);
      for (const pn of it.toon) assert.ok(pn.b.length >= 1 && pn.b.length <= 2 && pn.b.every(([e, t]) => e && t), `${tag} 만화 대사`);
      for (const t of [it.hook, ...it.a, ...it.toon.flatMap((pn) => pn.b.map((x) => x[1]))]) {
        assert.ok(!/\*\*|==/u.test(left(t)), `${tag} 짝 없는 표시: ${t.slice(0, 30)}`);
      }
      assert.ok(it.a.some((t) => /==.+?==/u.test(t)) && it.a.some((t) => /\*\*.+?\*\*/u.test(t)), `${tag} 굵게 · 형광펜 모두 쓰임`);
    }
  });

  test(`${cfg.title} 그림: 열쇠가 실제 카드 제목 · 그림 속 글자는 그 카드에 나온 말만 · 12장 이상`, () => {
    const src = readFileSync(new URL(`../src/pages/${slug === "medicbok" ? "MedicArt" : "DisableArt"}.jsx`, import.meta.url), "utf8");
    const keys = [...src.matchAll(/^ {2}"(.+?)": \($/gmu)].map((m) => m[1]);
    assert.ok(keys.length >= 12, `그림 ${keys.length}장`);
    const sq = (x) => String(x).replace(/\s+/gu, "");
    keys.forEach((k, i) => {
      const card = CT.cards.find((c) => c.t === k);
      assert.ok(card, `카드 없음: ${k}`);
      const body = src.slice(src.indexOf(`"${k}": (`), i + 1 < keys.length ? src.indexOf(`"${keys[i + 1]}": (`) : undefined);
      const all = sq(JSON.stringify(card));
      for (const m of body.matchAll(/>([^<>{}]+)<\/text>/gu)) assert.ok(all.includes(sq(m[1])), `${k}: 「${m[1]}」은 카드에 없는 말`);
    });
  });
}

test("과목 단추: 시험 끝난 실천론은 단추에서만 빠지고 페이지 설정은 그대로", () => {
  assert.deepEqual(ENDED, ["silcheonlon"]);
  assert.ok(!SWITCH.some((x) => x.slug === "silcheonlon"));
  assert.ok(SUBJECTS.silcheonlon && SUBJECT_SLUGS.includes("silcheonlon"));
  assert.deepEqual(SWITCH.map((x) => x.mark), ["의", "장", "글", "중"]);
});

console.log(`\n${n - failed}/${n} 통과`);
if (failed) process.exit(1);
