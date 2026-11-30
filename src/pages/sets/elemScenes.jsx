// ashrain.out — 컨셉 문제 초등부 「해설 영상」 장면 목록 — 시청각 해설 꼴 문항(av)을 해설 액자와 같은 판(frames/lin10 의 L10Art)으로
// 문항 하나 = 장면 하나: 문제 → 방침 → 판서 한 줄씩(그림이 그 줄에 맞춰 움직임) → 답. 프린트 해설 액자(frames/prints.jsx 의 printScenes)와 같은 꼴.
// 단계 st = 세트의 단계(프린트의 단계 · 유형 · 단원 — set.stages), 0 이면 전체. 이름 자리(＿＿)는 보는 사람 이름으로(lib/viewer.js).
import { L10Art } from "../../features/display/frames/lin10.jsx";
import { l10Plan } from "../../features/display/lin10.js";
import { stepMarks } from "../../features/display/frames/scrub.jsx";
import { PANE_REGION } from "../../features/display/board.js";
import { personalizeDeep, viewerName } from "../../lib/viewer.js";
import { LV_COLOR } from "./render";
import { LEVEL_NAME } from "./labels";

/** 세트의 단계 목록(해설 영상 단계 고르기) — [{ v, lab, chip, short }] */
export function elemStages(stage) {
  return Object.entries(stage || {}).map(([v, name]) => ({ v: Number(v), lab: `${v}단계 ${name}`, chip: `${v}단계`, short: `${v}단계` }))
    .sort((a, b) => a.v - b.v);
}

const LISTS = new WeakMap();
export function elemScenes(set, sp = 1, st = 0) {
  if (!set) return [];
  const nm = viewerName();
  let m = LISTS.get(set);
  if (!m) { m = new Map(); LISTS.set(set, m); }
  const k = `${sp}|${st}|${nm}`;
  if (m.has(k)) return m.get(k);
  const items = personalizeDeep(set.items, nm);
  const uid = `ev${String(set.no ?? "")}`;
  const pick = items.filter((it) => !st || it.av.st === st);
  const list = (pick.length ? pick : items).map((it) => {
    const av = it.av, P = l10Plan(av);
    const stName = set.stages?.[String(av.st)] || "";
    const title = `${set.short} · ${it.lab}번`;
    const flat = (x) => String(x || "").replace(/[\s·]/g, "");
    const ty = it.ty && flat(it.ty) !== flat(stName) ? ` · ${it.ty}` : "";
    const sub = `${stName ? `${av.st}단계 ${stName} · ` : ""}${it.lv}(${LEVEL_NAME[it.lv] || ""})${ty}`;
    return {
      key: `${set.key}-${it.id}`, no: it.no, st: av.st, lv: it.lv, dur: Math.round(P.dur / sp),
      grp: stName ? `${av.st}단계` : `${it.lv} · ${LEVEL_NAME[it.lv] || ""}`, marks: stepMarks(P, av.lines, sp, "방침"),
      card: it.ty || stName || `${it.lab}번`, cardTag: { s: it.lv, bg: LV_COLOR[it.lv] || "#777" }, cardMeta: it.sp || "",
      title: { e: title, m: title }, sub: { e: sub, m: sub }, tsz: "lesson",
      render: (mode, t, C) => <L10Art it={av} t={t * sp} C={C} uid={uid} />,
      pane: (t, C, u) => <L10Art it={av} t={t * sp} C={C} uid={`${uid}${String(u ?? "").replace(/[^0-9A-Za-z_-]/g, "")}`} region={PANE_REGION} />,
    };
  });
  m.set(k, list);
  return list;
}
