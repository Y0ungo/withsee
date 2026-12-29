import { describe, expect, it } from "vitest";
import { addRequest, canCancel, cancelRequest, requesters, requestsOf } from "../request";

const at = "2026-12-18";
const first = addRequest(undefined, "s1", { by: "국어", at, reason: "수업·과제" }, false);

describe("모든 교사의 협의 요청", () => {
  it("담임이 아닌 교사의 요청도 바로 협의 안건이 된다", () => {
    expect(first.status).toBe("requested");
    expect(requesters(first)).toBe("국어 교사");
  });

  it("같은 학생을 여러 명이 요청하면 안건은 하나이고 요청만 더해진다", () => {
    const both = addRequest(first, "s1", { by: "담임", at }, false);
    expect(requesters(both)).toBe("국어 교사, 담임");
    expect(addRequest(both, "s1", { by: "국어", at }, false)).toBe(both);
  });

  it("이미 결정된 안건에 요청을 더해도 결정은 바뀌지 않는다", () => {
    const next = addRequest({ ...first, status: "selected", consent: true }, "s1", { by: "보건", at }, false);
    expect([next.status, next.consent, requestsOf(next).length]).toEqual(["selected", true, 2]);
  });

  it("담임은 다른 교사의 요청을 취소할 수 없고, 자기 요청만 뺀다", () => {
    expect(canCancel(first, "담임")).toBe(false);
    expect(cancelRequest(first, "담임")).toBe(first);
    const both = addRequest(first, "s1", { by: "담임", at }, false);
    expect(requesters(cancelRequest(both, "담임")!)).toBe("국어 교사");
    expect(cancelRequest(first, "국어")).toBeUndefined();
  });

  it("담당자 의견이 달리면 취소할 수 없다", () => {
    expect(canCancel({ ...first, opinions: [{ field: "counseling", text: "상담 필요", at }] }, "국어")).toBe(false);
  });

  it("예전에 저장한 안건도 읽는다", () => {
    const { requests: _, ...old } = first;
    expect(requestsOf(old)).toEqual([{ by: "국어", at }]);
  });
});
