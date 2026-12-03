// ashrain.out — 중2-2 개념 장면(움직이는 그림) — 도형의 성질 · 닮음 · 피타고라스 정리 · 확률
// 장면마다 두 판: art(다크 — 물건 비유, 강사도구 카드 그림체) · math(라이트 — 도형 · 식, 시청각 콘텐츠 렌더러).
// 이야기 줄기(자막)는 예전 개념 무대의 자막을 그대로 따른다(DB 개념 단락 figure.scenes[].subs · math.subs).
// 형식: { [개념 id:씬 id]: { art: 판, math: 판 } }, 판 = { title, dur, caps: [[t, 자막], …], draw(t, d) }
import { seg, E, lerp, polar, mix2, add2, sub2, mul2, len2, rad } from "../display/core";
import * as P from "./props";

const ease = (t, a, b, e = E.io) => seg(t, a, b, e);
const mid = (p, q) => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];

/* ══════════ 01 이등변삼각형 ══════════ */
const ISO = (() => {
  const C = [480, 150], A = [330, 470], B = [630, 470], M = mid(A, B);
  return { A, B, C, M };
})();
const isoArt = {
  title: "두 다리가 같은 컴퍼스",
  dur: 13600,
  caps: [[0, "컴퍼스의 두 다리는 길이가 같아요"], [3200, "바닥에 닿게 벌리면?"], [6600, "바닥에 닿는 두 각도 같아요"], [10000, "'변이 같다'가 '각이 같다'로 번역되는 순간"]],
  draw(t, d) {
    const { A, B, C } = ISO;
    const open = ease(t, 3400, 6000);
    const half = lerp(0.04, (B[0] - A[0]) / 2 / (C[1] - A[1] + 40), open);
    const L = Math.hypot(B[0] - C[0], B[1] - C[1]) + 40;
    const feet = [[-half, 0], [half, 0]];
    const legs = feet.map(([u]) => [u * 0.98, 0]);
    const floorY = A[1];
    const at = [480, floorY];
    const s = L;
    const ang = ease(t, 6700, 8200);
    const lab = ease(t, 10100, 11200);
    const tick = ease(t, 900, 2200);
    // 다리 끝(무대 좌표) — 컴퍼스 그림과 같은 계산
    const top = [480, floorY - Math.sqrt(Math.max(0.05, 1 - half * half)) * 0.92 * s];
    const fA = [480 - half * s, floorY], fB = [480 + half * s, floorY];
    return (
      <g>
        {d.line([[120, floorY], [840, floorY]], { color: "soft", w: 3, p: ease(t, 0, 900) })}
        {d.wash([fA, top, fB], { color: "gold", op: ease(t, 6000, 7000) * 0.9 })}
        {P.Compass(d, at, s, { legs: legs.map(([u]) => [u, 0]) })}
        <g opacity={tick}>
          {d.ticks(top, fA, 1, { color: "gold" })}
          {d.ticks(top, fB, 1, { color: "gold" })}
        </g>
        {ang > 0 && <>
          {d.angle(fA, fB, top, { r: 52, color: "ju", p: ang })}
          {d.angle(fB, top, fA, { r: 52, color: "ju", p: ang })}
        </>}
        <g opacity={lab}>
          {d.word([480, 572], "변이 같다  →  각이 같다", { size: 40, color: "gold" })}
        </g>
      </g>
    );
  },
};
const isoMath = {
  title: "CA = CB이면 ∠A = ∠B",
  dur: 14400,
  caps: [[0, "삼각형 ABC"], [2600, "두 변 CA, CB가 같아요 — 이등변삼각형"], [6000, "꼭지각을 반으로 접으면 A가 B에 꼭 겹쳐요"], [10200, "그래서 밑각 ∠A = ∠B — '변이 같다'가 '각이 같다'로"]],
  draw(t, d) {
    const { A, B, C, M } = ISO;
    const tri = ease(t, 200, 2000, E.out);
    const eqs = ease(t, 2700, 3800);
    const fold = ease(t, 6400, 9200);
    const ang = ease(t, 10300, 11600);
    const k = Math.cos(Math.PI * fold);           // 왼쪽 반이 접혀 넘어간다(축 CM)
    const F = (p) => [M[0] + (p[0] - M[0]) * k, p[1]];
    return (
      <g>
        {d.poly([A, B, C], { fill: "pig:lapis", fo: 0.12, p: tri, w: 3.6 })}
        {d.line([C, M], { color: "soft", w: 2.4, dash: "9 8", op: ease(t, 6000, 6500) })}
        {fold > 0 && fold < 1 && d.poly([F(A), M, C], { fill: "gold", fo: 0.22, color: "gold", w: 3, op: 0.9 })}
        <g opacity={eqs}>
          {d.line([C, A], { color: "teal", w: 5 })}
          {d.line([C, B], { color: "teal", w: 5 })}
          {d.ticks(C, A, 1, { color: "teal" })}
          {d.ticks(C, B, 1, { color: "teal" })}
        </g>
        {ang > 0 && <>
          {d.angle(A, B, C, { r: 50, color: "coral", p: ang, fo: 0.25 })}
          {d.angle(B, C, A, { r: 50, color: "coral", p: ang, fo: 0.25 })}
        </>}
        {fold >= 1 && d.dot(B, { r: 9, color: "gold", op: 1 - ease(t, 9600, 10400) })}
        <g opacity={tri}>
          {d.label([C[0], C[1] - 34], "C", { size: 36 })}
          {d.label([A[0] - 30, A[1] + 20], "A", { size: 36 })}
          {d.label([B[0] + 30, B[1] + 20], "B", { size: 36 })}
        </g>
        {d.eq(700, 250, "*CA* = *CB*", { size: 42, op: eqs, color: "teal" })}
        {d.eq(700, 320, "⇒ ∠*A* = ∠*B*", { size: 42, op: ang, color: "coral" })}
      </g>
    );
  },
};

/* ══════════ 03 평행사변형 ══════════ */
const paraArt = {
  title: "종이 뭉치 옆으로 밀기",
  dur: 13200,
  caps: [[0, "반듯한 종이 뭉치 — 직사각형"], [3000, "옆으로 밀면?"], [6200, "평행사변형이 됐어요"], [9400, "반대로 밀어도 마찬가지 — 평행은 그대로"]],
  draw(t, d) {
    const x = 320, y = 470, w = 320, h = 250;
    const sh = 120 * ease(t, 3300, 5900) - 240 * ease(t, 9600, 12200);
    const push = ease(t, 3000, 3600) * (1 - ease(t, 5900, 6300));
    const back = ease(t, 9400, 9900) * (1 - ease(t, 12200, 12600));
    const par = ease(t, 6300, 7400);
    const TL = [x + sh, y - h], TR = [x + w + sh, y - h], BL = [x, y], BR = [x + w, y];
    return (
      <g>
        {d.line([[150, y + 2], [810, y + 2]], { color: "soft", w: 3 })}
        {P.PaperStack(d, [x, y], w, h, { shear: sh, n: 12 })}
        {P.Hand(d, [x - 18 + sh * 0.5, y - h * 0.5], 120, { rot: 180, op: push })}
        {P.Hand(d, [x + w + 18 + sh * 0.5, y - h * 0.5], 120, { rot: 0, op: back })}
        <g opacity={par}>
          {d.line([TL, TR], { color: "gold", w: 5 })}
          {d.line([BL, BR], { color: "gold", w: 5 })}
          {d.line([BL, TL], { color: "teal", w: 5 })}
          {d.line([BR, TR], { color: "teal", w: 5 })}
          {d.word([x + w / 2 + sh / 2, y - h - 46], "위아래 ∥   양옆 ∥", { size: 36, color: "gold" })}
        </g>
      </g>
    );
  },
};
const chev = (d, p, q, n, color) => {
  const m = mid(p, q), v = sub2(q, p), L = len2(v), u = [v[0] / L, v[1] / L], w = [-u[1], u[0]];
  return Array.from({ length: n }, (_, i) => {
    const c = add2(m, mul2(u, (i - (n - 1) / 2) * 13));
    return <g key={i}>{d.line([add2(sub2(c, mul2(u, 9)), mul2(w, 9)), add2(c, mul2(u, 3)), sub2(sub2(c, mul2(u, 9)), mul2(w, 9))], { color, w: 3 })}</g>;
  });
};
const paraMath = {
  title: "밀어도 평행은 그대로 — 평행사변형",
  dur: 13600,
  caps: [[0, "반듯한 직사각형"], [3000, "옆으로 밀면 평행사변형"], [6600, "마주 보는 변은 여전히 평행"], [10000, "길이도 그대로"]],
  draw(t, d) {
    const x = 150, y = 470, w = 300, h = 220;
    const sh = 130 * ease(t, 3200, 5800);
    const A = [x + sh, y - h], Dd = [x + w + sh, y - h], Bp = [x, y], Cp = [x + w, y];
    const par = ease(t, 6700, 7800), len = ease(t, 10100, 11200);
    return (
      <g>
        {d.poly([A, Dd, Cp, Bp], { fill: "pig:lapis", fo: 0.12, w: 3.6, p: ease(t, 200, 1900, E.out) })}
        {d.right(Bp, Cp, A, { op: 1 - ease(t, 3200, 3800) })}
        <g opacity={par}>
          {chev(d, A, Dd, 2, "gold")}{chev(d, Bp, Cp, 2, "gold")}
          {chev(d, Bp, A, 1, "teal")}{chev(d, Cp, Dd, 1, "teal")}
        </g>
        <g opacity={len}>
          {d.ticks(A, Dd, 2, { color: "coral" })}{d.ticks(Bp, Cp, 2, { color: "coral" })}
          {d.ticks(Bp, A, 1, { color: "coral" })}{d.ticks(Cp, Dd, 1, { color: "coral" })}
        </g>
        {d.label([A[0] - 14, A[1] - 30], "A", { size: 34 })}
        {d.label([Bp[0] - 30, Bp[1] + 18], "B", { size: 34 })}
        {d.label([Cp[0] + 30, Cp[1] + 18], "C", { size: 34 })}
        {d.label([Dd[0] + 22, Dd[1] - 28], "D", { size: 34 })}
        {d.eq(680, 210, "*AD* ∥ *BC*", { size: 40, op: par, color: "gold" })}
        {d.eq(680, 270, "*AB* ∥ *DC*", { size: 40, op: par, color: "teal" })}
        {d.eq(680, 350, "*AD* = *BC*", { size: 40, op: len, color: "coral" })}
        {d.eq(680, 410, "*AB* = *DC*", { size: 40, op: len, color: "coral" })}
      </g>
    );
  },
};

/* ══════════ 10 피타고라스 정리 ══════════ */
const pythArt = {
  title: "이집트 밧줄 — 매듭이 만드는 직각",
  dur: 14000,
  caps: [[0, "매듭 12개 밧줄과 말뚝 셋"], [3200, "4칸, 3칸, 5칸으로 팽팽히 당기면"], [7200, "말뚝 자리에 완벽한 직각!"], [10400, "3² + 4² = 5² — 밧줄이 만드는 직각"]],
  draw(t, d) {
    const u = 82, O = [300, 500];
    const Pa = O, Pb = [O[0] + 4 * u, O[1]], Pc = [O[0], O[1] - 3 * u];
    const pull = ease(t, 3300, 6800);
    // 처음엔 느슨하게 늘어진 줄 → 세 변으로 팽팽히
    const slack = (p, q, k) => { const m = mid(p, q); return [p, [m[0], m[1] + 60 * (1 - k)], q]; };
    const right = ease(t, 7300, 8400), eq = ease(t, 10500, 11800);
    const side = (p, q, n, k) => {
      const pts = slack(p, q, k);
      return <g>{d.curve(pts, { color: "pig:ochre", w: 9 })}{Array.from({ length: n + 1 }, (_, i) => {
        const s = i / n, a = s < 0.5 ? mix2(pts[0], pts[1], s * 2) : mix2(pts[1], pts[2], s * 2 - 1);
        return <g key={i}>{d.circle(a, 7, { fill: "pig:ochre", color: "line", w: 2 })}</g>;
      })}</g>;
    };
    return (
      <g>
        {d.line([[90, 524], [880, 524]], { color: "soft", w: 3, p: ease(t, 0, 900) })}
        {[150, 230, 470, 560, 700, 790, 840].map((x, i) => <g key={i}>{d.line([[x, 540 + (i % 3) * 9], [x + 14, 538 + (i % 3) * 9]], { color: "soft", w: 2, op: 0.5 })}</g>)}
        {d.wash([Pa, Pb, Pc], { color: "gold", op: right * 0.8 })}
        {side(Pa, Pb, 4, pull)}{side(Pa, Pc, 3, pull)}{side(Pc, Pb, 5, pull)}
        {[Pa, Pb, Pc].map((p, i) => <g key={i}>{P.Stake(d, [p[0], p[1] + 22], 52)}</g>)}
        {d.right(Pa, Pb, Pc, { s: 30, color: "ju", w: 4, op: right })}
        <g opacity={ease(t, 3400, 4400)}>
          {d.label([mid(Pa, Pb)[0], Pa[1] + 64], "4칸", { size: 32, color: "gold" })}
          {d.label([Pa[0] - 62, mid(Pa, Pc)[1]], "3칸", { size: 32, color: "gold" })}
          {d.label([mid(Pc, Pb)[0] + 40, mid(Pc, Pb)[1] - 30], "5칸", { size: 32, color: "gold" })}
        </g>
        {d.eq(640, 200, "3² + 4² = 5²", { size: 50, op: eq, color: "gold" })}
        {d.eq(640, 262, "9 + 16 = 25", { size: 40, op: eq, color: "ink" })}
      </g>
    );
  },
};
const pythMath = {
  title: "3-4-5 밧줄이 만드는 직각",
  dur: 15000,
  caps: [[0, "직각삼각형의 세 변 3, 4, 5"], [3000, "각 변 위에 정사각형을 그리면"], [7000, "작은 두 정사각형 9 + 16"], [10600, "큰 정사각형 25와 같아요 — 3² + 4² = 5²"]],
  draw(t, d) {
    const u = 40, A = [330, 430], Bv = [A[0] + 4 * u, A[1]], Cv = [A[0], A[1] - 3 * u];
    const tri = ease(t, 200, 1600, E.out), sq = ease(t, 3200, 6200);
    const cnt = ease(t, 7000, 10000), big = ease(t, 10700, 12400);
    // 정사각형: 변 바깥쪽
    const sqOn = (p, q, k) => { const v = sub2(q, p), n = [v[1], -v[0]]; return [p, q, add2(q, mul2(n, k)), add2(p, mul2(n, k))]; };
    const S4 = sqOn(Bv, A, 1), S3 = sqOn(A, Cv, 1), S5 = sqOn(Cv, Bv, 1);
    const grid = (Q, n, color, k) => {
      const out = [];
      for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
        const idx = i * n + j;
        if (idx >= Math.round(n * n * k)) continue;
        const a = (s1, s2) => add2(add2(Q[0], mul2(sub2(Q[1], Q[0]), s1 / n)), mul2(sub2(Q[3], Q[0]), s2 / n));
        out.push(<g key={idx}>{d.poly([a(i, j), a(i + 1, j), a(i + 1, j + 1), a(i, j + 1)], { fill: color, fo: 0.32, color, w: 1.4 })}</g>);
      }
      return out;
    };
    return (
      <g>
        <g opacity={sq}>
          {d.poly(S4, { color: "sky", w: 3 })}{d.poly(S3, { color: "teal", w: 3 })}{d.poly(S5, { color: "coral", w: 3 })}
        </g>
        {grid(S3, 3, "teal", cnt)}{grid(S4, 4, "sky", cnt)}
        {grid(S5, 5, "coral", big)}
        {d.poly([A, Bv, Cv], { fill: "gold", fo: 0.2, w: 3.6, p: tri })}
        {d.right(A, Bv, Cv, { s: 18, op: tri })}
        <g opacity={tri}>
          {d.label([mid(A, Bv)[0], A[1] - 22], "4", { size: 30 })}
          {d.label([A[0] + 22, mid(A, Cv)[1] + 6], "3", { size: 30 })}
          {d.label([mid(Cv, Bv)[0] - 14, mid(Cv, Bv)[1] + 4], "5", { size: 30 })}
        </g>
        {d.label(mid(S3[0], S3[2]), "9", { size: 36, color: "teal", op: ease(t, 9200, 9800) })}
        {d.label(mid(S4[0], S4[2]), "16", { size: 36, color: "sky", op: ease(t, 9200, 9800) })}
        {d.label(mid(S5[0], S5[2]), "25", { size: 40, color: "coral", op: ease(t, 12000, 12600) })}
        {d.eq(640, 180, "3² + 4²", { size: 46, op: cnt })}
        {d.eq(640, 245, "= 9 + 16", { size: 42, op: cnt, color: "soft" })}
        {d.eq(640, 320, "= 25 = 5²", { size: 46, op: big, color: "coral" })}
      </g>
    );
  },
};


/* ══════════ 도형 계산 도우미 ══════════ */
const circum = (A, B, C) => {
  const d = 2 * (A[0] * (B[1] - C[1]) + B[0] * (C[1] - A[1]) + C[0] * (A[1] - B[1]));
  const sq = (p) => p[0] * p[0] + p[1] * p[1];
  const x = (sq(A) * (B[1] - C[1]) + sq(B) * (C[1] - A[1]) + sq(C) * (A[1] - B[1])) / d;
  const y = (sq(A) * (C[0] - B[0]) + sq(B) * (A[0] - C[0]) + sq(C) * (B[0] - A[0])) / d;
  return [x, y];
};
const dist = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]);
const incen = (A, B, C) => {
  const a = dist(B, C), b = dist(C, A), c = dist(A, B), sm = a + b + c;
  return [(a * A[0] + b * B[0] + c * C[0]) / sm, (a * A[1] + b * B[1] + c * C[1]) / sm];
};
const foot = (P, A, B) => {
  const v = sub2(B, A), k = ((P[0] - A[0]) * v[0] + (P[1] - A[1]) * v[1]) / (v[0] * v[0] + v[1] * v[1]);
  return add2(A, mul2(v, k));
};
const lerp2 = (p, q, k) => [lerp(p[0], q[0], k), lerp(p[1], q[1], k)];
const morph = (shapes, ks) => shapes[0].map((_, i) => {
  let p = shapes[0][i];
  for (let j = 1; j < shapes.length; j++) p = lerp2(p, shapes[j][i], ks[j - 1]);
  return p;
});

/* ══════════ 02 외심과 내심 ══════════ */
const OI = (() => {
  const A = [250, 480], B = [640, 480], C = [350, 175];
  const O = circum(A, B, C), I = incen(A, B, C);
  return { A, B, C, O, R: dist(O, A), I, r: dist(I, foot(I, A, B)) };
})();
const oiArt = {
  title: "밖에서 두르는 원, 안에서 닿는 원",
  dur: 14400,
  caps: [[0, "삼각형 하나"], [2600, "세 꼭짓점을 지나는 원 — 그 중심이 외심"], [6600, "세 변에 닿는 원 — 그 중심이 내심"], [10600, "이름은 닮았지만 정반대"]],
  draw(t, d) {
    const { A, B, C, O, R, I, r } = OI;
    const tri = ease(t, 200, 1800, E.out), outer = ease(t, 2800, 5200), inner = ease(t, 6800, 9200);
    const both = ease(t, 10700, 11800);
    return (
      <g>
        {d.poly([A, B, C], { fill: "pig:paper", k: 0.16, p: tri, w: 3.6 })}
        {[[A, "pig:red"], [B, "pig:lapis"], [C, "pig:verdi"]].map(([V, c], i) => <g key={i}>{d.circle(V, 15, { fill: c, k: 0.8, color: "line", w: 1.6, p: tri })}</g>)}
        {d.circle(O, R, { p: outer, color: "gold", w: 3.4, a0: 210 })}
        <g opacity={ease(t, 4600, 5600)}>
          {[A, B, C].map((V, i) => <g key={i}>{d.line([O, V], { color: "gold", w: 2, dash: "7 7" })}</g>)}
          {d.dot(O, { r: 8, color: "gold" })}
          {d.word([O[0] + 70, O[1] + 4], "외심", { size: 34, color: "gold" })}
        </g>
        {d.circle(I, r, { p: inner, color: "teal", w: 3.4, a0: 270 })}
        <g opacity={ease(t, 8600, 9600)}>
          {[[A, B], [B, C], [C, A]].map(([P1, P2], i) => <g key={i}>{d.line([I, foot(I, P1, P2)], { color: "teal", w: 2, dash: "6 6" })}</g>)}
          {d.dot(I, { r: 8, color: "teal" })}
          {d.word([I[0] - 4, I[1] + 40], "내심", { size: 32, color: "teal" })}
        </g>
        <g opacity={both}>
          {d.word([790, 220], "외심", { size: 40, color: "gold" })}
          {d.word([790, 262], "꼭짓점을 지나는 원", { size: 26, color: "soft" })}
          {d.word([790, 352], "내심", { size: 40, color: "teal" })}
          {d.word([790, 394], "변에 닿는 원", { size: 26, color: "soft" })}
        </g>
      </g>
    );
  },
};
const oiMath = {
  title: "외심(외접원) vs 내심(내접원)",
  dur: 15600,
  caps: [[0, "삼각형 ABC"], [2400, "세 변의 수직이등분선은 한 점 O에서 만나요 — 외심"], [6400, "OA = OB = OC 이니 O를 중심으로 세 꼭짓점을 지나는 원 — 외접원"], [9400, "세 내각의 이등분선은 한 점 I에서 만나요 — 내심, 세 변에 닿는 원 — 내접원"]],
  draw(t, d) {
    const { A, B, C, O, R, I, r } = OI;
    const tri = ease(t, 200, 1600, E.out);
    const pb = (P1, P2, a, b) => {      // 변 P1P2 의 수직이등분선(조금 길게)
      const m = mid(P1, P2), v = sub2(P2, P1), n = mul2([-v[1], v[0]], 1 / len2(v));
      return d.line([add2(m, mul2(n, -a)), add2(m, mul2(n, b))], { color: "gold", w: 2.4, dash: "9 7", p: 1 });
    };
    const k1 = ease(t, 2500, 4800), k2 = ease(t, 6500, 8200), k3 = ease(t, 9500, 12000), k4 = ease(t, 12000, 13600);
    const bis = (V, P1, P2) => { const u1 = mul2(sub2(P1, V), 1 / dist(P1, V)), u2 = mul2(sub2(P2, V), 1 / dist(P2, V)); const u = add2(u1, u2); return [V, add2(V, mul2(u, (dist(V, I) * 1.25) / len2(u)))]; };
    return (
      <g>
        {d.poly([A, B, C], { fill: "pig:lapis", fo: 0.1, p: tri, w: 3.4 })}
        <g opacity={k1}>
          {pb(A, B, 60, 330)}{pb(B, C, 90, 300)}{pb(C, A, 130, 230)}
          {[[A, B], [B, C], [C, A]].map(([P1, P2], i) => <g key={i}>{d.right(mid(P1, P2), P2, O, { s: 14, color: "gold", op: 0.9 })}</g>)}
          {d.dot(O, { r: 8, color: "gold" })}{d.label([O[0] + 24, O[1] - 20], "O", { size: 32, color: "gold" })}
        </g>
        <g opacity={k2}>
          {d.circle(O, R, { color: "gold", w: 3, p: k2, a0: 220 })}
          {[A, B, C].map((V, i) => <g key={i}>{d.line([O, V], { color: "gold", w: 2.6 })}{d.ticks(O, V, 1, { color: "gold" })}</g>)}
        </g>
        <g opacity={k3}>
          {[[A, B, C], [B, C, A], [C, A, B]].map(([V, P1, P2], i) => <g key={i}>{d.line(bis(V, P1, P2), { color: "teal", w: 2.4, dash: "8 7" })}</g>)}
          {d.dot(I, { r: 8, color: "teal" })}{d.label([I[0] + 6, I[1] + 34], "I", { size: 32, color: "teal" })}
        </g>
        <g opacity={k4}>
          {d.circle(I, r, { color: "teal", w: 3, p: k4, a0: 270 })}
          {[[A, B], [B, C], [C, A]].map(([P1, P2], i) => <g key={i}>{d.line([I, foot(I, P1, P2)], { color: "teal", w: 2.4 })}</g>)}
        </g>
        <g opacity={tri}>
          {d.label([A[0] - 28, A[1] + 18], "A", { size: 32 })}{d.label([B[0] + 28, B[1] + 18], "B", { size: 32 })}{d.label([C[0], C[1] - 30], "C", { size: 32 })}
        </g>
        {d.eq(940, 58, "외심 O : *OA* = *OB* = *OC*", { size: 28, color: "gold", op: k2, anchor: "end" })}
        {d.eq(940, 102, "내심 I : 세 변까지 거리가 같다", { size: 28, color: "teal", op: k4, anchor: "end" })}
      </g>
    );
  },
};

/* ══════════ 04 여러 가지 사각형 ══════════ */
const QS = {
  para: [[270, 190], [190, 450], [500, 450], [580, 190]],
  rect: [[210, 190], [210, 450], [550, 450], [550, 190]],
  rhom: [[325, 205], [190, 450], [460, 450], [595, 205]],
  sq: [[240, 190], [240, 450], [500, 450], [500, 190]],
};
const qState = (t) => {
  const k1 = ease(t, 3300, 5600), k2 = ease(t, 6900, 9200), k3 = ease(t, 10500, 12800);
  return { pts: morph([QS.para, QS.rect, QS.rhom, QS.sq], [k1, k2, k3]), k1, k2, k3 };
};
const quadMarks = (d, Q, t, k1, k2, k3) => {
  const [A, B, Cc, D] = Q;
  const rightO = (k1 > 0.98 ? 1 : 0) * (1 - ease(t, 6900, 7300)) + ease(t, 12600, 13200);
  const eqO = ease(t, 9000, 9600);
  return (
    <g>
      {[[A, B, Cc], [B, Cc, D], [Cc, D, A], [D, A, B]].map(([P0, V, P2], i) => <g key={i}>{d.right(V, P0, P2, { s: 18, color: "ju", op: rightO })}</g>)}
      <g opacity={eqO}>{[[A, B], [B, Cc], [Cc, D], [D, A]].map(([P1, P2], i) => <g key={i}>{d.ticks(P1, P2, 1, { color: "teal" })}</g>)}</g>
    </g>
  );
};
const quadArt = {
  title: "못 네 개 옮기기",
  dur: 15400,
  caps: [[0, "못 네 개에 실을 걸면 평행사변형"], [3200, "못을 옮겨 각을 90°로 — 직사각형"], [6800, "이웃한 변을 같게 — 마름모"], [10400, "둘 다 하면 정사각형 — 물려받은 성질은 그대로"]],
  draw(t, d) {
    const { pts, k1, k2, k3 } = qState(t);
    const str = ease(t, 300, 2300);
    const names = [["평행사변형", 0, 3200], ["직사각형", 3200, 6800], ["마름모", 6800, 10400], ["정사각형", 10400, 99999]];
    return (
      <g>
        {d.poly(pts, { color: "pig:ochre", w: 4, p: str })}
        {quadMarks(d, pts, t, k1, k2, k3)}
        {pts.map((q, i) => <g key={i}>{P.Nail(d, q, 30)}</g>)}
        {names.map(([nm, a, b], i) => <g key={i}>{d.word([780, 330], nm, { size: 46, color: "gold", op: ease(t, a + 200, a + 900) * (1 - ease(t, b - 300, b)) })}</g>)}
      </g>
    );
  },
};
const quadMath = {
  title: "평행사변형 → 직사각형 · 마름모 → 정사각형",
  dur: 15400,
  caps: [[0, "평행사변형 — 두 쌍의 대변이 평행"], [3200, "한 내각을 90°로 — 직사각형"], [6800, "이웃한 두 변을 같게 — 마름모"], [10400, "둘 다 — 정사각형, 성질은 그대로 물려받아요"]],
  draw(t, d) {
    const { pts, k1, k2, k3 } = qState(t);
    const tree = ease(t, 12900, 13800);
    const box = (x, y, s, on, c) => <g>{d.plate(x - 74, y - 26, 148, 52, { color: on ? c : "soft", op: 1 })}{d.word([x, y], s, { size: 25, color: on ? c : "soft", halo: false })}</g>;
    return (
      <g>
        {d.poly(pts, { fill: "pig:lapis", fo: 0.12, w: 3.6, p: ease(t, 200, 1800, E.out) })}
        {quadMarks(d, pts, t, k1, k2, k3)}
        {box(800, 120, "평행사변형", t < 3200 || tree > 0, "gold")}
        {box(722, 240, "직사각형", (t >= 3200 && t < 6800) || tree > 0, "coral")}
        {box(880, 240, "마름모", (t >= 6800 && t < 10400) || tree > 0, "teal")}
        {box(800, 360, "정사각형", t >= 10400, "lilac")}
        <g opacity={0.5 + 0.5 * tree}>
          {d.line([[780, 146], [736, 214]], { color: "soft", w: 2 })}{d.line([[820, 146], [866, 214]], { color: "soft", w: 2 })}
          {d.line([[736, 266], [780, 334]], { color: "soft", w: 2 })}{d.line([[866, 266], [820, 334]], { color: "soft", w: 2 })}
        </g>
      </g>
    );
  },
};

/* ══════════ 05 닮은 도형 — 사진 확대 ══════════ */
const photoArt = {
  title: "사진 확대 — 모양은 그대로",
  dur: 13600,
  caps: [[0, "사진 한 장"], [3000, "확대하면?"], [6400, "길이는 2배, 모양(각)은 그대로"], [10000, "일정한 비율로 확대 · 축소한 관계 — 닮음 ∽"]],
  draw(t, d) {
    const k = ease(t, 3200, 6000);
    const w0 = 170, h0 = 119, sc = lerp(1, 2, k);
    const c0 = [210, 320], c1 = lerp2(c0, [560, 320], k);
    const lab = ease(t, 6500, 7600), sim = ease(t, 10100, 11200);
    return (
      <g>
        {k > 0 && P.Photo(d, c0, w0, h0, { op: 0.45 })}
        {P.Photo(d, c1, w0 * sc, h0 * sc)}
        {d.line([[c0[0] - w0 / 2, c0[1] - h0 / 2], [c1[0] - (w0 * sc) / 2, c1[1] - (h0 * sc) / 2]], { color: "soft", w: 1.6, dash: "5 7", op: k * 0.8 })}
        {d.line([[c0[0] + w0 / 2, c0[1] + h0 / 2], [c1[0] + (w0 * sc) / 2, c1[1] + (h0 * sc) / 2]], { color: "soft", w: 1.6, dash: "5 7", op: k * 0.8 })}
        <g opacity={lab}>
          {d.label([c0[0], c0[1] + h0 / 2 + 30], "2", { size: 30, color: "gold" })}
          {d.label([c0[0] - w0 / 2 - 28, c0[1]], "1.4", { size: 26, color: "gold" })}
          {d.label([c1[0], c1[1] + h0 + 32], "4", { size: 32, color: "gold" })}
          {d.label([c1[0] + w0 + 36, c1[1]], "2.8", { size: 28, color: "gold" })}
        </g>
        {d.word([480, 590], "닮음  ∽", { size: 44, color: "gold", op: sim })}
      </g>
    );
  },
};
const photoMath = {
  title: "길이는 비율로, 각은 그대로 — 닮음",
  dur: 13600,
  caps: [[0, "가로 2, 세로 1.4인 직사각형"], [3000, "2배로 확대"], [6400, "길이는 모두 2배, 네 각은 그대로 90°"], [10000, "닮음 ∽ — 대응하는 길이의 비가 일정"]],
  draw(t, d) {
    const u = 70, k = ease(t, 3200, 6000);
    const O = [120, 470];
    const R = (w, h) => [[O[0], O[1]], [O[0] + w * u, O[1]], [O[0] + w * u, O[1] - h * u], [O[0], O[1] - h * u]];
    const small = R(2, 1.4), big = R(lerp(2, 4, k), lerp(1.4, 2.8, k));
    const lab = ease(t, 6500, 7600), sim = ease(t, 10100, 11200);
    return (
      <g>
        {Array.from({ length: 9 }, (_, i) => <line key={`v${i}`} x1={O[0] + i * u} y1={O[1]} x2={O[0] + i * u} y2={O[1] - 3.4 * u} stroke={d.C.grid} strokeWidth={1.4} />)}
        {Array.from({ length: 4 }, (_, i) => <line key={`h${i}`} x1={O[0]} y1={O[1] - i * u} x2={O[0] + 8 * u} y2={O[1] - i * u} stroke={d.C.grid} strokeWidth={1.4} />)}
        {d.poly(big, { fill: "pig:lapis", fo: 0.14, w: 3.4, color: "sky" })}
        {d.poly(small, { fill: "gold", fo: 0.18, w: 3.4, color: "gold" })}
        <g opacity={lab}>
          {[small, big].map((Q, j) => <g key={j}>{[0, 1, 2, 3].map((i) => <g key={i}>{d.right(Q[i], Q[(i + 1) % 4], Q[(i + 3) % 4], { s: 14, color: j ? "sky" : "gold" })}</g>)}</g>)}
          {d.label([O[0] + u, O[1] + 30], "2", { size: 30, color: "gold" })}
          {d.label([O[0] + 2 * u + 32, O[1] - 0.7 * u], "1.4", { size: 26, color: "gold" })}
          {d.label([O[0] + 2 * u + 70, O[1] + 30], "4", { size: 30, color: "sky" })}
          {d.label([O[0] + 4 * u + 34, O[1] - 2.2 * u], "2.8", { size: 26, color: "sky" })}
        </g>
        {d.eq(690, 200, "2 : 4 = 1 : 2", { size: 38, op: sim })}
        {d.eq(690, 260, "1.4 : 2.8 = 1 : 2", { size: 38, op: sim })}
        {d.eq(690, 340, "닮음 ∽", { size: 44, color: "gold", op: sim })}
      </g>
    );
  },
};

/* ══════════ 05 닮은 도형 — 대응점 ══════════ */
const PR = (() => {
  const A = [150, 250], B = [110, 400], C = [300, 400];
  const S = [380, 0], k = 2;
  const big = [A, B, C].map((p) => [B[0] + S[0] + (p[0] - B[0]) * k, 520 + (p[1] - 400) * k]);
  return { A, B, C, A2: big[0], B2: big[1], C2: big[2] };
})();
const prDraw = (t, d, math) => {
  const { A, B, C, A2, B2, C2 } = PR;
  const grow = ease(t, 300, 2800);
  const sm = [A, B, C], bg = [A2, B2, C2];
  const cur = sm.map((p, i) => lerp2(p, bg[i], grow));
  const arr = (i, a) => ease(t, a, a + 900);
  const cols = ["coral", "sky", "teal"];
  const names = [["A", "A′"], ["B", "B′"], ["C", "C′"]];
  const off = [[-10, -34], [-30, 20], [30, 20]];
  return (
    <g>
      {d.poly(sm, { fill: math ? "gold" : "pig:paper", fo: math ? 0.16 : undefined, k: 0.18, w: 3.2 })}
      {d.poly(cur, { fill: math ? "pig:lapis" : "pig:paper", fo: math ? 0.1 : undefined, k: 0.14, w: 3.2, op: grow > 0.02 ? 1 : 0 })}
      {!math && [0, 1, 2].map((i) => <g key={i}>{d.circle(sm[i], 11, { fill: ["pig:red", "pig:lapis", "pig:verdi"][i], k: 0.8, color: "line", w: 1.4 })}{d.circle(cur[i], 15, { fill: ["pig:red", "pig:lapis", "pig:verdi"][i], k: 0.8, color: "line", w: 1.4, p: grow > 0.02 ? 1 : 0 })}</g>)}
      {[0, 1, 2].map((i) => <g key={i}>{d.arrow(sm[i], lerp2(sm[i], bg[i], 0.92), { color: cols[i], w: 2.6, dash: "8 7", op: arr(i, 6700 + i * 500) })}</g>)}
      {[0, 1, 2].map((i) => <g key={`l${i}`} opacity={ease(t, 6700 + i * 500, 7300 + i * 500)}>
        {d.label(add2(sm[i], off[i]), names[i][0], { size: 30, color: cols[i] })}
        {d.label(add2(bg[i], mul2(off[i], 1.2)), names[i][1], { size: 32, color: cols[i] })}
      </g>)}
      {d.eq(40, 548, "△*ABC* ∽ △*A*′*B*′*C*′", { size: 38, color: "gold", op: ease(t, 10000, 11000) })}
      {d.eq(40, 598, "이름의 순서 = 짝의 순서", { size: 26, color: "soft", op: ease(t, 10600, 11600) })}
    </g>
  );
};
const prArt = { title: "대응점의 짝 이름", dur: 13600,
  caps: [[0, "작은 삼각형을 2배로 키우면"], [3200, "모양은 그대로, 크기만 달라져요"], [6600, "같은 색 모서리끼리 짝 — A↔A′, B↔B′, C↔C′"], [9900, "△ABC ∽ △A′B′C′ — 이름의 순서가 곧 대응표"]],
  draw: (t, d) => prDraw(t, d, false) };
const prMath = { title: "두 배로 닮은 두 삼각형 — 대응하는 꼭짓점에 ′", dur: 13600,
  caps: [[0, "작은 삼각형을 2배로 키우면"], [3200, "모양은 그대로, 크기만 달라져요"], [6600, "대응점끼리 짝 — A↔A′, B↔B′, C↔C′"], [9900, "△ABC ∽ △A′B′C′ — 이름의 순서가 곧 대응표"]],
  draw: (t, d) => prDraw(t, d, true) };

/* ══════════ 06 그림자로 나무 높이 ══════════ */
const SH = (() => {
  const g = 500, u = 68;                     // 1m = 68px
  const kx = 160, kh = 1.6 * u, ks = 2 * u;  // 사람: 키 1.6m, 그림자 2m
  const tx = 450, th = 4 * u, ts = 5 * u;    // 나무: 그림자 5m → 높이 4m
  return { g, u, kx, kh, ks, tx, th, ts };
})();
const shadowArt = {
  title: "그림자로 나무 높이 재기",
  dur: 14400,
  caps: [[0, "같은 시각, 같은 해 아래"], [3000, "사람과 그림자, 나무와 그림자"], [6600, "햇빛은 평행 — 두 삼각형은 각이 같아요"], [10200, "닮음이니 비가 같다 — 나무 높이를 잴 수 있어요"]],
  draw(t, d) {
    const { g, kx, kh, ks, tx, th, ts } = SH;
    const sh = ease(t, 3100, 5400), ray = ease(t, 6700, 8600), ratio = ease(t, 10300, 11500);
    const kTop = [kx, g - kh], tTop = [tx, g - th];
    return (
      <g>
        {P.Sun(d, [90, 90], 70, { spin: t / 80 })}
        {d.line([[40, g], [930, g]], { color: "soft", w: 3 })}
        {d.line([[kx, g], [kx + ks * sh, g]], { color: "pig:dark", w: 14, op: 0.8 })}
        {d.line([[tx, g], [tx + ts * sh, g]], { color: "pig:dark", w: 14, op: 0.8 })}
        {P.Kid(d, [kx, g], kh * 1.06)}
        {P.Tree(d, [tx, g], th * 1.04)}
        <g opacity={ray}>
          {d.line([kTop, [kx + ks, g]], { color: "gold", w: 2.6, dash: "10 8" })}
          {d.line([tTop, [tx + ts, g]], { color: "gold", w: 2.6, dash: "10 8" })}
          {d.wash([[kx, g], kTop, [kx + ks, g]], { color: "gold", op: 1 })}
          {d.wash([[tx, g], tTop, [tx + ts, g]], { color: "gold", op: 1 })}
          {d.angle([kx + ks, g], [kx, g], kTop, { r: 34, color: "ju" })}
          {d.angle([tx + ts, g], [tx, g], tTop, { r: 34, color: "ju" })}
        </g>
        <g opacity={ratio}>
          {d.label([kx - 46, g - kh / 2], "1.6", { size: 28, color: "gold" })}
          {d.label([kx + ks / 2, g + 30], "2", { size: 28, color: "gold" })}
          {d.label([tx + ts / 2, g + 30], "5", { size: 28, color: "gold" })}
          {d.label([tx - 44, g - th / 2], "?", { size: 34, color: "ju" })}
          {d.eq(560, 140, "1.6 : 2 = ? : 5", { size: 38, color: "ink" })}
          {d.eq(560, 196, "? = 4 m", { size: 38, color: "gold" })}
        </g>
      </g>
    );
  },
};
const shadowMath = {
  title: "닮음비로 나무 높이 재기",
  dur: 15000,
  caps: [[0, "키 1.6 m인 사람의 그림자 2 m, 같은 때 나무의 그림자 5 m"], [3600, "햇빛은 평행 — 두 직각삼각형은 각이 같아 닮음(AA)"], [7600, "대응하는 변의 비가 같다 — 1.6 : 2 = h : 5"], [11000, "h = 4 — 나무 높이 4 m"]],
  draw(t, d) {
    const { g, u, kx, kh, ks, tx, th, ts } = SH;
    const tri = ease(t, 200, 2200), sim = ease(t, 3700, 5600), eq = ease(t, 7700, 8800), ans = ease(t, 11100, 12200);
    const K = [[kx, g], [kx, g - kh], [kx + ks, g]], T = [[tx, g], [tx, g - th], [tx + ts, g]];
    return (
      <g>
        {d.line([[60, g], [920, g]], { color: "soft", w: 2.4 })}
        {d.poly(K, { fill: "gold", fo: 0.14, w: 3.2, p: tri })}
        {d.poly(T, { fill: "pig:lapis", fo: 0.12, w: 3.2, p: tri })}
        {d.right(K[0], K[1], K[2], { s: 14, op: tri })}
        {d.right(T[0], T[1], T[2], { s: 16, op: tri })}
        <g opacity={sim}>
          {d.angle(K[2], K[0], K[1], { r: 36, color: "coral", fo: 0.25 })}
          {d.angle(T[2], T[0], T[1], { r: 36, color: "coral", fo: 0.25 })}
          {d.line([[kx + ks + 60, g - 60 * kh / ks], [kx - 60, g - kh - 60 * kh / ks]], { color: "gold", w: 1.8, dash: "6 8", op: 0.7 })}
        </g>
        <g opacity={tri}>
          {d.label([kx - 40, g - kh / 2], "1.6", { size: 28 })}
          {d.label([kx + ks / 2, g + 30], "2", { size: 28 })}
          {d.label([tx + ts / 2, g + 30], "5", { size: 28 })}
          {d.label([tx - 34, g - th / 2], ans > 0.5 ? "4" : "*h*", { size: 32, color: ans > 0.5 ? "gold" : "ink" })}
        </g>
        {d.eq(560, 130, "1.6 : 2 = *h* : 5", { size: 38, op: eq })}
        {d.eq(560, 190, "2*h* = 8", { size: 36, op: ans, color: "soft" })}
        {d.eq(560, 250, "*h* = 4 (m)", { size: 40, op: ans, color: "gold" })}
      </g>
    );
  },
};

/* ══════════ 07 평행선과 선분의 길이의 비 ══════════ */
const PL = { A: [330, 130], B: [150, 500], C: [610, 500] };
const plAt = (t) => lerp(1 / 3, 2 / 3, ease(t, 6800, 9200));   // 자(DE)가 AB 의 1/3 자리 → 2/3 자리로 내려간다
const plDraw = (t, d, math) => {
  const { A, B, C } = PL;
  const k = plAt(t);                                  // AD : AB = k
  const D = lerp2(A, B, k), Ee = lerp2(A, C, k);
  const show = ease(t, 2600, 3600);
  const rest = 1 - Math.min(ease(t, 6600, 7000), 1 - ease(t, 9200, 9700));   // 자가 움직이는 동안은 비를 감춘다
  const ad = k < 0.5 ? 1 : 2, db = 3 - ad;
  const lab = (x) => `${x}`;
  return (
    <g>
      {d.poly([A, B, C], { fill: math ? "pig:lapis" : "pig:paper", fo: math ? 0.1 : undefined, k: 0.14, w: 3.4, p: ease(t, 200, 1600, E.out) })}
      {!math && P.Ruler(d, mid(D, Ee), dist(D, Ee) + 120, { rot: 0, th: 24, op: ease(t, 1000, 1800) })}
      {d.line([D, Ee], { color: "gold", w: 4, op: ease(t, 1000, 1800) })}
      <g opacity={show}>
        {d.line([A, D], { color: "coral", w: 6 })}{d.line([D, B], { color: "sky", w: 6 })}
        {d.line([A, Ee], { color: "coral", w: 6 })}{d.line([Ee, C], { color: "sky", w: 6 })}
        {d.dot(D, { r: 7, color: "gold" })}{d.dot(Ee, { r: 7, color: "gold" })}
        {d.label([D[0] - 30, D[1] - 6], "D", { size: 30 })}{d.label([Ee[0] + 30, Ee[1] - 6], "E", { size: 30 })}
      </g>
      {d.label([A[0], A[1] - 30], "A", { size: 32 })}{d.label([B[0] - 26, B[1] + 18], "B", { size: 32 })}{d.label([C[0] + 26, C[1] + 18], "C", { size: 32 })}
      {d.eq(660, 160, "*DE* ∥ *BC*", { size: 36, color: "gold", op: show })}
      {d.eq(660, 240, `*AD* : *DB* = ${lab(ad)} : ${lab(db)}`, { size: 34, op: show * rest })}
      {d.eq(660, 300, `*AE* : *EC* = ${lab(ad)} : ${lab(db)}`, { size: 34, op: show * rest })}
      {d.eq(660, 380, "늘 같은 비", { size: 34, color: "gold", op: ease(t, 10200, 11200) })}
    </g>
  );
};
const plArt = { title: "삼각형 속 평행선 하나", dur: 13600,
  caps: [[0, "삼각형 안에 밑변과 평행한 자 하나"], [3000, "두 변이 같은 비로 잘려요"], [6600, "자를 내려도?"], [10000, "역시 같은 비 — AD : DB = AE : EC"]],
  draw: (t, d) => plDraw(t, d, false) };
const plMath = { title: "평행선이 두 변을 같은 비로 자른다", dur: 13600,
  caps: [[0, "삼각형 ABC 안에 밑변 BC와 평행한 선분 DE"], [3000, "두 변 AB, AC가 같은 비로 잘려요"], [6600, "DE를 옮겨도"], [10000, "어디에 그어도 AD : DB = AE : EC"]],
  draw: (t, d) => plDraw(t, d, true) };

/* ══════════ 08 무게중심 ══════════ */
const CG = (() => {
  const A = [470, 120], B = [230, 470], C = [700, 470];
  const G = [(A[0] + B[0] + C[0]) / 3, (A[1] + B[1] + C[1]) / 3];
  return { A, B, C, G };
})();
const cgArt = {
  title: "손끝 하나로 균형",
  dur: 14000,
  caps: [[0, "삼각형 판을 손끝 하나로"], [3200, "흔들려도 이 점에서 균형이 잡혀요 — 무게중심"], [6800, "세 중선이 만나는 점"], [10200, "꼭짓점 쪽 2, 중점 쪽 1 — 2 : 1"]],
  draw(t, d) {
    // 판 좌표(평면) → 비스듬히 내려다본 무대 좌표
    const W = { A: [0, -230], B: [-250, 130], C: [250, 130] };
    const G0 = [(W.A[0] + W.B[0] + W.C[0]) / 3, (W.A[1] + W.B[1] + W.C[1]) / 3];
    const settle = ease(t, 3000, 6000);
    const wob = Math.sin(t / 240) * 10 * (1 - settle), tilt = 0.42 + 0.06 * Math.sin(t / 310) * (1 - settle);
    const base = [480, 330];
    const Pj = (q) => {
      const a = rad(wob), x = q[0] - G0[0], y = q[1] - G0[1];
      const xr = x * Math.cos(a) - y * Math.sin(a), yr = x * Math.sin(a) + y * Math.cos(a);
      return [base[0] + xr, base[1] + yr * tilt];
    };
    const A = Pj(W.A), B = Pj(W.B), C = Pj(W.C), G = Pj(G0);
    const th = 14, down = (q) => [q[0], q[1] + th];
    const meds = [[A, mid(B, C)], [B, mid(C, A)], [C, mid(A, B)]];
    const mk = (i) => ease(t, 6900 + i * 800, 7900 + i * 800);
    const rat = ease(t, 10300, 11400);
    return (
      <g>
        {P.Hand(d, [G[0], G[1] + th + 2], 190, { rot: 90 })}
        {d.poly([B, C, down(C), down(B)], { fill: "pig:wood", k: 0.55, w: 2.4 })}
        {d.poly([A, C, down(C), down(A)], { fill: "pig:wood", k: 0.48, w: 2.4 })}
        {d.poly([A, B, C], { fill: "pig:wood", k: 0.4, w: 3.4 })}
        {meds.map(([p, q], i) => <g key={i}>{d.line([p, q], { color: "gold", w: 3, p: mk(i) })}{d.dot(q, { r: 6, color: "gold", op: mk(i) })}</g>)}
        {d.dot(G, { r: 9, color: "ju", op: ease(t, 3300, 4200) })}
        {d.word([G[0] + 150, G[1] - 120], "무게중심", { size: 32, color: "ju", op: ease(t, 3600, 4600) })}
        {d.line([[G[0] + 104, G[1] - 104], [G[0] + 12, G[1] - 10]], { color: "ju", w: 2, op: ease(t, 3600, 4600) })}
        <g opacity={rat}>
          {d.label(add2(lerp2(A, G, 0.5), [26, 0]), "2", { size: 32, color: "gold" })}
          {d.label(add2(lerp2(G, meds[0][1], 0.5), [24, 0]), "1", { size: 30, color: "gold" })}
        </g>
      </g>
    );
  },
};
const cgMath = {
  title: "세 중선의 교점 — 무게중심 2 : 1",
  dur: 14800,
  caps: [[0, "꼭짓점과 마주 보는 변의 중점을 잇는 선분 — 중선"], [3400, "세 중선은 한 점에서 만나요 — 무게중심 G"], [7200, "G는 중선을 꼭짓점에서부터 2 : 1로 나눠요"], [10800, "세 중선 모두 2 : 1"]],
  draw(t, d) {
    const { A, B, C, G } = CG;
    const tri = ease(t, 200, 1500, E.out);
    const meds = [[A, mid(B, C)], [B, mid(C, A)], [C, mid(A, B)]];
    const mk = (i) => ease(t, 1200 + i * 900, 2200 + i * 900);
    const g = ease(t, 3500, 4300), r1 = ease(t, 7300, 8600), r3 = ease(t, 10900, 12000);
    return (
      <g>
        {d.poly([A, B, C], { fill: "pig:lapis", fo: 0.1, w: 3.4, p: tri })}
        {meds.map(([p, q], i) => <g key={i}>{d.line([p, q], { color: ["coral", "sky", "teal"][i], w: 3, p: mk(i) })}
          {d.ticks(i === 0 ? B : i === 1 ? C : A, q, i + 1, { color: ["coral", "sky", "teal"][i], op: mk(i) })}
          {d.ticks(q, i === 0 ? C : i === 1 ? A : B, i + 1, { color: ["coral", "sky", "teal"][i], op: mk(i) })}</g>)}
        {d.dot(G, { r: 8, color: "gold", op: g })}{d.label([G[0] + 28, G[1] - 14], "G", { size: 32, color: "gold", op: g })}
        <g opacity={r1}>
          {d.label([lerp2(A, G, 0.5)[0] + 26, lerp2(A, G, 0.5)[1]], "2", { size: 30, color: "coral" })}
          {d.label([lerp2(G, meds[0][1], 0.5)[0] + 24, lerp2(G, meds[0][1], 0.5)[1]], "1", { size: 30, color: "coral" })}
        </g>
        <g opacity={r3}>
          {[1, 2].map((i) => <g key={i}>
            {d.label(add2(lerp2(meds[i][0], G, 0.5), [0, -24]), "2", { size: 28, color: ["coral", "sky", "teal"][i] })}
            {d.label(add2(lerp2(G, meds[i][1], 0.5), [0, -22]), "1", { size: 28, color: ["coral", "sky", "teal"][i] })}
          </g>)}
        </g>
        {d.label([A[0], A[1] - 30], "A", { size: 32, op: tri })}{d.label([B[0] - 26, B[1] + 18], "B", { size: 32, op: tri })}{d.label([C[0] + 26, C[1] + 18], "C", { size: 32, op: tri })}
        {d.label([mid(B, C)[0], mid(B, C)[1] + 30], "M", { size: 30, color: "coral", op: r1 })}
        {d.eq(720, 220, "*AG* : *GM* = 2 : 1", { size: 32, color: "gold", op: r1 })}
      </g>
    );
  },
};

/* ══════════ 09 닮음과 넓이 · 부피 ══════════ */
const cubeScene = (t, d, math) => {
  const s1 = 62, big = s1 * 3;
  const small = ease(t, 200, 1400), bigk = ease(t, 2900, 4800), face = ease(t, 6400, 9000), vol = ease(t, 9800, 12600);
  const at = [520, 520];
  // 앞면 9칸 · 부피 27칸 — 작은 정육면체를 쌓아 올린다
  const cells = [];
  const n27 = Math.round(27 * vol);
  for (let z = 0; z < 3; z++) for (let y = 2; y >= 0; y--) for (let x = 0; x < 3; x++) cells.push([x, y, z]);
  const k = 0.5, dx = s1 * k * 0.86, dy = s1 * k * 0.5;
  return (
    <g>
      {P.Cube(d, [150, 520], s1, { op: small })}
      {d.label([150, 560], "1", { size: 30, color: "gold", op: small })}
      {vol < 1 && P.Cube(d, at, big, { op: bigk * (1 - vol * 0.7), color: math ? "pig:lapis" : "pig:wood" })}
      {cells.slice(0, n27).sort((a, b) => (b[1] - a[1]) || (a[2] - b[2]) || (a[0] - b[0])).map(([x, y, z], i) => (
        <g key={i}>{P.Cube(d, [at[0] - big / 2 + s1 / 2 + x * s1 + y * dx, at[1] - z * s1 - y * dy], s1)}</g>
      ))}
      <g opacity={face * (1 - vol)}>
        {Array.from({ length: 9 }, (_, i) => {
          const x = i % 3, z = Math.floor(i / 3);
          if (i >= Math.round(9 * face)) return null;
          const X0 = at[0] - big / 2 + x * s1, Y0 = at[1] - (z + 1) * s1;
          return <g key={i}>{d.poly([[X0, Y0], [X0 + s1, Y0], [X0 + s1, Y0 + s1], [X0, Y0 + s1]], { fill: "gold", fo: 0.25, color: "gold", w: 2 })}</g>;
        })}
      </g>
      {d.label([at[0], at[1] + 40], "3", { size: 32, color: "gold", op: bigk })}
      {d.eq(600, 130, "길이 1 → 3", { size: 32, op: bigk })}
      {d.eq(600, 186, "넓이 3 × 3 = 9배", { size: 32, op: face, color: "gold" })}
      {d.eq(600, 242, "부피 3 × 3 × 3 = 27배", { size: 32, op: vol, color: "coral" })}
    </g>
  );
};
const cubeArt = { title: "길이 3배면 부피 27배", dur: 14000,
  caps: [[0, "작은 정육면체 하나"], [2800, "한 변이 3배인 큰 정육면체"], [6200, "한 면에 작은 것이 3 × 3 = 9개 — 넓이 9배"], [9700, "안에는 3 × 3 × 3 = 27개 — 부피 27배"]],
  draw: (t, d) => cubeScene(t, d, false) };
const cubeMath = { title: "길이 3배 → 넓이 9배, 부피 27배", dur: 14000,
  caps: [[0, "한 변이 1인 정육면체"], [2800, "닮음비 1 : 3 — 한 변이 3"], [6200, "겉넓이의 비 1² : 3² = 1 : 9"], [9700, "부피의 비 1³ : 3³ = 1 : 27"]],
  draw: (t, d) => cubeScene(t, d, true) };

/* ══════════ 11 피타고라스 정리의 활용 ══════════ */
const frameScene = (t, d, math) => {
  const u = 42, x0 = 160, y0 = 470, W8 = 8 * u, H6 = 6 * u;
  const TL = [x0, y0 - H6], BR = [x0 + W8, y0], BL = [x0, y0], TR = [x0 + W8, y0 - H6];
  const diag = ease(t, 3100, 5200), tri = ease(t, 6600, 8200), eq = ease(t, 10100, 11400);
  return (
    <g>
      {math ? d.poly([TL, TR, BR, BL], { fill: "pig:lapis", fo: 0.08, w: 3.4 }) : P.Frame(d, [x0 + W8 / 2, y0 - H6 / 2], W8 + 30, H6 + 30, { f: 15 })}
      {d.wash([BL, BR, TL], { color: "gold", op: tri, fo: d.art ? 0.16 : 0.24 })}
      {d.line([TL, BR], { color: "gold", w: 4, p: diag })}
      <g opacity={tri}>
        {d.line([BL, BR], { color: "coral", w: 5 })}{d.line([BL, TL], { color: "coral", w: 5 })}
        {d.right(BL, BR, TL, { s: 20, color: "ju" })}
      </g>
      {d.label([x0 + W8 / 2, y0 + 40], "8", { size: 32 })}
      {d.label([x0 - 36, y0 - H6 / 2], "6", { size: 32 })}
      {d.label([x0 + W8 / 2 + 26, y0 - H6 / 2 - 22], eq > 0.5 ? "10" : "?", { size: 34, color: "gold", op: diag })}
      {d.eq(600, 200, "6² + 8² = ?²", { size: 40, op: tri })}
      {d.eq(600, 262, "36 + 64 = 100", { size: 36, op: eq, color: "soft" })}
      {d.eq(600, 326, "대각선 = 10", { size: 40, op: eq, color: "gold" })}
    </g>
  );
};
const frameArt = { title: "액자 속 숨은 직각삼각형", dur: 13600,
  caps: [[0, "빈 액자 — 직사각형"], [3000, "대각선을 그으면?"], [6500, "숨어 있던 직각삼각형이 보여요"], [10000, "대각선은 빗변 — 6² + 8² = 10²"]],
  draw: (t, d) => frameScene(t, d, false) };
const frameMath = { title: "직사각형 대각선 = 직각삼각형의 빗변", dur: 13600,
  caps: [[0, "가로 8, 세로 6인 직사각형"], [3000, "대각선을 그으면"], [6500, "숨어 있던 직각삼각형"], [10000, "대각선은 빗변 — 6² + 8² = 10²"]],
  draw: (t, d) => frameScene(t, d, true) };

/* ══════════ 12 경우의 수 ══════════ */
const dieFace = (d, c, s, n, on, col) => {
  const pip = { 1: [[0, 0]], 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]], 4: [[-1, -1], [1, -1], [-1, 1], [1, 1]], 5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]], 6: [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]] }[n];
  return (
    <g>
      {d.poly([[c[0] - s / 2, c[1] - s / 2], [c[0] + s / 2, c[1] - s / 2], [c[0] + s / 2, c[1] + s / 2], [c[0] - s / 2, c[1] + s / 2]], { fill: on ? col : "pig:white", fo: d.art ? undefined : on ? 0.45 : 0.9, k: on ? 0.62 : 0.2, color: on ? col : "line", w: on ? 3.4 : 2.2 })}
      {pip.map(([u, v], i) => <circle key={i} cx={c[0] + u * s * 0.26} cy={c[1] + v * s * 0.26} r={s * 0.075} fill={d.col("ink")} fillOpacity={0.85} />)}
    </g>
  );
};
const countScene = (t, d, math) => {
  const faces = [1, 2, 3, 4, 5, 6];
  const ev = ease(t, 600, 1600), five = ease(t, 1400, 2200), plus = ease(t, 2900, 4000);
  const pair = ease(t, 6300, 8800), times = ease(t, 9800, 11000);
  const row1 = 6300 > t;
  return (
    <g>
      <g opacity={1 - ease(t, 5800, 6300)}>
        {faces.map((n, i) => <g key={n}>{dieFace(d, [130 + i * 120, 190], 84, n, (n % 2 === 0 && ev > 0.5) || (n === 5 && five > 0.5), n === 5 ? "teal" : "gold")}</g>)}
        {d.eq(130, 330, "짝수 : 3가지", { size: 36, color: "gold", op: ev })}
        {d.eq(130, 390, "5 : 1가지", { size: 36, color: "teal", op: five })}
        {d.eq(480, 360, "'또는' → 3 + 1 = 4가지", { size: 40, op: plus })}
      </g>
      {!row1 && <g opacity={ease(t, 6000, 6600)}>
        {faces.map((n, i) => <g key={n}>{dieFace(d, [230 + i * 100, 110], 64, n, false, "gold")}</g>)}
        {[["앞", "gold"], ["뒤", "sky"]].map(([c, col], j) => <g key={c}>
          {P.Coin(d, [120, 200 + j * 90], 64, { mark: c })}
          {faces.map((n, i) => {
            const idx = j * 6 + i;
            const o = ease(t, 6400 + idx * 190, 6800 + idx * 190);
            return <g key={n}>{d.plate(230 + i * 100 - 44, 200 + j * 90 - 30, 88, 60, { op: o, color: col })}{d.label([230 + i * 100, 200 + j * 90], `${n}${c}`, { size: 26, op: o, halo: false })}</g>;
          })}
        </g>)}
        {d.eq(480, 450, "'그리고' → 6 × 2 = 12가지", { size: 40, op: times, anchor: "middle" })}
      </g>}
    </g>
  );
};
const countArt = { title: "'또는'이면 더하고 '그리고'면 곱한다", dur: 14000,
  caps: [[0, "주사위 한 개: 짝수 또는 5"], [2800, "'또는'은 더하기 — 3 + 1 = 4가지"], [6200, "주사위와 동전을 함께 던지면"], [9700, "'그리고'는 곱하기 — 6 × 2 = 12가지"]],
  draw: (t, d) => countScene(t, d, false) };
const countMath = { title: "또는 → +, 그리고 → ×", dur: 14000,
  caps: [[0, "짝수(3가지) 또는 5(1가지)"], [2800, "동시에 일어나지 않으니 더해요 — 4가지"], [6200, "주사위 6가지, 그 각각에 동전 2가지"], [9700, "'그리고'는 곱하기 — 12가지"]],
  draw: (t, d) => countScene(t, d, true) };

/* ══════════ 13 확률의 뜻과 성질 ══════════ */
const BALLS = ["pig:red", "pig:red", "pig:white", "pig:white", "pig:white"];
const probScene = (t, d, math) => {
  const shake = (t > 5000 && t < 6600) ? Math.sin(t / 60) * 6 : 0;
  const pick = ease(t, 6700, 8200), frac = ease(t, 7600, 8800), line = ease(t, 10200, 11800);
  const pouchAt = [430, 450];
  const home = BALLS.map((_, i) => [210 + i * 110, 160]);
  const inside = BALLS.map((_, i) => [pouchAt[0] - 50 + (i % 3) * 50, pouchAt[1] - 50 - Math.floor(i / 3) * 30]);
  const out = [pouchAt[0] + 190, 250];
  const { at, node } = d.numberLine({ x0: 180, x1: 780, y: 560, from: 0, to: 1, step: 0.2, every: 1, op: line, size: 22, fmtv: (v) => `${v}` });
  return (
    <g>
      {/* 구슬을 먼저 그리고 주머니를 위에 — 들어간 구슬은 주머니에 가려진다 */}
      {BALLS.map((c, i) => {
        let p = lerp2(home[i], inside[i], ease(t, 3000 + i * 180, 4200 + i * 180));
        if (i === 0) p = lerp2(p, out, pick);
        return <g key={i}>{P.Ball(d, add2(p, [i === 0 && pick > 0.5 ? 0 : shake, 0]), 54, { color: c })}</g>;
      })}
      {P.Pouch(d, [pouchAt[0] + shake, pouchAt[1]], 200, { color: "pig:lapis", op: ease(t, 2600, 3200) })}
      {pick > 0.6 && P.Ball(d, out, 54, { color: BALLS[0] })}
      {d.eq(480, 270, "구슬 5개 중 빨간 구슬 2개", { size: 32, anchor: "middle", op: 1 - ease(t, 2800, 3200) })}
      {d.eq(760, 360, "{2/5}", { size: 56, color: "gold", op: frac, anchor: "middle" })}
      {node}
      {d.dot(at(0.4), { r: 10, color: "gold", op: line })}
      {d.label([at(0.4)[0], 520], "{2/5} = 0.4", { size: 26, color: "gold", op: line })}
      {d.word([at(0)[0], 618], "절대 안 나옴", { size: 20, color: "soft", op: line })}
      {d.word([at(1)[0], 618], "반드시 나옴", { size: 20, color: "soft", op: line })}
    </g>
  );
};
const probArt = { title: "주머니 속 구슬 뽑기", dur: 14000,
  caps: [[0, "구슬 5개, 그중 빨간 구슬 2개"], [3000, "주머니에 넣고 섞어서"], [6600, "하나를 뽑으면? 빨간 구슬일 확률 2/5"], [10000, "0(절대 안 나옴)과 1(반드시) 사이의 수"]],
  draw: (t, d) => probScene(t, d, false) };
const probMath = { title: "확률 = 그 경우 / 모든 경우", dur: 14000,
  caps: [[0, "구슬 5개, 빨간 구슬 2개"], [3000, "모든 경우 5가지는 일어날 가능성이 같아요"], [6600, "빨간 구슬일 확률 = 2/5"], [10000, "확률은 0 이상 1 이하의 수 — 2/5 = 0.4"]],
  draw: (t, d) => probScene(t, d, true) };

/* ══════════ 14 확률의 계산 — 다시 넣기 ══════════ */
// 주머니 속(검은 공 3 · 흰 공 2)을 주머니 위 한 줄로 보여 주고, 뽑은 공은 「첫째 · 둘째」 칸으로 옮긴다.
const drawSide = (t, d, x, put, a) => {
  const first = ease(t, a, a + 1000), back = put ? ease(t, a + 1300, a + 2200) : 0, second = ease(t, a + 2500, a + 3500);
  const row = (i) => [x - 110 + i * 55, 300];
  const slot1 = [x - 70, 150], slot2 = [x + 70, 150];
  // 첫째: 검은 공 0, 둘째: 다시 넣으면 그 공(0)이 또, 안 넣으면 남은 검은 공 1
  const p0 = put ? lerp2(lerp2(lerp2(row(0), slot1, first), row(0), back), slot2, second) : lerp2(row(0), slot1, first);
  const p1 = put ? row(1) : lerp2(row(1), slot2, second);
  const left = put ? 5 : 5 - (first > 0.5 ? 1 : 0);
  return (
    <g>
      {P.Pouch(d, [x, 540], 118, { color: "pig:lapis" })}
      {d.line([[x - 140, 335], [x + 140, 335]], { color: "soft", w: 2, op: 0.6 })}
      {d.word([x, 366], `주머니 속 ${left}개`, { size: 22, color: "soft" })}
      {put && back > 0.05 && P.Ball(d, slot1, 44, { color: "pig:dark", op: 0.4 })}
      {[0, 1, 2, 3, 4].map((i) => {
        const p = i === 0 ? p0 : i === 1 ? p1 : row(i);
        return <g key={i}>{P.Ball(d, p, 44, { color: i < 3 ? "pig:dark" : "pig:white" })}</g>;
      })}
      {put && back > 0.02 && back < 0.98 && d.arrow([slot1[0], slot1[1] + 28], [row(0)[0], row(0)[1] - 28], { color: "gold", w: 2.4, dash: "6 6" })}
      {d.word([slot1[0], 104], "첫째", { size: 22, color: "soft", op: first })}
      {d.word([slot2[0], 104], "둘째", { size: 22, color: "soft", op: second })}
    </g>
  );
};
const drawTwo = (t, d) => {
  const e1 = ease(t, 6100, 6900), e2 = ease(t, 9400, 10200), cmp = ease(t, 10300, 11300);
  const intro = 1 - ease(t, 2600, 3000);
  return (
    <g>
      <g opacity={intro}>
        {P.Pouch(d, [480, 470], 180, { color: "pig:lapis" })}
        {[0, 1, 2, 3, 4].map((i) => <g key={i}>{P.Ball(d, [370 + i * 55, 230], 46, { color: i < 3 ? "pig:dark" : "pig:white" })}</g>)}
        {d.word([480, 320], "검은 공 3, 흰 공 2", { size: 34 })}
      </g>
      {t > 2600 && <g opacity={ease(t, 2600, 3200)}>
        {d.line([[480, 60], [480, 600]], { color: "soft", w: 2, op: 0.45 })}
        {d.word([240, 50], "다시 넣기", { size: 32, color: "gold" })}
        {d.word([720, 50], "안 넣기", { size: 32, color: "teal", op: ease(t, 6400, 7000) })}
        {drawSide(t, d, 240, true, 3200)}
        {t > 6400 && drawSide(t, d, 720, false, 6600)}
      </g>}
      {d.eq(240, 260, "{3/5} × {3/5}", { size: 34, op: e1, anchor: "middle" })}
      {d.eq(720, 260, "{3/5} × {2/4}", { size: 34, op: e2, anchor: "middle", color: "teal" })}
      {d.word([480, 612], "둘째 분모가 달라요", { size: 28, color: "ju", op: cmp })}
    </g>
  );
};
const drawArt = { title: "다시 넣기의 함정", dur: 13600,
  caps: [[0, "검은 공 3, 흰 공 2 — 연달아 두 번 뽑기"], [3000, "뽑은 공을 다시 넣으면 전체가 그대로 — 3/5 × 3/5"], [6400, "안 넣으면 하나 줄어요 — 3/5 × 2/4"], [10000, "둘째 뽑기의 분모가 달라져요"]],
  draw: (t, d) => drawTwo(t, d) };
const drawMath = { title: "다시 넣기 3/5 · 3/5 vs 안 넣기 3/5 · 2/4", dur: 13600,
  caps: [[0, "검은 공 3, 흰 공 2에서 두 번 연달아 — 둘 다 검은 공일 확률"], [3000, "다시 넣으면 둘째도 전체 5개 중 검은 공 3개"], [6400, "안 넣으면 둘째는 4개 중 검은 공 2개"], [10000, "둘째 뽑기의 분모가 달라져요"]],
  draw: (t, d) => drawTwo(t, d) };

export const SCENES = {
  "m2-2-01:c": { art: isoArt, math: isoMath },
  "m2-2-02:o": { art: oiArt, math: oiMath },
  "m2-2-03:s": { art: paraArt, math: paraMath },
  "m2-2-04:f": { art: quadArt, math: quadMath },
  "m2-2-05:p": { art: photoArt, math: photoMath },
  "m2-2-05:pr": { art: prArt, math: prMath },
  "m2-2-06:w": { art: shadowArt, math: shadowMath },
  "m2-2-07:r": { art: plArt, math: plMath },
  "m2-2-08:g": { art: cgArt, math: cgMath },
  "m2-2-09:c": { art: cubeArt, math: cubeMath },
  "m2-2-10:t": { art: pythArt, math: pythMath },
  "m2-2-11:d": { art: frameArt, math: frameMath },
  "m2-2-12:c": { art: countArt, math: countMath },
  "m2-2-13:b": { art: probArt, math: probMath },
  "m2-2-14:r": { art: drawArt, math: drawMath },
};
export { rad, polar };
