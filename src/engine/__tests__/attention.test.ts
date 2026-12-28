import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { BASE_RULES } from "../../config";
import { CSV_SCHEMAS, mergeInto, parseCsv } from "../../data/csv";
import { emptyDataset, type Flag } from "../../types";
import { attentionOf } from "../attention";

let data = emptyDataset();
for (const s of CSV_SCHEMAS) data = mergeInto(data, parseCsv(s, readFileSync(`public/sample/${s.file}`, "utf8")));
const student = (name: string) => data.students.find((s) => s.name === name)!;
const look = (name: string, by: string[], asOf = "2026-12-18", extra: Partial<Flag> = {}) => {
  const s = student(name);
  const flags = by.map((b) => ({ studentId: s.id, by: b, date: "2026-12-18", ...extra }));
  return attentionOf(s, { data, rules: BASE_RULES, asOf, flags });
};

describe("이름 누르기", () => {
  it("한 분이 눌러도 기록 변화가 있으면 다른 선생님께 질문 하나를 보낸다", () => {
    const a = look("조민준", ["국어"])!;
    expect(a.status).toBe("asking");
    expect(a.question?.to).toBe("수학");
  });
  it("두 분이 누르면 누르지 않은 선생님께 묻는다", () => {
    const a = look("손하은", ["국어", "수학"])!;
    expect(a.status).toBe("asking");
    expect(a.question?.to).toBe("음악");
  });
  it("한 분뿐이고 기록 변화가 없으면 기다렸다가 다시 묻는다", () => {
    expect(look("박도윤", ["국어"])!.status).toBe("waiting");
    expect(look("박도윤", ["국어"], "2027-01-01")!.status).toBe("recheck");
  });
  it("다시 물었을 때 아직 걸린다고 하면 담임에게 간다", () => {
    expect(look("박도윤", ["국어"], "2027-01-01", { kept: "2027-01-01" })!.status).toBe("ready");
  });
  it("선택한 이유를 모아 담임용으로 넘기고, 질문과 판단은 그대로다", () => {
    const plain = look("손하은", ["국어", "수학"])!;
    const a = look("손하은", ["국어", "수학"], "2026-12-18", { reasons: ["친구 관계"] })!;
    expect(a.reasons).toEqual([{ label: "친구 관계", count: 2 }]);
    expect({ status: a.status, question: a.question }).toEqual({ status: plain.status, question: plain.question });
  });
  it("누른 사람이 없으면 아무것도 만들지 않는다", () => {
    expect(look("박도윤", [])).toBeUndefined();
  });
});
