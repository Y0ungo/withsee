// 한 사람이 혼자 지원을 멈추거나 결과를 바꾸지 못하게 하는 규칙 (보스 결정, 2026-12-26).
//  - 멈추거나 바꿀 때는 늘 이유 한 줄을 남긴다.
//  - 신호가 뚜렷한 학생을 담임이 '해당 없음'으로 답하면 교감·교장이 확인한다.
//  - 협의 결과는 담당자 의견이 하나 이상 있거나 담당 교사가 없다고 넘긴 뒤에, 협의회 참석자를 적고 기록한다. 긴급 안건은 예외.
// 근거: 선정은 학교 구성원 간 협의로 결정, 긴급 사안은 수시 협의회 (학교용 14쪽). 확인할 경우를 고른 것은 함께봄의 설계다.
import type { AgendaItem, AgendaStatus, HumanMarks, Level } from "../types";

/** 함께봄이 협의 후보 이상으로 본 학생 */
export const isFlagged = (level: Level) => level === "crisis" || level === "candidate" || level === "referral";

/** 담임의 '해당 없음'을 교감·교장이 확인해야 하는가. 확인한 뒤 판정 단계가 달라지면 다시 확인한다. */
export const needsStopReview = (level: Level, marks: HumanMarks = {}) =>
  marks.verdict === "disagree" && isFlagged(level) && marks.stopConfirmedLevel !== level;

/** 의견이 모였는가: 담당자 의견이 있거나, 담당 교사가 없어 넘겼거나, 긴급 안건 */
export const hasBasis = (a: AgendaItem) => a.urgent || a.opinions.length > 0 || !!a.noStaff || a.status !== "requested";

/** 아직 결과가 없는 안건의 결과를 지금 기록할 수 있는가 */
export const canDecide = (a: AgendaItem) => hasBasis(a) && (a.urgent || a.status !== "requested" || !!a.attendees?.trim());

/** 이 결과를 고를 때 이유가 필요한가: 보류하거나, 이미 정한 결과를 바꿀 때 */
export const decisionNeedsReason = (from: AgendaStatus, to: AgendaStatus) => to === "hold" || from !== "requested";
