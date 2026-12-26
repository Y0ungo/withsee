// 가상 학급 데이터로 판단 규칙이 설계안대로 동작하는지 확인한다.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { BASE_RULES, RESOURCES, applyOverrides } from "../../config";
import { CSV_SCHEMAS, mergeInto, parseCsv } from "../../data/csv";
import { emptyDataset, type Dataset } from "../../types";
import { judgeAll, judgeStudent } from "../judge";
import { recommend } from "../recommend";
import { countByGrade, maskSmall, monthlyCounts, trendOf } from "../trend";

const AS_OF = "2026-12-18";

function loadSample(): Dataset {
  let data = emptyDataset();
  for (const schema of CSV_SCHEMAS) {
    const text = readFileSync(join(__dirname, "../../../public/sample", schema.file), "utf8");
    const res = parseCsv(schema, text);
    expect(res.errors).toEqual([]);
    data = mergeInto(data, res);
  }
  return data;
}

const data = loadSample();
const input = { data, rules: BASE_RULES, asOf: AS_OF };
const judge = (id: string, marks = {}) =>
  judgeStudent(data.students.find((s) => s.id === id)!, { ...input, marks: { [id]: marks } });

describe("가상 학급 판단", () => {
  it("30명을 모두 불러온다", () => {
    expect(data.students).toHaveLength(30);
  });

  it("서연(S2318): 고위기 신호는 즉시 확인으로 가고 맨 앞에 온다", () => {
    const j = judge("S2318");
    expect(j.level).toBe("crisis");
    expect(j.crisis.map((c) => c.id)).toContain("R2");
    expect(judgeAll(input)[0].studentId).toBe("S2318");
  });

  it("민준(S2307): 학습·진로와 복지가 여러 주 겹쳐 논의 후보가 된다", () => {
    const j = judge("S2307");
    const on = j.areas.filter((a) => a.status === "on").map((a) => a.area);
    expect(on).toEqual(expect.arrayContaining(["learning", "welfare"]));
    expect(j.criteria.persistence.value).toBe(true);
    expect(j.criteria.complexity.value).toBe(true);
    expect(j.level).toBe("candidate");
  });

  it("민준: '학교 내 자원 부족'을 표시하면 교육(지원)청 의뢰 검토가 되고 센터·지역 열이 열린다", () => {
    const j = judge("S2307", { schoolResourceLacking: true });
    expect(j.level).toBe("referral");
    const recs = recommend(j, data, RESOURCES, AS_OF, { schoolResourceLacking: true });
    expect(recs.some((r) => r.tier === "office")).toBe(true);
    expect(recs.filter((r) => r.tier === "community").every((r) => r.viaCenter)).toBe(true);
  });

  it("하은(S2325): 이미 받는 Wee클래스는 '이미 받는 중'으로 표시되고, 정서 지원이 먼저 나온다", () => {
    const j = judge("S2325");
    expect(j.level).toBe("candidate");
    const recs = recommend(j, data, RESOURCES, AS_OF);
    expect(recs[0].area).toBe("emotion");
    expect(recs.find((r) => r.resourceId === "wee_class")?.alreadyReceiving).toBe(true);
    // 논의 후보 단계에서는 교내 자원만
    expect(recs.every((r) => r.tier === "school")).toBe(true);
  });

  it("지호(S2312): 한 영역만 켜지면 기존 단일 사업", () => {
    expect(judge("S2312").level).toBe("single");
  });

  it("현우(S2309): 보건실 방문만 있으면 단일 사업이고, 보건 상담은 단독으로 추천하지 않는다", () => {
    const j = judge("S2309");
    expect(j.level).toBe("single");
    expect(recommend(j, data, RESOURCES, AS_OF)).toEqual([]);
  });

  it("수아(S2321): 교육급여 수급 사실만으로는 신호가 켜지지 않는다", () => {
    const j = judge("S2321");
    expect(j.areas.find((a) => a.area === "welfare")?.status).toBe("off");
  });

  it("도윤(S2303): 기준 미만의 지각은 신호가 아니다", () => {
    expect(judge("S2303").level).toBe("none");
  });

  it("기타 사유(O)를 지정하면 논의 후보가 된다", () => {
    expect(judge("S2315", { other: ["이주배경·북한배경 적응"] }).level).toBe("candidate");
  });

  it("설정에서 기준값을 바꾸면 판단이 바뀐다", () => {
    const strict = applyOverrides(BASE_RULES, { "L2.0.min": 10, "L3.0.min": 10, "L3.1.min": 10 });
    const j = judgeStudent(data.students.find((s) => s.id === "S2307")!, { data, rules: strict, asOf: AS_OF });
    expect(j.areas.find((a) => a.area === "learning")?.status).toBe("off");
  });

  it("모든 지표와 추천 행에 가이드북 근거가 있다", () => {
    for (const ind of BASE_RULES.indicators) expect(ind.source).toMatch(/(학교용|교육청용) \d+쪽/);
    for (const row of RESOURCES.rows) expect(row.source).toMatch(/(학교용|교육청용) \d+쪽/);
  });
});

import { indicatorFeedback } from "../feedback";
describe("교사 피드백 집계", () => {
  it("'아님' 표시가 켜진 지표별로 모인다", () => {
    const js = judgeAll({ ...input, marks: { S2307: { verdict: "disagree" } } });
    const fb = indicatorFeedback(js, { S2307: { verdict: "disagree" } });
    expect(fb.find((f) => f.id === "L2")?.disagree).toBe(1);
  });
});

describe("중복 지원 방지", () => {
  it("민준: 이미 받는 교육급여는 '이미 받는 중'으로 표시된다", () => {
    const recs = recommend(judge("S2307"), data, RESOURCES, AS_OF);
    expect(recs.find((r) => r.resourceId === "edu_benefit")?.alreadyReceiving).toBe(true);
  });
});

import { checkSupports, currentSupports, outsideOptions } from "../support-check";
describe("받고 있는 지원 점검", () => {
  const check = (id: string, planned: string[] = []) => {
    const cur = currentSupports(id, data, RESOURCES, AS_OF);
    return { cur, kinds: checkSupports(judge(id), cur, planned, RESOURCES, BASE_RULES).map((c) => c.kind) };
  };
  it("하은: 학교 상담과 학교 밖 상담이 같은 영역에서 겹치면 알린다", () => {
    const { cur, kinds } = check("S2325");
    expect(cur.map((s) => s.resourceId)).toEqual(["wee_class", "youth_counsel"]);
    expect(kinds).toEqual(["overlap"]);
  });
  it("하은: 새 지원을 더해 기준 개수가 되면 몰림도 알리고, 이미 받는 지원은 두 번 세지 않는다", () => {
    expect(check("S2325", ["wee_class"]).kinds).toEqual(["overlap"]);
    expect(check("S2325", ["basic_literacy"]).kinds).toEqual(["overlap", "many"]);
  });
  it("민준: 교육급여처럼 비용만 돕는 지원은 개수에 넣지 않는다", () => {
    expect(check("S2307").cur.map((s) => s.resourceId)).toEqual(["edu_benefit"]);
    expect(check("S2307", ["dropout_deliberation", "teacher_guidance"]).kinds).toEqual(["overlap"]);
  });
  it("담당자가 적은 학교 밖 지원도 겹침 점검에 들어가고, 고를 목록에서 빠진다", () => {
    const rec = { id: "S2325", resourceId: "wee_center", start: AS_OF, confirmedOn: AS_OF };
    const cur = currentSupports("S2325", { ...data, supports: [...data.supports, rec] }, RESOURCES, AS_OF);
    expect(cur.find((s) => s.resourceId === "wee_center")?.confirmedOn).toBe(AS_OF);
    expect(checkSupports(judge("S2325"), cur, [], RESOURCES, BASE_RULES).map((c) => c.kind)).toEqual(["overlap", "many"]);
    const ids = outsideOptions(["emotion"], cur, RESOURCES).map((o) => o.id);
    expect(ids).toContain("mental_health");
    for (const id of ["wee_center", "youth_counsel", "wee_class", "suicide_prevention"]) expect(ids).not.toContain(id);
  });
  it("신호가 없는 영역의 지원은 이어 갈지 확인하고, 끝난 지원은 세지 않는다", () => {
    const on = (end?: string) => ({ ...data, supports: [{ id: "S2303", resourceId: "basic_literacy", start: "2026-09-01", end }] });
    const cur = currentSupports("S2303", on(), RESOURCES, AS_OF);
    expect(checkSupports(judge("S2303"), cur, [], RESOURCES, BASE_RULES).map((c) => c.kind)).toEqual(["quiet"]);
    expect(currentSupports("S2303", on("2026-10-01"), RESOURCES, AS_OF)).toEqual([]);
  });
});

import { suggestTags } from "../memo";
describe("메모 항목 제안 (로컬 규칙)", () => {
  it("낱말로 관찰 항목을 제안한다", () => {
    expect(suggestTags("요즘 점심에 혼자 있음")).toContain("isolated");
    expect(suggestTags("체육복을 계속 안 가져옴")).toContain("supplies_missing");
    expect(suggestTags("")).toEqual([]);
  });
});

describe("추세와 학교 집계", () => {
  it("학생 추세는 최근 4주와 그 전 4주의 켜진 주 수로 정한다", () => {
    // 민준(S2307): 학습·진로가 최근 4주에 켜졌고 그 전 4주에는 없음 → 늘어남
    expect(trendOf(judge("S2307"), AS_OF)).toBe("up");
    // 신호가 전혀 없는 학생은 표시하지 않는다
    expect(trendOf(judge("S2303"), AS_OF)).toBeNull();
  });
  it("5명 미만은 숫자를 가린다", () => {
    expect(maskSmall(4, 5)).toBeNull();
    expect(maskSmall(5, 5)).toBe(5);
  });
  it("학년별·월별 집계가 학생 수와 맞는다", () => {
    const g = countByGrade(data.students, judgeAll(input));
    expect(g.reduce((n, x) => n + x.counts.total, 0)).toBe(30);
    const m = monthlyCounts(data, BASE_RULES, AS_OF, {});
    expect(m.length).toBeGreaterThanOrEqual(2);
    expect(m[m.length - 1].date).toBe(AS_OF);
    expect(m[m.length - 1].counts.total).toBe(30);
  });
});
