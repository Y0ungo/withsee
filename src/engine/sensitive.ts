// 담임에게는 민감한 원자료 대신 '어느 영역에 신호가 있는지'만 보여 준다 (보스 결정, 2026-12-28).
// 민감한 원자료: 교육급여·교육비, 위클래스, 보건실, 학교폭력, 정서·행동특성검사, 의학적 학적 표시.
import { AREA_LABEL, BASE_RULES } from "../config";
import type { Area, StudentJudgement } from "../types";

const SENSITIVE_TYPES = ["weeVisits", "healthVisits", "violenceCases", "welfareWithObservation", "studentFlag"];

export const SENSITIVE_IDS = new Set(
  BASE_RULES.indicators
    .filter((i) => i.anyOf.some((c) => SENSITIVE_TYPES.includes(c.type) || (c.type === "assessment" && c.field === "emotionalScreening")))
    .map((i) => i.id),
);

export const maskedLabel = (area: Area) => `${AREA_LABEL[area]} 담당 자료에서 신호`;

/** 화면에 보여 줄 때만 가린다. 판단은 가리기 전 자료로 한다. */
export function maskForHomeroom(j: StudentJudgement): StudentJudgement {
  return {
    ...j,
    areas: j.areas.map((a) => {
      const hidden = a.indicators.filter((i) => i.on && SENSITIVE_IDS.has(i.id));
      const rest = a.indicators.filter((i) => !SENSITIVE_IDS.has(i.id));
      return {
        ...a,
        indicators: hidden.length ? [...rest, { ...hidden[0], label: maskedLabel(a.area), basis: "" }] : rest,
      };
    }),
    criteria: Object.fromEntries(Object.entries(j.criteria).map(([k, c]) => [k, { ...c, reasons: [] }])) as unknown as StudentJudgement["criteria"],
  };
}
