// ashrain.out — 시청각 해설에 함께 나오는 동물 (frames/mascot.jsx) — 움직임은 ../mascot.js(시각만의 함수), 여기서는 그리기만
// 그림: 펫 97종은 옆모습(public/haeuso/pets/<id>-s.webp — 오른쪽을 본다), 키위새 · 도도새 · 타조 · 홍학 · 달팽이는 선 그림(lib/animalArt.js — 오른쪽을 본다).
// 글 쪽(왼쪽)을 볼 때 · 왼쪽으로 걸을 때는 좌우로 뒤집는다. 글자 판보다 먼저 그려 글자가 위에 온다.
import { memo } from "react";
import { animalById, animalImg } from "../../../lib/animals.js";
import { artParts } from "../../../lib/animalArt.js";
import { mascotPose } from "../mascot.js";

/** 그림의 가로 ÷ 세로(옆모습) */
export function petAsp(id) {
  const a = animalById(id);
  if (!a) return 1;
  if (a.img === "pet") return a.asp?.[1] || 1;
  const p = artParts(a.id);
  return p ? p.vw / p.vh : 1;
}
const Art = memo(function Art({ id, w, h, ink }) {
  const a = animalById(id);
  if (!a) return null;
  if (a.img === "pet") return <image href={animalImg(a, "s")} x={0} y={0} width={w} height={h} preserveAspectRatio="xMidYMax meet" />;
  const p = artParts(a.id, { ink });
  return p ? <svg x={0} y={0} width={w} height={h} viewBox={`0 0 ${p.vw} ${p.vh}`} preserveAspectRatio="xMidYMax meet" dangerouslySetInnerHTML={{ __html: p.body }} /> : null;
});

/** 해설 판의 동물 — pet 동물 id · Lo 판 배치 · P 박자표 · t 시각 · region 판 · first 세트 첫 문항 */
export function Mascot({ pet, Lo, P, t, C, region, first = false }) {
  if (!pet || !animalById(pet)) return null;
  const m = mascotPose({ Lo, P, t, region, asp: petAsp(pet), first });
  const top = m.y - m.h - m.lift;
  return (
    <g className="av-pet" aria-hidden="true" data-pet={pet} transform={`translate(${m.x.toFixed(1)},${top.toFixed(1)})`}>
      <ellipse cx={m.w / 2} cy={m.h + m.lift - 2} rx={m.w * 0.32 * (1 - Math.min(0.5, m.lift / m.h))} ry={m.h * 0.035} fill={C.ink} opacity={0.14} />
      <g transform={m.flip ? `translate(${m.w.toFixed(1)},0) scale(-1,1)` : undefined}>
        <Art id={pet} w={Number(m.w.toFixed(1))} h={Number(m.h.toFixed(1))} ink={C.ink} />
      </g>
    </g>
  );
}
