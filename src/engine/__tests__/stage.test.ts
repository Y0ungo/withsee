import { describe, expect, it } from "vitest";
import type { AgendaItem } from "../../types";
import { canDecide, decisionNeedsReason, needsStopReview } from "../review";
import { STAGES, stageOf } from "../stage";

const item = (patch: Partial<AgendaItem> = {}): AgendaItem => ({
  studentId: "s1",
  requestedAt: "2026-12-18",
  requestedBy: "담임",
  urgent: false,
  status: "requested",
  opinions: [],
  decidedSupports: [],
  consent: false,
  supportLog: [],
  ...patch,
});
const opinions: AgendaItem["opinions"] = [{ field: "counseling", text: "상담 필요", at: "2026-12-18" }];
const at = (a?: AgendaItem) => {
  const s = stageOf("candidate", a);
  return [STAGES[s.current], s.who, s.todo];
};

describe("운영 단계", () => {
  it("안건이 없으면 관찰·발견이고 담임 차례다", () => {
    expect(at()).toEqual(["관찰·발견", "담임", "협의에 올릴지 답하기"]);
    expect(stageOf("single", undefined, { verdict: "disagree" }).who).toBeUndefined();
  });

  it("고위기는 담임의 답과 상관없이 긴급 협의가 다음이다", () => {
    expect(stageOf("crisis", undefined, { verdict: "watch" }).todo).toBe("긴급 협의에 올리기");
  });

  it("통합진단은 담당자 의견 다음에 교감·교장 차례다", () => {
    expect(at(item())).toEqual(["통합진단", "유관업무 담당자", "내 영역 의견 남기기"]);
    expect(at(item({ opinions }))).toEqual(["통합진단", "교감·교장", "협의회 결정 기록하기"]);
  });

  it("단일 사업은 통합지원으로 넘어가지 않는다", () => {
    expect(at(item({ status: "single" }))[0]).toBe("통합진단");
  });

  it("선정하면 동의 → 지원 고르기 → 지원 순서다", () => {
    expect(at(item({ status: "selected" }))[2]).toBe("학생·보호자 동의 받기");
    expect(at(item({ status: "selected", consent: true }))[2]).toBe("할 지원 고르기");
    expect(at(item({ status: "selected", consent: true, decidedSupports: ["x"] }))[2]).toBe("정한 지원 하기");
  });

  it("센터 의뢰는 동의서 → 보내기 → 접수 순서다", () => {
    const todo = (p: Partial<AgendaItem>) => at(item({ status: "referral", ...p }))[2];
    expect(todo({})).toBe("학생·보호자 동의서 받기");
    expect(todo({ consent: true })).toBe("센터에 의뢰서 보내기");
    expect(todo({ consent: true, sentAt: "2026-12-18" })).toBe("의뢰서 접수");
    expect(todo({ consent: true, sentAt: "2026-12-18", receivedAt: "2026-12-19" })).toBe("선정과 지원 정하기");
  });
});

describe("두 사람 확인", () => {
  it("협의 후보를 '해당 없음'으로 답하면 교감·교장이 확인하고, 판정이 달라지면 다시 확인한다", () => {
    const marks = { verdict: "disagree" as const };
    expect(stageOf("candidate", undefined, marks).who).toBe("교감·교장");
    expect(needsStopReview("candidate", { ...marks, stopConfirmedLevel: "candidate" })).toBe(false);
    expect(needsStopReview("crisis", { ...marks, stopConfirmedLevel: "candidate" })).toBe(true);
    expect(needsStopReview("single", marks)).toBe(false);
  });

  it("담당자 의견이 있거나 긴급이어야 결과를 정한다", () => {
    expect(canDecide(item())).toBe(false);
    expect(canDecide(item({ opinions }))).toBe(false); // 참석자를 적어야 한다
    expect(canDecide(item({ opinions, attendees: "교장, 교감" }))).toBe(true);
    expect(canDecide(item({ noStaff: true, attendees: "교장, 교감" }))).toBe(true);
    expect(canDecide(item({ urgent: true }))).toBe(true);
    expect(at(item({ urgent: true }))[1]).toBe("교감·교장");
  });

  it("보류하거나 결과를 바꿀 때만 이유를 묻는다", () => {
    expect(decisionNeedsReason("requested", "selected")).toBe(false);
    expect(decisionNeedsReason("requested", "hold")).toBe(true);
    expect(decisionNeedsReason("selected", "referral")).toBe(true);
  });
});
