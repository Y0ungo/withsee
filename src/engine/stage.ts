// 학생이 운영 단계 어디에 있는지와, 다음에 누가 무엇을 할지.
// 단계 이름과 순서: 학교용 6쪽 운영 절차. 단계별로 맡는 사람: 학교용 7쪽 구성원별 역할.
// 새로 저장하는 값 없이 안건 상태와 담임의 답에서 계산한다.
import { canDecide, needsStopReview } from "./review";
import type { AgendaItem, HumanMarks, Level } from "../types";

/** 준비 단계(학교용 10~11쪽)는 학생별 절차가 아니라 학교 전체의 일이라 넣지 않는다. */
export const STAGES = ["관찰·발견", "통합진단", "통합지원", "사후관리"] as const;

export interface StageInfo {
  /** 지금 단계 (STAGES의 순번) */
  current: number;
  /** 다음에 할 사람. 할 일이 없으면 비운다 */
  who?: string;
  /** 다음에 할 일, 또는 끝난 이유 */
  todo: string;
}

export function stageOf(level: Level, agenda?: AgendaItem, marks: HumanMarks = {}, noticed = false): StageInfo {
  if (!agenda) {
    if (needsStopReview(level, marks)) return { current: 0, who: "교감·교장", todo: "담임의 '해당 없음' 확인하기" };
    if (marks.verdict === "disagree") return { current: 0, todo: "'해당 없음'으로 마침" };
    // 긴급 사안은 수시 협의회 (학교용 14쪽)
    if (level === "crisis") return { current: 0, who: "담임 또는 교감·교장", todo: "긴급 협의에 올리기" };
    if (marks.verdict === "watch") return { current: 0, who: "담임", todo: "더 지켜본 뒤 다시 답하기" };
    if (level === "none" && !noticed) return { current: 0, todo: "켜진 신호 없음" };
    return { current: 0, who: "담임", todo: "협의에 올릴지 답하기" };
  }
  switch (agenda.status) {
    case "requested":
      return !canDecide(agenda)
        ? { current: 1, who: "유관업무 담당자", todo: "내 영역 의견 남기기" }
        : { current: 1, who: "교감·교장", todo: "협의 결과 정하기" };
    case "hold":
      return { current: 1, who: "교감·교장", todo: "보류한 안건 다시 협의하기" };
    case "single":
      // 단일 사업으로 해결되면 통합지원으로 가지 않고 기존 절차를 따른다 (학교용 14쪽)
      return { current: 1, todo: "기존 단일 사업으로 지원" };
    case "selected":
      if (!agenda.consent) return { current: 2, who: "담임, 교감·교장", todo: "학생·보호자 동의 받기" };
      if (agenda.decidedSupports.length === 0) return { current: 2, who: "교감·교장", todo: "할 지원 고르기" };
      return { current: 2, who: "담임·유관업무 담당자", todo: "정한 지원 하기" };
    case "referral":
      if (!agenda.consent) return { current: 2, who: "담임, 교감·교장", todo: "학생·보호자 동의서 받기" };
      if (!agenda.sentAt) return { current: 2, who: "교감·교장", todo: "센터에 의뢰서 보내기" };
      if (!agenda.receivedAt) return { current: 2, who: "센터", todo: "의뢰서 접수" };
      return { current: 2, who: "센터", todo: "선정과 지원 정하기" };
  }
}
