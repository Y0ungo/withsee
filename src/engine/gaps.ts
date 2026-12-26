// 놓친 지원 확인: 어려움의 단서는 있는데 그에 맞는 지원 기록이 없는 학생을 찾는다.
// 판단식(지표·네 기준·결정 규칙)은 바꾸지 않고, 담임에게 "확인해 보세요"라고만 알린다.
//
// 근거
//  - 사업별·분절적 지원으로 중복지원과 사각지대가 생김 (학교용 2·4쪽), 누락 없이 관리 (학교용 11쪽)
//  - 교육비: 교육급여·교육비 대상자 여부 확인 (학교용 20쪽 사례 1), 선정기준 (학교용 32쪽)
//  - 학교폭력: 피해학생이면 지원 대상. 누적 건수 조건이 없음 (학교용 33쪽)
//  - 아동학대: 보호자의 방임도 아동학대 (학교용 33쪽), 방임 등 위기요인 지속 관찰 (학교용 15쪽 ➊)
//  확인 기간(8주, 이번 학기)은 가이드북에 없어 W1 지표와 학기 시작일 설정을 그대로 따른다.
import type { Rules } from "../config";
import type { Dataset, StudentJudgement } from "../types";
import { inRange, windowStart } from "./dates";

export type GapId = "eduCost" | "violence" | "neglect";

export interface SupportGap {
  id: GapId;
  /** 짧은 이름 (목록용) */
  label: string;
  /** 무엇이 보였고 무엇을 확인할지 한 줄 */
  ask: string;
}

export function findGaps(j: StudentJudgement, data: Dataset, rules: Rules, asOf: string): SupportGap[] {
  const sid = j.studentId;
  const out: SupportGap[] = [];

  // 교육비: 비용과 관련된 관찰은 있는데 지원 명단에 이름이 없음. 명단을 불러오지 않았으면 알 수 없으므로 넘어간다.
  const w1 = rules.indicators.flatMap((i) => i.anyOf).find((c) => c.type === "welfareWithObservation");
  if (w1?.type === "welfareWithObservation" && data.welfare.length > 0) {
    const start = w1.windowWeeks === "term" ? rules.termStart : windowStart(asOf, w1.windowWeeks);
    const seen = data.observations.filter((o) => o.id === sid && w1.tags.includes(o.tag) && inRange(o.date, start, asOf));
    const listed = data.welfare.some((w) => w.id === sid && w1.welfareTypes.includes(w.type));
    if (seen.length >= w1.min && !listed)
      out.push({
        id: "eduCost",
        label: "교육비",
        ask: "준비물 미비나 체험활동 불참이 있었지만 교육급여·교육비 명단에 없습니다. 지원 대상인지 확인해 보세요.",
      });
  }

  // 학교폭력: 피해 기록은 있는데 진행 중인 피해학생 지원 기록이 없음 (한 건이어도 확인)
  const victim = data.violence.some((v) => v.id === sid && v.role === "피해" && inRange(v.date, rules.termStart, asOf));
  const supported = data.supports.some(
    (s) => s.id === sid && s.resourceId === "violence_support" && s.start <= asOf && (!s.end || s.end >= asOf),
  );
  if (victim && !supported)
    out.push({
      id: "violence",
      label: "학교폭력 피해",
      ask: "이번 학기 학교폭력 피해 기록이 있지만 피해학생 지원 기록이 없습니다. 지원을 받고 있는지 확인해 보세요.",
    });

  // 아동학대: 돌봄 공백 신호가 켜졌는데 아직 학대·방임 의심으로 알린 사람이 없음
  const careGap = j.areas.some((a) => a.indicators.some((i) => i.id === "W2" && i.on));
  if (careGap && !j.crisis.some((c) => c.id === "R2"))
    out.push({
      id: "neglect",
      label: "방임 여부",
      ask: "돌봄 공백 신호가 있습니다. 방임이 의심되는 상황인지 교감·담당자와 확인해 보세요.",
    });

  return out;
}
