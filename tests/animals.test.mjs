// 동물 버전 — 동물 102종 · 키위새판 글 → 그 동물 글(src/lib/animals.js) · 동물 버전 세트(강사도구 animalsets.js)
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

const A = await import("../src/lib/animals.js");
const { ANIMAL_SETS } = await import("../src/apps/seirocco/tt/animalsets.js");
const dir = new URL("../src/features/display/basics/", import.meta.url);

test("동물 102종 — 펫 97(그림 있음) + 키위새 · 도도새 · 타조 · 홍학 · 달팽이", () => {
  assert.equal(A.ANIMALS.length, 102);
  assert.equal(new Set(A.ANIMALS.map((a) => a.id)).size, 102);
  assert.equal(A.ANIMALS.filter((a) => a.img === "pet").length, 97);
  for (const a of A.ANIMALS.filter((x) => x.img === "pet")) for (const v of "fs") assert.ok(fs.existsSync(new URL(`../public/haeuso/pets/${a.id}-${v}.webp`, import.meta.url)), a.id + v);
  assert.equal(A.canText(A.animalById("snail")), false);
  assert.equal(A.textName(A.animalById("penguin")), "펭귄");
});

test("조사 — 받침 · ㄹ 받침 · 숫자", () => {
  assert.equal(A.josa("북극곰", "가"), "북극곰이");
  assert.equal(A.josa("골든 리트리버", "는"), "골든 리트리버는");
  assert.equal(A.josa("간식", "와"), "간식과");
  assert.equal(A.josa("벵갈", "로"), "벵갈로");
  assert.equal(A.josa("메인쿤", "를"), "메인쿤을");
  assert.equal(A.josa("3", "을"), "3을");
});

test("키위새판 글 → 동물 글 — 13세트 · 문제 표현이 되는 모든 종 · 종 이름 · 무리 이름", async () => {
  assert.equal(ANIMAL_SETS.length, 13);
  for (const S of ANIMAL_SETS) {
    const { SET: K } = await import(new URL(S.kw + ".js", dir));
    const { SET: N } = await import(new URL(S.base + ".js", dir));
    assert.equal(K.items.length, N.items.length, S.kw);
    K.items.forEach((it, i) => assert.equal(String(it.ans).replace(/[^0-9./−-]/g, ""), String(N.items[i].ans).replace(/[^0-9./−-]/g, ""), `${S.kw} ${it.no} 답`));
    for (const it of K.items) assert.deepEqual(A.kiwiItemTo(it, A.KIWI), it);          // 키위새는 그대로
    for (const a of A.ANIMALS) for (const mode of ["species", "group"]) {
      if (!A.canText(a, mode) || a.id === "kiwi") continue;
      const nm = A.textName(a, mode);
      for (const it of K.items) {
        const o = A.kiwiItemTo(it, a, { mode });
        const all = [o.q, o.plan, o.ans, ...o.lines.flatMap((l) => [l.s, l.memo || ""])].join(" ¶ ");
        assert.ok(!/키위/.test(all), `${S.kw} ${it.no} ${a.id}: ${all.slice(0, 80)}`);
        assert.ok(!/아빠 아기|아기 아기/.test(all), `${a.id} 아기`);
        assert.equal(o.ans, it.ans, "답은 그대로");
        for (const j of ["가", "는", "를", "와"]) assert.ok(!all.includes(nm + j + " ") || A.josa(nm, j) === nm + j, `${a.id} ${nm}${j}`);
      }
    }
  }
});

test("다리 수 문항 — 네 발 동물이면 오리(두 발)와 바꿔 답이 그대로 · 나는 새는 날기 · 나뭇가지는 나는 새만", async () => {
  const { SET } = await import(new URL("m-kwcnt.js", dir));
  const legs = SET.items.find((it) => /거북/.test(it.q));
  const d = A.kiwiItemTo(legs, A.animalById("golden-retriever"));
  assert.match(d.q, /^오리와 골든 리트리버가 모두 \d+마리 .* 오리는 몇 마리인가요\?$/);
  assert.match(d.lines[0].s, /^오리 x마리/);
  const m = A.kiwiItemTo(legs, A.animalById("macaw"));
  assert.match(m.q, /^금강앵무와 거북이 모두/);
  const { SET: SH } = await import(new URL("m-kwshr.js", dir));
  const br = SH.items.find((it) => /나뭇가지/.test(it.q));
  assert.match(A.kiwiItemTo(br, A.animalById("corgi")).q, /^긴 의자에 아기 웰시코기들이 앉아요\. 의자 하나에/);
  assert.match(A.kiwiItemTo(br, A.animalById("budgie")).q, /^긴 나뭇가지에 아기 사랑앵무들이/);
  const { SET: SP } = await import(new URL("m-kwspd.js", dir));
  const w = SP.items.find((it) => /걷다가/.test(it.q));
  assert.match(A.kiwiItemTo(w, A.animalById("owl")).q, /천천히 날다가 .* 빠르게 날았더니/);
  assert.match(A.kiwiItemTo(w, A.animalById("penguin")).q, /걷다가/);
});

test("랜덤 조합 — 주인공은 문제 표현이 되는 종, 함께 나올 동물 둘은 겹치지 않음", () => {
  let s = 7;
  const rand = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let k = 0; k < 200; k++) {
    const { main, pals } = A.randomCombo(rand, 2);
    assert.ok(A.canText(main), main.id);
    assert.equal(pals.length, 2);
    assert.equal(new Set([main.id, ...pals.map((a) => a.id)]).size, 3);
  }
});

test("시청각 해설 「동물」 재생 옵션 — 키위새판 단원만 · 무리 안에서 문항마다 · 같은 문항엔 같은 동물", async () => {
  const { SET } = await import(new URL("m-kwage.js", dir));
  const meta = { id: "m-kwage", title: "키위새 일차방정식 — 나이" };
  assert.equal(A.animalSet(meta, SET, "kiwi").set, SET);
  assert.equal(A.animalSet({ id: "m-eqage", title: "x" }, SET, "dog").set, SET);
  const d = A.animalSet(meta, SET, "dog");
  assert.equal(d.meta.id, "m-kwage@dog");
  assert.equal(d.meta.title, "동물 친구들 일차방정식 — 나이");
  const dogs = A.ANIMALS.filter((a) => a.g === "dog").map((a) => a.base);
  for (const it of d.set.items) { assert.ok(!/키위/.test(it.q)); assert.ok(dogs.some((n) => it.q.includes(n)), it.q); }
  assert.deepEqual(A.animalSet(meta, SET, "mix").set.items[4], A.animalSet(meta, SET, "mix").set.items[4]);
  assert.equal(new Set(A.animalSet(meta, SET, "mix").set.items.map((it) => A.ANIMALS.find((a) => a.text === true && a.id !== "kiwi" && it.q.includes(a.base))?.id)).size > 10, true);
  assert.ok(A.AV_ANIMAL_OPT.when("m-kwsav") && !A.AV_ANIMAL_OPT.when("m-eqsav"));
});

test("흑백으로 흐린 그림(faint 19종)은 프린트 랜덤 조합에서 빠짐 · 화면(시청각)에서는 그대로", () => {
  const faint = A.ANIMALS.filter((a) => a.faint);
  assert.equal(faint.length, 19);
  assert.ok(faint.every((a) => !A.printable(a)) && A.printable(A.KIWI));
  let s = 11;
  const rand = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let k = 0; k < 300; k++) {
    const { main, pals } = A.randomCombo(rand, 2, "species", { print: true });
    assert.ok([main, ...pals].every(A.printable), main.id);
  }
  assert.ok(new Set(A.ANIMALS.map((a, i) => A.animalFor("mix", i + 1)?.id)).size > 30);
});
