// ashrain.out — 시험 세트(코드) 읽기 · 만들기 (supabase/2026-12_exam_sets.sql 의 exam_set_create · exam_set_get)
//   학생앱: 시험을 시작하면 그 문항 목록을 코드로 보관(source student) · 「코드로 시험 보기」로 강사가 낸 시험 응시
//   강사도구: 「시험 만들기」가 만든 시험(source teacher) · 코드를 넣으면 채점 프린트로 등록
import { supabase } from "../supabaseClient";
import { normCode } from "./testmaker.js";

export { fmtCode, normCode, isCode } from "./testmaker.js";

/** 세트 만들기 → 코드(6글자). 실패하면 던진다 */
export async function createExamSet({ source = "student", title = "", testType = "unit", scope = {}, itemIds = [], settings = {} }) {
  const { data, error } = await supabase.rpc("exam_set_create", {
    p_source: source, p_title: title, p_test_type: testType, p_scope: scope || {}, p_item_ids: itemIds, p_settings: settings || {},
  });
  if (error) throw error;
  return String(data || "");
}

/** 코드 → { code, source, title, test_type, scope, settings, items[], mine } · 없으면 null */
export async function getExamSet(code) {
  const c = normCode(code);
  if (c.length !== 6) return null;
  const { data, error } = await supabase.rpc("exam_set_get", { p_code: c });
  if (error) throw error;
  return data || null;
}

/** 시간 제한이 있는 약속(학생앱 시작을 오래 막지 않게) */
export function withTimeout(p, ms = 4000) {
  return Promise.race([p, new Promise((_, rej) => setTimeout(() => rej(new Error("timeout")), ms))]);
}
